'use strict';

const env = require('../config/env');

function requestLogger(req, res, next) {
  if (env.nodeEnv === 'test') {
    return next();
  }

  const start = Date.now();
  res.on('finish', () => {
    const durationMs = Date.now() - start;
    const timestamp = new Date().toISOString();
    console.log(`[${timestamp}] ${req.method} ${req.originalUrl} ${res.statusCode} - ${durationMs}ms`);
  });

  return next();
}

module.exports = requestLogger;
