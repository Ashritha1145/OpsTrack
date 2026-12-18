const User = require('../models/User');
const { sendSuccess } = require('../utils/apiResponse');

/**
 * GET /api/users
 * Admin-only read-only list of registered users (excluding password hashes).
 */
async function listUsers(_req, res, next) {
  try {
    const users = await User.find({})
      .select('name email role createdAt updatedAt')
      .sort({ createdAt: -1 });

    return sendSuccess(res, {
      statusCode: 200,
      message: 'Users fetched successfully',
      data: users,
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = { listUsers };
