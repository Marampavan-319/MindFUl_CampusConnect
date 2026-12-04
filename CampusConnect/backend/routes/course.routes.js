'use strict';

const express = require('express');
const courseController = require('../controllers/course.controller');
const { requireAuth } = require('../middleware/auth.middleware');
const { requirePositiveIdParam } = require('../middleware/validate.middleware');

const router = express.Router();

router.use(requireAuth);

router.get('/', courseController.listCourses);
router.get('/:id', requirePositiveIdParam('id'), courseController.getCourseById);

module.exports = router;
