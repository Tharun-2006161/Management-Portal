const passport = require('passport');
const GoogleStrategy = require('passport-google-oauth20').Strategy;
const authService = require('../services/auth.service');

passport.use(new GoogleStrategy({
    clientID: process.env.OAUTH_CLIENT_ID || 'dummy',
    clientSecret: process.env.OAUTH_CLIENT_SECRET || 'dummy',
    callbackURL: process.env.OAUTH_CALLBACK_URL || '/api/auth/google/callback'
  },
  async function(accessToken, refreshToken, profile, cb) {
    try {
      const user = await authService.handleGoogleLogin(profile);
      return cb(null, user);
    } catch (err) {
      return cb(err, null);
    }
  }
));

module.exports = passport;
