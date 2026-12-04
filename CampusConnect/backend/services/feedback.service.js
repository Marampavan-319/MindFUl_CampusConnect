'use strict';

const { getDb } = require('../database/connection');
const ApiError = require('../utils/ApiError');
const { ROLES, FEEDBACK_STATUSES, isNonEmptyString } = require('../utils/validators');
const { formatDisplayDate } = require('../utils/dateFormat');

function mapFeedback(row) {
  return {
    id: row.id,
    subject: row.subject,
    category: row.category,
    rating: row.rating,
    message: row.message,
    status: row.status,
    submittedBy: row.submitted_by,
    author: row.author_name ? `${row.author_name} (${row.author_role})` : 'Campus Member',
    reviewedBy: row.reviewed_by,
    reviewedAt: row.reviewed_at,
    date: formatDisplayDate(row.created_at),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function listFeedback(actor, filters = {}) {
  const db = getDb();
  const conditions = [];
  const params = [];

  if (actor.role !== ROLES.ADMIN) {
    conditions.push('f.submitted_by = ?');
    params.push(actor.id);
  }

  if (filters.status && filters.status !== 'All') {
    if (!FEEDBACK_STATUSES.includes(filters.status)) {
      throw new ApiError(400, `Status must be one of: ${FEEDBACK_STATUSES.join(', ')}.`);
    }
    conditions.push('f.status = ?');
    params.push(filters.status);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const rows = db
    .prepare(
      `SELECT f.*, u.full_name AS author_name, u.role AS author_role
       FROM feedback f
       JOIN users u ON u.id = f.submitted_by
       ${whereClause}
       ORDER BY f.created_at DESC, f.id DESC`
    )
    .all(...params);

  return rows.map(mapFeedback);
}

function submitFeedback(actor, payload) {
  const { subject, category, rating, message } = payload || {};
  const numericRating = Number(rating);

  if (!isNonEmptyString(subject, 3, 200)) {
    throw new ApiError(400, 'Feedback subject is required (3–200 characters).');
  }
  if (!isNonEmptyString(category, 2, 80)) {
    throw new ApiError(400, 'Feedback category is required.');
  }
  if (!Number.isInteger(numericRating) || numericRating < 1 || numericRating > 5) {
    throw new ApiError(400, 'Rating must be an integer between 1 and 5.');
  }
  if (!isNonEmptyString(message, 5, 3000)) {
    throw new ApiError(400, 'Feedback message is required (5–3000 characters).');
  }

  const db = getDb();
  const nowIso = new Date().toISOString();
  const info = db
    .prepare(
      `INSERT INTO feedback (
         subject, category, rating, message, status, submitted_by, created_at, updated_at
       ) VALUES (?, ?, ?, ?, 'Pending', ?, ?, ?)`
    )
    .run(subject.trim(), category.trim(), numericRating, message.trim(), actor.id, nowIso, nowIso);

  const created = db
    .prepare(
      `SELECT f.*, u.full_name AS author_name, u.role AS author_role
       FROM feedback f
       JOIN users u ON u.id = f.submitted_by
       WHERE f.id = ?`
    )
    .get(info.lastInsertRowid);

  return mapFeedback(created);
}

function markFeedbackReviewed(actor, feedbackId) {
  const db = getDb();
  const existing = db.prepare('SELECT id, status FROM feedback WHERE id = ?').get(feedbackId);
  if (!existing) {
    throw new ApiError(404, 'Feedback entry not found.');
  }

  const nowIso = new Date().toISOString();
  db.prepare(
    `UPDATE feedback
     SET status = 'Reviewed', reviewed_by = ?, reviewed_at = ?, updated_at = ?
     WHERE id = ?`
  ).run(actor.id, nowIso, nowIso, feedbackId);

  const updated = db
    .prepare(
      `SELECT f.*, u.full_name AS author_name, u.role AS author_role
       FROM feedback f
       JOIN users u ON u.id = f.submitted_by
       WHERE f.id = ?`
    )
    .get(feedbackId);

  return mapFeedback(updated);
}

module.exports = {
  listFeedback,
  submitFeedback,
  markFeedbackReviewed,
};
