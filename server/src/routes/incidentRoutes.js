const express = require('express');
const {
  listIncidents,
  createIncident,
  getIncidentById,
  updateIncident,
  assignIncident,
  updateIncidentStatus,
  deleteIncident,
} = require('../controllers/incidentController');
const {
  createIncidentValidator,
  updateIncidentValidator,
  assignIncidentValidator,
  updateStatusValidator,
  listIncidentsValidator,
} = require('../validators/incidentValidators');
const { validateRequest } = require('../middleware/validateRequest');
const { validateObjectId } = require('../middleware/validateObjectId');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');
const { ROLES } = require('../utils/constants');

const router = express.Router();

router.use(protect);

router
  .route('/')
  .get(listIncidentsValidator, validateRequest, listIncidents)
  .post(createIncidentValidator, validateRequest, createIncident);

router
  .route('/:id')
  .get(validateObjectId('id'), getIncidentById)
  .patch(validateObjectId('id'), updateIncidentValidator, validateRequest, updateIncident)
  .delete(validateObjectId('id'), authorizeRoles(ROLES.ADMIN), deleteIncident);

router.patch(
  '/:id/assign',
  validateObjectId('id'),
  authorizeRoles(ROLES.ADMIN),
  assignIncidentValidator,
  validateRequest,
  assignIncident
);

router.patch(
  '/:id/status',
  validateObjectId('id'),
  updateStatusValidator,
  validateRequest,
  updateIncidentStatus
);

module.exports = router;
