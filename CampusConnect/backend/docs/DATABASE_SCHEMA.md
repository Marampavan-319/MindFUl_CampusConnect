# CampusConnect Database Schema Documentation

**Engine:** SQLite (via `better-sqlite3` with `WAL` journal mode)  
**Session Store:** SQLite (`sessions.sqlite` managed by `connect-sqlite3`)  
**Foreign Keys:** Enforced on every connection via `PRAGMA foreign_keys = ON;`  
**Schema Source:** [`database/schema.sql`](../database/schema.sql)

---

## Entity Relationship Overview

```text
users
 ├──< password_resets (user_id -> users.id)
 ├──< announcements (created_by -> users.id)
 ├──< events (created_by -> users.id, approved_by -> users.id)
 │     └──< event_registrations (event_id -> events.id, user_id -> users.id)
 ├──< clubs (coordinator_id -> users.id, created_by -> users.id)
 │     └──< club_memberships (club_id -> clubs.id, user_id -> users.id, decided_by -> users.id)
 ├──< competitions (created_by -> users.id)
 │     └──< competition_registrations (competition_id -> competitions.id, user_id -> users.id)
 ├──< lost_and_found (reported_by -> users.id, resolved_by -> users.id)
 ├──< feedback (submitted_by -> users.id, reviewed_by -> users.id)
 └──< notifications (user_id -> users.id)
```

---

## Tables

### 1. `users`
Stores all CampusConnect accounts across all four institutional roles.

| Column | Type | Constraints | Notes |
| --- | --- | --- | --- |
| `id` | `INTEGER` | `PRIMARY KEY AUTOINCREMENT` | Unique user ID |
| `full_name` | `TEXT` | `NOT NULL` | Display name |
| `email` | `TEXT` | `NOT NULL UNIQUE COLLATE NOCASE` | Login email |
| `password_hash` | `TEXT` | `NOT NULL` | `bcrypt` hash |
| `institutional_id` | `TEXT` | `UNIQUE` | Optional institutional ID for Faculty/Coordinator/Student (`NULL` for Administrator) |
| `role` | `TEXT` | `NOT NULL CHECK (role IN ('Administrator', 'Faculty', 'Student Coordinator', 'Student'))` | RBAC role |
| `department` | `TEXT` | Nullable | Department for Faculty/Coordinator/Student (`NULL` for Administrator) |
| `status` | `TEXT` | `NOT NULL DEFAULT 'Active' CHECK (status IN ('Active', 'Inactive'))` | Inactive accounts cannot log in |
| `created_by` | `INTEGER` | `REFERENCES users(id) ON DELETE SET NULL` | Creator user ID (`NULL` for initial admin) |
| `created_at` | `TEXT` | `NOT NULL` | UTC ISO-8601 timestamp |
| `updated_at` | `TEXT` | `NOT NULL` | UTC ISO-8601 timestamp |

Indexes: `idx_users_role`, `idx_users_status`, `idx_users_created_by`.

---

### 2. `sessions` (Session Store Database)
Managed automatically by `connect-sqlite3` in `SESSION_DB_PATH` (`./data/sessions.sqlite`).

| Column | Type | Constraints | Notes |
| --- | --- | --- | --- |
| `sid` | `TEXT` | `PRIMARY KEY` | Express session ID |
| `expired` | `INTEGER` | — | Expiration epoch timestamp |
| `sess` | `TEXT` | — | Serialized JSON session (`userId`, `userRole`, cookie metadata) |

---

### 3. `password_resets`
Stores time-limited SHA-256 hashed password reset tokens.

| Column | Type | Constraints | Notes |
| --- | --- | --- | --- |
| `id` | `INTEGER` | `PRIMARY KEY AUTOINCREMENT` | |
| `user_id` | `INTEGER` | `NOT NULL REFERENCES users(id) ON DELETE CASCADE` | Target user |
| `token_hash` | `TEXT` | `NOT NULL UNIQUE` | SHA-256 hash of raw reset token |
| `expires_at` | `TEXT` | `NOT NULL` | Expiration ISO timestamp |
| `used_at` | `TEXT` | Nullable | Populated once consumed or invalidated |
| `created_at` | `TEXT` | `NOT NULL` | |

Indexes: `idx_password_resets_user_id`, `idx_password_resets_expires_at`.

---

### 4. `announcements`
Stores campus, academic, department, and event notices.

| Column | Type | Constraints | Notes |
| --- | --- | --- | --- |
| `id` | `INTEGER` | `PRIMARY KEY AUTOINCREMENT` | |
| `title` | `TEXT` | `NOT NULL` | Headline |
| `description` | `TEXT` | `NOT NULL` | Full notice text |
| `category` | `TEXT` | `NOT NULL DEFAULT 'Campus' CHECK (category IN ('Academic', 'Event', 'Department', 'Campus'))` | |
| `pinned` | `INTEGER` | `NOT NULL DEFAULT 0 CHECK (pinned IN (0, 1))` | Pinned flag |
| `status` | `TEXT` | `NOT NULL DEFAULT 'Published' CHECK (status IN ('Draft', 'Published'))` | Publication status |
| `created_by` | `INTEGER` | `NOT NULL REFERENCES users(id) ON DELETE CASCADE` | Author user ID |
| `creator_name` | `TEXT` | `NOT NULL` | Author display name |
| `creator_role` | `TEXT` | `NOT NULL` | Author role at creation time |
| `created_at` | `TEXT` | `NOT NULL` | |
| `updated_at` | `TEXT` | `NOT NULL` | |

---

### 5. `events`
Stores campus event proposals and approved events.

| Column | Type | Constraints | Notes |
| --- | --- | --- | --- |
| `id` | `INTEGER` | `PRIMARY KEY AUTOINCREMENT` | |
| `title` | `TEXT` | `NOT NULL` | Event title |
| `description` | `TEXT` | `NOT NULL` | Event details |
| `category` | `TEXT` | `NOT NULL DEFAULT 'Academic' CHECK (category IN ('Technical', 'Cultural', 'Academic', 'Workshop'))` | |
| `event_date` | `TEXT` | `NOT NULL` | `YYYY-MM-DD` |
| `event_time` | `TEXT` | `NOT NULL` | Display time range |
| `venue` | `TEXT` | `NOT NULL` | Event venue |
| `organizer` | `TEXT` | `NOT NULL` | Organizing body or lead |
| `capacity` | `INTEGER` | `NOT NULL DEFAULT 100 CHECK (capacity > 0)` | Maximum registrations |
| `status` | `TEXT` | `NOT NULL DEFAULT 'Pending' CHECK (status IN ('Pending', 'Approved', 'Rejected'))` | Approval state |
| `created_by` | `INTEGER` | `NOT NULL REFERENCES users(id) ON DELETE CASCADE` | Proposer |
| `approved_by` | `INTEGER` | `REFERENCES users(id) ON DELETE SET NULL` | Administrator who approved/rejected |
| `approved_at` | `TEXT` | Nullable | |
| `created_at` | `TEXT` | `NOT NULL` | |
| `updated_at` | `TEXT` | `NOT NULL` | |

---

### 6. `event_registrations`
Tracks student registrations and coordinator check-ins for events.

| Column | Type | Constraints | Notes |
| --- | --- | --- | --- |
| `id` | `INTEGER` | `PRIMARY KEY AUTOINCREMENT` | |
| `event_id` | `INTEGER` | `NOT NULL REFERENCES events(id) ON DELETE CASCADE` | |
| `user_id` | `INTEGER` | `NOT NULL REFERENCES users(id) ON DELETE CASCADE` | |
| `status` | `TEXT` | `NOT NULL DEFAULT 'Registered' CHECK (status IN ('Registered', 'Cancelled'))` | |
| `checked_in` | `INTEGER` | `NOT NULL DEFAULT 0 CHECK (checked_in IN (0, 1))` | Event day check-in |
| `checked_in_by` | `INTEGER` | `REFERENCES users(id) ON DELETE SET NULL` | |
| `checked_in_at` | `TEXT` | Nullable | |
| `registered_at` | `TEXT` | `NOT NULL` | |
| `cancelled_at` | `TEXT` | Nullable | |
| `created_at` | `TEXT` | `NOT NULL` | |
| `updated_at` | `TEXT` | `NOT NULL` | |

Unique Constraint: `UNIQUE (event_id, user_id)`.

---

### 7. `clubs`
Stores campus clubs and societies.

| Column | Type | Constraints | Notes |
| --- | --- | --- | --- |
| `id` | `INTEGER` | `PRIMARY KEY AUTOINCREMENT` | |
| `name` | `TEXT` | `NOT NULL UNIQUE COLLATE NOCASE` | Club name |
| `description` | `TEXT` | `NOT NULL` | |
| `category` | `TEXT` | `NOT NULL` | e.g., `Technical`, `Engineering` |
| `schedule` | `TEXT` | Nullable | Weekly meetup time |
| `coordinator_id` | `INTEGER` | `REFERENCES users(id) ON DELETE SET NULL` | Assigned coordinator user |
| `coordinator_name` | `TEXT` | `NOT NULL` | Lead coordinator name |
| `created_by` | `INTEGER` | `NOT NULL REFERENCES users(id) ON DELETE CASCADE` | |
| `status` | `TEXT` | `NOT NULL DEFAULT 'Active' CHECK (status IN ('Active', 'Inactive'))` | |
| `created_at` | `TEXT` | `NOT NULL` | |
| `updated_at` | `TEXT` | `NOT NULL` | |

---

### 8. `club_memberships`
Tracks club join requests, approvals, rejections, and membership exits while preserving history.

| Column | Type | Constraints | Notes |
| --- | --- | --- | --- |
| `id` | `INTEGER` | `PRIMARY KEY AUTOINCREMENT` | |
| `club_id` | `INTEGER` | `NOT NULL REFERENCES clubs(id) ON DELETE CASCADE` | |
| `user_id` | `INTEGER` | `NOT NULL REFERENCES users(id) ON DELETE CASCADE` | |
| `status` | `TEXT` | `NOT NULL DEFAULT 'Pending' CHECK (status IN ('Pending', 'Approved', 'Rejected', 'Left'))` | |
| `decided_by` | `INTEGER` | `REFERENCES users(id) ON DELETE SET NULL` | Coordinator or Admin |
| `decision_note` | `TEXT` | Nullable | Optional reason/note |
| `decided_at` | `TEXT` | Nullable | |
| `joined_at` | `TEXT` | Nullable | Populated when `Approved` |
| `left_at` | `TEXT` | Nullable | Populated when `Left` |
| `created_at` | `TEXT` | `NOT NULL` | |
| `updated_at` | `TEXT` | `NOT NULL` | |

Partial Unique Index:
```sql
CREATE UNIQUE INDEX IF NOT EXISTS idx_club_memberships_active_unique
  ON club_memberships(club_id, user_id)
  WHERE status IN ('Pending', 'Approved');
```
This guarantees at the database level that a student cannot have duplicate `Pending` or `Approved` requests for the same club while preserving historical `Rejected` and `Left` records.

---

### 9. `competitions` & 10. `competition_registrations`
- `competitions`: `id`, `title`, `category`, `deadline` (`YYYY-MM-DD`), `team_size`, `prize`, `description`, `status` (`Open`/`Closed`), `created_by`, `created_at`, `updated_at`.
- `competition_registrations`: `id`, `competition_id`, `user_id`, `team_name`, `status` (`Registered`/`Withdrawn`), `registered_at`, `withdrawn_at`, `created_at`, `updated_at`, `UNIQUE (competition_id, user_id)`.

### 11. `lost_and_found`
- `id`, `type` (`Lost`/`Found`), `item_name`, `location`, `contact_info`, `description`, `status` (`Open`/`Resolved`), `reported_by`, `resolved_by`, `resolved_at`, `created_at`, `updated_at`.

### 12. `feedback`
- `id`, `subject`, `category`, `rating` (`1..5`), `message`, `status` (`Pending`/`Reviewed`), `submitted_by`, `reviewed_by`, `reviewed_at`, `created_at`, `updated_at`.

### 13. `notifications`
- `id`, `user_id`, `title`, `category`, `detail`, `is_read` (`0`/`1`), `read_at`, `created_at`, `updated_at`.

### 14. `courses`
- `id`, `course_code` (`UNIQUE COLLATE NOCASE`), `course_name`, `description`, `semester`, `academic_year`, `department`, `faculty_id` (`REFERENCES users(id)`), `created_by` (`REFERENCES users(id)`), `status` (`Active`/`Inactive`), `created_at`, `updated_at`.

### 15. `course_enrollments`
- `id`, `course_id` (`REFERENCES courses(id) ON DELETE CASCADE`), `student_id` (`REFERENCES users(id) ON DELETE CASCADE`), `assigned_by` (`REFERENCES users(id)`), `status` (`Enrolled`/`Dropped`), `enrolled_at`, `created_at`, `updated_at`, `UNIQUE (course_id, student_id)`.

### 16. `mentoring_sessions`
- `id`, `title`, `description`, `session_date`, `start_time`, `end_time`, `meeting_location`, `faculty_id` (`REFERENCES users(id)`), `max_participants`, `status` (`Scheduled`/`Completed`/`Cancelled`), `created_by`, `created_at`, `updated_at`.

### 17. `mentoring_registrations`
- `id`, `session_id` (`REFERENCES mentoring_sessions(id) ON DELETE CASCADE`), `student_id` (`REFERENCES users(id) ON DELETE CASCADE`), `status` (`Registered`/`Cancelled`), `registered_at`, `cancelled_at`, `created_at`, `updated_at`, `UNIQUE (session_id, student_id)`.
