'use strict';

const express = require('express');
const lostFoundController = require('../controllers/lostFound.controller');
const { requireAuth } = require('../middleware/auth.middleware');
const { requirePositiveIdParam } = require('../middleware/validate.middleware');

const router = express.Router();

router.use(requireAuth);

router.get('/', lostFoundController.listLostFound);
router.post('/', lostFoundController.createLostFound);
router.patch('/:id/resolve', requirePositiveIdParam('id'), lostFoundController.resolveLostFound);

module.exports = router;
