'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

// Configure isolated temporary paths before importing app/env
const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'campusconnect-test-'));
const testDbPath = path.join(tmpDir, 'campusconnect.sqlite');
const testSessionDbPath = path.join(tmpDir, 'sessions.sqlite');

process.env.NODE_ENV = 'development';
process.env.DB_PATH = testDbPath;
process.env.SESSION_DB_PATH = testSessionDbPath;
process.env.SESSION_SECRET = 'test_session_secret_for_campusconnect_verification_only';
process.env.BCRYPT_SALT_ROUNDS = '4'; // Fast hashing for automated tests only
process.env.COOKIE_SECURE = 'false';

const { getDb, initializeDatabase, closeDb } = require('../database/connection');
const { createApp } = require('../app');

class CookieClient {
  constructor(baseUrl) {
    this.baseUrl = baseUrl;
    this.cookies = new Map();
  }

  _updateCookies(response) {
    const setCookies = response.headers.getSetCookie
      ? response.headers.getSetCookie()
      : [];
    for (const header of setCookies) {
      const [pair] = header.split(';');
      const eqIdx = pair.indexOf('=');
      if (eqIdx > 0) {
        const name = pair.slice(0, eqIdx).trim();
        const val = pair.slice(eqIdx + 1).trim();
        if (val === '' || header.toLowerCase().includes('max-age=0')) {
          this.cookies.delete(name);
        } else {
          this.cookies.set(name, val);
        }
      }
    }
  }

  _cookieHeader() {
    if (this.cookies.size === 0) return undefined;
    return Array.from(this.cookies.entries())
      .map(([k, v]) => `${k}=${v}`)
      .join('; ');
  }

  async request(method, route, body = null) {
    const headers = {};
    const cookie = this._cookieHeader();
    if (cookie) headers.Cookie = cookie;
    if (body !== null) headers['Content-Type'] = 'application/json';

    const res = await fetch(`${this.baseUrl}${route}`, {
      method,
      headers,
      body: body !== null ? JSON.stringify(body) : undefined,
    });
    this._updateCookies(res);
    const json = await res.json();
    return { status: res.status, headers: res.headers, body: json };
  }
}

let server;
let baseUrl;
let appInstance;

const adminCreds = {
  name: 'Test Registrar Admin',
  email: 'registrar.admin@campusconnect.test',
  password: 'AdminInit#2026!',
  id: 'ADM-2026-0001',
};

const facultyCreds = {
  fullName: 'Dr. Evelyn Carter',
  email: 'evelyn.carter@campusconnect.test',
  password: 'FacultyPass#2026!',
  institutionalId: 'FAC-2026-0101',
  role: 'Faculty',
  department: 'Computer Science & Engineering',
};

const coordinatorCreds = {
  fullName: 'Riya Sharma',
  email: 'riya.sharma@campusconnect.test',
  password: 'CoordPass#2026!',
  institutionalId: 'CRD-2026-0201',
  role: 'Student Coordinator',
  department: 'Information Technology',
};

const studentCreds = {
  fullName: 'Aarav Mehta',
  email: 'aarav.mehta@campusconnect.test',
  password: 'StudentPass#2026!',
  institutionalId: 'STU-2026-1001',
  role: 'Student',
  department: 'Computer Science & Engineering',
};

const student2Creds = {
  fullName: 'Neha Kulkarni',
  email: 'neha.kulkarni@campusconnect.test',
  password: 'Student2Pass#2026!',
  institutionalId: 'STU-2026-1002',
  role: 'Student',
  department: 'Information Technology',
};

test.before(async () => {
  const db = getDb();
  initializeDatabase(db);
  appInstance = createApp();
  await new Promise((resolve) => {
    server = appInstance.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      baseUrl = `http://127.0.0.1:${addr.port}`;
      resolve();
    });
  });
});

test.after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  if (appInstance && appInstance.locals.sessionStore && appInstance.locals.sessionStore.db) {
    await new Promise((resolve) => {
      appInstance.locals.sessionStore.db.close(() => resolve());
    });
  }
  closeDb();
  fs.rmSync(tmpDir, { recursive: true, force: true });
});

test('1 & 2. Database initialization and one-time initial Administrator script', () => {
  const db = getDb();
  const fk = db.pragma('foreign_keys', { simple: true });
  assert.equal(fk, 1);

  const tables = db
    .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'")
    .all()
    .map((r) => r.name);

  for (const requiredTable of [
    'users',
    'password_resets',
    'announcements',
    'events',
    'event_registrations',
    'clubs',
    'club_memberships',
    'competitions',
    'competition_registrations',
    'lost_and_found',
    'feedback',
    'notifications',
  ]) {
    assert.ok(tables.includes(requiredTable), `Missing table ${requiredTable}`);
  }

  const scriptOut = execFileSync(
    process.execPath,
    [
      path.join(__dirname, '../scripts/createAdmin.js'),
      '--email',
      adminCreds.email,
      '--password',
      adminCreds.password,
    ],
    {
      env: { ...process.env },
      encoding: 'utf8',
    }
  );
  assert.match(scriptOut, /Initial Administrator account created successfully/);

  // Running a second time must not overwrite or create another admin
  const secondRun = execFileSync(
    process.execPath,
    [path.join(__dirname, '../scripts/createAdmin.js')],
    {
      env: { ...process.env },
      encoding: 'utf8',
    }
  );
  assert.match(secondRun, /already exists/);
});

test('Health endpoint and unauthorized access prevention', async () => {
  const anon = new CookieClient(baseUrl);

  const health = await anon.request('GET', '/api/health');
  assert.equal(health.status, 200);
  assert.equal(health.body.data.status, 'ok');
  assert.equal(health.body.data.database, 'connected');

  for (const protectedPath of [
    '/api/auth/me',
    '/api/announcements',
    '/api/events',
    '/api/clubs',
    '/api/users',
  ]) {
    const res = await anon.request('GET', protectedPath);
    assert.equal(res.status, 401, `Expected 401 for unauthenticated GET ${protectedPath}`);
  }
});

test('3, 4, 5, 6, 7. Admin & Faculty login, role hierarchy account creation, inactive account block', async () => {
  const adminClient = new CookieClient(baseUrl);

  // Wrong role portal rejected
  const wrongPortal = await adminClient.request('POST', '/api/auth/login', {
    email: adminCreds.email,
    password: adminCreds.password,
    role: 'Student',
  });
  assert.equal(wrongPortal.status, 403);

  // Valid admin login
  const adminLogin = await adminClient.request('POST', '/api/auth/login', {
    email: adminCreds.email,
    password: adminCreds.password,
    role: 'Administrator',
  });
  assert.equal(adminLogin.status, 200);
  const adminUser = adminLogin.body.data.user;
  assert.equal(adminUser.fullName, 'Administrator');
  assert.equal(adminUser.initials, 'AD');
  assert.equal(adminUser.role, 'Administrator');
  assert.equal(adminUser.status, 'Active');
  assert.equal(adminUser.createdBy, null);
  assert.equal('institutionalId' in adminUser, false);
  assert.equal('department' in adminUser, false);
  assert.equal(adminUser.passwordHash, undefined);
  assert.equal(adminUser.password_hash, undefined);

  // GET /api/auth/me for Administrator returns same cleaned profile
  const adminMe = await adminClient.request('GET', '/api/auth/me');
  assert.equal(adminMe.status, 200);
  assert.deepEqual(adminMe.body.data.user, adminUser);
  assert.equal('institutionalId' in adminMe.body.data.user, false);
  assert.equal('department' in adminMe.body.data.user, false);

  // Admin cannot create another Administrator via API
  const secondAdmin = await adminClient.request('POST', '/api/users', {
    fullName: 'Rogue Admin',
    email: 'rogue@campusconnect.test',
    password: 'Password#123!',
    role: 'Administrator',
  });
  assert.equal(secondAdmin.status, 403);

  // Admin creates Faculty account
  const createFaculty = await adminClient.request('POST', '/api/users', facultyCreds);
  assert.equal(createFaculty.status, 201);
  assert.equal(createFaculty.body.data.user.role, 'Faculty');
  assert.equal(createFaculty.body.data.user.institutionalId, facultyCreds.institutionalId);
  assert.equal(createFaculty.body.data.user.department, facultyCreds.department);
  assert.equal(createFaculty.body.data.user.createdBy, adminLogin.body.data.user.id);

  // Faculty login
  const facultyClient = new CookieClient(baseUrl);
  const facultyLogin = await facultyClient.request('POST', '/api/auth/login', {
    email: facultyCreds.email,
    password: facultyCreds.password,
    role: 'Faculty',
  });
  assert.equal(facultyLogin.status, 200);

  // Faculty cannot create another Faculty or Administrator
  const facultyCreateFaculty = await facultyClient.request('POST', '/api/users', {
    fullName: 'Other Faculty',
    email: 'other.faculty@campusconnect.test',
    password: 'Password#123!',
    role: 'Faculty',
  });
  assert.equal(facultyCreateFaculty.status, 403);

  // Faculty creates Student & Student Coordinator accounts
  const createStudent = await facultyClient.request('POST', '/api/users', studentCreds);
  assert.equal(createStudent.status, 201);
  assert.equal(createStudent.body.data.user.role, 'Student');

  const createStudent2 = await facultyClient.request('POST', '/api/users', student2Creds);
  assert.equal(createStudent2.status, 201);

  const createCoord = await facultyClient.request('POST', '/api/users', coordinatorCreds);
  assert.equal(createCoord.status, 201);
  assert.equal(createCoord.body.data.user.role, 'Student Coordinator');

  // Student and Coordinator cannot create accounts
  const studentClient = new CookieClient(baseUrl);
  const sLogin = await studentClient.request('POST', '/api/auth/login', {
    email: studentCreds.email,
    password: studentCreds.password,
    role: 'Student',
  });
  assert.equal(sLogin.status, 200);
  assert.equal(sLogin.body.data.user.institutionalId, studentCreds.institutionalId);
  assert.equal(sLogin.body.data.user.department, studentCreds.department);

  const studentCreateAttempt = await studentClient.request('POST', '/api/users', {
    fullName: 'Unauthorized User',
    email: 'unauth@campusconnect.test',
    password: 'Password#123!',
    role: 'Student',
  });
  assert.equal(studentCreateAttempt.status, 403);

  const coordClient = new CookieClient(baseUrl);
  const cLogin = await coordClient.request('POST', '/api/auth/login', {
    email: coordinatorCreds.email,
    password: coordinatorCreds.password,
    role: 'Student Coordinator',
  });
  assert.equal(cLogin.status, 200);

  const coordCreateAttempt = await coordClient.request('POST', '/api/users', {
    fullName: 'Unauthorized User 2',
    email: 'unauth2@campusconnect.test',
    password: 'Password#123!',
    role: 'Student',
  });
  assert.equal(coordCreateAttempt.status, 403);

  // Inactive user prevention
  const s2Id = createStudent2.body.data.user.id;
  const deactivate = await adminClient.request('PATCH', `/api/users/${s2Id}/status`, {
    status: 'Inactive',
  });
  assert.equal(deactivate.status, 200);

  const inactiveClient = new CookieClient(baseUrl);
  const inactiveLogin = await inactiveClient.request('POST', '/api/auth/login', {
    email: student2Creds.email,
    password: student2Creds.password,
  });
  assert.equal(inactiveLogin.status, 403);

  // Re-activate student 2 for later capacity test
  const reactivate = await adminClient.request('PATCH', `/api/users/${s2Id}/status`, {
    status: 'Active',
  });
  assert.equal(reactivate.status, 200);
});

test('8, 9, 10. Announcements, Campus Events, Approvals, Registration & Duplicate Prevention', async () => {
  const adminClient = new CookieClient(baseUrl);
  await adminClient.request('POST', '/api/auth/login', {
    email: adminCreds.email,
    password: adminCreds.password,
  });

  const facultyClient = new CookieClient(baseUrl);
  await facultyClient.request('POST', '/api/auth/login', {
    email: facultyCreds.email,
    password: facultyCreds.password,
  });

  const studentClient = new CookieClient(baseUrl);
  await studentClient.request('POST', '/api/auth/login', {
    email: studentCreds.email,
    password: studentCreds.password,
  });

  const student2Client = new CookieClient(baseUrl);
  await student2Client.request('POST', '/api/auth/login', {
    email: student2Creds.email,
    password: student2Creds.password,
  });

  // Announcements: Faculty creates, Student cannot create, Student can read
  const facultyAnn = await facultyClient.request('POST', '/api/announcements', {
    title: 'CS302 Lab Deadline Extended',
    description: 'Submission window extended by 48 hours for all students.',
    category: 'Department',
    pinned: true,
  });
  assert.equal(facultyAnn.status, 201);
  assert.equal(facultyAnn.body.data.announcement.role, 'Faculty');

  const studentAnnAttempt = await studentClient.request('POST', '/api/announcements', {
    title: 'Fake Notice',
    description: 'Students should not be allowed to publish announcements.',
    category: 'Campus',
  });
  assert.equal(studentAnnAttempt.status, 403);

  const listAnn = await studentClient.request('GET', '/api/announcements');
  assert.equal(listAnn.status, 200);
  assert.ok(listAnn.body.data.announcements.length >= 1);

  // Campus Events: Faculty proposes (Pending) -> invisible to student until Admin approves
  const proposeEvent = await facultyClient.request('POST', '/api/events', {
    title: 'AI & Cloud Systems Summit 2026',
    description: 'Live cloud labs and keynote talks.',
    category: 'Technical',
    date: '2026-12-12',
    time: '10:00 AM - 4:30 PM',
    venue: 'Main Auditorium',
    organizer: 'ACM Coding Chapter',
    capacity: 1,
  });
  assert.equal(proposeEvent.status, 201);
  assert.equal(proposeEvent.body.data.event.status, 'Pending');
  const eventId = proposeEvent.body.data.event.id;

  const studentEventsBefore = await studentClient.request('GET', '/api/events');
  assert.equal(studentEventsBefore.status, 200);
  assert.equal(
    studentEventsBefore.body.data.events.some((e) => e.id === eventId),
    false
  );

  // Admin approves event
  const approveEvent = await adminClient.request('PATCH', `/api/events/${eventId}/status`, {
    status: 'Approved',
  });
  assert.equal(approveEvent.status, 200);
  assert.equal(approveEvent.body.data.event.status, 'Approved');

  const studentEventsAfter = await studentClient.request('GET', '/api/events');
  assert.equal(
    studentEventsAfter.body.data.events.some((e) => e.id === eventId),
    true
  );

  // Student registers for event
  const reg1 = await studentClient.request('POST', `/api/events/${eventId}/register`);
  assert.equal(reg1.status, 201);
  assert.equal(reg1.body.data.event.registeredCount, 1);

  // Duplicate registration prevented
  const dupReg = await studentClient.request('POST', `/api/events/${eventId}/register`);
  assert.equal(dupReg.status, 409);

  // Capacity check (capacity = 1)
  const capFail = await student2Client.request('POST', `/api/events/${eventId}/register`);
  assert.equal(capFail.status, 409);

  // My registrations
  const myRegs = await studentClient.request('GET', '/api/events/my-registrations');
  assert.equal(myRegs.status, 200);
  assert.equal(myRegs.body.data.registrations.length, 1);

  // Cancel registration -> frees seat for student 2
  const cancelReg = await studentClient.request('DELETE', `/api/events/${eventId}/register`);
  assert.equal(cancelReg.status, 200);

  const reg2 = await student2Client.request('POST', `/api/events/${eventId}/register`);
  assert.equal(reg2.status, 201);
});

test('11, 12, 13, 14. Clubs workflow: list, join, duplicate guard, approve/reject, joined, leave', async () => {
  const adminClient = new CookieClient(baseUrl);
  await adminClient.request('POST', '/api/auth/login', {
    email: adminCreds.email,
    password: adminCreds.password,
  });

  const coordClient = new CookieClient(baseUrl);
  const coordMe = await coordClient.request('POST', '/api/auth/login', {
    email: coordinatorCreds.email,
    password: coordinatorCreds.password,
  });
  const coordId = coordMe.body.data.user.id;

  const studentClient = new CookieClient(baseUrl);
  await studentClient.request('POST', '/api/auth/login', {
    email: studentCreds.email,
    password: studentCreds.password,
  });

  const student2Client = new CookieClient(baseUrl);
  await student2Client.request('POST', '/api/auth/login', {
    email: student2Creds.email,
    password: student2Creds.password,
  });

  // Create two clubs assigned to coordinator
  const club1Res = await adminClient.request('POST', '/api/clubs', {
    name: 'ACM Coding Chapter',
    description: 'Competitive programming and distributed systems workshops.',
    category: 'Technical',
    schedule: 'Wednesdays 5:00 PM',
    coordinatorId: coordId,
  });
  assert.equal(club1Res.status, 201);
  const club1Id = club1Res.body.data.club.id;

  const club2Res = await adminClient.request('POST', '/api/clubs', {
    name: 'Robotics Guild',
    description: 'Autonomous rovers and embedded hardware.',
    category: 'Engineering',
    schedule: 'Fridays 4:30 PM',
    coordinatorId: coordId,
  });
  assert.equal(club2Res.status, 201);
  const club2Id = club2Res.body.data.club.id;

  // Student lists available clubs
  const listClubs = await studentClient.request('GET', '/api/clubs');
  assert.equal(listClubs.status, 200);
  assert.equal(listClubs.body.data.clubs.length, 2);

  // Student requests to join both clubs
  const join1 = await studentClient.request('POST', `/api/clubs/${club1Id}/join`);
  assert.equal(join1.status, 201);
  assert.equal(join1.body.data.membershipRequest.status, 'Pending');

  // Duplicate pending request prevented
  const dupPending = await studentClient.request('POST', `/api/clubs/${club1Id}/join`);
  assert.equal(dupPending.status, 409);

  const join2 = await studentClient.request('POST', `/api/clubs/${club2Id}/join`);
  assert.equal(join2.status, 201);

  // Before approval, joined clubs must be empty
  const joinedBefore = await studentClient.request('GET', '/api/clubs/joined');
  assert.equal(joinedBefore.status, 200);
  assert.equal(joinedBefore.body.data.clubs.length, 0);

  // Coordinator views pending requests
  const pendingReqs = await coordClient.request('GET', '/api/clubs/requests?status=Pending');
  assert.equal(pendingReqs.status, 200);
  assert.equal(pendingReqs.body.data.requests.length, 2);

  // Student cannot approve club requests
  const studentApproveAttempt = await studentClient.request(
    'PATCH',
    `/api/clubs/requests/${join1.body.data.membershipRequest.membershipId}`,
    { decision: 'Approved' }
  );
  assert.equal(studentApproveAttempt.status, 403);

  // Coordinator approves club 1 and rejects club 2
  const approve1 = await coordClient.request(
    'PATCH',
    `/api/clubs/requests/${join1.body.data.membershipRequest.membershipId}`,
    { decision: 'Approved', note: 'Welcome to ACM!' }
  );
  assert.equal(approve1.status, 200);
  assert.equal(approve1.body.data.membership.status, 'Approved');
  assert.equal(approve1.body.data.membership.decidedBy, coordId);

  const reject2 = await coordClient.request(
    'PATCH',
    `/api/clubs/requests/${join2.body.data.membershipRequest.membershipId}`,
    { decision: 'Rejected', note: 'Please complete safety orientation first.' }
  );
  assert.equal(reject2.status, 200);
  assert.equal(reject2.body.data.membership.status, 'Rejected');

  // Duplicate request when already approved is prevented
  const dupApproved = await studentClient.request('POST', `/api/clubs/${club1Id}/join`);
  assert.equal(dupApproved.status, 409);

  // Joined clubs returns only club 1
  const joinedAfter = await studentClient.request('GET', '/api/clubs/joined');
  assert.equal(joinedAfter.status, 200);
  assert.equal(joinedAfter.body.data.clubs.length, 1);
  assert.equal(joinedAfter.body.data.clubs[0].id, club1Id);

  // Student received notification for approval/rejection
  const notifs = await studentClient.request('GET', '/api/notifications');
  assert.equal(notifs.status, 200);
  assert.ok(notifs.body.data.notifications.length >= 2);

  // Student leaves club 1 -> joined clubs becomes empty, and history is preserved
  const leave1 = await studentClient.request('POST', `/api/clubs/${club1Id}/leave`);
  assert.equal(leave1.status, 200);
  assert.equal(leave1.body.data.membership.status, 'Left');

  const joinedAfterLeave = await studentClient.request('GET', '/api/clubs/joined');
  assert.equal(joinedAfterLeave.body.data.clubs.length, 0);

  // Student 2 joins and is removed by Coordinator
  const s2Join = await student2Client.request('POST', `/api/clubs/${club1Id}/join`);
  assert.equal(s2Join.status, 201);
  const s2Approve = await coordClient.request(
    'PATCH',
    `/api/clubs/requests/${s2Join.body.data.membershipRequest.membershipId}`,
    { decision: 'Approved' }
  );
  assert.equal(s2Approve.status, 200);

  const s2Id = s2Approve.body.data.membership.userId;
  const s2Remove = await coordClient.request('PATCH', `/api/clubs/${club1Id}/members/${s2Id}/remove`, {
    note: 'Inactive attendance',
  });
  assert.equal(s2Remove.status, 200);
  assert.equal(s2Remove.body.data.membership.status, 'Left');
});

test('Competitions, Lost & Found, Feedback, Calendar, Forgot/Reset Password & 15. Logout', async () => {
  const adminClient = new CookieClient(baseUrl);
  await adminClient.request('POST', '/api/auth/login', {
    email: adminCreds.email,
    password: adminCreds.password,
  });

  const studentClient = new CookieClient(baseUrl);
  await studentClient.request('POST', '/api/auth/login', {
    email: studentCreds.email,
    password: studentCreds.password,
  });

  // Competitions
  const compCreate = await adminClient.request('POST', '/api/competitions', {
    title: 'CampusHack 2026',
    category: 'Hackathon',
    deadline: '2026-12-14',
    teamSize: '2-4 Members',
    prize: '$2,500 Innovation Grant',
    description: '24-hour campus hackathon.',
  });
  assert.equal(compCreate.status, 201);
  const compId = compCreate.body.data.competition.id;

  const compReg = await studentClient.request('POST', `/api/competitions/${compId}/register`, {
    teamName: 'Team Quantum',
  });
  assert.equal(compReg.status, 201);

  // Lost & Found
  const lfCreate = await studentClient.request('POST', '/api/lost-found', {
    type: 'Lost',
    item: 'Scientific Calculator',
    location: 'Library 2nd Floor',
  });
  assert.equal(lfCreate.status, 201);
  const lfResolve = await adminClient.request(
    'PATCH',
    `/api/lost-found/${lfCreate.body.data.item.id}/resolve`
  );
  assert.equal(lfResolve.status, 200);
  assert.equal(lfResolve.body.data.item.status, 'Resolved');

  // Feedback
  const fbSubmit = await studentClient.request('POST', '/api/feedback', {
    subject: 'Atrium Wi-Fi Speed',
    category: 'Campus Facilities',
    rating: 5,
    message: 'Works great during labs!',
  });
  assert.equal(fbSubmit.status, 201);
  const fbReview = await adminClient.request(
    'PATCH',
    `/api/feedback/${fbSubmit.body.data.feedback.id}/review`
  );
  assert.equal(fbReview.status, 200);
  assert.equal(fbReview.body.data.feedback.status, 'Reviewed');

  // Calendar aggregation
  const calRes = await studentClient.request('GET', '/api/calendar');
  assert.equal(calRes.status, 200);
  assert.ok(calRes.body.data.items.length >= 2);

  // Logout & verify session destroyed
  const logoutRes = await studentClient.request('POST', '/api/auth/logout');
  assert.equal(logoutRes.status, 200);

  const meAfterLogout = await studentClient.request('GET', '/api/auth/me');
  assert.equal(meAfterLogout.status, 401);

  // Forgot & reset password flow
  const forgotRes = await studentClient.request('POST', '/api/auth/forgot-password', {
    email: studentCreds.email,
  });
  assert.equal(forgotRes.status, 200);
  const resetToken = forgotRes.body.data.resetToken;
  assert.ok(resetToken);

  const newPass = 'NewStudentPass#2026!';
  const resetRes = await studentClient.request('POST', '/api/auth/reset-password', {
    token: resetToken,
    newPassword: newPass,
  });
  assert.equal(resetRes.status, 200);

  // Old password rejected, new password accepted
  const oldLogin = await studentClient.request('POST', '/api/auth/login', {
    email: studentCreds.email,
    password: studentCreds.password,
  });
  assert.equal(oldLogin.status, 401);

  const newLogin = await studentClient.request('POST', '/api/auth/login', {
    email: studentCreds.email,
    password: newPass,
  });
  assert.equal(newLogin.status, 200);
});

test('Phase 6: Faculty & Student Modules (students CRUD, monitoring, courses, drafts, event edit/delete, student self-profile, RBAC)', async () => {
  const adminClient = new CookieClient(baseUrl);
  const adminLogin = await adminClient.request('POST', '/api/auth/login', {
    email: adminCreds.email,
    password: adminCreds.password,
    role: 'Administrator',
  });
  assert.equal(adminLogin.status, 200);
  assert.equal('institutionalId' in adminLogin.body.data.user, false);
  assert.equal('department' in adminLogin.body.data.user, false);

  const facultyClient = new CookieClient(baseUrl);
  const fLogin = await facultyClient.request('POST', '/api/auth/login', {
    email: facultyCreds.email,
    password: facultyCreds.password,
    role: 'Faculty',
  });
  assert.equal(fLogin.status, 200);

  // Faculty creates a new student via /api/faculty/students
  const createdStudentRes = await facultyClient.request('POST', '/api/faculty/students', {
    fullName: 'Kabir Nair',
    email: 'kabir.nair@campusconnect.test',
    password: 'KabirPass#2026!',
    institutionalId: 'STU-2026-2001',
    department: 'Computer Science & Engineering',
  });
  assert.equal(createdStudentRes.status, 201);
  const newStudent = createdStudentRes.body.data.student;
  assert.equal(newStudent.role, 'Student');
  assert.equal(newStudent.passwordHash, undefined);
  assert.equal(newStudent.password_hash, undefined);

  // Faculty searches students by institutional ID and name
  const searchById = await facultyClient.request('GET', '/api/faculty/students?search=STU-2026-2001');
  assert.equal(searchById.status, 200);
  assert.equal(searchById.body.data.students.length, 1);
  assert.equal(searchById.body.data.students[0].id, newStudent.id);

  // Faculty views and updates student details
  const getStudentRes = await facultyClient.request('GET', `/api/faculty/students/${newStudent.id}`);
  assert.equal(getStudentRes.status, 200);

  const updateStudentRes = await facultyClient.request('PATCH', `/api/faculty/students/${newStudent.id}`, {
    fullName: 'Kabir R. Nair',
    department: 'Artificial Intelligence & Data Science',
  });
  assert.equal(updateStudentRes.status, 200);
  assert.equal(updateStudentRes.body.data.student.fullName, 'Kabir R. Nair');

  // Faculty cannot escalate student role via PATCH /api/faculty/students/:id
  const roleEscalateAttempt = await facultyClient.request('PATCH', `/api/faculty/students/${newStudent.id}`, {
    role: 'Administrator',
  });
  assert.equal(roleEscalateAttempt.status, 403);

  // Faculty creates Draft announcement -> hidden from student until published
  const studentClient = new CookieClient(baseUrl);
  await studentClient.request('POST', '/api/auth/login', {
    email: 'kabir.nair@campusconnect.test',
    password: 'KabirPass#2026!',
    role: 'Student',
  });

  const draftAnn = await facultyClient.request('POST', '/api/announcements', {
    title: 'Draft Lab Syllabus Update',
    description: 'Draft details not yet ready for students.',
    category: 'Academic',
    status: 'Draft',
  });
  assert.equal(draftAnn.status, 201);
  assert.equal(draftAnn.body.data.announcement.status, 'Draft');
  const annId = draftAnn.body.data.announcement.id;

  const studentAnnListBefore = await studentClient.request('GET', '/api/announcements');
  assert.equal(studentAnnListBefore.body.data.announcements.some((a) => a.id === annId), false);
  const studentDraftGet = await studentClient.request('GET', `/api/announcements/${annId}`);
  assert.equal(studentDraftGet.status, 403);

  // Faculty edits & publishes announcement -> visible to student
  const pubAnn = await facultyClient.request('PATCH', `/api/announcements/${annId}`, {
    title: 'Published Lab Syllabus Update',
    status: 'Published',
  });
  assert.equal(pubAnn.status, 200);
  assert.equal(pubAnn.body.data.announcement.status, 'Published');

  const studentAnnListAfter = await studentClient.request('GET', '/api/announcements');
  assert.equal(studentAnnListAfter.body.data.announcements.some((a) => a.id === annId), true);

  // Admin creates an announcement -> Faculty cannot edit or delete Admin's announcement
  const adminAnn = await adminClient.request('POST', '/api/announcements', {
    title: 'Registrar Official Notice',
    description: 'Official campus circular from Registrar.',
    category: 'Campus',
  });
  assert.equal(adminAnn.status, 201);
  const facultyEditAdminAnn = await facultyClient.request(
    'PATCH',
    `/api/announcements/${adminAnn.body.data.announcement.id}`,
    { title: 'Tampered' }
  );
  assert.equal(facultyEditAdminAnn.status, 403);

  // Faculty creates event, edits it, cannot self-approve, Admin approves, Student registers & duplicate rejected
  const evtCreate = await facultyClient.request('POST', '/api/events', {
    title: 'Distributed Systems Seminar',
    description: 'Deep dive into consensus protocols.',
    category: 'Academic',
    date: '2026-12-21',
    time: '2:00 PM - 4:00 PM',
    venue: 'Seminar Hall A',
    capacity: 50,
  });
  assert.equal(evtCreate.status, 201);
  const evtId = evtCreate.body.data.event.id;

  const evtEdit = await facultyClient.request('PATCH', `/api/events/${evtId}`, {
    venue: 'Seminar Hall B',
    capacity: 60,
  });
  assert.equal(evtEdit.status, 200);
  assert.equal(evtEdit.body.data.event.venue, 'Seminar Hall B');

  const facultySelfApprove = await facultyClient.request('PATCH', `/api/events/${evtId}`, {
    status: 'Approved',
  });
  assert.equal(facultySelfApprove.status, 403);

  const adminApproveEvt = await adminClient.request('PATCH', `/api/events/${evtId}/status`, {
    status: 'Approved',
  });
  assert.equal(adminApproveEvt.status, 200);

  const sEvtReg = await studentClient.request('POST', `/api/events/${evtId}/register`);
  assert.equal(sEvtReg.status, 201);
  const sEvtDup = await studentClient.request('POST', `/api/events/${evtId}/register`);
  assert.equal(sEvtDup.status, 409);

  // Faculty creates & deletes a temporary event
  const tempEvt = await facultyClient.request('POST', '/api/events', {
    title: 'Temporary Event To Delete',
    description: 'Will be removed by faculty.',
    category: 'Workshop',
    date: '2026-12-29',
    time: '11:00 AM - 12:00 PM',
    venue: 'Room 101',
    capacity: 20,
  });
  assert.equal(tempEvt.status, 201);
  const tempEvtDel = await facultyClient.request('DELETE', `/api/events/${tempEvt.body.data.event.id}`);
  assert.equal(tempEvtDel.status, 200);

  // Faculty course management + Student course viewing + unauthorized course modification rejected
  const courseCreate = await facultyClient.request('POST', '/api/faculty/courses', {
    courseCode: 'CS302',
    courseName: 'Distributed Systems',
    description: 'Consensus, replication, and fault-tolerant systems.',
    semester: 'Semester 6',
    department: 'Artificial Intelligence & Data Science',
  });
  assert.equal(courseCreate.status, 201);
  const courseId = courseCreate.body.data.course.id;

  const courseUpdate = await facultyClient.request('PATCH', `/api/faculty/courses/${courseId}`, {
    courseName: 'Distributed Systems & Cloud',
    academicYear: '2026-2027',
  });
  assert.equal(courseUpdate.status, 200);
  assert.equal(courseUpdate.body.data.course.courseName, 'Distributed Systems & Cloud');
  assert.equal(courseUpdate.body.data.course.academicYear, '2026-2027');

  // Unassigned student cannot see or access the course
  const unassignedList = await studentClient.request('GET', '/api/courses');
  assert.equal(unassignedList.status, 200);
  assert.equal(unassignedList.body.data.courses.some((c) => c.id === courseId), false);
  const unassignedDetail = await studentClient.request('GET', `/api/courses/${courseId}`);
  assert.equal(unassignedDetail.status, 403);

  // Faculty assigns student to the course -> student can now view it
  const assignRes = await facultyClient.request('POST', `/api/faculty/courses/${courseId}/students`, {
    studentId: newStudent.id,
  });
  assert.equal(assignRes.status, 201);

  const studentCourses = await studentClient.request('GET', '/api/courses');
  assert.equal(studentCourses.status, 200);
  assert.equal(studentCourses.body.data.courses.some((c) => c.id === courseId), true);

  const studentCourseDetail = await studentClient.request('GET', `/api/courses/${courseId}`);
  assert.equal(studentCourseDetail.status, 200);

  const studentModifyCourse = await studentClient.request('POST', '/api/faculty/courses', {
    courseCode: 'HACK101',
    courseName: 'Unauthorized Course',
    description: 'Students must not create courses.',
    semester: 'Semester 1',
  });
  assert.equal(studentModifyCourse.status, 403);

  // Faculty student monitoring overview
  const overviewRes = await facultyClient.request('GET', `/api/faculty/students/${newStudent.id}/overview`);
  assert.equal(overviewRes.status, 200);
  assert.equal(overviewRes.body.data.student.id, newStudent.id);
  assert.equal(overviewRes.body.data.eventRegistrations.length, 1);
  assert.equal(overviewRes.body.data.courses.some((c) => c.id === courseId), true);

  // Student self-profile GET & PATCH (permitted vs forbidden fields)
  const sMe = await studentClient.request('GET', '/api/students/me');
  assert.equal(sMe.status, 200);
  assert.equal(sMe.body.data.student.id, newStudent.id);

  const sMeUpdate = await studentClient.request('PATCH', '/api/students/me', {
    fullName: 'Kabir R. Nair Jr.',
  });
  assert.equal(sMeUpdate.status, 200);
  assert.equal(sMeUpdate.body.data.student.fullName, 'Kabir R. Nair Jr.');

  const sMeRoleAttempt = await studentClient.request('PATCH', '/api/students/me', {
    role: 'Faculty',
  });
  assert.equal(sMeRoleAttempt.status, 403);

  const sMeStatusAttempt = await studentClient.request('PATCH', '/api/students/me', {
    status: 'Inactive',
  });
  assert.equal(sMeStatusAttempt.status, 403);

  // Student cannot access another student's profile via faculty endpoints
  const studentFacultyEndpoint = await studentClient.request('GET', '/api/faculty/students');
  assert.equal(studentFacultyEndpoint.status, 403);

  // Faculty safely deletes (deactivates) student & removes temporary course
  const deactivateRes = await facultyClient.request('DELETE', `/api/faculty/students/${newStudent.id}`);
  assert.equal(deactivateRes.status, 200);
  assert.equal(deactivateRes.body.data.student.status, 'Inactive');

  const deactivatedMe = await studentClient.request('GET', '/api/students/me');
  assert.equal(deactivatedMe.status, 403);

  const deleteCourseRes = await facultyClient.request('DELETE', `/api/faculty/courses/${courseId}`);
  assert.equal(deleteCourseRes.status, 200);

  const deleteAnnRes = await facultyClient.request('DELETE', `/api/announcements/${annId}`);
  assert.equal(deleteAnnRes.status, 200);
});

test('Part 9: Administrator User Management (/api/admin/*), Real Stats, Duplicate Guards & Demo Data Removal', async () => {
  const adminClient = new CookieClient(baseUrl);
  const adminLogin = await adminClient.request('POST', '/api/auth/login', {
    email: adminCreds.email,
    password: adminCreds.password,
    role: 'Administrator',
  });
  assert.equal(adminLogin.status, 200);
  const adminUser = adminLogin.body.data.user;
  assert.equal(adminUser.fullName, 'Administrator');
  assert.equal(adminUser.email, adminCreds.email);

  const meRes = await adminClient.request('GET', '/api/auth/me');
  assert.equal(meRes.status, 200);
  assert.equal(meRes.body.data.user.email, adminCreds.email);

  // Verify frontend data.js contains zero demo data
  const frontendDataJs = fs.readFileSync(
    path.join(__dirname, '../../frontend/data.js'),
    'utf8'
  );
  assert.equal(frontendDataJs.includes('Marcus Vance'), false);
  assert.equal(frontendDataJs.includes('Aarav Mehta'), false);
  assert.equal(frontendDataJs.includes('1,420'), false);

  // Initial stats reflect real DB records before creating new accounts
  const statsBefore = await adminClient.request('GET', '/api/admin/stats');
  assert.equal(statsBefore.status, 200);
  const baseTotal = statsBefore.body.data.stats.totalUsers;
  const baseFaculty = statsBefore.body.data.stats.facultyCount;
  const baseStudent = statsBefore.body.data.stats.studentCount;
  const baseCoord = statsBefore.body.data.stats.coordinatorCount;

  // Administrator creates Faculty, Student, Student Coordinator via /api/admin/*
  const newFacultyRes = await adminClient.request('POST', '/api/admin/faculty', {
    fullName: 'Prof. Alan Brooks',
    email: 'alan.brooks@campusconnect.test',
    institutionalId: 'FAC-2026-0901',
    department: 'Electronics & Communication',
    password: 'FacultyUser#2026!',
    confirmPassword: 'FacultyUser#2026!',
    role: 'Administrator', // Should be ignored; role must be forced to Faculty
  });
  assert.equal(newFacultyRes.status, 201);
  assert.equal(newFacultyRes.body.data.user.role, 'Faculty');
  assert.equal(newFacultyRes.body.data.user.createdBy, adminUser.id);
  assert.equal(newFacultyRes.body.data.user.passwordHash, undefined);

  const newStudentRes = await adminClient.request('POST', '/api/admin/students', {
    fullName: 'Priya Menon',
    email: 'priya.menon@campusconnect.test',
    institutionalId: 'STU-2026-9001',
    department: 'Business Administration',
    password: 'StudentUser#2026!',
    confirmPassword: 'StudentUser#2026!',
  });
  assert.equal(newStudentRes.status, 201);
  assert.equal(newStudentRes.body.data.user.role, 'Student');

  const newCoordRes = await adminClient.request('POST', '/api/admin/coordinators', {
    fullName: 'Dev Patel',
    email: 'dev.patel@campusconnect.test',
    institutionalId: 'CRD-2026-9001',
    department: 'Civil Engineering',
    password: 'CoordUser#2026!',
    confirmPassword: 'CoordUser#2026!',
  });
  assert.equal(newCoordRes.status, 201);
  assert.equal(newCoordRes.body.data.user.role, 'Student Coordinator');

  // Newly created accounts appear in Manage Users
  const listRes = await adminClient.request('GET', '/api/admin/users');
  assert.equal(listRes.status, 200);
  const emails = listRes.body.data.users.map((u) => u.email);
  assert.ok(emails.includes('alan.brooks@campusconnect.test'));
  assert.ok(emails.includes('priya.menon@campusconnect.test'));
  assert.ok(emails.includes('dev.patel@campusconnect.test'));

  // View single user, edit permitted details, toggle status, block self-deactivation
  const singleRes = await adminClient.request(
    'GET',
    `/api/admin/users/${newStudentRes.body.data.user.id}`
  );
  assert.equal(singleRes.status, 200);
  assert.equal(singleRes.body.data.user.passwordHash, undefined);

  const editRes = await adminClient.request(
    'PATCH',
    `/api/admin/users/${newStudentRes.body.data.user.id}`,
    { fullName: 'Priya S. Menon' }
  );
  assert.equal(editRes.status, 200);
  assert.equal(editRes.body.data.user.fullName, 'Priya S. Menon');

  const selfDeactivate = await adminClient.request(
    'PATCH',
    `/api/admin/users/${adminUser.id}/status`,
    { status: 'Inactive' }
  );
  assert.equal(selfDeactivate.status, 400);

  // Duplicate email rejected
  const dupEmail = await adminClient.request('POST', '/api/admin/students', {
    fullName: 'Duplicate Email',
    email: 'priya.menon@campusconnect.test',
    institutionalId: 'STU-2026-9099',
    department: 'CSE',
    password: 'Password#2026!',
    confirmPassword: 'Password#2026!',
  });
  assert.equal(dupEmail.status, 409);

  // Duplicate institutional ID rejected
  const dupInstId = await adminClient.request('POST', '/api/admin/students', {
    fullName: 'Duplicate Inst ID',
    email: 'unique.student@campusconnect.test',
    institutionalId: 'STU-2026-9001',
    department: 'CSE',
    password: 'Password#2026!',
    confirmPassword: 'Password#2026!',
  });
  assert.equal(dupInstId.status, 409);

  // Non-Administrator cannot access /api/admin/*
  const studentClient = new CookieClient(baseUrl);
  await studentClient.request('POST', '/api/auth/login', {
    email: 'priya.menon@campusconnect.test',
    password: 'StudentUser#2026!',
    role: 'Student',
  });
  const studentAdminStats = await studentClient.request('GET', '/api/admin/stats');
  assert.equal(studentAdminStats.status, 403);
  const studentAdminCreate = await studentClient.request('POST', '/api/admin/faculty', {
    fullName: 'Unauthorized',
    email: 'unauth.fac@campusconnect.test',
    department: 'CSE',
    password: 'Password#2026!',
  });
  assert.equal(studentAdminCreate.status, 403);

  const facultyClient = new CookieClient(baseUrl);
  await facultyClient.request('POST', '/api/auth/login', {
    email: 'alan.brooks@campusconnect.test',
    password: 'FacultyUser#2026!',
    role: 'Faculty',
  });
  const facultyAdminUsers = await facultyClient.request('GET', '/api/admin/users');
  assert.equal(facultyAdminUsers.status, 403);

  // Stats updated accurately from database
  const statsAfter = await adminClient.request('GET', '/api/admin/stats');
  assert.equal(statsAfter.status, 200);
  assert.equal(statsAfter.body.data.stats.totalUsers, baseTotal + 3);
  assert.equal(statsAfter.body.data.stats.facultyCount, baseFaculty + 1);
  assert.equal(statsAfter.body.data.stats.studentCount, baseStudent + 1);
  assert.equal(statsAfter.body.data.stats.coordinatorCount, baseCoord + 1);
});

test('Part 10: Faculty Enhancements (courses, mentoring, coordinators) & Student Coordinator Dashboard APIs', async () => {
  // 1 & 15. Existing Administrator login continues working, Faculty login
  const adminClient = new CookieClient(baseUrl);
  const adminLogin = await adminClient.request('POST', '/api/auth/login', {
    email: adminCreds.email,
    password: adminCreds.password,
    role: 'Administrator',
  });
  assert.equal(adminLogin.status, 200);

  const facultyClient = new CookieClient(baseUrl);
  const facLogin = await facultyClient.request('POST', '/api/auth/login', {
    email: facultyCreds.email,
    password: facultyCreds.password,
    role: 'Faculty',
  });
  assert.equal(facLogin.status, 200);

  // 2 & 3. Faculty creates, edits, assigns students, and deletes a course
  const cCreate = await facultyClient.request('POST', '/api/faculty/courses', {
    courseCode: 'CS410',
    courseName: 'Cloud Architecture Lab',
    description: 'Hands-on containers, orchestration, and serverless design.',
    semester: 'Semester 8',
    academicYear: '2026-2027',
    department: 'Computer Science & Engineering',
  });
  assert.equal(cCreate.status, 201);
  const cId = cCreate.body.data.course.id;

  const cEdit = await facultyClient.request('PATCH', `/api/faculty/courses/${cId}`, {
    courseName: 'Cloud Architecture & Distributed Lab',
  });
  assert.equal(cEdit.status, 200);
  assert.equal(cEdit.body.data.course.courseName, 'Cloud Architecture & Distributed Lab');

  // 6 & 7. Faculty creates a Student and a Student Coordinator
  const facStudentRes = await facultyClient.request('POST', '/api/faculty/students', {
    fullName: 'Meera Iyer',
    email: 'meera.iyer@campusconnect.test',
    institutionalId: 'STU-2026-7701',
    department: 'Computer Science & Engineering',
    password: 'MeeraPass#2026!',
    confirmPassword: 'MeeraPass#2026!',
  });
  assert.equal(facStudentRes.status, 201);
  assert.equal(facStudentRes.body.data.student.role, 'Student');
  const meeraId = facStudentRes.body.data.student.id;

  const facCoordRes = await facultyClient.request('POST', '/api/faculty/coordinators', {
    fullName: 'Arjun Verma',
    email: 'arjun.verma@campusconnect.test',
    institutionalId: 'CRD-2026-7702',
    department: 'Computer Science & Engineering',
    password: 'ArjunPass#2026!',
    confirmPassword: 'ArjunPass#2026!',
  });
  assert.equal(facCoordRes.status, 201);
  assert.equal(facCoordRes.body.data.coordinator.role, 'Student Coordinator');
  const arjunId = facCoordRes.body.data.coordinator.id;

  // Faculty cannot create Administrator or Faculty accounts
  const facAdminAttempt = await facultyClient.request('POST', '/api/users', {
    fullName: 'Rogue',
    email: 'rogue.fac@campusconnect.test',
    password: 'Password#2026!',
    role: 'Faculty',
  });
  assert.equal(facAdminAttempt.status, 403);

  // Assign student to course & verify course students list
  const enrollRes = await facultyClient.request('POST', `/api/faculty/courses/${cId}/students`, {
    studentId: meeraId,
  });
  assert.equal(enrollRes.status, 201);
  const courseStudentsRes = await facultyClient.request('GET', `/api/faculty/courses/${cId}/students`);
  assert.equal(courseStudentsRes.status, 200);
  assert.equal(courseStudentsRes.body.data.students.some((s) => s.studentId === meeraId), true);

  // 4 & 5. Faculty creates mentoring session (capacity 1), Student logs in, registers, duplicate & full rejected
  const mCreate = await facultyClient.request('POST', '/api/mentoring', {
    title: 'Capstone Cloud Architecture Review',
    description: '1-on-1 architecture review for semester 8 teams.',
    date: '2026-12-18',
    startTime: '3:00 PM',
    endTime: '4:00 PM',
    meetingLocation: 'Academic Block B - Room 312',
    maxParticipants: 1,
  });
  assert.equal(mCreate.status, 201);
  const mId = mCreate.body.data.session.id;

  // 8. Newly created Student & Coordinator accounts can log in
  const meeraClient = new CookieClient(baseUrl);
  const meeraLogin = await meeraClient.request('POST', '/api/auth/login', {
    email: 'meera.iyer@campusconnect.test',
    password: 'MeeraPass#2026!',
    role: 'Student',
  });
  assert.equal(meeraLogin.status, 200);

  const mStudentList = await meeraClient.request('GET', '/api/mentoring');
  assert.equal(mStudentList.status, 200);
  assert.equal(mStudentList.body.data.sessions.some((s) => s.id === mId), true);

  const mReg = await meeraClient.request('POST', `/api/mentoring/${mId}/register`);
  assert.equal(mReg.status, 201);
  assert.equal(mReg.body.data.session.registered, true);

  // Duplicate mentoring registration rejected
  const mDup = await meeraClient.request('POST', `/api/mentoring/${mId}/register`);
  assert.equal(mDup.status, 409);

  // Full mentoring session rejected for second student
  const otherStudentClient = new CookieClient(baseUrl);
  await otherStudentClient.request('POST', '/api/auth/login', {
    email: 'priya.menon@campusconnect.test',
    password: 'StudentUser#2026!',
    role: 'Student',
  });
  const mFull = await otherStudentClient.request('POST', `/api/mentoring/${mId}/register`);
  assert.equal(mFull.status, 409);

  // Faculty views mentoring participants
  const mDetail = await facultyClient.request('GET', `/api/mentoring/${mId}`);
  assert.equal(mDetail.status, 200);
  assert.equal(mDetail.body.data.session.participants.length, 1);

  // Student cancels mentoring registration, Faculty deletes course & mentoring session
  const mCancel = await meeraClient.request('DELETE', `/api/mentoring/${mId}/register`);
  assert.equal(mCancel.status, 200);
  const mDel = await facultyClient.request('DELETE', `/api/mentoring/${mId}`);
  assert.equal(mDel.status, 200);
  const cDel = await facultyClient.request('DELETE', `/api/faculty/courses/${cId}`);
  assert.equal(cDel.status, 200);

  // 9, 10, 11, 12. Coordinator logs in, views assigned events, views & checks in participant (duplicate check-in blocked)
  const arjunClient = new CookieClient(baseUrl);
  const arjunLogin = await arjunClient.request('POST', '/api/auth/login', {
    email: 'arjun.verma@campusconnect.test',
    password: 'ArjunPass#2026!',
    role: 'Student Coordinator',
  });
  assert.equal(arjunLogin.status, 200);

  const coordEvt = await adminClient.request('POST', '/api/events', {
    title: 'Coordinator Tech Workshop',
    description: 'Assigned to Arjun for operations and check-ins.',
    category: 'Workshop',
    date: '2026-12-24',
    time: '10:00 AM - 1:00 PM',
    venue: 'Lab 204',
    capacity: 50,
    coordinatorId: arjunId,
  });
  assert.equal(coordEvt.status, 201);
  const coordEvtId = coordEvt.body.data.event.id;

  const meeraEvtReg = await meeraClient.request('POST', `/api/events/${coordEvtId}/register`);
  assert.equal(meeraEvtReg.status, 201);
  const regId = meeraEvtReg.body.data.registration.id;

  const coordDash = await arjunClient.request('GET', '/api/coordinator/dashboard');
  assert.equal(coordDash.status, 200);
  assert.ok(coordDash.body.data.stats.assignedEvents >= 1);

  const coordEvents = await arjunClient.request('GET', '/api/coordinator/events');
  assert.equal(coordEvents.status, 200);
  assert.equal(coordEvents.body.data.events.some((e) => e.id === coordEvtId), true);

  const coordParticipants = await arjunClient.request(
    'GET',
    `/api/coordinator/participants?eventId=${coordEvtId}`
  );
  assert.equal(coordParticipants.status, 200);
  assert.equal(coordParticipants.body.data.participants.length, 1);

  const checkInRes = await arjunClient.request(
    'PATCH',
    `/api/coordinator/participants/${regId}/checkin`,
    { checkedIn: true }
  );
  assert.equal(checkInRes.status, 200);
  assert.equal(checkInRes.body.data.checkedIn, true);

  // Duplicate check-in prevented
  const dupCheckIn = await arjunClient.request(
    'PATCH',
    `/api/coordinator/participants/${regId}/checkin`,
    { checkedIn: true }
  );
  assert.equal(dupCheckIn.status, 409);

  // Coordinator profile & announcement proposal
  const coordProf = await arjunClient.request('GET', '/api/coordinator/profile');
  assert.equal(coordProf.status, 200);
  const coordAnnProp = await arjunClient.request('POST', '/api/coordinator/announcements', {
    title: 'Workshop Room Update',
    description: 'Participants please bring laptops.',
    category: 'Event',
  });
  assert.equal(coordAnnProp.status, 201);
  assert.equal(coordAnnProp.body.data.announcement.status, 'Draft');

  // 13 & 14. Role authorization checks
  const studentCoordDash = await meeraClient.request('GET', '/api/coordinator/dashboard');
  assert.equal(studentCoordDash.status, 403);

  const coordAdminStats = await arjunClient.request('GET', '/api/admin/stats');
  assert.equal(coordAdminStats.status, 403);

  const coordFacultyStudents = await arjunClient.request('GET', '/api/faculty/students');
  assert.equal(coordFacultyStudents.status, 403);
});

test('Faculty Course Multi-Student Assignment, Duplicate Prevention, Role Validation & Removal', async () => {
  const facultyClient = new CookieClient(baseUrl);
  await facultyClient.request('POST', '/api/auth/login', {
    email: facultyCreds.email,
    password: facultyCreds.password,
    role: 'Faculty',
  });

  // Other faculty who does not own the course
  const otherFacultyClient = new CookieClient(baseUrl);
  await otherFacultyClient.request('POST', '/api/auth/login', {
    email: 'alan.brooks@campusconnect.test',
    password: 'FacultyUser#2026!',
    role: 'Faculty',
  });

  // 1 & 2. Faculty retrieves only active eligible students & searches by name/ID
  const activeStudentsRes = await facultyClient.request('GET', '/api/faculty/students?status=Active');
  assert.equal(activeStudentsRes.status, 200);
  const activeStudents = activeStudentsRes.body.data.students;
  assert.ok(activeStudents.length >= 2);
  assert.equal(
    activeStudents.every((s) => s.role === 'Student' && s.status === 'Active' && s.passwordHash === undefined),
    true
  );

  const searchByName = await facultyClient.request('GET', '/api/faculty/students?search=Meera');
  assert.equal(searchByName.status, 200);
  assert.ok(searchByName.body.data.students.some((s) => s.email === 'meera.iyer@campusconnect.test'));

  const searchById = await facultyClient.request('GET', '/api/faculty/students?search=STU-2026-7701');
  assert.equal(searchById.status, 200);
  assert.equal(searchById.body.data.students[0].email, 'meera.iyer@campusconnect.test');

  // Create a course for multi-student assignment
  const courseRes = await facultyClient.request('POST', '/api/faculty/courses', {
    courseCode: 'CS505',
    courseName: 'Software Engineering Studio',
    description: 'Team-based architecture and testing course.',
    semester: 'Semester 7',
    academicYear: '2026-2027',
    department: 'Computer Science & Engineering',
  });
  assert.equal(courseRes.status, 201);
  const courseId = courseRes.body.data.course.id;

  const targetIds = activeStudents.slice(0, 2).map((s) => s.id);

  // 8. Non-Student role cannot be assigned (Admin / Faculty / Coordinator)
  const adminAssignAttempt = await facultyClient.request('POST', `/api/faculty/courses/${courseId}/students`, {
    studentIds: [1],
  });
  assert.equal(adminAssignAttempt.status, 404);

  // Unrelated Faculty cannot assign students to another Faculty's course
  const otherFacAttempt = await otherFacultyClient.request('POST', `/api/faculty/courses/${courseId}/students`, {
    studentIds: targetIds,
  });
  assert.equal(otherFacAttempt.status, 403);

  // 3 & 4. Faculty assigns multiple selected students in one request
  const bulkAssign = await facultyClient.request('POST', `/api/faculty/courses/${courseId}/students`, {
    studentIds: targetIds,
  });
  assert.equal(bulkAssign.status, 201);
  assert.equal(bulkAssign.body.data.assignedCount, 2);

  // 5. Duplicate assignment prevented (409)
  const dupBulk = await facultyClient.request('POST', `/api/faculty/courses/${courseId}/students`, {
    studentIds: [targetIds[0]],
  });
  assert.equal(dupBulk.status, 409);

  // 6 & 9. Assigned students appear in assigned list & persist
  const assignedListRes = await facultyClient.request('GET', `/api/faculty/courses/${courseId}/students`);
  assert.equal(assignedListRes.status, 200);
  const assignedList = assignedListRes.body.data.students;
  assert.equal(assignedList.length, 2);
  assert.ok(assignedList[0].fullName);
  assert.ok(assignedList[0].enrolledAt);

  // 7. Faculty removes one assigned student
  const dropRes = await facultyClient.request(
    'DELETE',
    `/api/faculty/courses/${courseId}/students/${targetIds[0]}`
  );
  assert.equal(dropRes.status, 200);

  const afterDropList = await facultyClient.request('GET', `/api/faculty/courses/${courseId}/students`);
  assert.equal(afterDropList.status, 200);
  assert.equal(afterDropList.body.data.students.length, 1);
  assert.equal(afterDropList.body.data.students[0].studentId, targetIds[1]);

  // Clean up test course
  const delCourse = await facultyClient.request('DELETE', `/api/faculty/courses/${courseId}`);
  assert.equal(delCourse.status, 200);
});
