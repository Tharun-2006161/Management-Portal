const userService = require('../services/user.service');

const assignRole = async (req, res, next) => {
  try {
    const { userId } = req.params;
    const { roleName } = req.body;
    const user = await userService.assignRole(userId, roleName);
    return res.status(200).json(user);
  } catch (err) {
    if (err.message === 'Role not found' || err.message === 'User not found') {
      return res.status(404).json({ error: err.message });
    }
    next(err);
  }
};

module.exports = {
  assignRole
};
