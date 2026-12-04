'use strict';

const { getDb } = require('../database/connection');
const ApiError = require('../utils/ApiError');
const { sanitizeUser } = require('./auth.service');
const userService = require('./user.service');
const { ROLES, USER_STATUSES, isNonEmptyString } = require('../utils/validators');
const { formatDisplayDate } = require('../utils/dateFormat');

function listUsersByRole(targetRole, filters = {}) {
  const db = getDb();
  const conditions = ['role = ?'];
  const params = [targetRole];

  if (filters.status && filters.status !== 'All') {
    if (!USER_STATUSES.includes(filters.status)) {
      throw new ApiError(400, `Status must be one of: ${USER_STATUSES.join(', ')}.`);
    }
    conditions.push('status = ?');
    params.push(filters.status);
  }

  if (filters.search && String(filters.search).trim() !== '') {
    const q = `%${String(filters.search).trim()}%`;
    conditions.push('(full_name LIKE ? OR institutional_id LIKE ? OR email LIKE ? OR department LIKE ?)');
    params.push(q, q, q, q);
  }

  const rows = db
    .prepare(
      `SELECT id, full_name, email, institutional_id, role, department, status, created_by, created_at, updated_at
       FROM users
       WHERE ${conditions.join(' AND ')}
       ORDER BY created_at DESC, id DESC`
    )
    .all(...params);

  return rows.map(sanitizeUser);
}

async function createAccountByRole(actor, targetRole, payload) {
  if (payload?.role !== undefined && payload.role !== targetRole) {
    throw new ApiError(400, `This endpoint only creates ${targetRole} accounts.`);
  }
  if (!isNonEmptyString(payload?.institutionalId, 2, 64)) {
    throw new ApiError(400, `Institutional ID is required for ${targetRole} accounts.`);
  }
  if (!isNonEmptyString(payload?.department, 2, 120)) {
    throw new ApiError(400, `Department is required for ${targetRole} accounts.`);
  }

  return userService.createUser(actor, {
    ...payload,
    role: targetRole,
  });
}

function getUserByRoleAndId(targetRole, userId) {
  const db = getDb();
  const row = db
    .prepare(
      `SELECT id, full_name, email, institutional_id, role, department, status, created_by, created_at, updated_at
       FROM users
       WHERE id = ? AND role = ?`
    )
    .get(userId, targetRole);

  if (!row) {
    throw new ApiError(404, `${targetRole} account not found.`);
  }

  return sanitizeUser(row);
}

function updateUserByRole(targetRole, userId, payload) {
  if (payload?.role !== undefined && payload.role !== targetRole) {
    throw new ApiError(403, `${targetRole} role cannot be changed through this endpoint.`);
  }

  const db = getDb();
  const existing = db
    .prepare('SELECT * FROM users WHERE id = ? AND role = ?')
    .get(userId, targetRole);

  if (!existing) {
    throw new ApiError(404, `${targetRole} account not found.`);
  }

  const nextName =
    payload?.fullName !== undefined ? String(payload.fullName).trim() : existing.full_name;
  if (!isNonEmptyString(nextName, 2, 120)) {
    throw new ApiError(400, 'Full name must be between 2 and 120 characters.');
  }

  const nextInstId =
    payload?.institutionalId !== undefined
      ? String(payload.institutionalId).trim() || null
      : existing.institutional_id;
  if (nextInstId && nextInstId !== existing.institutional_id) {
    const duplicate = db
      .prepare('SELECT id FROM users WHERE institutional_id = ? AND id != ?')
      .get(nextInstId, userId);
    if (duplicate) {
      throw new ApiError(409, 'An account with this institutional ID already exists.');
    }
  }

  const nextDept =
    payload?.department !== undefined
      ? String(payload.department).trim() || null
      : existing.department;

  const nextStatus = payload?.status !== undefined ? String(payload.status).trim() : existing.status;
  if (!USER_STATUSES.includes(nextStatus)) {
    throw new ApiError(400, `Status must be one of: ${USER_STATUSES.join(', ')}.`);
  }

  const nowIso = new Date().toISOString();
  db.prepare(
    `UPDATE users
     SET full_name = ?, institutional_id = ?, department = ?, status = ?, updated_at = ?
     WHERE id = ? AND role = ?`
  ).run(nextName, nextInstId, nextDept, nextStatus, nowIso, userId, targetRole);

  return getUserByRoleAndId(targetRole, userId);
}

function deactivateUserByRole(targetRole, userId) {
  const db = getDb();

  const deactivateTx = db.transaction(() => {
    const existing = db
      .prepare('SELECT id, status FROM users WHERE id = ? AND role = ?')
      .get(userId, targetRole);

    if (!existing) {
      throw new ApiError(404, `${targetRole} account not found.`);
    }

    const nowIso = new Date().toISOString();
    db.prepare('UPDATE users SET status = ?, updated_at = ? WHERE id = ? AND role = ?').run(
      'Inactive',
      nowIso,
      userId,
      targetRole
    );

    return getUserByRoleAndId(targetRole, userId);
  });

  return deactivateTx();
}

function getStudentOverview(studentId) {
  const student = getUserByRoleAndId(ROLES.STUDENT, studentId);
  const db = getDb();

  const eventRegistrations = db
    .prepare(
      `SELECT er.id AS registration_id, er.status AS registration_status, er.checked_in,
              er.registered_at, er.cancelled_at,
              e.id AS event_id, e.title, e.category, e.event_date, e.event_time, e.venue, e.status AS event_status
       FROM event_registrations er
       JOIN events e ON e.id = er.event_id
       WHERE er.user_id = ?
       ORDER BY er.registered_at DESC, er.id DESC`
    )
    .all(studentId)
    .map((r) => ({
      registrationId: r.registration_id,
      registrationStatus: r.registration_status,
      checkedIn: Boolean(r.checked_in),
      registeredAt: r.registered_at,
      cancelledAt: r.cancelled_at,
      event: {
        id: r.event_id,
        title: r.title,
        category: r.category,
        date: r.event_date,
        dateLabel: formatDisplayDate(`${r.event_date}T00:00:00Z`),
        time: r.event_time,
        venue: r.venue,
        status: r.event_status,
      },
    }));

  const clubMemberships = db
    .prepare(
      `SELECT cm.id AS membership_id, cm.status, cm.joined_at, cm.left_at, cm.decided_at, cm.decision_note,
              cm.created_at AS requested_at,
              c.id AS club_id, c.name AS club_name, c.category AS club_category, c.coordinator_name
       FROM club_memberships cm
       JOIN clubs c ON c.id = cm.club_id
       WHERE cm.user_id = ?
       ORDER BY cm.created_at DESC, cm.id DESC`
    )
    .all(studentId)
    .map((m) => ({
      membershipId: m.membership_id,
      status: m.status,
      requestedAt: m.requested_at,
      joinedAt: m.joined_at,
      leftAt: m.left_at,
      decidedAt: m.decided_at,
      decisionNote: m.decision_note,
      club: {
        id: m.club_id,
        name: m.club_name,
        category: m.club_category,
        coordinator: m.coordinator_name,
      },
    }));

  const courses = db
    .prepare(
      `SELECT c.*, u.full_name AS faculty_name, ce.enrolled_at
       FROM course_enrollments ce
       JOIN courses c ON c.id = ce.course_id
       JOIN users u ON u.id = c.faculty_id
       WHERE ce.student_id = ? AND ce.status = 'Enrolled' AND c.status = 'Active'
       ORDER BY c.course_code ASC`
    )
    .all(studentId)
    .map((c) => ({
      id: c.id,
      courseCode: c.course_code,
      courseName: c.course_name,
      description: c.description,
      semester: c.semester,
      academicYear: c.academic_year || null,
      department: c.department,
      facultyId: c.faculty_id,
      facultyName: c.faculty_name,
      enrolledAt: c.enrolled_at,
      status: c.status,
    }));

  const mentoringRegistrations = db
    .prepare(
      `SELECT mr.id AS registration_id, mr.status AS registration_status, mr.registered_at,
              ms.id AS session_id, ms.title, ms.session_date, ms.start_time, ms.end_time, ms.status AS session_status
       FROM mentoring_registrations mr
       JOIN mentoring_sessions ms ON ms.id = mr.session_id
       WHERE mr.student_id = ?
       ORDER BY mr.registered_at DESC`
    )
    .all(studentId)
    .map((m) => ({
      registrationId: m.registration_id,
      status: m.registration_status,
      registeredAt: m.registered_at,
      session: {
        id: m.session_id,
        title: m.title,
        date: m.session_date,
        startTime: m.start_time,
        endTime: m.end_time,
        status: m.session_status,
      },
    }));

  return {
    student,
    eventRegistrations,
    clubMemberships,
    courses,
    mentoringRegistrations,
  };
}

module.exports = {
  listStudents: (filters) => listUsersByRole(ROLES.STUDENT, filters),
  createStudent: (actor, payload) => createAccountByRole(actor, ROLES.STUDENT, payload),
  getStudentById: (id) => getUserByRoleAndId(ROLES.STUDENT, id),
  updateStudent: (id, payload) => updateUserByRole(ROLES.STUDENT, id, payload),
  deactivateStudent: (id) => deactivateUserByRole(ROLES.STUDENT, id),
  getStudentOverview,

  listCoordinators: (filters) => listUsersByRole(ROLES.COORDINATOR, filters),
  createCoordinator: (actor, payload) => createAccountByRole(actor, ROLES.COORDINATOR, payload),
  getCoordinatorById: (id) => getUserByRoleAndId(ROLES.COORDINATOR, id),
  updateCoordinator: (id, payload) => updateUserByRole(ROLES.COORDINATOR, id, payload),
  deactivateCoordinator: (id) => deactivateUserByRole(ROLES.COORDINATOR, id),
};
