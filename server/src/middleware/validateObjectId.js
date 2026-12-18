const mongoose = require('mongoose');
const { AppError } = require('./errorHandler');

/**
 * Validates that a route parameter is a valid MongoDB ObjectId.
 */
function validateObjectId(paramName = 'id') {
  return (req, _res, next) => {
    const value = req.params[paramName];
    if (!mongoose.Types.ObjectId.isValid(value)) {
      return next(new AppError(`Invalid ${paramName} identifier`, 400));
    }
    return next();
  };
}

module.exports = { validateObjectId };
