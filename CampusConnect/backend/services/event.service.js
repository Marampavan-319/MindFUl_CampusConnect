'use strict';

const { getDb } = require('../database/connection');
const ApiError = require('../utils/ApiError');
const {
  ROLES,
  EVENT_CATEGORIES,
  EVENT_STATUSES,
  isNonEmptyString,
  isPositiveInt,
  isValidIsoDate,
} = require('../utils/validators');
const { formatDisplayDate } = require('../utils/dateFormat');

function mapEvent(row) {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    category: row.category,
    date: row.event_date,
    dateLabel: formatDisplayDate(`${row.event_date}T00:00:00Z`),
    time: row.event_time,
    venue: row.venue,
    organizer: row.organizer,
    capacity: row.capacity,
    registeredCount: Number(row.registered_count || 0),
    registered: row.user_reg_status === 'Registered',
    registrationStatus: row.user_reg_status || null,
    status: row.status,
    coordinatorId: row.coordinator_id || null,
    createdBy: row.created_by,
    approvedBy: row.approved_by,
    approvedAt: row.approved_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function listEvents(actor, filters = {}) {
  const db = getDb();
  const conditions = [];
  const params = [actor.id];

  if (actor.role === ROLES.STUDENT) {
    conditions.push("e.status = 'Approved'");
  } else if (filters.status && filters.status !== 'All') {
    if (!EVENT_STATUSES.includes(filters.status)) {
      throw new ApiError(400, `Invalid status. Allowed: ${EVENT_STATUSES.join(', ')}.`);
    }
    conditions.push('e.status = ?');
    params.push(filters.status);
  }

  if (filters.category && filters.category !== 'All') {
    if (!EVENT_CATEGORIES.includes(filters.category)) {
      throw new ApiError(400, `Invalid category. Allowed: ${EVENT_CATEGORIES.join(', ')}.`);
    }
    conditions.push('e.category = ?');
    params.push(filters.category);
  }

  if (filters.search && String(filters.search).trim() !== '') {
    const q = `%${String(filters.search).trim()}%`;
    conditions.push('(e.title LIKE ? OR e.venue LIKE ? OR e.organizer LIKE ? OR e.description LIKE ?)');
    params.push(q, q, q, q);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const rows = db
    .prepare(
      `SELECT e.*,
              (SELECT COUNT(*) FROM event_registrations er
               WHERE er.event_id = e.id AND er.status = 'Registered') AS registered_count,
              (SELECT er2.status FROM event_registrations er2
               WHERE er2.event_id = e.id AND er2.user_id = ?) AS user_reg_status
       FROM events e
       ${whereClause}
       ORDER BY e.event_date ASC, e.id DESC`
    )
    .all(...params);

  return rows.map(mapEvent);
}

function getEventById(actor, eventId) {
  const db = getDb();
  const row = db
    .prepare(
      `SELECT e.*,
              (SELECT COUNT(*) FROM event_registrations er
               WHERE er.event_id = e.id AND er.status = 'Registered') AS registered_count,
              (SELECT er2.status FROM event_registrations er2
               WHERE er2.event_id = e.id AND er2.user_id = ?) AS user_reg_status
       FROM events e
       WHERE e.id = ?`
    )
    .get(actor.id, eventId);

  if (!row) {
    throw new ApiError(404, 'Event not found.');
  }

  if (actor.role === ROLES.STUDENT && row.status !== 'Approved') {
    throw new ApiError(403, 'This event is not currently available.');
  }

  return mapEvent(row);
}

function createEvent(actor, payload) {
  const {
    title,
    description,
    category,
    date,
    eventDate,
    time,
    eventTime,
    venue,
    organizer,
    capacity,
    coordinatorId,
  } = payload || {};

  const resolvedDate = (date || eventDate || '').trim();
  const resolvedTime = (time || eventTime || '').trim();
  const resolvedCategory = category || 'Academic';
  const resolvedOrganizer = organizer ? String(organizer).trim() : actor.fullName;
  const resolvedCapacity = capacity !== undefined ? Number(capacity) : 100;

  if (!isNonEmptyString(title, 3, 200)) {
    throw new ApiError(400, 'Event title is required (3–200 characters).');
  }
  if (!isNonEmptyString(description, 5, 5000)) {
    throw new ApiError(400, 'Event description is required (5–5000 characters).');
  }
  if (!EVENT_CATEGORIES.includes(resolvedCategory)) {
    throw new ApiError(400, `Category must be one of: ${EVENT_CATEGORIES.join(', ')}.`);
  }
  if (!isValidIsoDate(resolvedDate)) {
    throw new ApiError(400, 'Event date must be a valid YYYY-MM-DD date.');
  }
  if (!isNonEmptyString(resolvedTime, 2, 80)) {
    throw new ApiError(400, 'Event time is required.');
  }
  if (!isNonEmptyString(venue, 2, 160)) {
    throw new ApiError(400, 'Event venue is required.');
  }
  if (!isPositiveInt(resolvedCapacity)) {
    throw new ApiError(400, 'Event capacity must be a positive integer.');
  }

  const db = getDb();
  let resolvedCoordinatorId = actor.role === ROLES.COORDINATOR ? actor.id : null;
  if (coordinatorId !== undefined && coordinatorId !== null && coordinatorId !== '') {
    if (!isPositiveInt(coordinatorId)) {
      throw new ApiError(400, 'coordinatorId must be a positive integer.');
    }
    const coord = db
      .prepare('SELECT id, role, status FROM users WHERE id = ?')
      .get(Number(coordinatorId));
    if (!coord || coord.status !== 'Active' || coord.role !== ROLES.COORDINATOR) {
      throw new ApiError(400, 'Assigned coordinator must be an active Student Coordinator.');
    }
    resolvedCoordinatorId = coord.id;
  }

  const nowIso = new Date().toISOString();
  const initialStatus = actor.role === ROLES.ADMIN ? 'Approved' : 'Pending';
  const approvedBy = actor.role === ROLES.ADMIN ? actor.id : null;
  const approvedAt = actor.role === ROLES.ADMIN ? nowIso : null;

  const info = db
    .prepare(
      `INSERT INTO events (
         title, description, category, event_date, event_time, venue, organizer, capacity,
         status, coordinator_id, created_by, approved_by, approved_at, created_at, updated_at
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      title.trim(),
      description.trim(),
      resolvedCategory,
      resolvedDate,
      resolvedTime,
      venue.trim(),
      resolvedOrganizer,
      resolvedCapacity,
      initialStatus,
      resolvedCoordinatorId,
      actor.id,
      approvedBy,
      approvedAt,
      nowIso,
      nowIso
    );

  return getEventById(actor, info.lastInsertRowid);
}

function updateEventStatus(actor, eventId, status) {
  if (!['Approved', 'Rejected'].includes(status)) {
    throw new ApiError(400, 'Event approval status must be Approved or Rejected.');
  }

  const db = getDb();
  const existing = db.prepare('SELECT id FROM events WHERE id = ?').get(eventId);
  if (!existing) {
    throw new ApiError(404, 'Event not found.');
  }

  const nowIso = new Date().toISOString();
  db.prepare(
    'UPDATE events SET status = ?, approved_by = ?, approved_at = ?, updated_at = ? WHERE id = ?'
  ).run(status, actor.id, nowIso, nowIso, eventId);

  return getEventById(actor, eventId);
}

function registerForEvent(actor, eventId) {
  const db = getDb();

  const registerTx = db.transaction(() => {
    const event = db.prepare('SELECT * FROM events WHERE id = ?').get(eventId);
    if (!event) {
      throw new ApiError(404, 'Event not found.');
    }
    if (event.status !== 'Approved') {
      throw new ApiError(400, 'Registration is only allowed for approved events.');
    }

    const existingReg = db
      .prepare('SELECT * FROM event_registrations WHERE event_id = ? AND user_id = ?')
      .get(eventId, actor.id);

    if (existingReg && existingReg.status === 'Registered') {
      throw new ApiError(409, 'You are already registered for this event.');
    }

    const { activeCount } = db
      .prepare(
        "SELECT COUNT(*) AS activeCount FROM event_registrations WHERE event_id = ? AND status = 'Registered'"
      )
      .get(eventId);

    if (activeCount >= event.capacity) {
      throw new ApiError(409, 'Event registration capacity has been reached.');
    }

    const nowIso = new Date().toISOString();
    if (existingReg) {
      db.prepare(
        `UPDATE event_registrations
         SET status = 'Registered', checked_in = 0, checked_in_by = NULL, checked_in_at = NULL,
             registered_at = ?, cancelled_at = NULL, updated_at = ?
         WHERE id = ?`
      ).run(nowIso, nowIso, existingReg.id);
    } else {
      db.prepare(
        `INSERT INTO event_registrations (event_id, user_id, status, registered_at, created_at, updated_at)
         VALUES (?, ?, 'Registered', ?, ?, ?)`
      ).run(eventId, actor.id, nowIso, nowIso, nowIso);
    }

    const reg = db
      .prepare('SELECT * FROM event_registrations WHERE event_id = ? AND user_id = ?')
      .get(eventId, actor.id);

    return {
      registration: {
        id: reg.id,
        eventId: reg.event_id,
        userId: reg.user_id,
        status: reg.status,
        registeredAt: reg.registered_at,
        checkedIn: Boolean(reg.checked_in),
      },
      event: getEventById(actor, eventId),
    };
  });

  return registerTx();
}

function cancelEventRegistration(actor, eventId) {
  const db = getDb();

  const cancelTx = db.transaction(() => {
    const reg = db
      .prepare('SELECT * FROM event_registrations WHERE event_id = ? AND user_id = ?')
      .get(eventId, actor.id);

    if (!reg || reg.status !== 'Registered') {
      throw new ApiError(404, 'No active registration found for this event.');
    }

    const nowIso = new Date().toISOString();
    db.prepare(
      `UPDATE event_registrations
       SET status = 'Cancelled', cancelled_at = ?, updated_at = ?
       WHERE id = ?`
    ).run(nowIso, nowIso, reg.id);

    return {
      eventId,
      status: 'Cancelled',
      cancelledAt: nowIso,
    };
  });

  return cancelTx();
}

function getMyRegistrations(actor, { includeCancelled = false } = {}) {
  const db = getDb();
  const statusCondition = includeCancelled ? '' : "AND er.status = 'Registered'";

  const rows = db
    .prepare(
      `SELECT er.id AS registration_id, er.status AS registration_status, er.checked_in,
              er.registered_at, er.cancelled_at,
              e.id, e.title, e.description, e.category, e.event_date, e.event_time,
              e.venue, e.organizer, e.capacity, e.status AS event_status
       FROM event_registrations er
       JOIN events e ON e.id = er.event_id
       WHERE er.user_id = ? ${statusCondition}
       ORDER BY e.event_date ASC, er.registered_at DESC`
    )
    .all(actor.id);

  return rows.map((row) => ({
    registrationId: row.registration_id,
    registrationStatus: row.registration_status,
    checkedIn: Boolean(row.checked_in),
    registeredAt: row.registered_at,
    cancelledAt: row.cancelled_at,
    event: {
      id: row.id,
      title: row.title,
      description: row.description,
      category: row.category,
      date: row.event_date,
      dateLabel: formatDisplayDate(`${row.event_date}T00:00:00Z`),
      time: row.event_time,
      venue: row.venue,
      organizer: row.organizer,
      capacity: row.capacity,
      status: row.event_status,
    },
  }));
}

function listParticipants(filters = {}) {
  const db = getDb();
  const conditions = ["er.status = 'Registered'"];
  const params = [];

  if (filters.eventId) {
    conditions.push('er.event_id = ?');
    params.push(Number(filters.eventId));
  }

  if (filters.search && String(filters.search).trim() !== '') {
    const q = `%${String(filters.search).trim()}%`;
    conditions.push('(u.full_name LIKE ? OR u.institutional_id LIKE ? OR e.title LIKE ? OR u.department LIKE ?)');
    params.push(q, q, q, q);
  }

  const rows = db
    .prepare(
      `SELECT er.id AS registration_id, er.event_id, er.user_id, er.status, er.checked_in, er.registered_at,
              u.full_name, u.institutional_id, u.department, u.email,
              e.title AS event_title
       FROM event_registrations er
       JOIN users u ON u.id = er.user_id
       JOIN events e ON e.id = er.event_id
       WHERE ${conditions.join(' AND ')}
       ORDER BY er.registered_at DESC`
    )
    .all(...params);

  return rows.map((r) => ({
    registrationId: r.registration_id,
    eventId: r.event_id,
    eventTitle: r.event_title,
    userId: r.user_id,
    name: r.full_name,
    institutionalId: r.institutional_id,
    department: r.department,
    email: r.email,
    checkedIn: Boolean(r.checked_in),
    registeredAt: r.registered_at,
  }));
}

function toggleParticipantCheckIn(actor, eventId, userId, checkedIn) {
  const db = getDb();
  const reg = db
    .prepare("SELECT * FROM event_registrations WHERE event_id = ? AND user_id = ? AND status = 'Registered'")
    .get(eventId, userId);

  if (!reg) {
    throw new ApiError(404, 'Active registration not found for this participant.');
  }

  const nextCheckedIn = checkedIn !== undefined ? (checkedIn ? 1 : 0) : reg.checked_in ? 0 : 1;
  const nowIso = new Date().toISOString();

  db.prepare(
    `UPDATE event_registrations
     SET checked_in = ?, checked_in_by = ?, checked_in_at = ?, updated_at = ?
     WHERE id = ?`
  ).run(nextCheckedIn, nextCheckedIn ? actor.id : null, nextCheckedIn ? nowIso : null, nowIso, reg.id);

  return {
    eventId,
    userId,
    checkedIn: Boolean(nextCheckedIn),
  };
}

function updateEvent(actor, eventId, payload) {
  const db = getDb();
  const existing = db.prepare('SELECT * FROM events WHERE id = ?').get(eventId);
  if (!existing) {
    throw new ApiError(404, 'Event not found.');
  }

  if (actor.role !== ROLES.ADMIN && existing.created_by !== actor.id) {
    throw new ApiError(403, 'You do not have permission to edit this event.');
  }

  if (payload?.status !== undefined && actor.role !== ROLES.ADMIN) {
    throw new ApiError(403, 'Only administrators can change event approval status.');
  }

  const nextTitle = payload?.title !== undefined ? String(payload.title).trim() : existing.title;
  const nextDescription =
    payload?.description !== undefined ? String(payload.description).trim() : existing.description;
  const nextCategory = payload?.category !== undefined ? payload.category : existing.category;
  const rawDate = payload?.date !== undefined ? payload.date : payload?.eventDate;
  const nextDate = rawDate !== undefined ? String(rawDate).trim() : existing.event_date;
  const rawTime = payload?.time !== undefined ? payload.time : payload?.eventTime;
  const nextTime = rawTime !== undefined ? String(rawTime).trim() : existing.event_time;
  const nextVenue = payload?.venue !== undefined ? String(payload.venue).trim() : existing.venue;
  const nextOrganizer =
    payload?.organizer !== undefined ? String(payload.organizer).trim() : existing.organizer;
  const nextCapacity =
    payload?.capacity !== undefined ? Number(payload.capacity) : existing.capacity;

  if (!isNonEmptyString(nextTitle, 3, 200)) {
    throw new ApiError(400, 'Event title must be between 3 and 200 characters.');
  }
  if (!isNonEmptyString(nextDescription, 5, 5000)) {
    throw new ApiError(400, 'Event description must be between 5 and 5000 characters.');
  }
  if (!EVENT_CATEGORIES.includes(nextCategory)) {
    throw new ApiError(400, `Category must be one of: ${EVENT_CATEGORIES.join(', ')}.`);
  }
  if (!isValidIsoDate(nextDate)) {
    throw new ApiError(400, 'Event date must be a valid YYYY-MM-DD date.');
  }
  if (!isNonEmptyString(nextTime, 2, 80)) {
    throw new ApiError(400, 'Event time is required.');
  }
  if (!isNonEmptyString(nextVenue, 2, 160)) {
    throw new ApiError(400, 'Event venue is required.');
  }
  if (!isNonEmptyString(nextOrganizer, 2, 160)) {
    throw new ApiError(400, 'Event organizer is required.');
  }
  if (!isPositiveInt(nextCapacity)) {
    throw new ApiError(400, 'Event capacity must be a positive integer.');
  }

  const { activeCount } = db
    .prepare(
      "SELECT COUNT(*) AS activeCount FROM event_registrations WHERE event_id = ? AND status = 'Registered'"
    )
    .get(eventId);
  if (nextCapacity < activeCount) {
    throw new ApiError(
      400,
      `Event capacity cannot be less than current active registrations (${activeCount}).`
    );
  }

  const nowIso = new Date().toISOString();
  db.prepare(
    `UPDATE events
     SET title = ?, description = ?, category = ?, event_date = ?, event_time = ?,
         venue = ?, organizer = ?, capacity = ?, updated_at = ?
     WHERE id = ?`
  ).run(
    nextTitle,
    nextDescription,
    nextCategory,
    nextDate,
    nextTime,
    nextVenue,
    nextOrganizer,
    nextCapacity,
    nowIso,
    eventId
  );

  return getEventById(actor, eventId);
}

function deleteEvent(actor, eventId) {
  const db = getDb();
  const existing = db.prepare('SELECT * FROM events WHERE id = ?').get(eventId);
  if (!existing) {
    throw new ApiError(404, 'Event not found.');
  }

  if (actor.role !== ROLES.ADMIN && existing.created_by !== actor.id) {
    throw new ApiError(403, 'You do not have permission to delete this event.');
  }

  const deleteTx = db.transaction(() => {
    db.prepare('DELETE FROM events WHERE id = ?').run(eventId);
  });
  deleteTx();
}

module.exports = {
  listEvents,
  getEventById,
  createEvent,
  updateEvent,
  deleteEvent,
  updateEventStatus,
  registerForEvent,
  cancelEventRegistration,
  getMyRegistrations,
  listParticipants,
  toggleParticipantCheckIn,
};
