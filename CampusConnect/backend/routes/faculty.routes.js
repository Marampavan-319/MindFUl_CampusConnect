'use strict';

const express = require('express');
const facultyController = require('../controllers/faculty.controller');
const { requireAuth } = require('../middleware/auth.middleware');
const { requireRoles } = require('../middleware/role.middleware');
const { requirePositiveIdParam } = require('../middleware/validate.middleware');
const { ROLES } = require('../utils/validators');

const router = express.Router();

router.use(requireAuth);
router.use(requireRoles(ROLES.FACULTY, ROLES.ADMIN));

// Student Management & Monitoring
router.get('/students', facultyController.listStudents);
router.post('/students', facultyController.createStudent);
router.get('/students/:id', requirePositiveIdParam('id'), facultyController.getStudentById);
router.get('/students/:id/overview', requirePositiveIdParam('id'), facultyController.getStudentOverview);
router.patch('/students/:id', requirePositiveIdParam('id'), facultyController.updateStudent);
router.delete('/students/:id', requirePositiveIdParam('id'), facultyController.deactivateStudent);

// Student Coordinator Management
router.get('/coordinators', facultyController.listCoordinators);
router.post('/coordinators', facultyController.createCoordinator);
router.get('/coordinators/:id', requirePositiveIdParam('id'), facultyController.getCoordinatorById);
router.patch('/coordinators/:id', requirePositiveIdParam('id'), facultyController.updateCoordinator);
router.delete('/coordinators/:id', requirePositiveIdParam('id'), facultyController.deactivateCoordinator);

// Course Management & Enrollments
router.get('/courses', facultyController.listCourses);
router.post('/courses', facultyController.createCourse);
router.get('/courses/:id', requirePositiveIdParam('id'), facultyController.getCourseById);
router.patch('/courses/:id', requirePositiveIdParam('id'), facultyController.updateCourse);
router.delete('/courses/:id', requirePositiveIdParam('id'), facultyController.deleteCourse);
router.get('/courses/:id/students', requirePositiveIdParam('id'), facultyController.listCourseStudents);
router.post('/courses/:id/students', requirePositiveIdParam('id'), facultyController.assignStudentToCourse);
router.delete(
  '/courses/:id/students/:studentId',
  requirePositiveIdParam('id'),
  requirePositiveIdParam('studentId'),
  facultyController.removeStudentFromCourse
);

module.exports = router;
