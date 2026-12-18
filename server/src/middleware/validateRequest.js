const { validationResult } = require('express-validator');
const { sendError } = require('../utils/apiResponse');

/**
 * Collects express-validator errors and returns a consistent 400 response.
 */
function validateRequest(req, res, next) {
  const result = validationResult(req);
  if (result.isEmpty()) {
    return next();
  }

  const errors = result.array({ onlyFirstError: true }).map((err) => ({
    field: err.path || err.param,
    message: err.msg,
  }));

  return sendError(res, {
    statusCode: 400,
    message: 'Invalid request data',
    errors,
  });
}

module.exports = { validateRequest };
