'use strict';

const express = require('express');
const healthRoutes = require('./health.routes');
const authRoutes = require('./auth.routes');
const userRoutes = require('./user.routes');
const announcementRoutes = require('./announcement.routes');
const eventRoutes = require('./event.routes');
const clubRoutes = require('./club.routes');
const competitionRoutes = require('./competition.routes');
const lostFoundRoutes = require('./lostFound.routes');
const feedbackRoutes = require('./feedback.routes');
const notificationRoutes = require('./notification.routes');
const calendarRoutes = require('./calendar.routes');
const facultyRoutes = require('./faculty.routes');
const studentRoutes = require('./student.routes');
const courseRoutes = require('./course.routes');
const adminRoutes = require('./admin.routes');
const mentoringRoutes = require('./mentoring.routes');
const coordinatorRoutes = require('./coordinator.routes');

const router = express.Router();

router.use('/health', healthRoutes);
router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.use('/admin', adminRoutes);
router.use('/faculty', facultyRoutes);
router.use('/coordinator', coordinatorRoutes);
router.use('/students', studentRoutes);
router.use('/courses', courseRoutes);
router.use('/mentoring', mentoringRoutes);
router.use('/announcements', announcementRoutes);
router.use('/events', eventRoutes);
router.use('/clubs', clubRoutes);
router.use('/competitions', competitionRoutes);
router.use('/lost-found', lostFoundRoutes);
router.use('/feedback', feedbackRoutes);
router.use('/notifications', notificationRoutes);
router.use('/calendar', calendarRoutes);

module.exports = router;
