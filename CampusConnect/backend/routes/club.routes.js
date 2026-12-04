'use strict';

const express = require('express');
const clubController = require('../controllers/club.controller');
const { requireAuth } = require('../middleware/auth.middleware');
const { requireRoles } = require('../middleware/role.middleware');
const { requirePositiveIdParam } = require('../middleware/validate.middleware');
const { ROLES } = require('../utils/validators');

const router = express.Router();

router.use(requireAuth);

router.get('/', clubController.listClubs);
router.get('/joined', clubController.getJoinedClubs);
router.get(
  '/requests',
  requireRoles(ROLES.COORDINATOR, ROLES.ADMIN),
  clubController.listClubRequests
);
router.patch(
  '/requests/:membershipId',
  requireRoles(ROLES.COORDINATOR, ROLES.ADMIN),
  requirePositiveIdParam('membershipId'),
  clubController.decideClubRequest
);

router.post(
  '/',
  requireRoles(ROLES.ADMIN, ROLES.FACULTY, ROLES.COORDINATOR),
  clubController.createClub
);

router.get('/:id', requirePositiveIdParam('id'), clubController.getClubById);
router.get(
  '/:id/requests',
  requireRoles(ROLES.COORDINATOR, ROLES.ADMIN),
  requirePositiveIdParam('id'),
  clubController.listClubRequests
);
router.post(
  '/:id/join',
  requireRoles(ROLES.STUDENT),
  requirePositiveIdParam('id'),
  clubController.requestJoinClub
);
router.post(
  '/:id/leave',
  requireRoles(ROLES.STUDENT),
  requirePositiveIdParam('id'),
  clubController.leaveClub
);
router.patch(
  '/:id/members/:userId/remove',
  requireRoles(ROLES.COORDINATOR, ROLES.ADMIN),
  requirePositiveIdParam('id'),
  requirePositiveIdParam('userId'),
  clubController.removeClubMember
);

module.exports = router;
