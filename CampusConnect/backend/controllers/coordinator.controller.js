'use strict';

const coordinatorService = require('../services/coordinator.service');
const notificationService = require('../services/notification.service');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');

const getDashboard = asyncHandler(async (req, res) => {
  const data = coordinatorService.getDashboard(req.user);
  return sendSuccess(res, {
    message: 'Coordinator dashboard overview retrieved.',
    data,
  });
});

const listEvents = asyncHandler(async (req, res) => {
  const events = coordinatorService.listAssignedEvents(req.user, req.query);
  return sendSuccess(res, {
    message: 'Assigned events retrieved successfully.',
    data: { events },
    meta: { count: events.length },
  });
});

const proposeEvent = asyncHandler(async (req, res) => {
  const event = coordinatorService.proposeEvent(req.user, req.body);
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Event proposal submitted for approval.',
    data: { event },
  });
});

const updateEvent = asyncHandler(async (req, res) => {
  const event = coordinatorService.updateAssignedEvent(req.user, req.params.id, req.body);
  return sendSuccess(res, {
    message: 'Assigned event updated successfully.',
    data: { event },
  });
});

const listAnnouncements = asyncHandler(async (req, res) => {
  const announcements = coordinatorService.listAnnouncements(req.user, req.query);
  return sendSuccess(res, {
    message: 'Announcements retrieved successfully.',
    data: { announcements },
    meta: { count: announcements.length },
  });
});

const createAnnouncementProposal = asyncHandler(async (req, res) => {
  const announcement = coordinatorService.createAnnouncementProposal(req.user, req.body);
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Announcement proposal submitted as Draft for approval.',
    data: { announcement },
  });
});

const updateAnnouncementProposal = asyncHandler(async (req, res) => {
  const announcement = coordinatorService.editAnnouncementProposal(req.user, req.params.id, req.body);
  return sendSuccess(res, {
    message: 'Announcement updated successfully.',
    data: { announcement },
  });
});

const listCompetitions = asyncHandler(async (req, res) => {
  const competitions = coordinatorService.listCompetitions(req.query);
  return sendSuccess(res, {
    message: 'Competitions retrieved successfully.',
    data: { competitions },
    meta: { count: competitions.length },
  });
});

const listCompetitionParticipants = asyncHandler(async (req, res) => {
  const result = coordinatorService.listCompetitionParticipants(req.params.id);
  return sendSuccess(res, {
    message: 'Competition participants retrieved successfully.',
    data: result,
  });
});

const listParticipants = asyncHandler(async (req, res) => {
  const participants = coordinatorService.listParticipants(req.user, req.query);
  return sendSuccess(res, {
    message: 'Participants retrieved successfully.',
    data: { participants },
    meta: { count: participants.length },
  });
});

const checkInParticipant = asyncHandler(async (req, res) => {
  const result = coordinatorService.checkInParticipant(
    req.user,
    req.params.registrationId,
    req.body
  );
  return sendSuccess(res, {
    message: result.checkedIn ? 'Participant checked in successfully.' : 'Participant check-in reverted.',
    data: result,
  });
});

const listNotifications = asyncHandler(async (req, res) => {
  const result = notificationService.listNotifications(req.user);
  return sendSuccess(res, {
    message: 'Coordinator notifications retrieved successfully.',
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

const getProfile = asyncHandler(async (req, res) => {
  const profile = coordinatorService.getProfile(req.user);
  return sendSuccess(res, {
    message: 'Coordinator profile retrieved successfully.',
    data: { user: profile },
  });
});

const updateProfile = asyncHandler(async (req, res) => {
  const profile = coordinatorService.updateProfile(req.user, req.body);
  return sendSuccess(res, {
    message: 'Coordinator profile updated successfully.',
    data: { user: profile },
  });
});

module.exports = {
  getDashboard,
  listEvents,
  proposeEvent,
  updateEvent,
  listAnnouncements,
  createAnnouncementProposal,
  updateAnnouncementProposal,
  listCompetitions,
  listCompetitionParticipants,
  listParticipants,
  checkInParticipant,
  listNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  getProfile,
  updateProfile,
};
