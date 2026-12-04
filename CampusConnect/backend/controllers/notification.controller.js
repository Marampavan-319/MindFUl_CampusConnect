'use strict';

const notificationService = require('../services/notification.service');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');

const listNotifications = asyncHandler(async (req, res) => {
  const result = notificationService.listNotifications(req.user);
  return sendSuccess(res, {
    message: 'Notifications retrieved successfully.',
    data: result,
  });
});

const markNotificationRead = asyncHandler(async (req, res) => {
  const notification = notificationService.markNotificationRead(req.user, req.params.id);
  return sendSuccess(res, {
    message: 'Notification marked as read.',
    data: { notification },
  });
});

const markAllNotificationsRead = asyncHandler(async (req, res) => {
  const result = notificationService.markAllNotificationsRead(req.user);
  return sendSuccess(res, {
    message: 'All notifications marked as read.',
    data: result,
  });
});

module.exports = {
  listNotifications,
  markNotificationRead,
  markAllNotificationsRead,
};
