const express = require('express');
const grantController = require('../controllers/grant.controller');
const applicationController = require('../controllers/application.controller');
const { validateGrant, validateGrantUpdate } = require('../validations/grant.validation');
const { validateApplication } = require('../validations/application.validation');
const { authenticate, authorize } = require('../middlewares/auth.middleware');

const router = express.Router();

router.post('/', authenticate(), authorize('GRANTOR'), validateGrant, grantController.createGrant);
router.get('/', authenticate(), authorize('ADMIN', 'GRANTOR', 'GRANTEE'), grantController.getGrants);
router.get('/:id', authenticate(), authorize('ADMIN', 'GRANTOR', 'GRANTEE'), grantController.getGrantById);
router.put('/:id', authenticate(), authorize('GRANTOR'), validateGrantUpdate, grantController.updateGrant);
router.delete('/:id', authenticate(), authorize('GRANTOR', 'ADMIN'), grantController.deleteGrant);

router.post('/:grantId/apply', authenticate(), authorize('GRANTEE'), validateApplication, applicationController.applyForGrant);
router.get('/:grantId/applications', authenticate(), authorize('GRANTOR'), applicationController.getApplicationsForGrant);

module.exports = router;
