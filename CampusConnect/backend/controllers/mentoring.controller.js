'use strict';

const mentoringService = require('../services/mentoring.service');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');

const listSessions = asyncHandler(async (req, res) => {
  const sessions = mentoringService.listSessions(req.user, req.query);
  return sendSuccess(res, {
    message: 'Mentoring sessions retrieved successfully.',
    data: { sessions },
    meta: { count: sessions.length },
  });
});

const getMyRegistrations = asyncHandler(async (req, res) => {
  const sessions = mentoringService.getMyMentoringRegistrations(req.user);
  return sendSuccess(res, {
    message: 'Registered mentoring sessions retrieved successfully.',
    data: { sessions },
    meta: { count: sessions.length },
  });
});

const getSessionById = asyncHandler(async (req, res) => {
  const session = mentoringService.getSessionById(req.user, req.params.id);
  return sendSuccess(res, {
    message: 'Mentoring session retrieved successfully.',
    data: { session },
  });
});

const createSession = asyncHandler(async (req, res) => {
  const session = mentoringService.createSession(req.user, req.body);
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Mentoring session created successfully.',
    data: { session },
  });
});

const updateSession = asyncHandler(async (req, res) => {
  const session = mentoringService.updateSession(req.user, req.params.id, req.body);
  return sendSuccess(res, {
    message: 'Mentoring session updated successfully.',
    data: { session },
  });
});

const deleteSession = asyncHandler(async (req, res) => {
  mentoringService.deleteSession(req.user, req.params.id);
  return sendSuccess(res, {
    message: 'Mentoring session deleted successfully.',
  });
});

const registerForSession = asyncHandler(async (req, res) => {
  const result = mentoringService.registerForSession(req.user, req.params.id);
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Registered for mentoring session successfully.',
    data: result,
  });
});

const cancelRegistration = asyncHandler(async (req, res) => {
  const result = mentoringService.cancelSessionRegistration(req.user, req.params.id);
  return sendSuccess(res, {
    message: 'Mentoring session registration cancelled.',
    data: result,
  });
});

module.exports = {
  listSessions,
  getMyRegistrations,
  getSessionById,
  createSession,
  updateSession,
  deleteSession,
  registerForSession,
  cancelRegistration,
};
