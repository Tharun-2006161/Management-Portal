const express = require('express');
const applicationController = require('../controllers/application.controller');
const { authenticate } = require('../middlewares/auth.middleware');

const router = express.Router();

router.get('/:id', authenticate(), applicationController.getApplicationById);

module.exports = router;
