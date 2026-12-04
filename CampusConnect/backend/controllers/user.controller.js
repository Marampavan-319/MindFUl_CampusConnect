'use strict';

const userService = require('../services/user.service');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');

const createUser = asyncHandler(async (req, res) => {
  const user = await userService.createUser(req.user, req.body);
  return sendSuccess(res, {
    statusCode: 201,
    message: `${user.role} account created successfully.`,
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

const updateUserStatus = asyncHandler(async (req, res) => {
  const user = userService.updateUserStatus(req.user, req.params.id, req.body?.status);
  return sendSuccess(res, {
    message: `User status updated to ${user.status}.`,
    data: { user },
  });
});

const updateUserProfile = asyncHandler(async (req, res) => {
  const user = userService.updateUserProfile(req.params.id, req.body);
  return sendSuccess(res, {
    message: 'User profile updated successfully.',
    data: { user },
  });
});

module.exports = {
  createUser,
  listUsers,
  getUserById,
  updateUserStatus,
  updateUserProfile,
};
