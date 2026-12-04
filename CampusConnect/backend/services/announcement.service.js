'use strict';

const { getDb } = require('../database/connection');
const ApiError = require('../utils/ApiError');
const {
  ANNOUNCEMENT_CATEGORIES,
  ANNOUNCEMENT_STATUSES,
  ROLES,
  isNonEmptyString,
} = require('../utils/validators');
const { formatDisplayDate } = require('../utils/dateFormat');

function mapAnnouncement(row) {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    summary: row.description,
    category: row.category,
    pinned: Boolean(row.pinned),
    status: row.status || 'Published',
    createdBy: row.created_by,
    author: row.creator_name,
    role: row.creator_role,
    date: formatDisplayDate(row.created_at),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function listAnnouncements(actor, filters = {}) {
  const db = getDb();
  const conditions = [];
  const params = [];

  if (actor.role === ROLES.STUDENT) {
    conditions.push("status = 'Published'");
  } else {
    if (filters.status && filters.status !== 'All') {
      if (!ANNOUNCEMENT_STATUSES.includes(filters.status)) {
        throw new ApiError(400, `Invalid status. Allowed: ${ANNOUNCEMENT_STATUSES.join(', ')}.`);
      }
      if (filters.status === 'Draft' && actor.role !== ROLES.ADMIN) {
        conditions.push("status = 'Draft' AND created_by = ?");
        params.push(actor.id);
      } else {
        conditions.push('status = ?');
        params.push(filters.status);
      }
    } else if (actor.role !== ROLES.ADMIN) {
      conditions.push("(status = 'Published' OR created_by = ?)");
      params.push(actor.id);
    }
  }

  if (filters.category && filters.category !== 'All') {
    if (!ANNOUNCEMENT_CATEGORIES.includes(filters.category)) {
      throw new ApiError(400, `Invalid category. Allowed: ${ANNOUNCEMENT_CATEGORIES.join(', ')}.`);
    }
    conditions.push('category = ?');
    params.push(filters.category);
  }

  if (filters.search && String(filters.search).trim() !== '') {
    const q = `%${String(filters.search).trim()}%`;
    conditions.push('(title LIKE ? OR description LIKE ? OR creator_name LIKE ?)');
    params.push(q, q, q);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const rows = db
    .prepare(
      `SELECT * FROM announcements
       ${whereClause}
       ORDER BY pinned DESC, created_at DESC, id DESC`
    )
    .all(...params);

  return rows.map(mapAnnouncement);
}

function getAnnouncementById(actor, id) {
  const db = getDb();
  const row = db.prepare('SELECT * FROM announcements WHERE id = ?').get(id);
  if (!row) {
    throw new ApiError(404, 'Announcement not found.');
  }
  if (row.status !== 'Published' && actor.role !== ROLES.ADMIN && row.created_by !== actor.id) {
    throw new ApiError(403, 'This announcement is not published.');
  }
  return mapAnnouncement(row);
}

function createAnnouncement(actor, payload) {
  const title = payload?.title;
  const description = payload?.description ?? payload?.summary;
  const category = payload?.category || 'Campus';
  const pinned = payload?.pinned ? 1 : 0;
  const status = payload?.status || 'Published';

  if (!isNonEmptyString(title, 3, 200)) {
    throw new ApiError(400, 'Announcement title is required (3–200 characters).');
  }
  if (!isNonEmptyString(description, 5, 5000)) {
    throw new ApiError(400, 'Announcement description is required (5–5000 characters).');
  }
  if (!ANNOUNCEMENT_CATEGORIES.includes(category)) {
    throw new ApiError(400, `Category must be one of: ${ANNOUNCEMENT_CATEGORIES.join(', ')}.`);
  }
  if (!ANNOUNCEMENT_STATUSES.includes(status)) {
    throw new ApiError(400, `Status must be one of: ${ANNOUNCEMENT_STATUSES.join(', ')}.`);
  }

  const db = getDb();
  const nowIso = new Date().toISOString();

  const info = db
    .prepare(
      `INSERT INTO announcements (
         title, description, category, pinned, status, created_by, creator_name, creator_role, created_at, updated_at
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      title.trim(),
      description.trim(),
      category,
      pinned,
      status,
      actor.id,
      actor.fullName,
      actor.role,
      nowIso,
      nowIso
    );

  const created = db.prepare('SELECT * FROM announcements WHERE id = ?').get(info.lastInsertRowid);
  return mapAnnouncement(created);
}

function updateAnnouncement(actor, id, payload) {
  const db = getDb();
  const existing = db.prepare('SELECT * FROM announcements WHERE id = ?').get(id);
  if (!existing) {
    throw new ApiError(404, 'Announcement not found.');
  }

  if (actor.role !== ROLES.ADMIN && existing.created_by !== actor.id) {
    throw new ApiError(403, 'You do not have permission to edit this announcement.');
  }

  const nextTitle = payload?.title !== undefined ? String(payload.title).trim() : existing.title;
  const rawDesc = payload?.description !== undefined ? payload.description : payload?.summary;
  const nextDescription = rawDesc !== undefined ? String(rawDesc).trim() : existing.description;
  const nextCategory = payload?.category !== undefined ? payload.category : existing.category;
  const nextPinned = payload?.pinned !== undefined ? (payload.pinned ? 1 : 0) : existing.pinned;
  const nextStatus = payload?.status !== undefined ? payload.status : existing.status;

  if (!isNonEmptyString(nextTitle, 3, 200)) {
    throw new ApiError(400, 'Announcement title must be between 3 and 200 characters.');
  }
  if (!isNonEmptyString(nextDescription, 5, 5000)) {
    throw new ApiError(400, 'Announcement description must be between 5 and 5000 characters.');
  }
  if (!ANNOUNCEMENT_CATEGORIES.includes(nextCategory)) {
    throw new ApiError(400, `Category must be one of: ${ANNOUNCEMENT_CATEGORIES.join(', ')}.`);
  }
  if (!ANNOUNCEMENT_STATUSES.includes(nextStatus)) {
    throw new ApiError(400, `Status must be one of: ${ANNOUNCEMENT_STATUSES.join(', ')}.`);
  }

  const nowIso = new Date().toISOString();
  db.prepare(
    `UPDATE announcements
     SET title = ?, description = ?, category = ?, pinned = ?, status = ?, updated_at = ?
     WHERE id = ?`
  ).run(nextTitle, nextDescription, nextCategory, nextPinned, nextStatus, nowIso, id);

  const updated = db.prepare('SELECT * FROM announcements WHERE id = ?').get(id);
  return mapAnnouncement(updated);
}

function deleteAnnouncement(actor, id) {
  const db = getDb();
  const existing = db.prepare('SELECT * FROM announcements WHERE id = ?').get(id);
  if (!existing) {
    throw new ApiError(404, 'Announcement not found.');
  }

  if (actor.role !== ROLES.ADMIN && existing.created_by !== actor.id) {
    throw new ApiError(403, 'You do not have permission to delete this announcement.');
  }

  db.prepare('DELETE FROM announcements WHERE id = ?').run(id);
}

module.exports = {
  listAnnouncements,
  getAnnouncementById,
  createAnnouncement,
  updateAnnouncement,
  deleteAnnouncement,
};
