'use strict';

const { getDb } = require('../database/connection');
const ApiError = require('../utils/ApiError');
const env = require('../config/env');
const { ROLES } = require('../utils/validators');

function requireAuth(req, res, next) {
  if (!req.session || !req.session.userId) {
    return next(new ApiError(401, 'Authentication required. Please log in.'));
  }

  const db = getDb();
  const user = db
    .prepare(
      `SELECT id, full_name, email, institutional_id, role, department, status, created_by, created_at, updated_at
       FROM users
       WHERE id = ?`
    )
    .get(req.session.userId);

  if (!user) {
    req.session.destroy(() => {});
    res.clearCookie(env.sessionName);
    return next(new ApiError(401, 'Invalid session. Please log in again.'));
  }

  if (user.status !== 'Active') {
    req.session.destroy(() => {});
    res.clearCookie(env.sessionName);
    return next(new ApiError(403, 'Account is inactive. Access denied.'));
  }

  req.user = {
    id: user.id,
    fullName: user.full_name,
    email: user.email,
    role: user.role,
    status: user.status,
    createdBy: user.created_by,
    createdAt: user.created_at,
    updatedAt: user.updated_at,
    ...(user.role !== ROLES.ADMIN
      ? {
          institutionalId: user.institutional_id,
          department: user.department,
        }
      : {}),
  };

  return next();
}

module.exports = {
  requireAuth,
};
