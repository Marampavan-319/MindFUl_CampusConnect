'use strict';

const express = require('express');
const coordinatorController = require('../controllers/coordinator.controller');
const { requireAuth } = require('../middleware/auth.middleware');
const { requireRoles } = require('../middleware/role.middleware');
const { requirePositiveIdParam } = require('../middleware/validate.middleware');
const { ROLES } = require('../utils/validators');

const router = express.Router();

router.use(requireAuth);
router.use(requireRoles(ROLES.COORDINATOR));

router.get('/dashboard', coordinatorController.getDashboard);

router.get('/events', coordinatorController.listEvents);
router.post('/events', coordinatorController.proposeEvent);
router.patch('/events/:id', requirePositiveIdParam('id'), coordinatorController.updateEvent);

router.get('/announcements', coordinatorController.listAnnouncements);
router.post('/announcements', coordinatorController.createAnnouncementProposal);
router.patch(
  '/announcements/:id',
  requirePositiveIdParam('id'),
  coordinatorController.updateAnnouncementProposal
);

router.get('/competitions', coordinatorController.listCompetitions);
router.get(
  '/competitions/:id/participants',
  requirePositiveIdParam('id'),
  coordinatorController.listCompetitionParticipants
);

router.get('/participants', coordinatorController.listParticipants);
router.patch(
  '/participants/:registrationId/checkin',
  requirePositiveIdParam('registrationId'),
  coordinatorController.checkInParticipant
);

router.get('/notifications', coordinatorController.listNotifications);
router.patch('/notifications/read-all', coordinatorController.markAllNotificationsRead);
router.patch(
  '/notifications/:id/read',
  requirePositiveIdParam('id'),
  coordinatorController.markNotificationRead
);

router.get('/profile', coordinatorController.getProfile);
router.patch('/profile', coordinatorController.updateProfile);

module.exports = router;
