const Joi = require('joi');
const { validateRequest } = require('./auth.validation');

const createGrantSchema = Joi.object({
  title: Joi.string().required(),
  description: Joi.string().required(),
  amount: Joi.number().positive().required(),
});

const updateGrantSchema = Joi.object({
  title: Joi.string(),
  description: Joi.string(),
  amount: Joi.number().positive(),
}).min(1);

const roleAssignmentSchema = Joi.object({
  roleName: Joi.string().valid('ADMIN', 'GRANTOR', 'GRANTEE').required(),
});

module.exports = {
  createGrantSchema,
  updateGrantSchema,
  roleAssignmentSchema,
  validateGrant: validateRequest(createGrantSchema),
  validateGrantUpdate: validateRequest(updateGrantSchema),
  validateRoleAssignment: validateRequest(roleAssignmentSchema),
};
