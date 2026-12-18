const { Incident } = require('../models/Incident');
const { ROLES, PRIORITIES, STATUSES, CATEGORIES } = require('../utils/constants');
const { sendSuccess } = require('../utils/apiResponse');

function mapCountBuckets(keys, rows) {
  const counts = Object.fromEntries(keys.map((key) => [key, 0]));
  for (const row of rows) {
    if (Object.prototype.hasOwnProperty.call(counts, row._id)) {
      counts[row._id] = row.count;
    }
  }
  return counts;
}

/**
 * GET /api/dashboard/stats
 * Returns global stats for admins and scoped (reported/assigned) stats for standard users.
 */
async function getDashboardStats(req, res, next) {
  try {
    const matchStage =
      req.user.role === ROLES.ADMIN
        ? {}
        : { $or: [{ reportedBy: req.user._id }, { assignedTo: req.user._id }] };

    const [aggResult, recentIncidents] = await Promise.all([
      Incident.aggregate([
        { $match: matchStage },
        {
          $facet: {
            total: [{ $count: 'count' }],
            byStatus: [{ $group: { _id: '$status', count: { $sum: 1 } } }],
            byPriority: [{ $group: { _id: '$priority', count: { $sum: 1 } } }],
            byCategory: [{ $group: { _id: '$category', count: { $sum: 1 } } }],
          },
        },
      ]),
      Incident.find(matchStage)
        .populate('reportedBy', 'name email role')
        .populate('assignedTo', 'name email role')
        .sort({ createdAt: -1 })
        .limit(5),
    ]);

    const facet = aggResult[0] || {};
    const total = facet.total && facet.total[0] ? facet.total[0].count : 0;
    const byStatus = mapCountBuckets(STATUSES, facet.byStatus || []);
    const byPriority = mapCountBuckets(PRIORITIES, facet.byPriority || []);
    const byCategory = mapCountBuckets(CATEGORIES, facet.byCategory || []);

    return sendSuccess(res, {
      statusCode: 200,
      message: 'Dashboard statistics fetched successfully',
      data: {
        scope: req.user.role === ROLES.ADMIN ? 'global' : 'personal',
        total,
        open: byStatus.Open,
        inProgress: byStatus['In Progress'],
        resolved: byStatus.Resolved,
        closed: byStatus.Closed,
        critical: byPriority.Critical,
        byStatus,
        byPriority,
        byCategory,
        recentIncidents,
      },
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = { getDashboardStats };
