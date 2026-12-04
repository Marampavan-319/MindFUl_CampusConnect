'use strict';

const express = require('express');
const studentController = require('../controllers/student.controller');
const { requireAuth } = require('../middleware/auth.middleware');
const { requireRoles } = require('../middleware/role.middleware');
const { ROLES } = require('../utils/validators');

const router = express.Router();

router.use(requireAuth);
router.use(requireRoles(ROLES.STUDENT));

router.get('/me', studentController.getMyProfile);
router.patch('/me', studentController.updateMyProfile);

module.exports = router;
