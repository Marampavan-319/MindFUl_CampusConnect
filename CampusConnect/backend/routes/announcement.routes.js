'use strict';

const express = require('express');
const announcementController = require('../controllers/announcement.controller');
const { requireAuth } = require('../middleware/auth.middleware');
const { requireRoles } = require('../middleware/role.middleware');
const { requirePositiveIdParam } = require('../middleware/validate.middleware');
const { ROLES } = require('../utils/validators');

const router = express.Router();

router.use(requireAuth);

router.get('/', announcementController.listAnnouncements);
router.get('/:id', requirePositiveIdParam('id'), announcementController.getAnnouncementById);
router.post(
  '/',
  requireRoles(ROLES.ADMIN, ROLES.FACULTY, ROLES.COORDINATOR),
  announcementController.createAnnouncement
);
router.patch(
  '/:id',
  requireRoles(ROLES.ADMIN, ROLES.FACULTY, ROLES.COORDINATOR),
  requirePositiveIdParam('id'),
  announcementController.updateAnnouncement
);
router.delete(
  '/:id',
  requireRoles(ROLES.ADMIN, ROLES.FACULTY, ROLES.COORDINATOR),
  requirePositiveIdParam('id'),
  announcementController.deleteAnnouncement
);

module.exports = router;
