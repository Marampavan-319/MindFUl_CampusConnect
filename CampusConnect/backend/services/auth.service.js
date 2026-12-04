'use strict';

const crypto = require('crypto');
const bcrypt = require('bcrypt');
const { getDb } = require('../database/connection');
const env = require('../config/env');
const ApiError = require('../utils/ApiError');
const { ROLES, VALID_ROLES, isValidEmail, isValidPassword, isNonEmptyString } = require('../utils/validators');
const { getInitials } = require('../utils/dateFormat');

function sanitizeUser(row) {
  if (!row) return null;
  const user = {
    id: row.id,
    fullName: row.full_name,
    initials: getInitials(row.full_name),
    email: row.email,
    role: row.role,
    status: row.status,
    createdBy: row.created_by,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };

  if (row.role !== ROLES.ADMIN) {
    user.institutionalId = row.institutional_id;
    user.department = row.department;
  }

  return user;
}

async function login({ email, password, role }) {
  if (!isValidEmail(email) || !isNonEmptyString(password, 1, 128)) {
    throw new ApiError(400, 'Valid email and password are required.');
  }

  if (role !== undefined && role !== null && String(role).trim() !== '') {
    if (!VALID_ROLES.includes(role)) {
      throw new ApiError(400, `Invalid role specified. Must be one of: ${VALID_ROLES.join(', ')}.`);
    }
  }

  const db = getDb();
  const normalizedEmail = email.trim().toLowerCase();
  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(normalizedEmail);

  if (!user) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  const passwordMatches = await bcrypt.compare(password, user.password_hash);
  if (!passwordMatches) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  if (user.status !== 'Active') {
    throw new ApiError(403, 'Your account is inactive. Please contact an administrator.');
  }

  if (!VALID_ROLES.includes(user.role)) {
    throw new ApiError(403, 'Account has an unrecognized role.');
  }

  if (role && String(role).trim() !== '' && user.role !== role) {
    throw new ApiError(403, `Role mismatch: this account cannot sign in through the ${role} portal.`);
  }

  return sanitizeUser(user);
}

function requestPasswordReset({ email }) {
  if (!isValidEmail(email)) {
    throw new ApiError(400, 'Please provide a valid email address.');
  }

  const db = getDb();
  const normalizedEmail = email.trim().toLowerCase();
  const user = db.prepare('SELECT id, email, status FROM users WHERE email = ?').get(normalizedEmail);

  if (!user || user.status !== 'Active') {
    return { issued: false };
  }

  const rawToken = crypto.randomBytes(32).toString('hex');
  const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
  const now = new Date();
  const expiresAt = new Date(now.getTime() + env.passwordResetExpiryMinutes * 60 * 1000).toISOString();
  const nowIso = now.toISOString();

  const saveTokenTx = db.transaction(() => {
    db.prepare('UPDATE password_resets SET used_at = ? WHERE user_id = ? AND used_at IS NULL').run(
      nowIso,
      user.id
    );
    db.prepare(
      'INSERT INTO password_resets (user_id, token_hash, expires_at) VALUES (?, ?, ?)'
    ).run(user.id, tokenHash, expiresAt);
  });

  saveTokenTx();

  return {
    issued: true,
    resetToken: rawToken,
    expiresAt,
  };
}

async function resetPassword({ token, newPassword }) {
  if (!isNonEmptyString(token, 10, 256)) {
    throw new ApiError(400, 'A valid reset token is required.');
  }
  if (!isValidPassword(newPassword)) {
    throw new ApiError(400, 'New password must be between 8 and 128 characters.');
  }

  const db = getDb();
  const tokenHash = crypto.createHash('sha256').update(token.trim()).digest('hex');

  const record = db
    .prepare(
      `SELECT pr.id AS reset_id, pr.user_id, pr.expires_at, pr.used_at, u.status AS user_status
       FROM password_resets pr
       JOIN users u ON u.id = pr.user_id
       WHERE pr.token_hash = ?`
    )
    .get(tokenHash);

  if (!record || record.used_at !== null) {
    throw new ApiError(400, 'Invalid or already used password reset token.');
  }

  if (new Date(record.expires_at).getTime() <= Date.now()) {
    throw new ApiError(400, 'Password reset token has expired.');
  }

  if (record.user_status !== 'Active') {
    throw new ApiError(403, 'Cannot reset password for an inactive account.');
  }

  const passwordHash = await bcrypt.hash(newPassword, env.bcryptSaltRounds);
  const nowIso = new Date().toISOString();

  const applyResetTx = db.transaction(() => {
    const updated = db
      .prepare('UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?')
      .run(passwordHash, nowIso, record.user_id);

    if (updated.changes === 0) {
      throw new ApiError(404, 'Associated user account not found.');
    }

    db.prepare('UPDATE password_resets SET used_at = ? WHERE id = ?').run(nowIso, record.reset_id);
  });

  applyResetTx();
}

module.exports = {
  sanitizeUser,
  login,
  requestPasswordReset,
  resetPassword,
};
