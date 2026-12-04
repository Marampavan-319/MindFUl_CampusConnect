'use strict';

const { getDb } = require('../database/connection');
const ApiError = require('../utils/ApiError');
const { ROLES, LOST_FOUND_TYPES, LOST_FOUND_STATUSES, isNonEmptyString } = require('../utils/validators');
const { formatDisplayDate } = require('../utils/dateFormat');

function mapLostFound(row) {
  return {
    id: row.id,
    type: row.type,
    item: row.item_name,
    location: row.location,
    contact: row.contact_info,
    description: row.description,
    status: row.status,
    reportedBy: row.reported_by,
    reporterName: row.reporter_name || null,
    resolvedBy: row.resolved_by,
    resolvedAt: row.resolved_at,
    date: formatDisplayDate(row.created_at),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function listLostFound(filters = {}) {
  const db = getDb();
  const conditions = [];
  const params = [];

  if (filters.type && filters.type !== 'All') {
    if (!LOST_FOUND_TYPES.includes(filters.type)) {
      throw new ApiError(400, `Type must be one of: ${LOST_FOUND_TYPES.join(', ')}.`);
    }
    conditions.push('lf.type = ?');
    params.push(filters.type);
  }

  if (filters.status && filters.status !== 'All') {
    if (!LOST_FOUND_STATUSES.includes(filters.status)) {
      throw new ApiError(400, `Status must be one of: ${LOST_FOUND_STATUSES.join(', ')}.`);
    }
    conditions.push('lf.status = ?');
    params.push(filters.status);
  }

  if (filters.search && String(filters.search).trim() !== '') {
    const q = `%${String(filters.search).trim()}%`;
    conditions.push('(lf.item_name LIKE ? OR lf.location LIKE ? OR lf.contact_info LIKE ?)');
    params.push(q, q, q);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const rows = db
    .prepare(
      `SELECT lf.*, u.full_name AS reporter_name
       FROM lost_and_found lf
       LEFT JOIN users u ON u.id = lf.reported_by
       ${whereClause}
       ORDER BY lf.created_at DESC, lf.id DESC`
    )
    .all(...params);

  return rows.map(mapLostFound);
}

function createLostFound(actor, payload) {
  const type = payload?.type;
  const itemName = payload?.item ?? payload?.itemName;
  const location = payload?.location;
  const contactInfo = payload?.contact ?? payload?.contactInfo ?? actor.email;
  const description = payload?.description || null;

  if (!LOST_FOUND_TYPES.includes(type)) {
    throw new ApiError(400, `Type must be one of: ${LOST_FOUND_TYPES.join(', ')}.`);
  }
  if (!isNonEmptyString(itemName, 2, 160)) {
    throw new ApiError(400, 'Item name is required (2–160 characters).');
  }
  if (!isNonEmptyString(location, 2, 160)) {
    throw new ApiError(400, 'Campus location is required.');
  }
  if (!isNonEmptyString(contactInfo, 3, 160)) {
    throw new ApiError(400, 'Contact information is required.');
  }

  const db = getDb();
  const nowIso = new Date().toISOString();
  const info = db
    .prepare(
      `INSERT INTO lost_and_found (
         type, item_name, location, contact_info, description, status, reported_by, created_at, updated_at
       ) VALUES (?, ?, ?, ?, ?, 'Open', ?, ?, ?)`
    )
    .run(
      type,
      itemName.trim(),
      location.trim(),
      contactInfo.trim(),
      description ? String(description).trim() : null,
      actor.id,
      nowIso,
      nowIso
    );

  const created = db
    .prepare(
      `SELECT lf.*, u.full_name AS reporter_name
       FROM lost_and_found lf
       LEFT JOIN users u ON u.id = lf.reported_by
       WHERE lf.id = ?`
    )
    .get(info.lastInsertRowid);

  return mapLostFound(created);
}

function resolveLostFound(actor, itemId) {
  const db = getDb();
  const existing = db.prepare('SELECT * FROM lost_and_found WHERE id = ?').get(itemId);
  if (!existing) {
    throw new ApiError(404, 'Lost & Found listing not found.');
  }

  if (actor.role !== ROLES.ADMIN && existing.reported_by !== actor.id) {
    throw new ApiError(403, 'Only administrators or the reporter can mark this listing resolved.');
  }

  if (existing.status === 'Resolved') {
    throw new ApiError(409, 'This listing is already marked as resolved.');
  }

  const nowIso = new Date().toISOString();
  db.prepare(
    `UPDATE lost_and_found
     SET status = 'Resolved', resolved_by = ?, resolved_at = ?, updated_at = ?
     WHERE id = ?`
  ).run(actor.id, nowIso, nowIso, itemId);

  const updated = db
    .prepare(
      `SELECT lf.*, u.full_name AS reporter_name
       FROM lost_and_found lf
       LEFT JOIN users u ON u.id = lf.reported_by
       WHERE lf.id = ?`
    )
    .get(itemId);

  return mapLostFound(updated);
}

module.exports = {
  listLostFound,
  createLostFound,
  resolveLostFound,
};
