'use strict';

const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.resolve(__dirname, '../.env') });

const NODE_ENV = process.env.NODE_ENV || 'development';
const isProd = NODE_ENV === 'production';

const parseOrigins = (raw) => {
  if (!raw) return [];
  return raw
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
};

module.exports = {
  nodeEnv: NODE_ENV,
  isProd,
  port: Number(process.env.PORT) || 5000,
  dbPath: path.resolve(__dirname, '..', process.env.DB_PATH || './data/campusconnect.sqlite'),
  sessionDbPath: path.resolve(__dirname, '..', process.env.SESSION_DB_PATH || './data/sessions.sqlite'),
  sessionSecret: process.env.SESSION_SECRET || (isProd ? '' : 'dev_only_campusconnect_change_me_in_env'),
  sessionName: process.env.SESSION_NAME || 'campusconnect.sid',
  sessionMaxAgeMs: Number(process.env.SESSION_MAX_AGE_MS) || 24 * 60 * 60 * 1000,
  cookieSecure: process.env.COOKIE_SECURE ? process.env.COOKIE_SECURE === 'true' : isProd,
  cookieSameSite: process.env.COOKIE_SAME_SITE || 'lax',
  passwordResetExpiryMinutes: Number(process.env.PASSWORD_RESET_EXPIRY_MINUTES) || 30,
  bcryptSaltRounds: Number(process.env.BCRYPT_SALT_ROUNDS) || 12,
  frontendOrigins: parseOrigins(process.env.FRONTEND_ORIGIN || 'http://127.0.0.1:5500,http://localhost:5500'),
  serveFrontend: process.env.SERVE_FRONTEND === 'true',
  frontendDir: path.resolve(__dirname, '..', process.env.FRONTEND_DIR || '../frontend'),
};
