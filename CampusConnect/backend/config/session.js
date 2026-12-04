'use strict';

const fs = require('fs');
const path = require('path');
const session = require('express-session');
const SQLiteStoreFactory = require('connect-sqlite3');
const env = require('./env');

function createSessionStore() {
  const sessionDir = path.dirname(env.sessionDbPath);
  if (!fs.existsSync(sessionDir)) {
    fs.mkdirSync(sessionDir, { recursive: true });
  }
  const SQLiteStore = SQLiteStoreFactory(session);
  return new SQLiteStore({
    db: path.basename(env.sessionDbPath),
    dir: sessionDir,
    table: 'sessions',
    concurrentDb: true,
  });
}

function createSessionMiddleware(customStore = null) {
  if (!env.sessionSecret) {
    throw new Error('SESSION_SECRET environment variable must be set in production.');
  }

  const store = customStore || createSessionStore();

  return {
    store,
    middleware: session({
      name: env.sessionName,
      secret: env.sessionSecret,
      store,
      resave: false,
      saveUninitialized: false,
      rolling: false,
      cookie: {
        httpOnly: true,
        secure: env.cookieSecure,
        sameSite: env.cookieSameSite,
        maxAge: env.sessionMaxAgeMs,
      },
    }),
  };
}

module.exports = {
  createSessionStore,
  createSessionMiddleware,
};
