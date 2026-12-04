'use strict';

const bcrypt = require('bcrypt');
const { getDb } = require('../database/connection');
const env = require('../config/env');
const ApiError = require('../utils/ApiError');
const { sanitizeUser } = require('./auth.service');
const {
  ROLES,
  VALID_ROLES,
  USER_STATUSES,
  isNonEmptyString,
  isValidEmail,
  isValidPassword,
} = require('../utils/validators');

const ALLOWED_CREATION_BY_ROLE = Object.freeze({
  [ROLES.ADMIN]: [ROLES.FACULTY, ROLES.COORDINATOR, ROLES.STUDENT],
  [ROLES.FACULTY]: [ROLES.STUDENT, ROLES.COORDINATOR],
  [ROLES.COORDINATOR]: [],
  [ROLES.STUDENT]: [],
});

async function createUser(actor, payload) {
  const allowedTargets = ALLOWED_CREATION_BY_ROLE[actor.role] || [];
  if (allowedTargets.length === 0) {
    throw new ApiError(403, `${actor.role} accounts are not permitted to create user accounts.`);
  }

  const { fullName, email, password, confirmPassword, institutionalId, role, department, status } =
    payload || {};

  if (!isNonEmptyString(fullName, 2, 120)) {
    throw new ApiError(400, 'Full name is required (2–120 characters).');
  }
  if (!isValidEmail(email)) {
    throw new ApiError(400, 'A valid email address is required.');
  }
  if (!isValidPassword(password)) {
    throw new ApiError(400, 'Password must be between 8 and 128 characters.');
  }
  if (confirmPassword !== undefined && password !== confirmPassword) {
    throw new ApiError(400, 'Password and confirmation password do not match.');
  }
  if (!role || !VALID_ROLES.includes(role)) {
    throw new ApiError(400, `Role must be one of: ${VALID_ROLES.join(', ')}.`);
  }
  if (!allowedTargets.includes(role)) {
    throw new ApiError(
      403,
      `${actor.role} cannot create ${role} accounts. Allowed roles: ${allowedTargets.join(', ')}.`
    );
  }

  const resolvedStatus = status ? String(status).trim() : 'Active';
  if (!USER_STATUSES.includes(resolvedStatus)) {
    throw new ApiError(400, `Status must be one of: ${USER_STATUSES.join(', ')}.`);
  }

  const normalizedEmail = email.trim().toLowerCase();
  const normalizedInstId = institutionalId ? String(institutionalId).trim() : null;
  const normalizedDept = department ? String(department).trim() : null;

  const db = getDb();
  const existingEmail = db.prepare('SELECT id FROM users WHERE email = ?').get(normalizedEmail);
  if (existingEmail) {
    throw new ApiError(409, 'An account with this email already exists.');
  }

  if (normalizedInstId) {
    const existingInstId = db
      .prepare('SELECT id FROM users WHERE institutional_id = ?')
      .get(normalizedInstId);
    if (existingInstId) {
      throw new ApiError(409, 'An account with this institutional ID already exists.');
    }
  }

  const passwordHash = await bcrypt.hash(password, env.bcryptSaltRounds);
  const nowIso = new Date().toISOString();

  const createTx = db.transaction(() => {
    const result = db
      .prepare(
        `INSERT INTO users (
           full_name, email, password_hash, institutional_id, role, department, status, created_by, created_at, updated_at
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        fullName.trim(),
        normalizedEmail,
        passwordHash,
        normalizedInstId,
        role,
        normalizedDept,
        resolvedStatus,
        actor.id,
        nowIso,
        nowIso
      );

    return db.prepare('SELECT * FROM users WHERE id = ?').get(result.lastInsertRowid);
  });

  const created = createTx();
  return sanitizeUser(created);
}

function listUsers(actor, filters = {}) {
  const db = getDb();
  const conditions = [];
  const params = [];

  if (actor.role === ROLES.FACULTY) {
    conditions.push('role IN (?, ?)');
    params.push(ROLES.STUDENT, ROLES.COORDINATOR);
  }

  if (filters.role && filters.role !== 'All') {
    if (!VALID_ROLES.includes(filters.role)) {
      throw new ApiError(400, 'Invalid role filter.');
    }
    conditions.push('role = ?');
    params.push(filters.role);
  }

  if (filters.status && filters.status !== 'All') {
    if (!USER_STATUSES.includes(filters.status)) {
      throw new ApiError(400, 'Invalid status filter.');
    }
    conditions.push('status = ?');
    params.push(filters.status);
  }

  if (filters.search && String(filters.search).trim() !== '') {
    const q = `%${String(filters.search).trim()}%`;
    conditions.push('(full_name LIKE ? OR email LIKE ? OR institutional_id LIKE ? OR department LIKE ?)');
    params.push(q, q, q, q);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const rows = db
    .prepare(
      `SELECT id, full_name, email, institutional_id, role, department, status, created_by, created_at, updated_at
       FROM users
       ${whereClause}
       ORDER BY created_at DESC, id DESC`
    )
    .all(...params);

  return rows.map(sanitizeUser);
}

function getUserById(actor, userId) {
  const db = getDb();
  const user = db
    .prepare(
      `SELECT id, full_name, email, institutional_id, role, department, status, created_by, created_at, updated_at
       FROM users WHERE id = ?`
    )
    .get(userId);

  if (!user) {
    throw new ApiError(404, 'User not found.');
  }

  if (
    actor.id !== user.id &&
    actor.role !== ROLES.ADMIN &&
    !(actor.role === ROLES.FACULTY && [ROLES.STUDENT, ROLES.COORDINATOR].includes(user.role))
  ) {
    throw new ApiError(403, 'You do not have permission to view this user profile.');
  }

  return sanitizeUser(user);
}

function updateUserStatus(actor, targetUserId, status) {
  if (!USER_STATUSES.includes(status)) {
    throw new ApiError(400, `Status must be one of: ${USER_STATUSES.join(', ')}.`);
  }
  if (actor.id === targetUserId && status === 'Inactive') {
    throw new ApiError(400, 'Administrators cannot deactivate their own active account.');
  }

  const db = getDb();
  const existing = db.prepare('SELECT id FROM users WHERE id = ?').get(targetUserId);
  if (!existing) {
    throw new ApiError(404, 'User not found.');
  }

  const nowIso = new Date().toISOString();
  db.prepare('UPDATE users SET status = ?, updated_at = ? WHERE id = ?').run(status, nowIso, targetUserId);
  const updated = db.prepare('SELECT * FROM users WHERE id = ?').get(targetUserId);
  return sanitizeUser(updated);
}

function updateUserProfile(targetUserId, payload) {
  const { fullName, institutionalId, department } = payload || {};
  const db = getDb();
  const existing = db.prepare('SELECT * FROM users WHERE id = ?').get(targetUserId);
  if (!existing) {
    throw new ApiError(404, 'User not found.');
  }

  const nextName = fullName !== undefined ? String(fullName).trim() : existing.full_name;
  if (!isNonEmptyString(nextName, 2, 120)) {
    throw new ApiError(400, 'Full name must be between 2 and 120 characters.');
  }

  const nextInstId =
    existing.role === ROLES.ADMIN
      ? null
      : institutionalId !== undefined
        ? String(institutionalId).trim() || null
        : existing.institutional_id;

  if (nextInstId && nextInstId !== existing.institutional_id) {
    const duplicateInstId = db
      .prepare('SELECT id FROM users WHERE institutional_id = ? AND id != ?')
      .get(nextInstId, targetUserId);
    if (duplicateInstId) {
      throw new ApiError(409, 'An account with this institutional ID already exists.');
    }
  }
  const nextDept =
    existing.role === ROLES.ADMIN
      ? null
      : department !== undefined
        ? String(department).trim() || null
        : existing.department;
  const nowIso = new Date().toISOString();

  db.prepare(
    'UPDATE users SET full_name = ?, institutional_id = ?, department = ?, updated_at = ? WHERE id = ?'
  ).run(nextName, nextInstId, nextDept, nowIso, targetUserId);

  const updated = db.prepare('SELECT * FROM users WHERE id = ?').get(targetUserId);
  return sanitizeUser(updated);
}

module.exports = {
  ALLOWED_CREATION_BY_ROLE,
  createUser,
  listUsers,
  getUserById,
  updateUserStatus,
  updateUserProfile,
};
