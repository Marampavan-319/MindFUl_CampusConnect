'use strict';

const express = require('express');
const calendarController = require('../controllers/calendar.controller');
const { requireAuth } = require('../middleware/auth.middleware');

const router = express.Router();

router.use(requireAuth);
router.get('/', calendarController.getCalendar);

module.exports = router;
