'use strict';

const calendarService = require('../services/calendar.service');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');

const getCalendar = asyncHandler(async (req, res) => {
  const items = calendarService.getCalendarItems();
  return sendSuccess(res, {
    message: 'Calendar items retrieved successfully.',
    data: { items },
    meta: { count: items.length },
  });
});

module.exports = {
  getCalendar,
};
