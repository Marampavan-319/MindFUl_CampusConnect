'use strict';

const eventService = require('../services/event.service');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');

const listEvents = asyncHandler(async (req, res) => {
  const events = eventService.listEvents(req.user, req.query);
  return sendSuccess(res, {
    message: 'Campus events retrieved successfully.',
    data: { events },
    meta: { count: events.length },
  });
});

const getMyRegistrations = asyncHandler(async (req, res) => {
  const includeCancelled = req.query.includeCancelled === 'true';
  const registrations = eventService.getMyRegistrations(req.user, { includeCancelled });
  return sendSuccess(res, {
    message: 'Registered events retrieved successfully.',
    data: { registrations },
    meta: { count: registrations.length },
  });
});

const listParticipants = asyncHandler(async (req, res) => {
  const participants = eventService.listParticipants(req.query);
  return sendSuccess(res, {
    message: 'Event participants retrieved successfully.',
    data: { participants },
    meta: { count: participants.length },
  });
});

const getEventById = asyncHandler(async (req, res) => {
  const event = eventService.getEventById(req.user, req.params.id);
  return sendSuccess(res, {
    message: 'Event retrieved successfully.',
    data: { event },
  });
});

const createEvent = asyncHandler(async (req, res) => {
  const event = eventService.createEvent(req.user, req.body);
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Campus event created successfully.',
    data: { event },
  });
});

const updateEvent = asyncHandler(async (req, res) => {
  const event = eventService.updateEvent(req.user, req.params.id, req.body);
  return sendSuccess(res, {
    message: 'Campus event updated successfully.',
    data: { event },
  });
});

const deleteEvent = asyncHandler(async (req, res) => {
  eventService.deleteEvent(req.user, req.params.id);
  return sendSuccess(res, {
    message: 'Campus event deleted successfully.',
  });
});

const updateEventStatus = asyncHandler(async (req, res) => {
  const event = eventService.updateEventStatus(req.user, req.params.id, req.body?.status);
  return sendSuccess(res, {
    message: `Event status updated to ${event.status}.`,
    data: { event },
  });
});

const registerForEvent = asyncHandler(async (req, res) => {
  const result = eventService.registerForEvent(req.user, req.params.id);
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Successfully registered for event.',
    data: result,
  });
});

const cancelEventRegistration = asyncHandler(async (req, res) => {
  const result = eventService.cancelEventRegistration(req.user, req.params.id);
  return sendSuccess(res, {
    message: 'Event registration cancelled.',
    data: result,
  });
});

const toggleParticipantCheckIn = asyncHandler(async (req, res) => {
  const result = eventService.toggleParticipantCheckIn(
    req.user,
    req.params.id,
    req.params.userId,
    req.body?.checkedIn
  );
  return sendSuccess(res, {
    message: `Participant ${result.checkedIn ? 'checked in' : 'check-in reverted'}.`,
    data: result,
  });
});

module.exports = {
  listEvents,
  getMyRegistrations,
  listParticipants,
  getEventById,
  createEvent,
  updateEvent,
  deleteEvent,
  updateEventStatus,
  registerForEvent,
  cancelEventRegistration,
  toggleParticipantCheckIn,
};
