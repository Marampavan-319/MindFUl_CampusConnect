'use strict';

const express = require('express');
const userController = require('../controllers/user.controller');
const { requireAuth } = require('../middleware/auth.middleware');
const { requireRoles } = require('../middleware/role.middleware');
const { requirePositiveIdParam } = require('../middleware/validate.middleware');
const { ROLES } = require('../utils/validators');

const router = express.Router();

router.use(requireAuth);

router.post('/', requireRoles(ROLES.ADMIN, ROLES.FACULTY), userController.createUser);
router.get('/', requireRoles(ROLES.ADMIN, ROLES.FACULTY), userController.listUsers);
router.get('/:id', requirePositiveIdParam('id'), userController.getUserById);
router.patch(
  '/:id/status',
  requireRoles(ROLES.ADMIN),
  requirePositiveIdParam('id'),
  userController.updateUserStatus
);
router.patch(
  '/:id',
  requireRoles(ROLES.ADMIN),
  requirePositiveIdParam('id'),
  userController.updateUserProfile
);

module.exports = router;
