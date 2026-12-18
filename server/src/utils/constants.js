const ROLES = Object.freeze({
  USER: 'user',
  ADMIN: 'admin',
});

const CATEGORIES = Object.freeze([
  'Network',
  'Hardware',
  'Software',
  'Security',
  'Cloud Infrastructure',
  'Database',
  'Other',
]);

const PRIORITIES = Object.freeze(['Critical', 'High', 'Medium', 'Low']);

const STATUSES = Object.freeze(['Open', 'In Progress', 'Resolved', 'Closed']);

const ALLOWED_STATUS_TRANSITIONS = Object.freeze({
  Open: ['In Progress'],
  'In Progress': ['Resolved'],
  Resolved: ['Closed'],
  Closed: [],
});

module.exports = {
  ROLES,
  CATEGORIES,
  PRIORITIES,
  STATUSES,
  ALLOWED_STATUS_TRANSITIONS,
};
