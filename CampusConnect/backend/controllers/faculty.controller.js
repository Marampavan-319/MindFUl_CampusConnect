'use strict';

const facultyService = require('../services/faculty.service');
const courseService = require('../services/course.service');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');

const listStudents = asyncHandler(async (req, res) => {
  const students = facultyService.listStudents(req.query);
  return sendSuccess(res, {
    message: 'Students retrieved successfully.',
    data: { students },
    meta: { count: students.length },
  });
});

const createStudent = asyncHandler(async (req, res) => {
  const student = await facultyService.createStudent(req.user, req.body);
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Student account created successfully.',
    data: { student },
  });
});

const getStudentById = asyncHandler(async (req, res) => {
  const student = facultyService.getStudentById(req.params.id);
  return sendSuccess(res, {
    message: 'Student profile retrieved successfully.',
    data: { student },
  });
});

const updateStudent = asyncHandler(async (req, res) => {
  const student = facultyService.updateStudent(req.params.id, req.body);
  return sendSuccess(res, {
    message: 'Student profile updated successfully.',
    data: { student },
  });
});

const deactivateStudent = asyncHandler(async (req, res) => {
  const student = facultyService.deactivateStudent(req.params.id);
  return sendSuccess(res, {
    message: 'Student account deactivated safely.',
    data: { student },
  });
});

const getStudentOverview = asyncHandler(async (req, res) => {
  const overview = facultyService.getStudentOverview(req.params.id);
  return sendSuccess(res, {
    message: 'Student monitoring overview retrieved successfully.',
    data: overview,
  });
});

const listCoordinators = asyncHandler(async (req, res) => {
  const coordinators = facultyService.listCoordinators(req.query);
  return sendSuccess(res, {
    message: 'Student coordinators retrieved successfully.',
    data: { coordinators },
    meta: { count: coordinators.length },
  });
});

const createCoordinator = asyncHandler(async (req, res) => {
  const coordinator = await facultyService.createCoordinator(req.user, req.body);
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Student Coordinator account created successfully.',
    data: { coordinator },
  });
});

const getCoordinatorById = asyncHandler(async (req, res) => {
  const coordinator = facultyService.getCoordinatorById(req.params.id);
  return sendSuccess(res, {
    message: 'Student Coordinator profile retrieved successfully.',
    data: { coordinator },
  });
});

const updateCoordinator = asyncHandler(async (req, res) => {
  const coordinator = facultyService.updateCoordinator(req.params.id, req.body);
  return sendSuccess(res, {
    message: 'Student Coordinator profile updated successfully.',
    data: { coordinator },
  });
});

const deactivateCoordinator = asyncHandler(async (req, res) => {
  const coordinator = facultyService.deactivateCoordinator(req.params.id);
  return sendSuccess(res, {
    message: 'Student Coordinator account deactivated safely.',
    data: { coordinator },
  });
});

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

const createCourse = asyncHandler(async (req, res) => {
  const course = courseService.createCourse(req.user, req.body);
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Course created successfully.',
    data: { course },
  });
});

const updateCourse = asyncHandler(async (req, res) => {
  const course = courseService.updateCourse(req.user, req.params.id, req.body);
  return sendSuccess(res, {
    message: 'Course updated successfully.',
    data: { course },
  });
});

const deleteCourse = asyncHandler(async (req, res) => {
  courseService.deleteCourse(req.user, req.params.id);
  return sendSuccess(res, {
    message: 'Course removed successfully.',
  });
});

const listCourseStudents = asyncHandler(async (req, res) => {
  const students = courseService.listCourseStudents(req.user, req.params.id);
  return sendSuccess(res, {
    message: 'Course students retrieved successfully.',
    data: { students },
    meta: { count: students.length },
  });
});

const assignStudentToCourse = asyncHandler(async (req, res) => {
  const input = req.body?.studentIds !== undefined ? req.body.studentIds : req.body?.studentId;
  const enrollments = courseService.assignStudentsToCourse(req.user, req.params.id, input);
  return sendSuccess(res, {
    statusCode: 201,
    message: `${enrollments.length} student${enrollments.length === 1 ? '' : 's'} assigned to course successfully.`,
    data: {
      enrollments,
      enrollment: enrollments[0] || null,
      assignedCount: enrollments.length,
    },
  });
});

const removeStudentFromCourse = asyncHandler(async (req, res) => {
  courseService.removeStudentFromCourse(req.user, req.params.id, req.params.studentId);
  return sendSuccess(res, {
    message: 'Student removed from course.',
  });
});

module.exports = {
  listStudents,
  createStudent,
  getStudentById,
  updateStudent,
  deactivateStudent,
  getStudentOverview,
  listCoordinators,
  createCoordinator,
  getCoordinatorById,
  updateCoordinator,
  deactivateCoordinator,
  listCourses,
  getCourseById,
  createCourse,
  updateCourse,
  deleteCourse,
  listCourseStudents,
  assignStudentToCourse,
  removeStudentFromCourse,
};
