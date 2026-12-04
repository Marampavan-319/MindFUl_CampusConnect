'use strict';

const competitionService = require('../services/competition.service');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');

const listCompetitions = asyncHandler(async (req, res) => {
  const competitions = competitionService.listCompetitions(req.user, req.query);
  return sendSuccess(res, {
    message: 'Competitions retrieved successfully.',
    data: { competitions },
    meta: { count: competitions.length },
  });
});

const createCompetition = asyncHandler(async (req, res) => {
  const competition = competitionService.createCompetition(req.user, req.body);
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Competition created successfully.',
    data: { competition },
  });
});

const registerForCompetition = asyncHandler(async (req, res) => {
  const registration = competitionService.registerForCompetition(
    req.user,
    req.params.id,
    req.body?.teamName
  );
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Registered for competition successfully.',
    data: { registration },
  });
});

const withdrawFromCompetition = asyncHandler(async (req, res) => {
  const result = competitionService.withdrawFromCompetition(req.user, req.params.id);
  return sendSuccess(res, {
    message: 'Withdrawn from competition.',
    data: { registration: result },
  });
});

module.exports = {
  listCompetitions,
  createCompetition,
  registerForCompetition,
  withdrawFromCompetition,
};
