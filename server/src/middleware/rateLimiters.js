const rateLimit = require('express-rate-limit');
const { sendError } = require('../utils/apiResponse');

const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: process.env.NODE_ENV === 'test' ? 1000 : 25,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (_req, res) =>
    sendError(res, {
      statusCode: 429,
      message: 'Too many authentication attempts. Please try again later.',
    }),
});

module.exports = { authRateLimiter };
