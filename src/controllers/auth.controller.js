const authService = require('../services/auth.service');

const register = async (req, res, next) => {
  try {
    const user = await authService.register(req.body);
    return res.status(201).json(user);
  } catch (err) {
    if (err.message === 'Email already in use') {
      return res.status(400).json({ error: err.message });
    }
    next(err);
  }
};

const login = async (req, res, next) => {
  try {
    const token = await authService.login(req.body);
    return res.status(200).json(token);
  } catch (err) {
    if (err.message === 'Invalid email or password') {
      return res.status(401).json({ error: err.message });
    }
    next(err);
  }
};

const googleCallback = async (req, res, next) => {
  try {
    const token = authService.generateTokenForGoogleUser(req.user);
    // Ideally redirect or return token
    return res.status(200).json(token);
  } catch (err) {
    next(err);
  }
};

module.exports = {
  register,
  login,
  googleCallback
};
