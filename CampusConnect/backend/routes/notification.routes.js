'use strict';

const express = require('express');
const notificationController = require('../controllers/notification.controller');
const { requireAuth } = require('../middleware/auth.middleware');
const { requirePositiveIdParam } = require('../middleware/validate.middleware');

const router = express.Router();

router.use(requireAuth);

router.get('/', notificationController.listNotifications);
router.patch('/read-all', notificationController.markAllNotificationsRead);
router.patch('/:id/read', requirePositiveIdParam('id'), notificationController.markNotificationRead);

module.exports = router;
