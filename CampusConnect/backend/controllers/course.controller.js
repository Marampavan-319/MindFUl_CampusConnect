'use strict';

const courseService = require('../services/course.service');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');

const listCourses = asyncHandler(async (req, res) => {
  const courses = courseService.listCourses(req.user, req.query);
  return sendSuccess(res, {
    message: 'Courses retrieved successfully.',
    data: { courses },
    meta: { count: courses.length },
  });
});

const getCourseById = asyncHandler(async (req, res) => {
  const course = courseService.getCourseById(req.user, req.params.id);
  return sendSuccess(res, {
    message: 'Course retrieved successfully.',
    data: { course },
  });
});

module.exports = {
  listCourses,
  getCourseById,
};
