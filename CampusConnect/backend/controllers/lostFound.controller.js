'use strict';

const lostFoundService = require('../services/lostFound.service');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');

const listLostFound = asyncHandler(async (req, res) => {
  const items = lostFoundService.listLostFound(req.query);
  return sendSuccess(res, {
    message: 'Lost & Found listings retrieved successfully.',
    data: { items },
    meta: { count: items.length },
  });
});

const createLostFound = asyncHandler(async (req, res) => {
  const item = lostFoundService.createLostFound(req.user, req.body);
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Lost & Found listing submitted.',
    data: { item },
  });
});

const resolveLostFound = asyncHandler(async (req, res) => {
  const item = lostFoundService.resolveLostFound(req.user, req.params.id);
  return sendSuccess(res, {
    message: 'Listing marked as resolved.',
    data: { item },
  });
});

module.exports = {
  listLostFound,
  createLostFound,
  resolveLostFound,
};
