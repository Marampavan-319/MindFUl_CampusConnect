'use strict';

const fs = require('fs');
const path = require('path');
const Database = require('better-sqlite3');
const env = require('../config/env');

let dbInstance = null;

function ensureDir(filePath) {
  const dir = path.dirname(filePath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

function createConnection(dbPath = env.dbPath) {
  if (dbPath !== ':memory:') {
    ensureDir(dbPath);
  }
  const db = new Database(dbPath);
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');
  db.pragma('busy_timeout = 5000');
  return db;
}

function getDb() {
  if (!dbInstance) {
    dbInstance = createConnection(env.dbPath);
  }
  return dbInstance;
}

function setDb(customDb) {
  dbInstance = customDb;
}

function addColumnIfMissing(db, tableName, columnName, columnDefSql) {
  const tableExists = db
    .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name = ?")
    .get(tableName);
  if (!tableExists) return;
  const columns = db.prepare(`PRAGMA table_info("${tableName}")`).all().map((c) => c.name);
  if (!columns.includes(columnName)) {
    db.exec(`ALTER TABLE "${tableName}" ADD COLUMN ${columnDefSql};`);
  }
}

function initializeDatabase(db = getDb()) {
  // Safe non-destructive column migrations before running schema indexes
  addColumnIfMissing(
    db,
    'announcements',
    'status',
    "status TEXT NOT NULL DEFAULT 'Published' CHECK (status IN ('Draft', 'Published'))"
  );
  addColumnIfMissing(
    db,
    'events',
    'coordinator_id',
    'coordinator_id INTEGER REFERENCES users(id) ON DELETE SET NULL'
  );
  addColumnIfMissing(db, 'courses', 'academic_year', 'academic_year TEXT');

  const schemaPath = path.join(__dirname, 'schema.sql');
  const schemaSql = fs.readFileSync(schemaPath, 'utf8');
  db.exec(schemaSql);

  // Safe non-destructive migration: ensure Administrator accounts do not retain institutional_id or department
  const clearAdminFields = db.transaction(() => {
    db.prepare(
      `UPDATE users
       SET institutional_id = NULL, department = NULL, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
       WHERE role = 'Administrator' AND (institutional_id IS NOT NULL OR department IS NOT NULL)`
    ).run();
  });
  clearAdminFields();

  return db;
}

function closeDb() {
  if (dbInstance) {
    dbInstance.close();
    dbInstance = null;
  }
}

module.exports = {
  createConnection,
  getDb,
  setDb,
  initializeDatabase,
  closeDb,
};
