'use strict';

const { getDb } = require('../database/connection');
const ApiError = require('../utils/ApiError');

function mapNotification(row) {
  return {
    id: row.id,
    userId: row.user_id,
    title: row.title,
    category: row.category,
    detail: row.detail,
    read: Boolean(row.is_read),
    readAt: row.read_at,
    createdAt: row.created_at,
  };
}

function listNotifications(actor) {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT * FROM notifications
       WHERE user_id = ?
       ORDER BY created_at DESC, id DESC`
    )
    .all(actor.id);

  const notifications = rows.map(mapNotification);
  const unreadCount = notifications.filter((n) => !n.read).length;

  return { notifications, unreadCount };
}

function markNotificationRead(actor, notificationId) {
  const db = getDb();
  const row = db
    .prepare('SELECT * FROM notifications WHERE id = ? AND user_id = ?')
    .get(notificationId, actor.id);

  if (!row) {
    throw new ApiError(404, 'Notification not found.');
  }

  const nowIso = new Date().toISOString();
  db.prepare(
    'UPDATE notifications SET is_read = 1, read_at = ?, updated_at = ? WHERE id = ?'
  ).run(nowIso, nowIso, notificationId);

  const updated = db.prepare('SELECT * FROM notifications WHERE id = ?').get(notificationId);
  return mapNotification(updated);
}

function markAllNotificationsRead(actor) {
  const db = getDb();
  const nowIso = new Date().toISOString();
  const info = db
    .prepare(
      'UPDATE notifications SET is_read = 1, read_at = ?, updated_at = ? WHERE user_id = ? AND is_read = 0'
    )
    .run(nowIso, nowIso, actor.id);

  return { updatedCount: info.changes };
}

module.exports = {
  listNotifications,
  markNotificationRead,
  markAllNotificationsRead,
};
