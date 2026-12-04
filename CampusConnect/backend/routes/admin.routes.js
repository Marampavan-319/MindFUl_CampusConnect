'use strict';

const express = require('express');
const adminController = require('../controllers/admin.controller');
const { requireAuth } = require('../middleware/auth.middleware');
const { requireRoles } = require('../middleware/role.middleware');
const { requirePositiveIdParam } = require('../middleware/validate.middleware');
const { ROLES } = require('../utils/validators');

const router = express.Router();

router.use(requireAuth);
router.use(requireRoles(ROLES.ADMIN));

router.get('/stats', adminController.getStats);

router.post('/faculty', adminController.createFaculty);
router.post('/students', adminController.createStudent);
router.post('/coordinators', adminController.createCoordinator);

router.get('/users', adminController.listUsers);
router.get('/users/:id', requirePositiveIdParam('id'), adminController.getUserById);
router.patch('/users/:id', requirePositiveIdParam('id'), adminController.updateUser);
router.patch('/users/:id/status', requirePositiveIdParam('id'), adminController.updateUserStatus);

module.exports = router;
