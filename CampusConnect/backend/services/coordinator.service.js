'use strict';

const { getDb } = require('../database/connection');
const ApiError = require('../utils/ApiError');
const { sanitizeUser } = require('./auth.service');
const announcementService = require('./announcement.service');
const eventService = require('./event.service');
const notificationService = require('./notification.service');
const { EVENT_CATEGORIES, EVENT_STATUSES, isNonEmptyString } = require('../utils/validators');
const { formatDisplayDate } = require('../utils/dateFormat');

function getDashboard(actor) {
  const db = getDb();

  const eventStats = db
    .prepare(
      `SELECT
         COUNT(*) AS assignedEvents,
         SUM(CASE WHEN status = 'Approved' THEN 1 ELSE 0 END) AS upcomingEvents,
         SUM(CASE WHEN status = 'Pending' THEN 1 ELSE 0 END) AS pendingEventProposals
       FROM events
       WHERE coordinator_id = ? OR created_by = ?`
    )
    .get(actor.id, actor.id);

  const participantRow = db
    .prepare(
      `SELECT COUNT(*) AS totalParticipants
       FROM event_registrations er
       JOIN events e ON e.id = er.event_id
       WHERE er.status = 'Registered'
         AND (e.coordinator_id = ? OR e.created_by = ? OR e.coordinator_id IS NULL)`
    )
    .get(actor.id, actor.id);

  const pendingClubRow = db
    .prepare(
      `SELECT COUNT(*) AS pendingClubRequests
       FROM club_memberships cm
       JOIN clubs c ON c.id = cm.club_id
       WHERE cm.status = 'Pending'
         AND (c.coordinator_id = ? OR c.coordinator_id IS NULL)`
    )
    .get(actor.id);

  const notifData = notificationService.listNotifications(actor);

  const pendingTasks =
    Number(eventStats?.pendingEventProposals || 0) + Number(pendingClubRow?.pendingClubRequests || 0);

  return {
    stats: {
      assignedEvents: Number(eventStats?.assignedEvents || 0),
      upcomingEvents: Number(eventStats?.upcomingEvents || 0),
      totalParticipants: Number(participantRow?.totalParticipants || 0),
      pendingTasks,
      unreadNotifications: notifData.unreadCount,
    },
    recentNotifications: notifData.notifications.slice(0, 5),
  };
}

function listAssignedEvents(actor, filters = {}) {
  const db = getDb();
  const conditions = ['(e.coordinator_id = ? OR e.created_by = ?)'];
  const params = [actor.id, actor.id];

  if (filters.status && filters.status !== 'All') {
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

  const rows = db
    .prepare(
      `SELECT e.*,
              (SELECT COUNT(*) FROM event_registrations er
               WHERE er.event_id = e.id AND er.status = 'Registered') AS registered_count,
              (SELECT COUNT(*) FROM event_registrations er2
               WHERE er2.event_id = e.id AND er2.status = 'Registered' AND er2.checked_in = 1) AS checked_in_count
       FROM events e
       WHERE ${conditions.join(' AND ')}
       ORDER BY e.event_date ASC, e.id DESC`
    )
    .all(...params);

  return rows.map((row) => ({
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
    checkedInCount: Number(row.checked_in_count || 0),
    status: row.status,
    coordinatorId: row.coordinator_id,
    createdBy: row.created_by,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }));
}

function updateAssignedEvent(actor, eventId, payload) {
  const db = getDb();
  const existing = db.prepare('SELECT * FROM events WHERE id = ?').get(eventId);
  if (!existing) {
    throw new ApiError(404, 'Event not found.');
  }
  if (existing.coordinator_id !== actor.id && existing.created_by !== actor.id) {
    throw new ApiError(403, 'You can only edit events assigned to or created by you.');
  }

  // Temporarily allow updateEvent via created_by/coordinator_id check
  if (payload?.status !== undefined) {
    throw new ApiError(403, 'Only administrators can change event approval status.');
  }

  if (existing.created_by === actor.id) {
    return eventService.updateEvent(actor, eventId, payload);
  }

  // Assigned coordinator editing permitted metadata on Admin/Faculty-created event
  const nextTitle = payload?.title !== undefined ? String(payload.title).trim() : existing.title;
  const nextDescription =
    payload?.description !== undefined ? String(payload.description).trim() : existing.description;
  const nextVenue = payload?.venue !== undefined ? String(payload.venue).trim() : existing.venue;
  const rawTime = payload?.time !== undefined ? payload.time : payload?.eventTime;
  const nextTime = rawTime !== undefined ? String(rawTime).trim() : existing.event_time;

  if (!isNonEmptyString(nextTitle, 3, 200)) {
    throw new ApiError(400, 'Event title must be between 3 and 200 characters.');
  }
  if (!isNonEmptyString(nextDescription, 5, 5000)) {
    throw new ApiError(400, 'Event description must be between 5 and 5000 characters.');
  }
  if (!isNonEmptyString(nextTime, 2, 80) || !isNonEmptyString(nextVenue, 2, 160)) {
    throw new ApiError(400, 'Event time and venue are required.');
  }

  const nowIso = new Date().toISOString();
  db.prepare(
    'UPDATE events SET title = ?, description = ?, event_time = ?, venue = ?, updated_at = ? WHERE id = ?'
  ).run(nextTitle, nextDescription, nextTime, nextVenue, nowIso, eventId);

  return eventService.getEventById(actor, eventId);
}

function listCompetitions(filters = {}) {
  const db = getDb();
  const conditions = [];
  const params = [];

  if (filters.status && filters.status !== 'All') {
    conditions.push('c.status = ?');
    params.push(filters.status);
  }
  if (filters.search && String(filters.search).trim() !== '') {
    const q = `%${String(filters.search).trim()}%`;
    conditions.push('(c.title LIKE ? OR c.category LIKE ? OR c.description LIKE ?)');
    params.push(q, q, q);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const rows = db
    .prepare(
      `SELECT c.*,
              (SELECT COUNT(*) FROM competition_registrations cr
               WHERE cr.competition_id = c.id AND cr.status = 'Registered') AS registered_count
       FROM competitions c
       ${whereClause}
       ORDER BY c.deadline ASC, c.id DESC`
    )
    .all(...params);

  return rows.map((r) => ({
    id: r.id,
    title: r.title,
    category: r.category,
    deadline: r.deadline,
    deadlineLabel: formatDisplayDate(`${r.deadline}T00:00:00Z`),
    teamSize: r.team_size,
    prize: r.prize,
    description: r.description,
    status: r.status,
    registeredCount: Number(r.registered_count || 0),
    createdAt: r.created_at,
  }));
}

function listCompetitionParticipants(competitionId) {
  const db = getDb();
  const comp = db.prepare('SELECT id, title FROM competitions WHERE id = ?').get(competitionId);
  if (!comp) {
    throw new ApiError(404, 'Competition not found.');
  }

  const participants = db
    .prepare(
      `SELECT cr.id AS registration_id, cr.team_name, cr.status, cr.registered_at,
              u.id AS user_id, u.full_name, u.email, u.institutional_id, u.department
       FROM competition_registrations cr
       JOIN users u ON u.id = cr.user_id
       WHERE cr.competition_id = ? AND cr.status = 'Registered'
       ORDER BY cr.registered_at DESC`
    )
    .all(competitionId)
    .map((r) => ({
      registrationId: r.registration_id,
      userId: r.user_id,
      name: r.full_name,
      email: r.email,
      institutionalId: r.institutional_id,
      department: r.department,
      teamName: r.team_name,
      status: r.status,
      registeredAt: r.registered_at,
    }));

  return { competition: comp, participants };
}

function listParticipants(actor, filters = {}) {
  const db = getDb();
  const conditions = [
    "er.status = 'Registered'",
    '(e.coordinator_id = ? OR e.created_by = ? OR e.coordinator_id IS NULL)',
  ];
  const params = [actor.id, actor.id];

  if (filters.eventId) {
    conditions.push('er.event_id = ?');
    params.push(Number(filters.eventId));
  }

  if (filters.search && String(filters.search).trim() !== '') {
    const q = `%${String(filters.search).trim()}%`;
    conditions.push(
      '(u.full_name LIKE ? OR u.institutional_id LIKE ? OR u.email LIKE ? OR e.title LIKE ? OR u.department LIKE ?)'
    );
    params.push(q, q, q, q, q);
  }

  const rows = db
    .prepare(
      `SELECT er.id AS registration_id, er.event_id, er.user_id, er.status,
              er.checked_in, er.checked_in_at, er.registered_at,
              u.full_name, u.institutional_id, u.department, u.email,
              e.title AS event_title, e.event_date, e.venue
       FROM event_registrations er
       JOIN users u ON u.id = er.user_id
       JOIN events e ON e.id = er.event_id
       WHERE ${conditions.join(' AND ')}
       ORDER BY er.registered_at DESC, er.id DESC`
    )
    .all(...params);

  return rows.map((r) => ({
    registrationId: r.registration_id,
    eventId: r.event_id,
    eventTitle: r.event_title,
    eventDate: r.event_date,
    venue: r.venue,
    userId: r.user_id,
    name: r.full_name,
    institutionalId: r.institutional_id,
    department: r.department,
    email: r.email,
    status: r.status,
    checkedIn: Boolean(r.checked_in),
    checkedInAt: r.checked_in_at,
    registeredAt: r.registered_at,
  }));
}

function checkInParticipant(actor, registrationId, payload = {}) {
  const db = getDb();

  const checkInTx = db.transaction(() => {
    const row = db
      .prepare(
        `SELECT er.*, e.coordinator_id, e.created_by AS event_created_by, e.title AS event_title
         FROM event_registrations er
         JOIN events e ON e.id = er.event_id
         WHERE er.id = ?`
      )
      .get(registrationId);

    if (!row || row.status !== 'Registered') {
      throw new ApiError(404, 'Active event registration not found.');
    }

    if (
      row.coordinator_id !== null &&
      row.coordinator_id !== actor.id &&
      row.event_created_by !== actor.id
    ) {
      throw new ApiError(403, 'You are not assigned to manage check-ins for this event.');
    }

    const desiredCheckedIn = payload?.checkedIn !== undefined ? Boolean(payload.checkedIn) : true;

    if (desiredCheckedIn && row.checked_in === 1) {
      throw new ApiError(409, 'Participant is already checked in for this event.');
    }

    const nowIso = new Date().toISOString();
    db.prepare(
      `UPDATE event_registrations
       SET checked_in = ?, checked_in_by = ?, checked_in_at = ?, updated_at = ?
       WHERE id = ?`
    ).run(
      desiredCheckedIn ? 1 : 0,
      desiredCheckedIn ? actor.id : null,
      desiredCheckedIn ? nowIso : null,
      nowIso,
      registrationId
    );

    return {
      registrationId,
      eventId: row.event_id,
      eventTitle: row.event_title,
      userId: row.user_id,
      checkedIn: desiredCheckedIn,
      checkedInAt: desiredCheckedIn ? nowIso : null,
    };
  });

  return checkInTx();
}

function getProfile(actor) {
  const db = getDb();
  const row = db
    .prepare(
      `SELECT id, full_name, email, institutional_id, role, department, status, created_by, created_at, updated_at
       FROM users
       WHERE id = ?`
    )
    .get(actor.id);

  if (!row) {
    throw new ApiError(404, 'Coordinator profile not found.');
  }

  return sanitizeUser(row);
}

function updateProfile(actor, payload) {
  const body = payload || {};
  if (body.role !== undefined || body.status !== undefined) {
    throw new ApiError(403, 'Coordinators cannot modify their own role or account status.');
  }
  if (body.email !== undefined || body.institutionalId !== undefined || body.id !== undefined) {
    throw new ApiError(403, 'Official email and institutional ID can only be updated by Faculty or Administrators.');
  }

  const db = getDb();
  const existing = db.prepare('SELECT * FROM users WHERE id = ?').get(actor.id);
  if (!existing) {
    throw new ApiError(404, 'Coordinator profile not found.');
  }

  const nextName =
    body.fullName !== undefined ? String(body.fullName).trim() : existing.full_name;
  if (!isNonEmptyString(nextName, 2, 120)) {
    throw new ApiError(400, 'Full name must be between 2 and 120 characters.');
  }

  const nextDept =
    body.department !== undefined ? String(body.department).trim() || null : existing.department;

  const nowIso = new Date().toISOString();
  db.prepare('UPDATE users SET full_name = ?, department = ?, updated_at = ? WHERE id = ?').run(
    nextName,
    nextDept,
    nowIso,
    actor.id
  );

  return getProfile(actor);
}

module.exports = {
  getDashboard,
  listAssignedEvents,
  proposeEvent: (actor, payload) => eventService.createEvent(actor, payload),
  updateAssignedEvent,
  listAnnouncements: (actor, filters) => announcementService.listAnnouncements(actor, filters),
  createAnnouncementProposal: (actor, payload) =>
    announcementService.createAnnouncement(actor, { ...payload, status: 'Draft' }),
  editAnnouncementProposal: (actor, id, payload) => {
    const safePayload = { ...payload };
    delete safePayload.status; // Coordinators edit proposal content; Faculty/Admin approve/publish
    return announcementService.updateAnnouncement(actor, id, safePayload);
  },
  listCompetitions,
  listCompetitionParticipants,
  listParticipants,
  checkInParticipant,
  getProfile,
  updateProfile,
};
