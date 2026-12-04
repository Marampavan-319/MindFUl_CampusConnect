'use strict';

const { getDb } = require('../database/connection');
const { sendSuccess, sendError } = require('../utils/response');

function getHealth(req, res) {
  try {
    const db = getDb();
    const dbCheck = db.prepare('SELECT 1 AS ok').get();
    const fkStatus = db.pragma('foreign_keys', { simple: true });

    return sendSuccess(res, {
      message: 'CampusConnect API is healthy',
      data: {
        status: 'ok',
        database: dbCheck && dbCheck.ok === 1 ? 'connected' : 'error',
        foreignKeys: fkStatus === 1 ? 'enabled' : 'disabled',
        timestamp: new Date().toISOString(),
      },
    });
  } catch {
    return sendError(res, {
      statusCode: 503,
      message: 'Database connection unavailable',
    });
  }
}

module.exports = {
  getHealth,
};
