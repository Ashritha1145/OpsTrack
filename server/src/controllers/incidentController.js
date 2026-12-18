const User = require('../models/User');
const { Incident, generateIncidentNumber } = require('../models/Incident');
const { ROLES, ALLOWED_STATUS_TRANSITIONS } = require('../utils/constants');
const { sendSuccess } = require('../utils/apiResponse');
const { AppError } = require('../middleware/errorHandler');

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function getIdString(ref) {
  if (!ref) return null;
  if (typeof ref === 'string') return ref;
  if (ref._id) return ref._id.toString();
  return ref.toString();
}

function canUserAccessIncident(incident, user) {
  if (user.role === ROLES.ADMIN) {
    return true;
  }
  const userId = user._id.toString();
  return (
    getIdString(incident.reportedBy) === userId ||
    getIdString(incident.assignedTo) === userId
  );
}

async function populateIncidentQuery(query) {
  return query
    .populate('reportedBy', 'name email role')
    .populate('assignedTo', 'name email role')
    .populate('activityLog.performedBy', 'name email role');
}

/**
 * GET /api/incidents
 */
async function listIncidents(req, res, next) {
  try {
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 50);
    const skip = (page - 1) * limit;

    const conditions = [];

    if (req.user.role !== ROLES.ADMIN) {
      conditions.push({
        $or: [{ reportedBy: req.user._id }, { assignedTo: req.user._id }],
      });
    }

    if (req.query.priority) {
      conditions.push({ priority: req.query.priority });
    }
    if (req.query.status) {
      conditions.push({ status: req.query.status });
    }
    if (req.query.category) {
      conditions.push({ category: req.query.category });
    }

    const search = (req.query.search || '').trim();
    if (search) {
      const safeRegex = new RegExp(escapeRegex(search), 'i');
      conditions.push({
        $or: [
          { incidentNumber: safeRegex },
          { title: safeRegex },
          { description: safeRegex },
          { category: safeRegex },
        ],
      });
    }

    const filter = conditions.length > 0 ? { $and: conditions } : {};
    const sortBy = req.query.sortBy || 'createdAt';
    const order = req.query.order === 'asc' ? 1 : -1;

    const [incidents, total] = await Promise.all([
      Incident.find(filter)
        .populate('reportedBy', 'name email role')
        .populate('assignedTo', 'name email role')
        .sort({ [sortBy]: order })
        .skip(skip)
        .limit(limit),
      Incident.countDocuments(filter),
    ]);

    return sendSuccess(res, {
      statusCode: 200,
      message: 'Incidents fetched successfully',
      data: {
        incidents,
        pagination: {
          total,
          page,
          limit,
          totalPages: Math.max(Math.ceil(total / limit), 1),
        },
      },
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * POST /api/incidents
 */
async function createIncident(req, res, next) {
  try {
    const { title, description, category } = req.body;
    const priority = req.body.priority || 'Medium';

    let createdIncident = null;
    const maxAttempts = 5;

    for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
      try {
        createdIncident = await Incident.create({
          incidentNumber: generateIncidentNumber(),
          title: title.trim(),
          description: description.trim(),
          category,
          priority,
          status: 'Open',
          reportedBy: req.user._id,
          assignedTo: null,
          activityLog: [
            {
              action: 'Incident Created',
              previousValue: null,
              newValue: `Status: Open | Priority: ${priority}`,
              performedBy: req.user._id,
            },
          ],
        });
        break;
      } catch (err) {
        const isDuplicateIncidentNumber =
          err.code === 11000 && err.keyPattern && err.keyPattern.incidentNumber;
        if (!isDuplicateIncidentNumber || attempt === maxAttempts) {
          throw err;
        }
      }
    }

    const populated = await populateIncidentQuery(
      Incident.findById(createdIncident._id)
    );

    return sendSuccess(res, {
      statusCode: 201,
      message: 'Incident created successfully',
      data: populated,
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * GET /api/incidents/:id
 */
async function getIncidentById(req, res, next) {
  try {
    const incident = await populateIncidentQuery(Incident.findById(req.params.id));
    if (!incident) {
      return next(new AppError('Incident not found', 404));
    }

    if (!canUserAccessIncident(incident, req.user)) {
      return next(new AppError('You do not have permission to view this incident', 403));
    }

    return sendSuccess(res, {
      statusCode: 200,
      message: 'Incident fetched successfully',
      data: incident,
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * PATCH /api/incidents/:id
 */
async function updateIncident(req, res, next) {
  try {
    const incident = await Incident.findById(req.params.id);
    if (!incident) {
      return next(new AppError('Incident not found', 404));
    }

    if (incident.status === 'Closed') {
      return next(new AppError('Closed incidents cannot be modified', 400));
    }

    const isAdmin = req.user.role === ROLES.ADMIN;
    const isReporter = getIdString(incident.reportedBy) === req.user._id.toString();

    if (!isAdmin) {
      if (!isReporter) {
        return next(new AppError('Only the reporter or an administrator can edit this incident', 403));
      }
      if (incident.status !== 'Open') {
        return next(new AppError('Standard users can only edit open incidents', 403));
      }
      const forbiddenKeys = Object.keys(req.body).filter(
        (key) => !['title', 'description', 'category'].includes(key)
      );
      if (forbiddenKeys.length > 0) {
        return next(
          new AppError(
            'Standard users can only update title, description, and category',
            403
          )
        );
      }
    }

    const editableFields = isAdmin
      ? ['title', 'description', 'category', 'priority']
      : ['title', 'description', 'category'];

    const changes = [];
    for (const field of editableFields) {
      if (req.body[field] === undefined) continue;
      const nextValue =
        typeof req.body[field] === 'string' ? req.body[field].trim() : req.body[field];
      if (nextValue !== incident[field]) {
        const label = field.charAt(0).toUpperCase() + field.slice(1);
        changes.push({
          action: `${label} Updated`,
          previousValue: field === 'description' ? 'Previous description' : String(incident[field]),
          newValue: field === 'description' ? 'Updated description' : String(nextValue),
          performedBy: req.user._id,
        });
        incident[field] = nextValue;
      }
    }

    if (changes.length === 0) {
      return next(new AppError('No valid field changes were provided', 400));
    }

    incident.activityLog.push(...changes);
    await incident.save();

    const populated = await populateIncidentQuery(Incident.findById(incident._id));

    return sendSuccess(res, {
      statusCode: 200,
      message: 'Incident updated successfully',
      data: populated,
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * PATCH /api/incidents/:id/assign
 * Admin only.
 */
async function assignIncident(req, res, next) {
  try {
    const incident = await Incident.findById(req.params.id).populate('assignedTo', 'name');
    if (!incident) {
      return next(new AppError('Incident not found', 404));
    }

    if (incident.status === 'Closed') {
      return next(new AppError('Closed incidents cannot be reassigned', 400));
    }

    const targetUser = await User.findById(req.body.assignedTo).select('name email role');
    if (!targetUser) {
      return next(new AppError('Assigned user not found', 404));
    }

    const previousAssigneeName = incident.assignedTo ? incident.assignedTo.name : 'Unassigned';
    const previousAssigneeId = getIdString(incident.assignedTo);

    if (previousAssigneeId !== targetUser._id.toString()) {
      incident.assignedTo = targetUser._id;
      incident.activityLog.push({
        action: 'Incident Assigned',
        previousValue: previousAssigneeName,
        newValue: targetUser.name,
        performedBy: req.user._id,
      });
      await incident.save();
    }

    const populated = await populateIncidentQuery(Incident.findById(incident._id));

    return sendSuccess(res, {
      statusCode: 200,
      message: 'Incident assigned successfully',
      data: populated,
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * PATCH /api/incidents/:id/status
 */
async function updateIncidentStatus(req, res, next) {
  try {
    const { status: nextStatus, resolutionNotes } = req.body;
    const incident = await Incident.findById(req.params.id);

    if (!incident) {
      return next(new AppError('Incident not found', 404));
    }

    if (incident.status === 'Closed') {
      return next(new AppError('Closed incidents cannot be modified', 400));
    }

    const allowedNext = ALLOWED_STATUS_TRANSITIONS[incident.status] || [];
    if (!allowedNext.includes(nextStatus)) {
      return next(
        new AppError(
          `Invalid status transition from ${incident.status} to ${nextStatus}`,
          400
        )
      );
    }

    const isAdmin = req.user.role === ROLES.ADMIN;
    const isAssignee =
      incident.assignedTo && getIdString(incident.assignedTo) === req.user._id.toString();

    if (nextStatus === 'Closed' && !isAdmin) {
      return next(new AppError('Only administrators can close resolved incidents', 403));
    }

    if (['In Progress', 'Resolved'].includes(nextStatus) && !isAdmin && !isAssignee) {
      return next(
        new AppError(
          'Only the assigned user or an administrator can update incident progress',
          403
        )
      );
    }

    const trimmedNotes =
      resolutionNotes !== undefined ? resolutionNotes.trim() : incident.resolutionNotes.trim();

    if (nextStatus === 'Resolved') {
      if (!trimmedNotes) {
        return next(
          new AppError('Resolution notes are mandatory before resolving an incident', 400)
        );
      }
      incident.resolutionNotes = trimmedNotes;
      incident.resolvedAt = new Date();
    } else if (resolutionNotes !== undefined && trimmedNotes) {
      incident.resolutionNotes = trimmedNotes;
    }

    const previousStatus = incident.status;
    incident.status = nextStatus;

    let action = 'Status Updated';
    if (nextStatus === 'Resolved') action = 'Incident Resolved';
    if (nextStatus === 'Closed') action = 'Incident Closed';

    incident.activityLog.push({
      action,
      previousValue: previousStatus,
      newValue: nextStatus,
      performedBy: req.user._id,
    });

    await incident.save();

    const populated = await populateIncidentQuery(Incident.findById(incident._id));

    return sendSuccess(res, {
      statusCode: 200,
      message: `Incident status updated to ${nextStatus}`,
      data: populated,
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * DELETE /api/incidents/:id
 * Admin only.
 */
async function deleteIncident(req, res, next) {
  try {
    const incident = await Incident.findByIdAndDelete(req.params.id);
    if (!incident) {
      return next(new AppError('Incident not found', 404));
    }

    return sendSuccess(res, {
      statusCode: 200,
      message: 'Incident deleted successfully',
      data: { id: incident._id, incidentNumber: incident.incidentNumber },
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  listIncidents,
  createIncident,
  getIncidentById,
  updateIncident,
  assignIncident,
  updateIncidentStatus,
  deleteIncident,
};
