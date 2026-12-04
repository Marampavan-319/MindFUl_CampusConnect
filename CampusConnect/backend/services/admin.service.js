'use strict';

const { getDb } = require('../database/connection');
const ApiError = require('../utils/ApiError');
const userService = require('./user.service');
const { ROLES, isNonEmptyString } = require('../utils/validators');

async function createAccountWithRole(actor, targetRole, payload, { requireInstitutionalId = false } = {}) {
  const { institutionalId, department } = payload || {};

  if (requireInstitutionalId && !isNonEmptyString(institutionalId, 2, 64)) {
    throw new ApiError(400, `Institutional ID is required for ${targetRole} accounts.`);
  }
  if (!isNonEmptyString(department, 2, 120)) {
    throw new ApiError(400, `Department is required for ${targetRole} accounts.`);
  }

  return userService.createUser(actor, {
    ...payload,
    role: targetRole,
  });
}

function getDashboardStats() {
  const db = getDb();

  const userCounts = db
    .prepare(
      `SELECT
         COUNT(*) AS totalUsers,
         SUM(CASE WHEN role = ? THEN 1 ELSE 0 END) AS facultyCount,
         SUM(CASE WHEN role = ? THEN 1 ELSE 0 END) AS studentCount,
         SUM(CASE WHEN role = ? THEN 1 ELSE 0 END) AS coordinatorCount,
         SUM(CASE WHEN role = ? THEN 1 ELSE 0 END) AS adminCount
       FROM users`
    )
    .get(ROLES.FACULTY, ROLES.STUDENT, ROLES.COORDINATOR, ROLES.ADMIN);

  const eventCounts = db
    .prepare(
      `SELECT
         SUM(CASE WHEN status = 'Approved' THEN 1 ELSE 0 END) AS upcomingEvents,
         SUM(CASE WHEN status = 'Pending' THEN 1 ELSE 0 END) AS pendingApprovals
       FROM events`
    )
    .get();

  const feedbackRow = db.prepare('SELECT COUNT(*) AS feedbackCount FROM feedback').get();
  const clubsRow = db.prepare("SELECT COUNT(*) AS activeClubs FROM clubs WHERE status = 'Active'").get();

  return {
    totalUsers: Number(userCounts?.totalUsers || 0),
    facultyCount: Number(userCounts?.facultyCount || 0),
    studentCount: Number(userCounts?.studentCount || 0),
    coordinatorCount: Number(userCounts?.coordinatorCount || 0),
    adminCount: Number(userCounts?.adminCount || 0),
    upcomingEvents: Number(eventCounts?.upcomingEvents || 0),
    pendingApprovals: Number(eventCounts?.pendingApprovals || 0),
    feedbackCount: Number(feedbackRow?.feedbackCount || 0),
    activeClubs: Number(clubsRow?.activeClubs || 0),
  };
}

module.exports = {
  createAccountWithRole,
  getDashboardStats,
};
