'use strict';

const ApiError = require('../utils/ApiError');
const { sendError } = require('../utils/response');
const env = require('../config/env');

function notFoundHandler(req, res, next) {
  next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`));
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  if (err instanceof ApiError) {
    return sendError(res, {
      statusCode: err.statusCode,
      message: err.message,
      details: err.details,
    });
  }

  if (err && err.type === 'entity.parse.failed') {
    return sendError(res, {
      statusCode: 400,
      message: 'Malformed JSON request body.',
    });
  }

  if (err && typeof err.code === 'string') {
    if (err.code === 'SQLITE_CONSTRAINT_UNIQUE') {
      return sendError(res, {
        statusCode: 409,
        message: 'A record with the same unique value already exists.',
      });
    }
    if (err.code === 'SQLITE_CONSTRAINT_FOREIGNKEY') {
      return sendError(res, {
        statusCode: 400,
        message: 'Referenced record does not exist.',
      });
    }
    if (err.code === 'SQLITE_CONSTRAINT_CHECK') {
      return sendError(res, {
        statusCode: 400,
        message: 'Provided data violates a database constraint.',
      });
    }
  }

  if (!env.isProd && env.nodeEnv !== 'test') {
    console.error('[UnhandledError]', err);
  }

  return sendError(res, {
    statusCode: 500,
    message: 'An unexpected internal server error occurred.',
  });
}

module.exports = {
  notFoundHandler,
  errorHandler,
};
