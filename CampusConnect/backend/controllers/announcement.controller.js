'use strict';

const announcementService = require('../services/announcement.service');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');

const listAnnouncements = asyncHandler(async (req, res) => {
  const announcements = announcementService.listAnnouncements(req.user, req.query);
  return sendSuccess(res, {
    message: 'Announcements retrieved successfully.',
    data: { announcements },
    meta: { count: announcements.length },
  });
});

const getAnnouncementById = asyncHandler(async (req, res) => {
  const announcement = announcementService.getAnnouncementById(req.user, req.params.id);
  return sendSuccess(res, {
    message: 'Announcement retrieved successfully.',
    data: { announcement },
  });
});

const createAnnouncement = asyncHandler(async (req, res) => {
  const announcement = announcementService.createAnnouncement(req.user, req.body);
  return sendSuccess(res, {
    statusCode: 201,
    message:
      announcement.status === 'Published'
        ? 'Announcement published successfully.'
        : 'Announcement draft saved successfully.',
    data: { announcement },
  });
});

const updateAnnouncement = asyncHandler(async (req, res) => {
  const announcement = announcementService.updateAnnouncement(req.user, req.params.id, req.body);
  return sendSuccess(res, {
    message: 'Announcement updated successfully.',
    data: { announcement },
  });
});

const deleteAnnouncement = asyncHandler(async (req, res) => {
  announcementService.deleteAnnouncement(req.user, req.params.id);
  return sendSuccess(res, {
    message: 'Announcement deleted successfully.',
  });
});

module.exports = {
  listAnnouncements,
  getAnnouncementById,
  createAnnouncement,
  updateAnnouncement,
  deleteAnnouncement,
};
