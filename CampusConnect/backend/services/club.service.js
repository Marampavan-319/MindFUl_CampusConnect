'use strict';

const { getDb } = require('../database/connection');
const ApiError = require('../utils/ApiError');
const { ROLES, MEMBERSHIP_STATUSES, isNonEmptyString, isPositiveInt } = require('../utils/validators');

function mapClub(row) {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    category: row.category,
    schedule: row.schedule,
    coordinatorId: row.coordinator_id,
    coordinator: row.coordinator_name,
    memberCount: Number(row.member_count || 0),
    membershipStatus: row.user_membership_status || null,
    joined: row.user_membership_status === 'Approved',
    status: row.status,
    createdBy: row.created_by,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function listClubs(actor, filters = {}) {
  const db = getDb();
  const conditions = ["c.status = 'Active'"];
  const params = [actor.id];

  if (filters.category && filters.category !== 'All') {
    conditions.push('c.category = ?');
    params.push(filters.category);
  }

  if (filters.search && String(filters.search).trim() !== '') {
    const q = `%${String(filters.search).trim()}%`;
    conditions.push('(c.name LIKE ? OR c.category LIKE ? OR c.description LIKE ? OR c.coordinator_name LIKE ?)');
    params.push(q, q, q, q);
  }

  const rows = db
    .prepare(
      `SELECT c.*,
              (SELECT COUNT(*) FROM club_memberships cm
               WHERE cm.club_id = c.id AND cm.status = 'Approved') AS member_count,
              (SELECT cm2.status FROM club_memberships cm2
               WHERE cm2.club_id = c.id AND cm2.user_id = ?
               ORDER BY cm2.id DESC LIMIT 1) AS user_membership_status
       FROM clubs c
       WHERE ${conditions.join(' AND ')}
       ORDER BY c.name ASC`
    )
    .all(...params);

  return rows.map(mapClub);
}

function getClubById(actor, clubId) {
  const db = getDb();
  const row = db
    .prepare(
      `SELECT c.*,
              (SELECT COUNT(*) FROM club_memberships cm
               WHERE cm.club_id = c.id AND cm.status = 'Approved') AS member_count,
              (SELECT cm2.status FROM club_memberships cm2
               WHERE cm2.club_id = c.id AND cm2.user_id = ?
               ORDER BY cm2.id DESC LIMIT 1) AS user_membership_status
       FROM clubs c
       WHERE c.id = ?`
    )
    .get(actor.id, clubId);

  if (!row) {
    throw new ApiError(404, 'Club not found.');
  }

  return mapClub(row);
}

function createClub(actor, payload) {
  const { name, description, category, schedule, coordinatorId, coordinatorName } = payload || {};

  if (!isNonEmptyString(name, 2, 140)) {
    throw new ApiError(400, 'Club name is required (2–140 characters).');
  }
  if (!isNonEmptyString(description, 5, 2000)) {
    throw new ApiError(400, 'Club description is required (5–2000 characters).');
  }
  if (!isNonEmptyString(category, 2, 80)) {
    throw new ApiError(400, 'Club category is required.');
  }

  const db = getDb();
  let resolvedCoordinatorId = null;
  let resolvedCoordinatorName = coordinatorName ? String(coordinatorName).trim() : '';

  if (coordinatorId !== undefined && coordinatorId !== null && coordinatorId !== '') {
    if (!isPositiveInt(coordinatorId)) {
      throw new ApiError(400, 'coordinatorId must be a valid positive integer.');
    }
    const coord = db
      .prepare('SELECT id, full_name, role, status FROM users WHERE id = ?')
      .get(Number(coordinatorId));
    if (!coord || coord.status !== 'Active') {
      throw new ApiError(404, 'Assigned coordinator account not found or inactive.');
    }
    if (![ROLES.COORDINATOR, ROLES.FACULTY].includes(coord.role)) {
      throw new ApiError(400, 'Assigned coordinator must have Student Coordinator or Faculty role.');
    }
    resolvedCoordinatorId = coord.id;
    resolvedCoordinatorName = resolvedCoordinatorName || coord.full_name;
  } else if (actor.role === ROLES.COORDINATOR) {
    resolvedCoordinatorId = actor.id;
    resolvedCoordinatorName = resolvedCoordinatorName || actor.fullName;
  }

  if (!isNonEmptyString(resolvedCoordinatorName, 2, 120)) {
    resolvedCoordinatorName = actor.fullName;
  }

  const existing = db.prepare('SELECT id FROM clubs WHERE name = ?').get(name.trim());
  if (existing) {
    throw new ApiError(409, 'A club with this name already exists.');
  }

  const nowIso = new Date().toISOString();
  const info = db
    .prepare(
      `INSERT INTO clubs (
         name, description, category, schedule, coordinator_id, coordinator_name, created_by, status, created_at, updated_at
       ) VALUES (?, ?, ?, ?, ?, ?, ?, 'Active', ?, ?)`
    )
    .run(
      name.trim(),
      description.trim(),
      category.trim(),
      schedule ? String(schedule).trim() : null,
      resolvedCoordinatorId,
      resolvedCoordinatorName,
      actor.id,
      nowIso,
      nowIso
    );

  return getClubById(actor, info.lastInsertRowid);
}

function requestJoinClub(actor, clubId) {
  const db = getDb();

  const joinTx = db.transaction(() => {
    const club = db.prepare("SELECT * FROM clubs WHERE id = ? AND status = 'Active'").get(clubId);
    if (!club) {
      throw new ApiError(404, 'Club not found or inactive.');
    }

    const activeMembership = db
      .prepare(
        "SELECT id, status FROM club_memberships WHERE club_id = ? AND user_id = ? AND status IN ('Pending', 'Approved')"
      )
      .get(clubId, actor.id);

    if (activeMembership) {
      if (activeMembership.status === 'Approved') {
        throw new ApiError(409, 'You are already an approved member of this club.');
      }
      throw new ApiError(409, 'You already have a pending membership request for this club.');
    }

    const nowIso = new Date().toISOString();
    const info = db
      .prepare(
        `INSERT INTO club_memberships (club_id, user_id, status, created_at, updated_at)
         VALUES (?, ?, 'Pending', ?, ?)`
      )
      .run(clubId, actor.id, nowIso, nowIso);

    const created = db.prepare('SELECT * FROM club_memberships WHERE id = ?').get(info.lastInsertRowid);
    return {
      membershipId: created.id,
      clubId: created.club_id,
      clubName: club.name,
      userId: created.user_id,
      status: created.status,
      requestedAt: created.created_at,
    };
  });

  return joinTx();
}

function getJoinedClubs(actor) {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT c.*, cm.id AS membership_id, cm.status AS user_membership_status, cm.joined_at,
              (SELECT COUNT(*) FROM club_memberships cm_cnt
               WHERE cm_cnt.club_id = c.id AND cm_cnt.status = 'Approved') AS member_count
       FROM club_memberships cm
       JOIN clubs c ON c.id = cm.club_id
       WHERE cm.user_id = ? AND cm.status = 'Approved' AND c.status = 'Active'
       ORDER BY cm.joined_at DESC, c.name ASC`
    )
    .all(actor.id);

  return rows.map((row) => ({
    ...mapClub(row),
    membershipId: row.membership_id,
    joinedAt: row.joined_at,
  }));
}

function listClubRequests(actor, filters = {}) {
  const db = getDb();
  const conditions = [];
  const params = [];

  if (filters.clubId) {
    conditions.push('cm.club_id = ?');
    params.push(Number(filters.clubId));
  }

  if (filters.status && filters.status !== 'All') {
    if (!MEMBERSHIP_STATUSES.includes(filters.status)) {
      throw new ApiError(400, `Invalid status. Allowed: ${MEMBERSHIP_STATUSES.join(', ')}.`);
    }
    conditions.push('cm.status = ?');
    params.push(filters.status);
  }

  if (actor.role === ROLES.COORDINATOR) {
    conditions.push('(c.coordinator_id = ? OR c.coordinator_id IS NULL)');
    params.push(actor.id);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const rows = db
    .prepare(
      `SELECT cm.*, c.name AS club_name, c.category AS club_category, c.coordinator_id,
              u.full_name AS student_name, u.email AS student_email,
              u.institutional_id AS student_institutional_id, u.department AS student_department,
              d.full_name AS decided_by_name
       FROM club_memberships cm
       JOIN clubs c ON c.id = cm.club_id
       JOIN users u ON u.id = cm.user_id
       LEFT JOIN users d ON d.id = cm.decided_by
       ${whereClause}
       ORDER BY cm.created_at DESC, cm.id DESC`
    )
    .all(...params);

  return rows.map((r) => ({
    id: r.id,
    clubId: r.club_id,
    clubName: r.club_name,
    clubCategory: r.club_category,
    userId: r.user_id,
    studentName: r.student_name,
    studentEmail: r.student_email,
    studentInstitutionalId: r.student_institutional_id,
    studentDepartment: r.student_department,
    status: r.status,
    decidedBy: r.decided_by,
    decidedByName: r.decided_by_name || null,
    decisionNote: r.decision_note,
    decidedAt: r.decided_at,
    joinedAt: r.joined_at,
    leftAt: r.left_at,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  }));
}

function decideClubRequest(actor, membershipId, payload) {
  const decision = payload?.decision || payload?.status;
  const note = payload?.note ? String(payload.note).trim() : null;

  if (!['Approved', 'Rejected'].includes(decision)) {
    throw new ApiError(400, 'Decision must be Approved or Rejected.');
  }

  const db = getDb();

  const decideTx = db.transaction(() => {
    const reqRow = db
      .prepare(
        `SELECT cm.*, c.name AS club_name, c.coordinator_id
         FROM club_memberships cm
         JOIN clubs c ON c.id = cm.club_id
         WHERE cm.id = ?`
      )
      .get(membershipId);

    if (!reqRow) {
      throw new ApiError(404, 'Club membership request not found.');
    }

    if (
      actor.role === ROLES.COORDINATOR &&
      reqRow.coordinator_id !== null &&
      reqRow.coordinator_id !== actor.id
    ) {
      throw new ApiError(403, 'You can only manage requests for clubs assigned to you.');
    }

    if (reqRow.status !== 'Pending') {
      throw new ApiError(409, `Cannot update request because its status is already ${reqRow.status}.`);
    }

    const nowIso = new Date().toISOString();
    const joinedAt = decision === 'Approved' ? nowIso : null;

    db.prepare(
      `UPDATE club_memberships
       SET status = ?, decided_by = ?, decision_note = ?, decided_at = ?, joined_at = ?, updated_at = ?
       WHERE id = ?`
    ).run(decision, actor.id, note, nowIso, joinedAt, nowIso, membershipId);

    db.prepare(
      `INSERT INTO notifications (user_id, title, category, detail, created_at, updated_at)
       VALUES (?, ?, 'Clubs', ?, ?, ?)`
    ).run(
      reqRow.user_id,
      `Club Membership ${decision}: ${reqRow.club_name}`,
      decision === 'Approved'
        ? `Your request to join ${reqRow.club_name} was approved by ${actor.fullName}.`
        : `Your request to join ${reqRow.club_name} was rejected by ${actor.fullName}.`,
      nowIso,
      nowIso
    );

    return {
      id: reqRow.id,
      clubId: reqRow.club_id,
      clubName: reqRow.club_name,
      userId: reqRow.user_id,
      status: decision,
      decidedBy: actor.id,
      decidedByName: actor.fullName,
      decisionNote: note,
      decidedAt: nowIso,
      joinedAt,
    };
  });

  return decideTx();
}

function leaveClub(actor, clubId) {
  const db = getDb();

  const leaveTx = db.transaction(() => {
    const active = db
      .prepare(
        "SELECT id FROM club_memberships WHERE club_id = ? AND user_id = ? AND status = 'Approved'"
      )
      .get(clubId, actor.id);

    if (!active) {
      throw new ApiError(404, 'You are not currently an active member of this club.');
    }

    const nowIso = new Date().toISOString();
    db.prepare(
      `UPDATE club_memberships
       SET status = 'Left', left_at = ?, updated_at = ?
       WHERE id = ?`
    ).run(nowIso, nowIso, active.id);

    return {
      membershipId: active.id,
      clubId,
      status: 'Left',
      leftAt: nowIso,
    };
  });

  return leaveTx();
}

function removeClubMember(actor, clubId, targetUserId, note = null) {
  const db = getDb();

  const removeTx = db.transaction(() => {
    const club = db.prepare('SELECT id, name, coordinator_id FROM clubs WHERE id = ?').get(clubId);
    if (!club) {
      throw new ApiError(404, 'Club not found.');
    }

    if (
      actor.role === ROLES.COORDINATOR &&
      club.coordinator_id !== null &&
      club.coordinator_id !== actor.id
    ) {
      throw new ApiError(403, 'You can only manage members for clubs assigned to you.');
    }

    const active = db
      .prepare(
        "SELECT id FROM club_memberships WHERE club_id = ? AND user_id = ? AND status = 'Approved'"
      )
      .get(clubId, targetUserId);

    if (!active) {
      throw new ApiError(404, 'Active club membership not found for this user.');
    }

    const nowIso = new Date().toISOString();
    db.prepare(
      `UPDATE club_memberships
       SET status = 'Left', decided_by = ?, decision_note = ?, left_at = ?, updated_at = ?
       WHERE id = ?`
    ).run(actor.id, note || 'Removed by coordinator', nowIso, nowIso, active.id);

    return {
      membershipId: active.id,
      clubId,
      userId: targetUserId,
      status: 'Left',
      leftAt: nowIso,
    };
  });

  return removeTx();
}

module.exports = {
  listClubs,
  getClubById,
  createClub,
  requestJoinClub,
  getJoinedClubs,
  listClubRequests,
  decideClubRequest,
  leaveClub,
  removeClubMember,
};
