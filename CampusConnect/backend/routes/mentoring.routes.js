'use strict';

const express = require('express');
const mentoringController = require('../controllers/mentoring.controller');
const { requireAuth } = require('../middleware/auth.middleware');
const { requireRoles } = require('../middleware/role.middleware');
const { requirePositiveIdParam } = require('../middleware/validate.middleware');
const { ROLES } = require('../utils/validators');

const router = express.Router();

router.use(requireAuth);

router.get('/', mentoringController.listSessions);
router.get('/my-registrations', requireRoles(ROLES.STUDENT), mentoringController.getMyRegistrations);
router.post('/', requireRoles(ROLES.FACULTY, ROLES.ADMIN), mentoringController.createSession);

router.get('/:id', requirePositiveIdParam('id'), mentoringController.getSessionById);
router.patch(
  '/:id',
  requireRoles(ROLES.FACULTY, ROLES.ADMIN),
  requirePositiveIdParam('id'),
  mentoringController.updateSession
);
router.delete(
  '/:id',
  requireRoles(ROLES.FACULTY, ROLES.ADMIN),
  requirePositiveIdParam('id'),
  mentoringController.deleteSession
);

router.post(
  '/:id/register',
  requireRoles(ROLES.STUDENT),
  requirePositiveIdParam('id'),
  mentoringController.registerForSession
);
router.delete(
  '/:id/register',
  requireRoles(ROLES.STUDENT),
  requirePositiveIdParam('id'),
  mentoringController.cancelRegistration
);

module.exports = router;
