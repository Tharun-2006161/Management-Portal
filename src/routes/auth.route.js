const express = require('express');
const authController = require('../controllers/auth.controller');
const { registerSchema, loginSchema, validateRequest } = require('../validations/auth.validation');
const passport = require('passport');

const router = express.Router();

router.post('/register', validateRequest(registerSchema), authController.register);
router.post('/login', validateRequest(loginSchema), authController.login);

router.get('/google', passport.authenticate('google', { scope: ['profile', 'email'], session: false }));

router.get('/google/callback', passport.authenticate('google', { session: false, failureRedirect: '/login' }), authController.googleCallback);

module.exports = router;
