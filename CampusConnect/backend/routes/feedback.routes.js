'use strict';

const express = require('express');
const feedbackController = require('../controllers/feedback.controller');
const { requireAuth } = require('../middleware/auth.middleware');
const { requireRoles } = require('../middleware/role.middleware');
const { requirePositiveIdParam } = require('../middleware/validate.middleware');
const { ROLES } = require('../utils/validators');

const router = express.Router();

router.use(requireAuth);

router.get('/', feedbackController.listFeedback);
router.post(
  '/',
  requireRoles(ROLES.STUDENT, ROLES.FACULTY, ROLES.COORDINATOR),
  feedbackController.submitFeedback
);
router.patch(
  '/:id/review',
  requireRoles(ROLES.ADMIN),
  requirePositiveIdParam('id'),
  feedbackController.markFeedbackReviewed
);

module.exports = router;
