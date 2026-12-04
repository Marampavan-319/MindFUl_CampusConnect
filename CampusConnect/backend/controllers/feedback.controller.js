'use strict';

const feedbackService = require('../services/feedback.service');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');

const listFeedback = asyncHandler(async (req, res) => {
  const feedback = feedbackService.listFeedback(req.user, req.query);
  return sendSuccess(res, {
    message: 'Feedback retrieved successfully.',
    data: { feedback },
    meta: { count: feedback.length },
  });
});

const submitFeedback = asyncHandler(async (req, res) => {
  const feedback = feedbackService.submitFeedback(req.user, req.body);
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Feedback submitted successfully.',
    data: { feedback },
  });
});

const markFeedbackReviewed = asyncHandler(async (req, res) => {
  const feedback = feedbackService.markFeedbackReviewed(req.user, req.params.id);
  return sendSuccess(res, {
    message: 'Feedback marked as reviewed.',
    data: { feedback },
  });
});

module.exports = {
  listFeedback,
  submitFeedback,
  markFeedbackReviewed,
};
