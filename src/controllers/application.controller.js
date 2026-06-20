const applicationService = require('../services/application.service');

const applyForGrant = async (req, res, next) => {
  try {
    const { grantId } = req.params;
    const application = await applicationService.applyForGrant(grantId, req.body, req.user.userId);
    return res.status(201).json(application);
  } catch (err) {
    if (err.message === 'Grant not found') return res.status(404).json({ error: err.message });
    if (err.message === 'Already applied for this grant') return res.status(400).json({ error: err.message });
    next(err);
  }
};

const getApplicationsForGrant = async (req, res, next) => {
  try {
    const { grantId } = req.params;
    const applications = await applicationService.getApplicationsForGrant(grantId, req.user.userId);
    return res.status(200).json(applications);
  } catch (err) {
    if (err.message === 'Grant not found') return res.status(404).json({ error: err.message });
    if (err.message.startsWith('Forbidden')) return res.status(403).json({ error: err.message });
    next(err);
  }
};

const getApplicationById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const application = await applicationService.getApplicationById(id, req.user.userId);
    return res.status(200).json(application);
  } catch (err) {
    if (err.message === 'Application not found') return res.status(404).json({ error: err.message });
    if (err.message.startsWith('Forbidden')) return res.status(403).json({ error: err.message });
    next(err);
  }
};

module.exports = {
  applyForGrant,
  getApplicationsForGrant,
  getApplicationById
};
