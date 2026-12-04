'use strict';

const { getDb } = require('../database/connection');
const ApiError = require('../utils/ApiError');
const { ROLES, COURSE_STATUSES, isNonEmptyString, isPositiveInt } = require('../utils/validators');

function mapCourse(row) {
  return {
    id: row.id,
    courseCode: row.course_code,
    courseName: row.course_name,
    description: row.description,
    semester: row.semester,
    academicYear: row.academic_year || null,
    department: row.department,
    facultyId: row.faculty_id,
    facultyName: row.faculty_name || null,
    enrolledCount: Number(row.enrolled_count || 0),
    status: row.status,
    createdBy: row.created_by,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function assertCourseManager(actor, course) {
  if (actor.role !== ROLES.ADMIN && course.faculty_id !== actor.id && course.created_by !== actor.id) {
    throw new ApiError(403, 'You do not have permission to manage this course.');
  }
}

function listCourses(actor, filters = {}) {
  const db = getDb();
  const conditions = [];
  const params = [];

  if (actor.role === ROLES.STUDENT) {
    conditions.push("c.status = 'Active'");
    conditions.push(
      "EXISTS (SELECT 1 FROM course_enrollments ce WHERE ce.course_id = c.id AND ce.student_id = ? AND ce.status = 'Enrolled')"
    );
    params.push(actor.id);
  } else if (![ROLES.ADMIN, ROLES.FACULTY].includes(actor.role)) {
    conditions.push("c.status = 'Active'");
  } else if (filters.status && filters.status !== 'All') {
    if (!COURSE_STATUSES.includes(filters.status)) {
      throw new ApiError(400, `Status must be one of: ${COURSE_STATUSES.join(', ')}.`);
    }
    conditions.push('c.status = ?');
    params.push(filters.status);
  }

  if (actor.role === ROLES.FACULTY && filters.mine !== 'false') {
    conditions.push('(c.faculty_id = ? OR c.created_by = ?)');
    params.push(actor.id, actor.id);
  }

  if (filters.semester && filters.semester !== 'All') {
    conditions.push('c.semester = ?');
    params.push(String(filters.semester).trim());
  }

  if (filters.department && filters.department !== 'All') {
    conditions.push('c.department = ?');
    params.push(String(filters.department).trim());
  }

  if (filters.search && String(filters.search).trim() !== '') {
    const q = `%${String(filters.search).trim()}%`;
    conditions.push(
      '(c.course_code LIKE ? OR c.course_name LIKE ? OR c.description LIKE ? OR u.full_name LIKE ?)'
    );
    params.push(q, q, q, q);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const rows = db
    .prepare(
      `SELECT c.*, u.full_name AS faculty_name,
              (SELECT COUNT(*) FROM course_enrollments ce2
               WHERE ce2.course_id = c.id AND ce2.status = 'Enrolled') AS enrolled_count
       FROM courses c
       JOIN users u ON u.id = c.faculty_id
       ${whereClause}
       ORDER BY c.course_code ASC, c.id DESC`
    )
    .all(...params);

  return rows.map(mapCourse);
}

function getCourseById(actor, courseId) {
  const db = getDb();
  const row = db
    .prepare(
      `SELECT c.*, u.full_name AS faculty_name,
              (SELECT COUNT(*) FROM course_enrollments ce2
               WHERE ce2.course_id = c.id AND ce2.status = 'Enrolled') AS enrolled_count
       FROM courses c
       JOIN users u ON u.id = c.faculty_id
       WHERE c.id = ?`
    )
    .get(courseId);

  if (!row) {
    throw new ApiError(404, 'Course not found.');
  }

  if (actor.role === ROLES.STUDENT) {
    if (row.status !== 'Active') {
      throw new ApiError(403, 'This course is not currently active.');
    }
    const enrolled = db
      .prepare(
        "SELECT id FROM course_enrollments WHERE course_id = ? AND student_id = ? AND status = 'Enrolled'"
      )
      .get(courseId, actor.id);
    if (!enrolled) {
      throw new ApiError(403, 'You are not assigned to this course.');
    }
  } else if (![ROLES.ADMIN, ROLES.FACULTY].includes(actor.role) && row.status !== 'Active') {
    throw new ApiError(403, 'This course is not currently active.');
  }

  return mapCourse(row);
}

function resolveFacultyAssignment(actor, requestedFacultyId) {
  const db = getDb();
  if (requestedFacultyId === undefined || requestedFacultyId === null || requestedFacultyId === '') {
    if (actor.role === ROLES.FACULTY) {
      return actor.id;
    }
    throw new ApiError(400, 'facultyId is required when creating a course as Administrator.');
  }

  if (!isPositiveInt(requestedFacultyId)) {
    throw new ApiError(400, 'facultyId must be a positive integer.');
  }

  const targetId = Number(requestedFacultyId);
  if (actor.role === ROLES.FACULTY && targetId !== actor.id) {
    throw new ApiError(403, 'Faculty can only assign courses to themselves.');
  }

  const faculty = db.prepare('SELECT id, role, status FROM users WHERE id = ?').get(targetId);

  if (!faculty || faculty.status !== 'Active') {
    throw new ApiError(404, 'Assigned faculty account not found or inactive.');
  }
  if (faculty.role !== ROLES.FACULTY) {
    throw new ApiError(400, 'Assigned user must have the Faculty role.');
  }

  return faculty.id;
}

function createCourse(actor, payload) {
  const { courseCode, courseName, description, semester, academicYear, department, facultyId, status } =
    payload || {};

  if (!isNonEmptyString(courseCode, 2, 32)) {
    throw new ApiError(400, 'Course code is required (2–32 characters).');
  }
  if (!isNonEmptyString(courseName, 3, 160)) {
    throw new ApiError(400, 'Course name is required (3–160 characters).');
  }
  if (!isNonEmptyString(description, 5, 3000)) {
    throw new ApiError(400, 'Course description is required (5–3000 characters).');
  }
  if (!isNonEmptyString(semester, 2, 60)) {
    throw new ApiError(400, 'Semester is required.');
  }

  const resolvedStatus = status ? String(status).trim() : 'Active';
  if (!COURSE_STATUSES.includes(resolvedStatus)) {
    throw new ApiError(400, `Status must be one of: ${COURSE_STATUSES.join(', ')}.`);
  }

  const assignedFacultyId = resolveFacultyAssignment(actor, facultyId);
  const normalizedCode = courseCode.trim().toUpperCase();
  const normalizedDept = department ? String(department).trim() : actor.department || null;
  const normalizedAcademicYear = academicYear ? String(academicYear).trim() : null;

  const db = getDb();
  const existing = db.prepare('SELECT id FROM courses WHERE course_code = ?').get(normalizedCode);
  if (existing) {
    throw new ApiError(409, 'A course with this course code already exists.');
  }

  const nowIso = new Date().toISOString();
  const info = db
    .prepare(
      `INSERT INTO courses (
         course_code, course_name, description, semester, academic_year, department,
         faculty_id, created_by, status, created_at, updated_at
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      normalizedCode,
      courseName.trim(),
      description.trim(),
      semester.trim(),
      normalizedAcademicYear,
      normalizedDept,
      assignedFacultyId,
      actor.id,
      resolvedStatus,
      nowIso,
      nowIso
    );

  return getCourseById(actor, info.lastInsertRowid);
}

function updateCourse(actor, courseId, payload) {
  const db = getDb();
  const existing = db.prepare('SELECT * FROM courses WHERE id = ?').get(courseId);
  if (!existing) {
    throw new ApiError(404, 'Course not found.');
  }

  assertCourseManager(actor, existing);

  const nextCode =
    payload?.courseCode !== undefined
      ? String(payload.courseCode).trim().toUpperCase()
      : existing.course_code;
  const nextName =
    payload?.courseName !== undefined ? String(payload.courseName).trim() : existing.course_name;
  const nextDesc =
    payload?.description !== undefined ? String(payload.description).trim() : existing.description;
  const nextSemester =
    payload?.semester !== undefined ? String(payload.semester).trim() : existing.semester;
  const nextAcademicYear =
    payload?.academicYear !== undefined
      ? String(payload.academicYear).trim() || null
      : existing.academic_year;
  const nextDept =
    payload?.department !== undefined
      ? String(payload.department).trim() || null
      : existing.department;
  const nextStatus = payload?.status !== undefined ? String(payload.status).trim() : existing.status;

  if (!isNonEmptyString(nextCode, 2, 32)) {
    throw new ApiError(400, 'Course code must be between 2 and 32 characters.');
  }
  if (!isNonEmptyString(nextName, 3, 160)) {
    throw new ApiError(400, 'Course name must be between 3 and 160 characters.');
  }
  if (!isNonEmptyString(nextDesc, 5, 3000)) {
    throw new ApiError(400, 'Course description must be between 5 and 3000 characters.');
  }
  if (!isNonEmptyString(nextSemester, 2, 60)) {
    throw new ApiError(400, 'Semester is required.');
  }
  if (!COURSE_STATUSES.includes(nextStatus)) {
    throw new ApiError(400, `Status must be one of: ${COURSE_STATUSES.join(', ')}.`);
  }

  if (nextCode !== existing.course_code) {
    const dup = db
      .prepare('SELECT id FROM courses WHERE course_code = ? AND id != ?')
      .get(nextCode, courseId);
    if (dup) {
      throw new ApiError(409, 'A course with this course code already exists.');
    }
  }

  let nextFacultyId = existing.faculty_id;
  if (payload?.facultyId !== undefined) {
    nextFacultyId = resolveFacultyAssignment(actor, payload.facultyId);
  }

  const nowIso = new Date().toISOString();
  db.prepare(
    `UPDATE courses
     SET course_code = ?, course_name = ?, description = ?, semester = ?, academic_year = ?,
         department = ?, faculty_id = ?, status = ?, updated_at = ?
     WHERE id = ?`
  ).run(
    nextCode,
    nextName,
    nextDesc,
    nextSemester,
    nextAcademicYear,
    nextDept,
    nextFacultyId,
    nextStatus,
    nowIso,
    courseId
  );

  return getCourseById(actor, courseId);
}

function deleteCourse(actor, courseId) {
  const db = getDb();
  const existing = db.prepare('SELECT * FROM courses WHERE id = ?').get(courseId);
  if (!existing) {
    throw new ApiError(404, 'Course not found.');
  }

  assertCourseManager(actor, existing);

  db.prepare('DELETE FROM courses WHERE id = ?').run(courseId);
}

function listCourseStudents(actor, courseId) {
  const db = getDb();
  const course = db.prepare('SELECT * FROM courses WHERE id = ?').get(courseId);
  if (!course) {
    throw new ApiError(404, 'Course not found.');
  }
  assertCourseManager(actor, course);

  const rows = db
    .prepare(
      `SELECT ce.id AS enrollment_id, ce.enrolled_at, ce.status AS enrollment_status,
              u.id, u.full_name, u.email, u.institutional_id, u.department, u.status
       FROM course_enrollments ce
       JOIN users u ON u.id = ce.student_id
       WHERE ce.course_id = ? AND ce.status = 'Enrolled'
       ORDER BY u.full_name ASC`
    )
    .all(courseId);

  return rows.map((r) => ({
    enrollmentId: r.enrollment_id,
    studentId: r.id,
    fullName: r.full_name,
    email: r.email,
    institutionalId: r.institutional_id,
    department: r.department,
    accountStatus: r.status,
    enrolledAt: r.enrolled_at,
  }));
}

function assignStudentsToCourse(actor, courseId, studentIdsInput) {
  const rawList = Array.isArray(studentIdsInput) ? studentIdsInput : [studentIdsInput];
  if (rawList.length === 0) {
    throw new ApiError(400, 'Please select at least one student to assign.');
  }

  const normalizedIds = [];
  const seen = new Set();
  for (const rawId of rawList) {
    if (!isPositiveInt(rawId)) {
      throw new ApiError(400, 'All selected student IDs must be valid positive integers.');
    }
    const numId = Number(rawId);
    if (!seen.has(numId)) {
      seen.add(numId);
      normalizedIds.push(numId);
    }
  }

  const db = getDb();

  const assignTx = db.transaction(() => {
    const course = db.prepare('SELECT * FROM courses WHERE id = ?').get(courseId);
    if (!course) {
      throw new ApiError(404, 'Course not found.');
    }
    assertCourseManager(actor, course);

    const nowIso = new Date().toISOString();
    const assigned = [];

    for (const targetStudentId of normalizedIds) {
      const student = db
        .prepare(
          'SELECT id, full_name, email, institutional_id, department, role, status FROM users WHERE id = ?'
        )
        .get(targetStudentId);

      if (!student || student.role !== ROLES.STUDENT) {
        throw new ApiError(404, `Student account (ID ${targetStudentId}) not found.`);
      }
      if (student.status !== 'Active') {
        throw new ApiError(400, `Cannot assign inactive student (${student.full_name}) to a course.`);
      }

      const existing = db
        .prepare('SELECT * FROM course_enrollments WHERE course_id = ? AND student_id = ?')
        .get(courseId, targetStudentId);

      if (existing && existing.status === 'Enrolled') {
        throw new ApiError(409, `${student.full_name} is already assigned to this course.`);
      }

      if (existing) {
        db.prepare(
          `UPDATE course_enrollments
           SET status = 'Enrolled', assigned_by = ?, enrolled_at = ?, updated_at = ?
           WHERE id = ?`
        ).run(actor.id, nowIso, nowIso, existing.id);
      } else {
        db.prepare(
          `INSERT INTO course_enrollments (
             course_id, student_id, assigned_by, status, enrolled_at, created_at, updated_at
           ) VALUES (?, ?, ?, 'Enrolled', ?, ?, ?)`
        ).run(courseId, targetStudentId, actor.id, nowIso, nowIso, nowIso);
      }

      assigned.push({
        courseId,
        studentId: targetStudentId,
        fullName: student.full_name,
        email: student.email,
        institutionalId: student.institutional_id,
        status: 'Enrolled',
        enrolledAt: nowIso,
      });
    }

    return assigned;
  });

  return assignTx();
}

function assignStudentToCourse(actor, courseId, studentId) {
  const [enrollment] = assignStudentsToCourse(actor, courseId, [studentId]);
  return enrollment;
}

function removeStudentFromCourse(actor, courseId, studentId) {
  const db = getDb();
  const course = db.prepare('SELECT * FROM courses WHERE id = ?').get(courseId);
  if (!course) {
    throw new ApiError(404, 'Course not found.');
  }
  assertCourseManager(actor, course);

  const existing = db
    .prepare("SELECT id FROM course_enrollments WHERE course_id = ? AND student_id = ? AND status = 'Enrolled'")
    .get(courseId, studentId);

  if (!existing) {
    throw new ApiError(404, 'Student is not currently enrolled in this course.');
  }

  const nowIso = new Date().toISOString();
  db.prepare("UPDATE course_enrollments SET status = 'Dropped', updated_at = ? WHERE id = ?").run(
    nowIso,
    existing.id
  );
}

module.exports = {
  listCourses,
  getCourseById,
  createCourse,
  updateCourse,
  deleteCourse,
  listCourseStudents,
  assignStudentToCourse,
  assignStudentsToCourse,
  removeStudentFromCourse,
};
