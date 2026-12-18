const { body, query } = require('express-validator');
const { CATEGORIES, PRIORITIES, STATUSES } = require('../utils/constants');

const createIncidentValidator = [
  body('title')
    .trim()
    .notEmpty()
    .withMessage('Title is required')
    .isLength({ min: 5, max: 160 })
    .withMessage('Title must be between 5 and 160 characters'),
  body('description')
    .trim()
    .notEmpty()
    .withMessage('Description is required')
    .isLength({ min: 10, max: 3000 })
    .withMessage('Description must be between 10 and 3000 characters'),
  body('category')
    .trim()
    .notEmpty()
    .withMessage('Category is required')
    .isIn(CATEGORIES)
    .withMessage(`Category must be one of: ${CATEGORIES.join(', ')}`),
  body('priority')
    .optional()
    .trim()
    .isIn(PRIORITIES)
    .withMessage(`Priority must be one of: ${PRIORITIES.join(', ')}`),
];

const updateIncidentValidator = [
  body('title')
    .optional()
    .trim()
    .isLength({ min: 5, max: 160 })
    .withMessage('Title must be between 5 and 160 characters'),
  body('description')
    .optional()
    .trim()
    .isLength({ min: 10, max: 3000 })
    .withMessage('Description must be between 10 and 3000 characters'),
  body('category')
    .optional()
    .trim()
    .isIn(CATEGORIES)
    .withMessage(`Category must be one of: ${CATEGORIES.join(', ')}`),
  body('priority')
    .optional()
    .trim()
    .isIn(PRIORITIES)
    .withMessage(`Priority must be one of: ${PRIORITIES.join(', ')}`),
];

const assignIncidentValidator = [
  body('assignedTo')
    .notEmpty()
    .withMessage('Assigned user ID is required')
    .isMongoId()
    .withMessage('Assigned user ID must be a valid user identifier'),
];

const updateStatusValidator = [
  body('status')
    .trim()
    .notEmpty()
    .withMessage('Target status is required')
    .isIn(STATUSES)
    .withMessage(`Status must be one of: ${STATUSES.join(', ')}`),
  body('resolutionNotes')
    .optional()
    .isString()
    .withMessage('Resolution notes must be text')
    .trim()
    .isLength({ max: 2000 })
    .withMessage('Resolution notes cannot exceed 2000 characters'),
];

const listIncidentsValidator = [
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Page must be a positive integer'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 50 })
    .withMessage('Limit must be between 1 and 50'),
  query('priority')
    .optional({ values: 'falsy' })
    .isIn(PRIORITIES)
    .withMessage('Invalid priority filter'),
  query('status')
    .optional({ values: 'falsy' })
    .isIn(STATUSES)
    .withMessage('Invalid status filter'),
  query('category')
    .optional({ values: 'falsy' })
    .isIn(CATEGORIES)
    .withMessage('Invalid category filter'),
  query('sortBy')
    .optional({ values: 'falsy' })
    .isIn(['createdAt', 'updatedAt', 'priority', 'status'])
    .withMessage('Invalid sort field'),
  query('order')
    .optional({ values: 'falsy' })
    .isIn(['asc', 'desc'])
    .withMessage('Sort order must be asc or desc'),
];

module.exports = {
  createIncidentValidator,
  updateIncidentValidator,
  assignIncidentValidator,
  updateStatusValidator,
  listIncidentsValidator,
};
