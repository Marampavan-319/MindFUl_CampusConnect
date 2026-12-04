'use strict';

const fs = require('fs');
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const env = require('./config/env');
const { createSessionMiddleware } = require('./config/session');
const requestLogger = require('./middleware/logger.middleware');
const { notFoundHandler, errorHandler } = require('./middleware/error.middleware');
const apiRoutes = require('./routes');

function createApp(options = {}) {
  const app = express();

  if (env.isProd) {
    app.set('trust proxy', 1);
  }

  app.use(
    helmet(
      env.serveFrontend
        ? {
            contentSecurityPolicy: false,
          }
        : undefined
    )
  );

  if (env.frontendOrigins.length > 0) {
    app.use(
      cors({
        origin(origin, callback) {
          if (!origin || env.frontendOrigins.includes(origin)) {
            return callback(null, true);
          }
          return callback(null, false);
        },
        credentials: true,
        methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
        allowedHeaders: ['Content-Type', 'Authorization'],
      })
    );
  }

  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: false }));
  app.use(requestLogger);

  const sessionConfig = createSessionMiddleware(options.sessionStore || null);
  app.locals.sessionStore = sessionConfig.store;
  app.use(sessionConfig.middleware);

  app.use('/api', apiRoutes);

  if (env.serveFrontend && fs.existsSync(env.frontendDir)) {
    app.use(express.static(env.frontendDir));
  }

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

module.exports = {
  createApp,
};
