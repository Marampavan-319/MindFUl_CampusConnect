'use strict';

const authService = require('../services/auth.service');
const { sanitizeUser } = authService;
const env = require('../config/env');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');

const login = asyncHandler(async (req, res) => {
  const body = req.body || {};
  const email = body.email || body.officialEmail;
  const { password, role } = body;

  const user = await authService.login({ email, password, role });

  await new Promise((resolve, reject) => {
    req.session.regenerate((err) => {
      if (err) return reject(err);
      req.session.userId = user.id;
      req.session.userRole = user.role;
      req.session.save((saveErr) => {
        if (saveErr) return reject(saveErr);
        return resolve();
      });
    });
  });

  return sendSuccess(res, {
    message: `Signed in as ${user.role}`,
    data: { user },
  });
});

const logout = asyncHandler(async (req, res) => {
  if (req.session) {
    await new Promise((resolve, reject) => {
      req.session.destroy((err) => {
        if (err) return reject(err);
        return resolve();
      });
    });
  }

  res.clearCookie(env.sessionName, {
    httpOnly: true,
    secure: env.cookieSecure,
    sameSite: env.cookieSameSite,
  });

  return sendSuccess(res, {
    message: 'Logged out successfully.',
  });
});

const getMe = asyncHandler(async (req, res) => {
  const user = sanitizeUser({
    id: req.user.id,
    full_name: req.user.fullName,
    email: req.user.email,
    institutional_id: req.user.institutionalId,
    role: req.user.role,
    department: req.user.department,
    status: req.user.status,
    created_by: req.user.createdBy,
    created_at: req.user.createdAt,
    updated_at: req.user.updatedAt,
  });

  return sendSuccess(res, {
    message: 'Authenticated user retrieved.',
    data: { user },
  });
});

const forgotPassword = asyncHandler(async (req, res) => {
  const body = req.body || {};
  const email = body.email || body.officialEmail;
  const result = authService.requestPasswordReset({ email });

  const data = {};
  if (result.issued && env.nodeEnv === 'development') {
    data.resetToken = result.resetToken;
    data.expiresAt = result.expiresAt;
  }

  return sendSuccess(res, {
    message:
      'If an active account exists for that email address, password reset instructions have been generated.',
    data: Object.keys(data).length > 0 ? data : null,
  });
});

const resetPassword = asyncHandler(async (req, res) => {
  const body = req.body || {};
  const token = body.token;
  const newPassword = body.newPassword || body.password;

  await authService.resetPassword({ token, newPassword });

  return sendSuccess(res, {
    message: 'Password has been reset successfully. You may now sign in with your new password.',
  });
});

module.exports = {
  login,
  logout,
  getMe,
  forgotPassword,
  resetPassword,
};
