'use strict';

const { getDb } = require('../database/connection');
const ApiError = require('../utils/ApiError');
const { isNonEmptyString, isValidIsoDate } = require('../utils/validators');
const { formatDisplayDate } = require('../utils/dateFormat');

function mapCompetition(row) {
  return {
    id: row.id,
    title: row.title,
    category: row.category,
    deadline: row.deadline,
    deadlineLabel: formatDisplayDate(`${row.deadline}T00:00:00Z`),
    teamSize: row.team_size,
    prize: row.prize,
    description: row.description,
    status: row.status,
    registered: row.user_reg_status === 'Registered',
    registrationStatus: row.user_reg_status || null,
    createdBy: row.created_by,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function listCompetitions(actor, filters = {}) {
  const db = getDb();
  const conditions = [];
  const params = [actor.id];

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
              (SELECT cr.status FROM competition_registrations cr
               WHERE cr.competition_id = c.id AND cr.user_id = ?) AS user_reg_status
       FROM competitions c
       ${whereClause}
       ORDER BY c.deadline ASC, c.id DESC`
    )
    .all(...params);

  return rows.map(mapCompetition);
}

function createCompetition(actor, payload) {
  const { title, category, deadline, teamSize, prize, description } = payload || {};

  if (!isNonEmptyString(title, 3, 200)) {
    throw new ApiError(400, 'Competition title is required (3–200 characters).');
  }
  if (!isNonEmptyString(category, 2, 80)) {
    throw new ApiError(400, 'Competition category is required.');
  }
  if (!isValidIsoDate(deadline)) {
    throw new ApiError(400, 'Deadline must be a valid YYYY-MM-DD date.');
  }
  if (!isNonEmptyString(teamSize, 1, 80)) {
    throw new ApiError(400, 'Team size is required.');
  }
  if (!isNonEmptyString(prize, 1, 160)) {
    throw new ApiError(400, 'Prize information is required.');
  }
  if (!isNonEmptyString(description, 5, 5000)) {
    throw new ApiError(400, 'Description is required (5–5000 characters).');
  }

  const db = getDb();
  const nowIso = new Date().toISOString();
  const info = db
    .prepare(
      `INSERT INTO competitions (
         title, category, deadline, team_size, prize, description, status, created_by, created_at, updated_at
       ) VALUES (?, ?, ?, ?, ?, ?, 'Open', ?, ?, ?)`
    )
    .run(
      title.trim(),
      category.trim(),
      deadline.trim(),
      teamSize.trim(),
      prize.trim(),
      description.trim(),
      actor.id,
      nowIso,
      nowIso
    );

  const created = db
    .prepare(
      `SELECT c.*, NULL AS user_reg_status FROM competitions c WHERE c.id = ?`
    )
    .get(info.lastInsertRowid);
  return mapCompetition(created);
}

function registerForCompetition(actor, competitionId, teamName = null) {
  const db = getDb();

  const registerTx = db.transaction(() => {
    const comp = db.prepare('SELECT * FROM competitions WHERE id = ?').get(competitionId);
    if (!comp) {
      throw new ApiError(404, 'Competition not found.');
    }
    if (comp.status !== 'Open') {
      throw new ApiError(400, 'Registrations for this competition are closed.');
    }

    const existing = db
      .prepare('SELECT * FROM competition_registrations WHERE competition_id = ? AND user_id = ?')
      .get(competitionId, actor.id);

    if (existing && existing.status === 'Registered') {
      throw new ApiError(409, 'You are already registered for this competition.');
    }

    const nowIso = new Date().toISOString();
    const resolvedTeamName = teamName ? String(teamName).trim() : null;

    if (existing) {
      db.prepare(
        `UPDATE competition_registrations
         SET status = 'Registered', team_name = ?, registered_at = ?, withdrawn_at = NULL, updated_at = ?
         WHERE id = ?`
      ).run(resolvedTeamName, nowIso, nowIso, existing.id);
    } else {
      db.prepare(
        `INSERT INTO competition_registrations (
           competition_id, user_id, team_name, status, registered_at, created_at, updated_at
         ) VALUES (?, ?, ?, 'Registered', ?, ?, ?)`
      ).run(competitionId, actor.id, resolvedTeamName, nowIso, nowIso, nowIso);
    }

    return {
      competitionId,
      userId: actor.id,
      status: 'Registered',
      teamName: resolvedTeamName,
      registeredAt: nowIso,
    };
  });

  return registerTx();
}

function withdrawFromCompetition(actor, competitionId) {
  const db = getDb();

  const withdrawTx = db.transaction(() => {
    const existing = db
      .prepare(
        "SELECT * FROM competition_registrations WHERE competition_id = ? AND user_id = ? AND status = 'Registered'"
      )
      .get(competitionId, actor.id);

    if (!existing) {
      throw new ApiError(404, 'No active registration found for this competition.');
    }

    const nowIso = new Date().toISOString();
    db.prepare(
      `UPDATE competition_registrations
       SET status = 'Withdrawn', withdrawn_at = ?, updated_at = ?
       WHERE id = ?`
    ).run(nowIso, nowIso, existing.id);

    return {
      competitionId,
      status: 'Withdrawn',
      withdrawnAt: nowIso,
    };
  });

  return withdrawTx();
}

module.exports = {
  listCompetitions,
  createCompetition,
  registerForCompetition,
  withdrawFromCompetition,
};
