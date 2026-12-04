# CampusConnect REST API Documentation

**Base URL:** `http://localhost:5000/api`  
**Authentication:** Server-side HTTP-only session cookie (`campusconnect.sid`) backed by SQLite (`connect-sqlite3`).  
**Content-Type:** `application/json`

All responses follow a consistent JSON envelope:
```json
{
  "success": true,
  "message": "Descriptive status message",
  "data": { ... },
  "meta": { ... }
}
```

Error responses:
```json
{
  "success": false,
  "message": "Error summary"
}
```

---

## 1. Health

### `GET /api/health`
Public health check verifying API and SQLite connectivity.

**Response `200 OK`:**
```json
{
  "success": true,
  "message": "CampusConnect API is healthy",
  "data": {
    "status": "ok",
    "database": "connected",
    "foreignKeys": "enabled",
    "timestamp": "2026-12-04T09:00:00.000Z"
  }
}
```

---

## 2. Authentication

### `POST /api/auth/login`
Authenticates an active user, validates optional portal `role`, and issues an `httpOnly` session cookie.

**Request Body:**
```json
{
  "email": "student@campusconnect.edu",
  "password": "YourSecurePassword",
  "role": "Student"
}
```
*(Note: `role` is optional for API clients; if provided, it must match the user's actual role.)*

**Responses:** `200 OK`, `400 Bad Request`, `401 Invalid credentials`, `403 Inactive account or role mismatch`.

### `POST /api/auth/logout`
Destroys the server-side session and clears the session cookie.

### `GET /api/auth/me`
*(Auth required)* Returns the currently authenticated user profile. For `Administrator` accounts, `institutionalId` and `department` are omitted from the user object; they remain included for `Faculty`, `Student Coordinator`, and `Student` accounts.

### `POST /api/auth/forgot-password`
Generates a time-limited password reset token in `password_resets`.  
In `NODE_ENV=development`, returns `data.resetToken` and `data.expiresAt` for local testing. In production, omits the token.

**Request Body:**
```json
{
  "email": "student@campusconnect.edu"
}
```

### `POST /api/auth/reset-password`
Consumes a valid reset token and updates the user's bcrypt password hash inside a DB transaction.

**Request Body:**
```json
{
  "token": "<reset_token>",
  "newPassword": "NewSecurePassword123!"
}
```

---

## 3. Users & Role Hierarchy (`/api/users`)
*(Auth required on all endpoints)*

Creation rules enforced on backend:
- **Administrator** can create: `Faculty`, `Student Coordinator`, `Student`
- **Faculty** can create: `Student`, `Student Coordinator`
- **Student Coordinator** & **Student**: cannot create accounts (`403 Forbidden`)
- **Initial Administrator**: created only via `npm run admin:init` (`scripts/createAdmin.js`)

### `POST /api/users` *(Administrator, Faculty)*
```json
{
  "fullName": "Aarav Mehta",
  "email": "aarav.mehta@campusconnect.edu",
  "password": "StrongPassword123!",
  "institutionalId": "STU-2026-1042",
  "role": "Student",
  "department": "Computer Science & Engineering"
}
```

### `GET /api/users` *(Administrator, Faculty)*
Query params: `?role=Student&status=Active&search=aarav`.  
Faculty sees `Student` and `Student Coordinator` accounts; Administrator sees all accounts.

### `GET /api/users/:id` *(Self, Administrator, or Faculty for Students/Coordinators)*

### `PATCH /api/users/:id` *(Administrator)*
Updates `fullName`, `institutionalId`, `department`.

### `PATCH /api/users/:id/status` *(Administrator)*
Updates account status (`"Active"` or `"Inactive"`).

---

## 4. Announcements (`/api/announcements`)
*(Auth required)*

### `GET /api/announcements`
Query params: `?category=Academic|Event|Department|Campus&status=Published|Draft&search=...`  
Students only see `Published` announcements. Faculty/Coordinators see `Published` announcements plus their own `Draft`s; Administrators see all.

### `GET /api/announcements/:id`

### `POST /api/announcements` *(Administrator, Faculty, Student Coordinator)*
```json
{
  "title": "Winter Semester Exam Schedule Published",
  "description": "Final timetable for December 2026 end-semester examinations is live.",
  "category": "Academic",
  "pinned": true,
  "status": "Published"
}
```
*(Note: `status` defaults to `"Published"` and may be `"Draft"` or `"Published"`.)*

### `PATCH /api/announcements/:id` *(Creator or Administrator)*
Updates `title`, `description`, `category`, `pinned`, or `status` (`"Draft"` / `"Published"`).

### `DELETE /api/announcements/:id` *(Creator or Administrator)*

---

## 5. Campus Events & Registrations (`/api/events`)
*(Auth required)*

### `GET /api/events`
Students see only `Approved` events. Faculty, Coordinators, and Administrators see all events (`?status=Pending|Approved|Rejected&category=...&search=...`).

### `GET /api/events/:id`

### `PATCH /api/events/:id` *(Creator or Administrator)*
Updates `title`, `description`, `category`, `date`, `time`, `venue`, `organizer`, or `capacity` (cannot be less than active registrations). Approval status is managed only via `PATCH /api/events/:id/status`.

### `DELETE /api/events/:id` *(Creator or Administrator)*

### `POST /api/events` *(Administrator, Faculty, Student Coordinator)*
Events created by `Administrator` default to `Approved`; events proposed by `Faculty` or `Student Coordinator` start as `Pending`.
```json
{
  "title": "AI & Cloud Systems Summit 2026",
  "description": "Keynotes and live Kubernetes labs.",
  "category": "Technical",
  "date": "2026-12-12",
  "time": "10:00 AM - 4:30 PM",
  "venue": "Main Auditorium",
  "organizer": "ACM Coding Chapter",
  "capacity": 240
}
```

### `PATCH /api/events/:id/status` *(Administrator)*
```json
{
  "status": "Approved"
}
```
Allowed values: `"Approved"`, `"Rejected"`.

### `POST /api/events/:id/register` *(Student)*
Registers the logged-in student for an `Approved` event inside a transaction. Prevents duplicate active registrations (`409`) and checks capacity (`409`).

### `DELETE /api/events/:id/register` *(Student)*
Cancels the logged-in student's active registration.

### `GET /api/events/my-registrations`
Returns the logged-in user's registered events (`?includeCancelled=true` for history).

### `GET /api/events/participants` *(Administrator, Faculty, Student Coordinator)*
Query params: `?eventId=1&search=...`

### `PATCH /api/events/:id/participants/:userId/checkin` *(Administrator, Faculty, Student Coordinator)*
Body (optional): `{ "checkedIn": true }`. Toggles check-in if omitted.

---

## 6. Clubs & Memberships (`/api/clubs`)
*(Auth required)*

### `GET /api/clubs`
Lists all active clubs with `memberCount`, `membershipStatus`, and `joined` for the logged-in user.

### `GET /api/clubs/joined`
Returns only clubs where the logged-in student has `Approved` membership.

### `GET /api/clubs/:id`

### `POST /api/clubs` *(Administrator, Faculty, Student Coordinator)*
```json
{
  "name": "ACM Coding Chapter",
  "description": "Competitive programming and system design workshops.",
  "category": "Technical",
  "schedule": "Wednesdays 5:00 PM",
  "coordinatorId": 3
}
```

### `POST /api/clubs/:id/join` *(Student)*
Submits a `Pending` membership request. Prevents duplicate `Pending` or `Approved` requests (`409`).

### `GET /api/clubs/requests` & `GET /api/clubs/:id/requests` *(Student Coordinator, Administrator)*
Query params: `?status=Pending|Approved|Rejected|Left&clubId=...`

### `PATCH /api/clubs/requests/:membershipId` *(Student Coordinator, Administrator)*
```json
{
  "decision": "Approved",
  "note": "Welcome to the club!"
}
```
Allowed decisions: `"Approved"`, `"Rejected"`. Automatically sends a notification to the student.

### `POST /api/clubs/:id/leave` *(Student)*
Marks the student's `Approved` membership as `Left` while preserving history.

### `PATCH /api/clubs/:id/members/:userId/remove` *(Student Coordinator, Administrator)*
Removes an active member (`status = 'Left'`) while preserving history.

---

## 7. Competitions (`/api/competitions`)
- `GET /api/competitions`
- `POST /api/competitions` *(Administrator, Faculty, Student Coordinator)*
- `POST /api/competitions/:id/register` *(Student)*
- `DELETE /api/competitions/:id/register` *(Student)*

## 8. Lost & Found (`/api/lost-found`)
- `GET /api/lost-found` (`?type=Lost|Found&status=Open|Resolved&search=...`)
- `POST /api/lost-found` *(All authenticated users)*
- `PATCH /api/lost-found/:id/resolve` *(Administrator or Reporter)*

## 9. Feedback (`/api/feedback`)
- `GET /api/feedback` *(Administrator sees all; others see their own submissions)*
- `POST /api/feedback` *(Student, Faculty, Student Coordinator)*
- `PATCH /api/feedback/:id/review` *(Administrator)*

## 10. Notifications (`/api/notifications`)
- `GET /api/notifications`
- `PATCH /api/notifications/:id/read`
- `PATCH /api/notifications/read-all`

## 11. Campus Calendar (`/api/calendar`)
- `GET /api/calendar` *(Aggregates approved events and open competitions)*

---

## 12. Faculty Module (`/api/faculty`)
*(Auth required: `Faculty` or `Administrator`)*

### Student Management & Monitoring
- `GET /api/faculty/students`: List student accounts (`?search=` matches name, institutional ID, email, or department; `?status=Active|Inactive`).
- `POST /api/faculty/students`: Create a `Student` account (`fullName`, `email`, `password`, `institutionalId`, `department`). Password is hashed with `bcrypt`; hash is never returned.
- `GET /api/faculty/students/:id`: View an individual student's profile.
- `PATCH /api/faculty/students/:id`: Update `fullName`, `institutionalId`, `department`, or `status` (cannot change `role`).
- `DELETE /api/faculty/students/:id`: Safely deactivate a student account (`status = 'Inactive'`), preserving registration and membership history.
- `GET /api/faculty/students/:id/overview`: Retrieve student account info, event registration history, club memberships, and relevant active courses.

### Course Management (`/api/faculty/courses`)
- `GET /api/faculty/courses`: List courses (`?mine=false`, `?status=Active|Inactive`, `?semester=`, `?department=`, `?search=`).
- `POST /api/faculty/courses`: Create a course (`courseCode`, `courseName`, `description`, `semester`, `academicYear`, `department`, optional `facultyId` for Administrator).
- `GET /api/faculty/courses/:id`: View course details.
- `PATCH /api/faculty/courses/:id`: Update course details (assigned Faculty or Administrator).
- `DELETE /api/faculty/courses/:id`: Remove a course (assigned Faculty or Administrator).
- `GET /api/faculty/courses/:id/students`: View students assigned to a course.
- `POST /api/faculty/courses/:id/students`: Assign one or multiple active students (`{ studentIds: [1, 2] }` or `{ studentId: 1 }`) to a course inside a transaction.
- `DELETE /api/faculty/courses/:id/students/:studentId`: Remove a student from a course.

### Coordinator Account Management (`/api/faculty/coordinators`)
- `GET /api/faculty/coordinators`: List Student Coordinator accounts (`?search=`, `?status=`).
- `POST /api/faculty/coordinators`: Create a `Student Coordinator` account (`fullName`, `email`, `institutionalId`, `department`, `password`, optional `confirmPassword`).
- `GET /api/faculty/coordinators/:id`, `PATCH /api/faculty/coordinators/:id`, `DELETE /api/faculty/coordinators/:id`.

---

## 13. Student Self-Service & Courses (`/api/students`, `/api/courses`)
- `GET /api/students/me` *(Student)*: Retrieve the currently authenticated student's profile.
- `PATCH /api/students/me` *(Student)*: Update permitted profile fields (`fullName`, `department`). Rejects attempts to modify `role`, `status`, `email`, or `institutionalId` (`403`).
- `GET /api/courses` *(All authenticated)*: Students view only active courses assigned to them via `course_enrollments`. Students cannot create, edit, or delete courses.
- `GET /api/courses/:id` *(All authenticated)*: View details for an assigned active course.

---

## 15. Mentoring (`/api/mentoring`)
- `GET /api/mentoring`: Students see `Scheduled` sessions with `registered` and `spotsRemaining`; Faculty see their sessions; Administrators see all.
- `GET /api/mentoring/my-registrations` *(Student)*: Retrieve registered mentoring sessions.
- `POST /api/mentoring` *(Faculty, Administrator)*: Create a mentoring session (`title`, `description`, `date`, `startTime`, `endTime`, `meetingLocation`, `maxParticipants`).
- `GET /api/mentoring/:id`: Session details (includes `participants` list for assigned Faculty and Administrators).
- `PATCH /api/mentoring/:id` *(Assigned Faculty, Administrator)*: Update session details or status (`Scheduled`, `Completed`, `Cancelled`).
- `DELETE /api/mentoring/:id` *(Assigned Faculty, Administrator)*: Delete session.
- `POST /api/mentoring/:id/register` *(Student)*: Register for session (prevents duplicate `409` and full-capacity `409`).
- `DELETE /api/mentoring/:id/register` *(Student)*: Cancel mentoring registration.

---

## 16. Student Coordinator Dashboard (`/api/coordinator`)
*(Auth required: `Student Coordinator` only)*
- `GET /api/coordinator/dashboard`: Overview stats (`assignedEvents`, `upcomingEvents`, `totalParticipants`, `pendingTasks`, `unreadNotifications`) and `recentNotifications`.
- `GET /api/coordinator/events`, `POST /api/coordinator/events`, `PATCH /api/coordinator/events/:id`
- `GET /api/coordinator/announcements`, `POST /api/coordinator/announcements`, `PATCH /api/coordinator/announcements/:id`
- `GET /api/coordinator/competitions`, `GET /api/coordinator/competitions/:id/participants`
- `GET /api/coordinator/participants`, `PATCH /api/coordinator/participants/:registrationId/checkin` (prevents duplicate check-in `409`)
- `GET /api/coordinator/notifications`, `PATCH /api/coordinator/notifications/:id/read`, `PATCH /api/coordinator/notifications/read-all`
- `GET /api/coordinator/profile`, `PATCH /api/coordinator/profile`

---

## 14. Administrator User Management & Statistics (`/api/admin`)
*(Auth required: `Administrator` only)*

- `GET /api/admin/stats`: Returns real-time SQLite counts (`totalUsers`, `facultyCount`, `studentCount`, `coordinatorCount`, `adminCount`, `upcomingEvents`, `pendingApprovals`, `feedbackCount`, `activeClubs`).
- `POST /api/admin/faculty`: Creates a `Faculty` account (`fullName`, `email`, optional `institutionalId`, `department`, `password`, optional `confirmPassword`). Forces `role = 'Faculty'` and `status = 'Active'`.
- `POST /api/admin/students`: Creates a `Student` account (`fullName`, `email`, required `institutionalId`, `department`, `password`, optional `confirmPassword`). Forces `role = 'Student'` and `status = 'Active'`.
- `POST /api/admin/coordinators`: Creates a `Student Coordinator` account (`fullName`, `email`, required `institutionalId`, `department`, `password`, optional `confirmPassword`). Forces `role = 'Student Coordinator'` and `status = 'Active'`.
- `GET /api/admin/users`: Lists all campus accounts (`?role=`, `?status=`, `?search=`). Never returns password hashes.
- `GET /api/admin/users/:id`: Retrieves a single user profile.
- `PATCH /api/admin/users/:id`: Updates permitted user profile fields (`fullName`, and `institutionalId`/`department` for non-Admin accounts).
- `PATCH /api/admin/users/:id/status`: Activates or deactivates an account (`"Active"` / `"Inactive"`), blocking self-deactivation.
