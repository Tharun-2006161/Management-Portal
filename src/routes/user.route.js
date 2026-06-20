const express = require('express');
const userController = require('../controllers/user.controller');
const { validateRoleAssignment } = require('../validations/grant.validation');
const { authenticate, authorize } = require('../middlewares/auth.middleware');

const router = express.Router();

router.post('/:userId/roles', authenticate(), authorize('ADMIN'), validateRoleAssignment, userController.assignRole);

module.exports = router;
