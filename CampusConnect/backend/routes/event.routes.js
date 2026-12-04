'use strict';

const express = require('express');
const eventController = require('../controllers/event.controller');
const { requireAuth } = require('../middleware/auth.middleware');
const { requireRoles } = require('../middleware/role.middleware');
const { requirePositiveIdParam } = require('../middleware/validate.middleware');
const { ROLES } = require('../utils/validators');

const router = express.Router();

router.use(requireAuth);

router.get('/', eventController.listEvents);
router.get('/my-registrations', eventController.getMyRegistrations);
router.get(
  '/participants',
  requireRoles(ROLES.ADMIN, ROLES.FACULTY, ROLES.COORDINATOR),
  eventController.listParticipants
);

router.post(
  '/',
  requireRoles(ROLES.ADMIN, ROLES.FACULTY, ROLES.COORDINATOR),
  eventController.createEvent
);

router.get('/:id', requirePositiveIdParam('id'), eventController.getEventById);

router.patch(
  '/:id',
  requireRoles(ROLES.ADMIN, ROLES.FACULTY, ROLES.COORDINATOR),
  requirePositiveIdParam('id'),
  eventController.updateEvent
);

router.delete(
  '/:id',
  requireRoles(ROLES.ADMIN, ROLES.FACULTY, ROLES.COORDINATOR),
  requirePositiveIdParam('id'),
  eventController.deleteEvent
);

router.patch(
  '/:id/status',
  requireRoles(ROLES.ADMIN),
  requirePositiveIdParam('id'),
  eventController.updateEventStatus
);

router.post(
  '/:id/register',
  requireRoles(ROLES.STUDENT),
  requirePositiveIdParam('id'),
  eventController.registerForEvent
);

router.delete(
  '/:id/register',
  requireRoles(ROLES.STUDENT),
  requirePositiveIdParam('id'),
  eventController.cancelEventRegistration
);

router.patch(
  '/:id/participants/:userId/checkin',
  requireRoles(ROLES.ADMIN, ROLES.COORDINATOR, ROLES.FACULTY),
  requirePositiveIdParam('id'),
  requirePositiveIdParam('userId'),
  eventController.toggleParticipantCheckIn
);

module.exports = router;
