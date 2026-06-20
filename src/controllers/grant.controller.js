const grantService = require('../services/grant.service');

const createGrant = async (req, res, next) => {
  try {
    const grant = await grantService.createGrant(req.body, req.user.userId);
    return res.status(201).json(grant);
  } catch (err) {
    next(err);
  }
};

const getGrants = async (req, res, next) => {
  try {
    const grants = await grantService.getGrants();
    return res.status(200).json(grants);
  } catch (err) {
    next(err);
  }
};

const getGrantById = async (req, res, next) => {
  try {
    const grant = await grantService.getGrantById(req.params.id);
    return res.status(200).json(grant);
  } catch (err) {
    if (err.message === 'Grant not found') {
      return res.status(404).json({ error: err.message });
    }
    next(err);
  }
};

const updateGrant = async (req, res, next) => {
  try {
    const grant = await grantService.updateGrant(req.params.id, req.body, req.user.userId, req.user.roles);
    return res.status(200).json(grant);
  } catch (err) {
    if (err.message === 'Grant not found') return res.status(404).json({ error: err.message });
    if (err.message.startsWith('Forbidden')) return res.status(403).json({ error: err.message });
    next(err);
  }
};

const deleteGrant = async (req, res, next) => {
  try {
    const result = await grantService.deleteGrant(req.params.id, req.user.userId, req.user.roles);
    return res.status(200).json(result);
  } catch (err) {
    if (err.message === 'Grant not found') return res.status(404).json({ error: err.message });
    if (err.message.startsWith('Forbidden')) return res.status(403).json({ error: err.message });
    next(err);
  }
};

module.exports = {
  createGrant,
  getGrants,
  getGrantById,
  updateGrant,
  deleteGrant
};
