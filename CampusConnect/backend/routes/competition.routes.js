'use strict';

const express = require('express');
const competitionController = require('../controllers/competition.controller');
const { requireAuth } = require('../middleware/auth.middleware');
const { requireRoles } = require('../middleware/role.middleware');
const { requirePositiveIdParam } = require('../middleware/validate.middleware');
const { ROLES } = require('../utils/validators');

const router = express.Router();

router.use(requireAuth);

router.get('/', competitionController.listCompetitions);
router.post(
  '/',
  requireRoles(ROLES.ADMIN, ROLES.FACULTY, ROLES.COORDINATOR),
  competitionController.createCompetition
);
router.post(
  '/:id/register',
  requireRoles(ROLES.STUDENT),
  requirePositiveIdParam('id'),
  competitionController.registerForCompetition
);
router.delete(
  '/:id/register',
  requireRoles(ROLES.STUDENT),
  requirePositiveIdParam('id'),
  competitionController.withdrawFromCompetition
);

module.exports = router;
