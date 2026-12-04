'use strict';

const { getDb } = require('../database/connection');
const ApiError = require('../utils/ApiError');
const {
  ROLES,
  MENTORING_STATUSES,
  isNonEmptyString,
  isPositiveInt,
  isValidIsoDate,
} = require('../utils/validators');
const { formatDisplayDate } = require('../utils/dateFormat');

function mapSession(row) {
  const maxP = Number(row.max_participants || 0);
  const regCount = Number(row.registered_count || 0);
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    date: row.session_date,
    dateLabel: formatDisplayDate(`${row.session_date}T00:00:00Z`),
    startTime: row.start_time,
    endTime: row.end_time,
    meetingLocation: row.meeting_location,
    facultyId: row.faculty_id,
    facultyName: row.faculty_name || null,
    maxParticipants: maxP,
    registeredCount: regCount,
    spotsRemaining: Math.max(0, maxP - regCount),
    registered: row.user_reg_status === 'Registered',
    registrationStatus: row.user_reg_status || null,
    status: row.status,
    createdBy: row.created_by,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function assertSessionManager(actor, session) {
  if (actor.role !== ROLES.ADMIN && session.faculty_id !== actor.id && session.created_by !== actor.id) {
    throw new ApiError(403, 'You do not have permission to manage this mentoring session.');
  }
}

function listSessions(actor, filters = {}) {
  const db = getDb();
  const conditions = [];
  const params = [actor.id];

  if (actor.role === ROLES.STUDENT) {
    conditions.push(
      "(ms.status = 'Scheduled' OR EXISTS (SELECT 1 FROM mentoring_registrations mr_s WHERE mr_s.session_id = ms.id AND mr_s.student_id = ? AND mr_s.status = 'Registered'))"
    );
    params.push(actor.id);
  } else {
    if (actor.role === ROLES.FACULTY && filters.all !== 'true') {
      conditions.push('(ms.faculty_id = ? OR ms.created_by = ?)');
      params.push(actor.id, actor.id);
    }
    if (filters.status && filters.status !== 'All') {
      if (!MENTORING_STATUSES.includes(filters.status)) {
        throw new ApiError(400, `Status must be one of: ${MENTORING_STATUSES.join(', ')}.`);
      }
      conditions.push('ms.status = ?');
      params.push(filters.status);
    }
  }

  if (filters.search && String(filters.search).trim() !== '') {
    const q = `%${String(filters.search).trim()}%`;
    conditions.push('(ms.title LIKE ? OR ms.description LIKE ? OR ms.meeting_location LIKE ? OR u.full_name LIKE ?)');
    params.push(q, q, q, q);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const rows = db
    .prepare(
      `SELECT ms.*, u.full_name AS faculty_name,
              (SELECT COUNT(*) FROM mentoring_registrations mr
               WHERE mr.session_id = ms.id AND mr.status = 'Registered') AS registered_count,
              (SELECT mr2.status FROM mentoring_registrations mr2
               WHERE mr2.session_id = ms.id AND mr2.student_id = ?) AS user_reg_status
       FROM mentoring_sessions ms
       JOIN users u ON u.id = ms.faculty_id
       ${whereClause}
       ORDER BY ms.session_date ASC, ms.start_time ASC, ms.id DESC`
    )
    .all(...params);

  return rows.map(mapSession);
}

function getSessionById(actor, sessionId) {
  const db = getDb();
  const row = db
    .prepare(
      `SELECT ms.*, u.full_name AS faculty_name,
              (SELECT COUNT(*) FROM mentoring_registrations mr
               WHERE mr.session_id = ms.id AND mr.status = 'Registered') AS registered_count,
              (SELECT mr2.status FROM mentoring_registrations mr2
               WHERE mr2.session_id = ms.id AND mr2.student_id = ?) AS user_reg_status
       FROM mentoring_sessions ms
       JOIN users u ON u.id = ms.faculty_id
       WHERE ms.id = ?`
    )
    .get(actor.id, sessionId);

  if (!row) {
    throw new ApiError(404, 'Mentoring session not found.');
  }

  const session = mapSession(row);

  if (actor.role === ROLES.ADMIN || (actor.role === ROLES.FACULTY && (row.faculty_id === actor.id || row.created_by === actor.id))) {
    const participants = db
      .prepare(
        `SELECT mr.id AS registration_id, mr.registered_at,
                u.id AS student_id, u.full_name, u.email, u.institutional_id, u.department
         FROM mentoring_registrations mr
         JOIN users u ON u.id = mr.student_id
         WHERE mr.session_id = ? AND mr.status = 'Registered'
         ORDER BY mr.registered_at ASC`
      )
      .all(sessionId)
      .map((p) => ({
        registrationId: p.registration_id,
        studentId: p.student_id,
        fullName: p.full_name,
        email: p.email,
        institutionalId: p.institutional_id,
        department: p.department,
        registeredAt: p.registered_at,
      }));
    session.participants = participants;
  }

  return session;
}

function createSession(actor, payload) {
  const {
    title,
    description,
    date,
    sessionDate,
    startTime,
    endTime,
    meetingLocation,
    maxParticipants,
    facultyId,
  } = payload || {};

  const resolvedDate = String(date || sessionDate || '').trim();
  const resolvedMax = maxParticipants !== undefined ? Number(maxParticipants) : 25;

  if (!isNonEmptyString(title, 3, 200)) {
    throw new ApiError(400, 'Session title is required (3–200 characters).');
  }
  if (!isNonEmptyString(description, 5, 3000)) {
    throw new ApiError(400, 'Session description is required (5–3000 characters).');
  }
  if (!isValidIsoDate(resolvedDate)) {
    throw new ApiError(400, 'Session date must be a valid YYYY-MM-DD date.');
  }
  if (!isNonEmptyString(startTime, 2, 40)) {
    throw new ApiError(400, 'Start time is required.');
  }
  if (!isNonEmptyString(endTime, 2, 40)) {
    throw new ApiError(400, 'End time is required.');
  }
  if (!isNonEmptyString(meetingLocation, 2, 240)) {
    throw new ApiError(400, 'Meeting location or link is required.');
  }
  if (!isPositiveInt(resolvedMax)) {
    throw new ApiError(400, 'Maximum participants must be a positive integer.');
  }

  const db = getDb();
  let assignedFacultyId = actor.id;
  if (facultyId !== undefined && facultyId !== null && facultyId !== '') {
    if (!isPositiveInt(facultyId)) {
      throw new ApiError(400, 'facultyId must be a positive integer.');
    }
    const targetId = Number(facultyId);
    if (actor.role === ROLES.FACULTY && targetId !== actor.id) {
      throw new ApiError(403, 'Faculty can only create mentoring sessions assigned to themselves.');
    }
    const fac = db.prepare('SELECT id, role, status FROM users WHERE id = ?').get(targetId);
    if (!fac || fac.status !== 'Active' || fac.role !== ROLES.FACULTY) {
      throw new ApiError(400, 'Assigned user must be an active Faculty member.');
    }
    assignedFacultyId = fac.id;
  } else if (actor.role !== ROLES.FACULTY) {
    throw new ApiError(400, 'facultyId is required when creating a mentoring session as Administrator.');
  }

  const nowIso = new Date().toISOString();
  const info = db
    .prepare(
      `INSERT INTO mentoring_sessions (
         title, description, session_date, start_time, end_time, meeting_location,
         faculty_id, max_participants, status, created_by, created_at, updated_at
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'Scheduled', ?, ?, ?)`
    )
    .run(
      title.trim(),
      description.trim(),
      resolvedDate,
      startTime.trim(),
      endTime.trim(),
      meetingLocation.trim(),
      assignedFacultyId,
      resolvedMax,
      actor.id,
      nowIso,
      nowIso
    );

  return getSessionById(actor, info.lastInsertRowid);
}

function updateSession(actor, sessionId, payload) {
  const db = getDb();
  const existing = db.prepare('SELECT * FROM mentoring_sessions WHERE id = ?').get(sessionId);
  if (!existing) {
    throw new ApiError(404, 'Mentoring session not found.');
  }
  assertSessionManager(actor, existing);

  const nextTitle = payload?.title !== undefined ? String(payload.title).trim() : existing.title;
  const nextDesc =
    payload?.description !== undefined ? String(payload.description).trim() : existing.description;
  const rawDate = payload?.date !== undefined ? payload.date : payload?.sessionDate;
  const nextDate = rawDate !== undefined ? String(rawDate).trim() : existing.session_date;
  const nextStart =
    payload?.startTime !== undefined ? String(payload.startTime).trim() : existing.start_time;
  const nextEnd =
    payload?.endTime !== undefined ? String(payload.endTime).trim() : existing.end_time;
  const nextLoc =
    payload?.meetingLocation !== undefined
      ? String(payload.meetingLocation).trim()
      : existing.meeting_location;
  const nextMax =
    payload?.maxParticipants !== undefined
      ? Number(payload.maxParticipants)
      : existing.max_participants;
  const nextStatus = payload?.status !== undefined ? String(payload.status).trim() : existing.status;

  if (!isNonEmptyString(nextTitle, 3, 200)) {
    throw new ApiError(400, 'Session title must be between 3 and 200 characters.');
  }
  if (!isNonEmptyString(nextDesc, 5, 3000)) {
    throw new ApiError(400, 'Session description must be between 5 and 3000 characters.');
  }
  if (!isValidIsoDate(nextDate)) {
    throw new ApiError(400, 'Session date must be a valid YYYY-MM-DD date.');
  }
  if (!isNonEmptyString(nextStart, 2, 40) || !isNonEmptyString(nextEnd, 2, 40)) {
    throw new ApiError(400, 'Start time and end time are required.');
  }
  if (!isNonEmptyString(nextLoc, 2, 240)) {
    throw new ApiError(400, 'Meeting location or link is required.');
  }
  if (!isPositiveInt(nextMax)) {
    throw new ApiError(400, 'Maximum participants must be a positive integer.');
  }
  if (!MENTORING_STATUSES.includes(nextStatus)) {
    throw new ApiError(400, `Status must be one of: ${MENTORING_STATUSES.join(', ')}.`);
  }

  const { activeCount } = db
    .prepare(
      "SELECT COUNT(*) AS activeCount FROM mentoring_registrations WHERE session_id = ? AND status = 'Registered'"
    )
    .get(sessionId);

  if (nextMax < activeCount) {
    throw new ApiError(
      400,
      `Maximum participants cannot be less than current registered students (${activeCount}).`
    );
  }

  const nowIso = new Date().toISOString();
  db.prepare(
    `UPDATE mentoring_sessions
     SET title = ?, description = ?, session_date = ?, start_time = ?, end_time = ?,
         meeting_location = ?, max_participants = ?, status = ?, updated_at = ?
     WHERE id = ?`
  ).run(nextTitle, nextDesc, nextDate, nextStart, nextEnd, nextLoc, nextMax, nextStatus, nowIso, sessionId);

  return getSessionById(actor, sessionId);
}

function deleteSession(actor, sessionId) {
  const db = getDb();
  const existing = db.prepare('SELECT * FROM mentoring_sessions WHERE id = ?').get(sessionId);
  if (!existing) {
    throw new ApiError(404, 'Mentoring session not found.');
  }
  assertSessionManager(actor, existing);

  const deleteTx = db.transaction(() => {
    db.prepare('DELETE FROM mentoring_sessions WHERE id = ?').run(sessionId);
  });
  deleteTx();
}

function registerForSession(actor, sessionId) {
  const db = getDb();

  const registerTx = db.transaction(() => {
    const session = db.prepare('SELECT * FROM mentoring_sessions WHERE id = ?').get(sessionId);
    if (!session) {
      throw new ApiError(404, 'Mentoring session not found.');
    }
    if (session.status !== 'Scheduled') {
      throw new ApiError(400, `Cannot register because this mentoring session is ${session.status}.`);
    }

    const existingReg = db
      .prepare('SELECT * FROM mentoring_registrations WHERE session_id = ? AND student_id = ?')
      .get(sessionId, actor.id);

    if (existingReg && existingReg.status === 'Registered') {
      throw new ApiError(409, 'You are already registered for this mentoring session.');
    }

    const { activeCount } = db
      .prepare(
        "SELECT COUNT(*) AS activeCount FROM mentoring_registrations WHERE session_id = ? AND status = 'Registered'"
      )
      .get(sessionId);

    if (activeCount >= session.max_participants) {
      throw new ApiError(409, 'This mentoring session is full.');
    }

    const nowIso = new Date().toISOString();
    if (existingReg) {
      db.prepare(
        `UPDATE mentoring_registrations
         SET status = 'Registered', registered_at = ?, cancelled_at = NULL, updated_at = ?
         WHERE id = ?`
      ).run(nowIso, nowIso, existingReg.id);
    } else {
      db.prepare(
        `INSERT INTO mentoring_registrations (
           session_id, student_id, status, registered_at, created_at, updated_at
         ) VALUES (?, ?, 'Registered', ?, ?, ?)`
      ).run(sessionId, actor.id, nowIso, nowIso, nowIso);
    }

    return {
      session: getSessionById(actor, sessionId),
    };
  });

  return registerTx();
}

function cancelSessionRegistration(actor, sessionId) {
  const db = getDb();

  const cancelTx = db.transaction(() => {
    const existingReg = db
      .prepare(
        "SELECT * FROM mentoring_registrations WHERE session_id = ? AND student_id = ? AND status = 'Registered'"
      )
      .get(sessionId, actor.id);

    if (!existingReg) {
      throw new ApiError(404, 'No active registration found for this mentoring session.');
    }

    const nowIso = new Date().toISOString();
    db.prepare(
      `UPDATE mentoring_registrations
       SET status = 'Cancelled', cancelled_at = ?, updated_at = ?
       WHERE id = ?`
    ).run(nowIso, nowIso, existingReg.id);

    return {
      sessionId,
      status: 'Cancelled',
      cancelledAt: nowIso,
    };
  });

  return cancelTx();
}

function getMyMentoringRegistrations(actor) {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT ms.*, u.full_name AS faculty_name,
              (SELECT COUNT(*) FROM mentoring_registrations mr2
               WHERE mr2.session_id = ms.id AND mr2.status = 'Registered') AS registered_count,
              mr.status AS user_reg_status, mr.registered_at
       FROM mentoring_registrations mr
       JOIN mentoring_sessions ms ON ms.id = mr.session_id
       JOIN users u ON u.id = ms.faculty_id
       WHERE mr.student_id = ? AND mr.status = 'Registered'
       ORDER BY ms.session_date ASC, ms.start_time ASC`
    )
    .all(actor.id);

  return rows.map((r) => ({
    ...mapSession(r),
    registeredAt: r.registered_at,
  }));
}

module.exports = {
  listSessions,
  getSessionById,
  createSession,
  updateSession,
  deleteSession,
  registerForSession,
  cancelSessionRegistration,
  getMyMentoringRegistrations,
};
