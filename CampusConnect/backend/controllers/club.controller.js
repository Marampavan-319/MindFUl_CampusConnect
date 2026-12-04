'use strict';

const clubService = require('../services/club.service');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');

const listClubs = asyncHandler(async (req, res) => {
  const clubs = clubService.listClubs(req.user, req.query);
  return sendSuccess(res, {
    message: 'Clubs retrieved successfully.',
    data: { clubs },
    meta: { count: clubs.length },
  });
});

const getJoinedClubs = asyncHandler(async (req, res) => {
  const clubs = clubService.getJoinedClubs(req.user);
  return sendSuccess(res, {
    message: 'Joined clubs retrieved successfully.',
    data: { clubs },
    meta: { count: clubs.length },
  });
});

const listClubRequests = asyncHandler(async (req, res) => {
  const requests = clubService.listClubRequests(req.user, {
    clubId: req.params.id || req.query.clubId,
    status: req.query.status,
  });
  return sendSuccess(res, {
    message: 'Club membership requests retrieved successfully.',
    data: { requests },
    meta: { count: requests.length },
  });
});

const getClubById = asyncHandler(async (req, res) => {
  const club = clubService.getClubById(req.user, req.params.id);
  return sendSuccess(res, {
    message: 'Club retrieved successfully.',
    data: { club },
  });
});

const createClub = asyncHandler(async (req, res) => {
  const club = clubService.createClub(req.user, req.body);
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Club created successfully.',
    data: { club },
  });
});

const requestJoinClub = asyncHandler(async (req, res) => {
  const request = clubService.requestJoinClub(req.user, req.params.id);
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Club membership request submitted.',
    data: { membershipRequest: request },
  });
});

const decideClubRequest = asyncHandler(async (req, res) => {
  const decision = clubService.decideClubRequest(req.user, req.params.membershipId, req.body);
  return sendSuccess(res, {
    message: `Club membership request ${decision.status.toLowerCase()}.`,
    data: { membership: decision },
  });
});

const leaveClub = asyncHandler(async (req, res) => {
  const result = clubService.leaveClub(req.user, req.params.id);
  return sendSuccess(res, {
    message: 'You have left the club.',
    data: { membership: result },
  });
});

const removeClubMember = asyncHandler(async (req, res) => {
  const result = clubService.removeClubMember(
    req.user,
    req.params.id,
    req.params.userId,
    req.body?.note
  );
  return sendSuccess(res, {
    message: 'Member removed from club.',
    data: { membership: result },
  });
});

module.exports = {
  listClubs,
  getJoinedClubs,
  listClubRequests,
  getClubById,
  createClub,
  requestJoinClub,
  decideClubRequest,
  leaveClub,
  removeClubMember,
};
