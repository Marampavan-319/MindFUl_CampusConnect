'use strict';

const studentService = require('../services/student.service');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');

const getMyProfile = asyncHandler(async (req, res) => {
  const student = studentService.getMyProfile(req.user);
  return sendSuccess(res, {
    message: 'Student profile retrieved successfully.',
    data: { student },
  });
});

const updateMyProfile = asyncHandler(async (req, res) => {
  const student = studentService.updateMyProfile(req.user, req.body);
  return sendSuccess(res, {
    message: 'Student profile updated successfully.',
    data: { student },
  });
});

module.exports = {
  getMyProfile,
  updateMyProfile,
};
