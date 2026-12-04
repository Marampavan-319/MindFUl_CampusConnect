'use strict';

const ROLES = Object.freeze({
  ADMIN: 'Administrator',
  FACULTY: 'Faculty',
  COORDINATOR: 'Student Coordinator',
  STUDENT: 'Student',
});

const VALID_ROLES = Object.values(ROLES);
const USER_STATUSES = ['Active', 'Inactive'];
const ANNOUNCEMENT_CATEGORIES = ['Academic', 'Event', 'Department', 'Campus'];
const ANNOUNCEMENT_STATUSES = ['Draft', 'Published'];
const COURSE_STATUSES = ['Active', 'Inactive'];
const MENTORING_STATUSES = ['Scheduled', 'Completed', 'Cancelled'];
const EVENT_CATEGORIES = ['Technical', 'Cultural', 'Academic', 'Workshop'];
const EVENT_STATUSES = ['Pending', 'Approved', 'Rejected'];
const MEMBERSHIP_STATUSES = ['Pending', 'Approved', 'Rejected', 'Left'];
const LOST_FOUND_TYPES = ['Lost', 'Found'];
const LOST_FOUND_STATUSES = ['Open', 'Resolved'];
const FEEDBACK_STATUSES = ['Pending', 'Reviewed'];

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

function isNonEmptyString(val, min = 1, max = 5000) {
  return typeof val === 'string' && val.trim().length >= min && val.trim().length <= max;
}

function isValidEmail(val) {
  return typeof val === 'string' && EMAIL_REGEX.test(val.trim());
}

function isValidPassword(val) {
  return typeof val === 'string' && val.length >= 8 && val.length <= 128;
}

function isPositiveInt(val) {
  const n = Number(val);
  return Number.isInteger(n) && n > 0;
}

function isValidIsoDate(val) {
  if (typeof val !== 'string' || !ISO_DATE_REGEX.test(val.trim())) return false;
  const d = new Date(`${val.trim()}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === val.trim();
}

module.exports = {
  ROLES,
  VALID_ROLES,
  USER_STATUSES,
  ANNOUNCEMENT_CATEGORIES,
  ANNOUNCEMENT_STATUSES,
  COURSE_STATUSES,
  MENTORING_STATUSES,
  EVENT_CATEGORIES,
  EVENT_STATUSES,
  MEMBERSHIP_STATUSES,
  LOST_FOUND_TYPES,
  LOST_FOUND_STATUSES,
  FEEDBACK_STATUSES,
  isNonEmptyString,
  isValidEmail,
  isValidPassword,
  isPositiveInt,
  isValidIsoDate,
};
