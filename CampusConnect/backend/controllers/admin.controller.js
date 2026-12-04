'use strict';

const adminService = require('../services/admin.service');
const userService = require('../services/user.service');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const { ROLES } = require('../utils/validators');

const createFaculty = asyncHandler(async (req, res) => {
  const user = await adminService.createAccountWithRole(req.user, ROLES.FACULTY, req.body, {
    requireInstitutionalId: false,
  });
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Faculty account created successfully.',
    data: { user },
  });
});

const createStudent = asyncHandler(async (req, res) => {
  const user = await adminService.createAccountWithRole(req.user, ROLES.STUDENT, req.body, {
    requireInstitutionalId: true,
  });
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Student account created successfully.',
    data: { user },
  });
});

const createCoordinator = asyncHandler(async (req, res) => {
  const user = await adminService.createAccountWithRole(req.user, ROLES.COORDINATOR, req.body, {
    requireInstitutionalId: true,
  });
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Student Coordinator account created successfully.',
    data: { user },
  });
});

const listUsers = asyncHandler(async (req, res) => {
  const users = userService.listUsers(req.user, req.query);
  return sendSuccess(res, {
    message: 'Users retrieved successfully.',
    data: { users },
    meta: { count: users.length },
  });
});

const getUserById = asyncHandler(async (req, res) => {
  const user = userService.getUserById(req.user, req.params.id);
  return sendSuccess(res, {
    message: 'User retrieved successfully.',
    data: { user },
  });
});

const updateUser = asyncHandler(async (req, res) => {
  const user = userService.updateUserProfile(req.params.id, req.body);
  return sendSuccess(res, {
    message: 'User updated successfully.',
    data: { user },
  });
});

const updateUserStatus = asyncHandler(async (req, res) => {
  const user = userService.updateUserStatus(req.user, req.params.id, req.body?.status);
  return sendSuccess(res, {
    message: `User status updated to ${user.status}.`,
    data: { user },
  });
});

const getStats = asyncHandler(async (req, res) => {
  const stats = adminService.getDashboardStats();
  return sendSuccess(res, {
    message: 'Dashboard statistics retrieved successfully.',
    data: { stats },
  });
});

module.exports = {
  createFaculty,
  createStudent,
  createCoordinator,
  listUsers,
  getUserById,
  updateUser,
  updateUserStatus,
  getStats,
};
