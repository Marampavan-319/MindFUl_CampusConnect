'use strict';

const env = require('./config/env');
const { getDb, initializeDatabase, closeDb } = require('./database/connection');
const { createApp } = require('./app');

function startServer() {
  const db = getDb();
  initializeDatabase(db);

  const app = createApp();
  const server = app.listen(env.port, () => {
    console.log(
      `[CampusConnect] Backend API listening on http://localhost:${env.port} (${env.nodeEnv})`
    );
    console.log(`[CampusConnect] Health check: http://localhost:${env.port}/api/health`);
    if (env.serveFrontend) {
      console.log(`[CampusConnect] Serving static frontend from: ${env.frontendDir}`);
    }
  });

  const shutdown = (signal) => {
    console.log(`\n[CampusConnect] Received ${signal}. Shutting down gracefully...`);
    server.close(() => {
      if (app.locals.sessionStore && app.locals.sessionStore.db) {
        app.locals.sessionStore.db.close(() => {
          closeDb();
          process.exit(0);
        });
      } else {
        closeDb();
        process.exit(0);
      }
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));

  return server;
}

if (require.main === module) {
  startServer();
}

module.exports = {
  startServer,
};
