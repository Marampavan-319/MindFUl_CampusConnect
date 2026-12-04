'use strict';

const { getDb } = require('../database/connection');
const ApiError = require('../utils/ApiError');
const { sanitizeUser } = require('./auth.service');
const { isNonEmptyString } = require('../utils/validators');

function getMyProfile(actor) {
  const db = getDb();
  const row = db
    .prepare(
      `SELECT id, full_name, email, institutional_id, role, department, status, created_by, created_at, updated_at
       FROM users
       WHERE id = ?`
    )
    .get(actor.id);

  if (!row) {
    throw new ApiError(404, 'Student profile not found.');
  }

  return sanitizeUser(row);
}

function updateMyProfile(actor, payload) {
  const body = payload || {};

  if (body.role !== undefined || body.status !== undefined) {
    throw new ApiError(403, 'Students cannot modify their own role or account status.');
  }

  if (body.email !== undefined || body.institutionalId !== undefined || body.id !== undefined) {
    throw new ApiError(403, 'Institutional ID and official email can only be modified by Faculty or Administration.');
  }

  const db = getDb();
  const existing = db.prepare('SELECT * FROM users WHERE id = ?').get(actor.id);
  if (!existing) {
    throw new ApiError(404, 'Student profile not found.');
  }

  const nextName =
    body.fullName !== undefined ? String(body.fullName).trim() : existing.full_name;
  if (!isNonEmptyString(nextName, 2, 120)) {
    throw new ApiError(400, 'Full name must be between 2 and 120 characters.');
  }

  const nextDept =
    body.department !== undefined ? String(body.department).trim() || null : existing.department;

  const nowIso = new Date().toISOString();
  db.prepare('UPDATE users SET full_name = ?, department = ?, updated_at = ? WHERE id = ?').run(
    nextName,
    nextDept,
    nowIso,
    actor.id
  );

  return getMyProfile(actor);
}

module.exports = {
  getMyProfile,
  updateMyProfile,
};
