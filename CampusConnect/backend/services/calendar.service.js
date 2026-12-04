'use strict';

const { getDb } = require('../database/connection');

function getCalendarItems() {
  const db = getDb();

  const events = db
    .prepare(
      `SELECT id, title, event_date AS date, category
       FROM events
       WHERE status = 'Approved'
       ORDER BY event_date ASC`
    )
    .all()
    .map((e) => ({
      date: e.date,
      title: e.title,
      type: 'Event',
      category: e.category,
      sourceType: 'event',
      sourceId: e.id,
    }));

  const competitions = db
    .prepare(
      `SELECT id, title, deadline AS date, category
       FROM competitions
       WHERE status = 'Open'
       ORDER BY deadline ASC`
    )
    .all()
    .map((c) => ({
      date: c.date,
      title: c.title,
      type: 'Competition',
      category: c.category,
      sourceType: 'competition',
      sourceId: c.id,
    }));

  return [...events, ...competitions].sort((a, b) => a.date.localeCompare(b.date));
}

module.exports = {
  getCalendarItems,
};
