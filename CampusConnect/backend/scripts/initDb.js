'use strict';

const { getDb, initializeDatabase, closeDb } = require('../database/connection');
const env = require('../config/env');

function run() {
  try {
    const db = getDb();
    initializeDatabase(db);
    const fkStatus = db.pragma('foreign_keys', { simple: true });
    const tables = db
      .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name")
      .all()
      .map((row) => row.name);

    console.log(`[db:init] SQLite database initialized at: ${env.dbPath}`);
    console.log(`[db:init] Foreign key enforcement: ${fkStatus === 1 ? 'ON' : 'OFF'}`);
    console.log(`[db:init] Tables ready (${tables.length}): ${tables.join(', ')}`);
  } finally {
    closeDb();
  }
}

run();
