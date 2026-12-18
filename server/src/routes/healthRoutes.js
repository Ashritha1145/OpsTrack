const express = require('express');
const mongoose = require('mongoose');
const { sendSuccess } = require('../utils/apiResponse');

const router = express.Router();

const DB_STATES = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
};

router.get('/', (req, res) => {
  const readyState = mongoose.connection.readyState;
  return sendSuccess(res, {
    statusCode: 200,
    message: 'OpsTrack API is healthy',
    data: {
      status: 'ok',
      environment: process.env.NODE_ENV || 'development',
      database: DB_STATES[readyState] || 'unknown',
      uptimeSeconds: Math.floor(process.uptime()),
      timestamp: new Date().toISOString(),
    },
  });
});

module.exports = router;
