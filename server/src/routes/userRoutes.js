const express = require('express');
const { listUsers } = require('../controllers/userController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');
const { ROLES } = require('../utils/constants');

const router = express.Router();

router.get('/', protect, authorizeRoles(ROLES.ADMIN), listUsers);

module.exports = router;
