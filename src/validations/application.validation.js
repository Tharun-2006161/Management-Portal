const Joi = require('joi');
const { validateRequest } = require('./auth.validation');

const applySchema = Joi.object({
  proposal: Joi.string().required(),
});

module.exports = {
  applySchema,
  validateApplication: validateRequest(applySchema),
};
