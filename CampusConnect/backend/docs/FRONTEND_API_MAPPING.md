# CampusConnect Frontend-to-Backend API Mapping

This document maps every inspected file, UI component, form, table, card, and JavaScript state store in `CampusConnect/frontend/` to the corresponding backend API endpoint.

> **Note:** No frontend files were modified during backend implementation. All frontend paths refer to `CampusConnect/frontend/`.

---

## 1. Existing Frontend Inventory

### A. Public & Role Selection Pages
- **`index.html`** (`app.js`): Landing page with hero section, about, features, static upcoming events preview (`#events`), static clubs/competitions preview (`#clubs`), mobile drawer (`#landing-menu-toggle`, `#landing-mobile-drawer`). Links to `roles.html` and the 4 login pages.
- **`roles.html`** (`app.js`): Role selector linking to:
  - `student-login.html`
  - `faculty-login.html`
  - `coordinator-login.html`
  - `admin-login.html`

### B. Four Login Pages (`app.js`)
Each login page shares `.login-form[data-auth-role]` with `officialEmail` and `password` inputs, visibility toggle (`.toggle-visibility-btn`), demo fill button (`[data-fill-demo]`), and Forgot Password modal (`#forgot-password-modal`, `#forgot-password-form`):

| HTML Page | `data-auth-role` | `data-redirect` | Currently Used Frontend State |
| --- | --- | --- | --- |
| `student-login.html` | `"Student"` | `student-dashboard.html` | `sessionStorage.setItem('campusconnect_active_role', ...)` |
| `faculty-login.html` | `"Faculty"` | `faculty-dashboard.html` | `sessionStorage.setItem('campusconnect_active_role', ...)` |
| `coordinator-login.html` | `"Student Coordinator"` | `coordinator-dashboard.html` | `sessionStorage.setItem('campusconnect_active_role', ...)` |
| `admin-login.html` | `"Administrator"` | `admin-dashboard.html` | `sessionStorage.setItem('campusconnect_active_role', ...)` |

### C. Four Role Dashboards (`data.js`, `dashboard.js`)
All 4 dashboards share `#dashboard-app[data-dashboard-role]` and `dashboard.js`, currently backed by `window.CampusStore` (`localStorage` key `campusconnect_demo_state_v1`):
- `student-dashboard.html` (`data-dashboard-role="Student"`)
- `faculty-dashboard.html` (`data-dashboard-role="Faculty"`)
- `coordinator-dashboard.html` (`data-dashboard-role="Student Coordinator"`)
- `admin-dashboard.html` (`data-dashboard-role="Administrator"`)

---

## 2. Frontend-to-Backend API Mapping

### Authentication & Session Guard (`app.js` & `dashboard.js`)
| Frontend Feature / Function | Current Frontend Behavior | Target Backend Endpoint | Notes |
| --- | --- | --- | --- |
| `initLoginForms()` submit handler | Stores role/email in `sessionStorage` and redirects | `POST /api/auth/login` | Send `{ email, password, role }` with `credentials: 'include'`. Redirect on `200 OK`; display error in `#form-status-banner` on `401/403`. |
| Dashboard page load guard (`DOMContentLoaded` in `dashboard.js`) | Reads `state.profiles[role]` from `localStorage` | `GET /api/auth/me` | Call with `credentials: 'include'`. If `401` or `data.user.role !== expectedRole`, redirect to the matching `*-login.html`. Populate `#user-avatar`, `#user-chip-name`, `#user-chip-role`, and `renderProfileCard()` from `data.user`. |
| Sidebar Logout link (`.sidebar-footer a`) | Plain `<a href="roles.html">` link | `POST /api/auth/logout` | Intercept click, call `POST /api/auth/logout` with `credentials: 'include'`, then navigate to `roles.html`. |
| `#forgot-password-form` in `initForgotPasswordModal()` | Shows static demo banner | `POST /api/auth/forgot-password` | Send `{ email }` and show confirmation banner. Pair with a reset-password view/modal calling `POST /api/auth/reset-password`. |

### Dashboard Home (`renderHome()` in `dashboard.js`)
| UI Element | Target Backend Endpoints |
| --- | --- |
| Summary Stat Cards (`.stats-grid`) | Derived from `GET /api/events`, `GET /api/events/my-registrations`, `GET /api/clubs/joined`, `GET /api/notifications`, `GET /api/announcements`, `GET /api/users` (Admin), `GET /api/feedback` (Admin) |
| Upcoming Campus Events list | `GET /api/events` (top 3 approved events) |
| Profile Card (`renderProfileCard()`) | `GET /api/auth/me` |
| Latest Campus Announcements | `GET /api/announcements` (top 2 announcements) |

### Announcements (`renderAnnouncements()`, `#open-post-announcement`, `#post-ann-form`)
| Frontend Action | Target Backend Endpoint | Roles |
| --- | --- | --- |
| Load & filter announcements (`?category=&status=&search=`) | `GET /api/announcements` | All authenticated (Students see `Published` only) |
| Submit `#post-ann-form` | `POST /api/announcements` | Administrator, Faculty, Student Coordinator |
| Edit / publish announcement | `PATCH /api/announcements/:id` | Creator or Administrator |
| Delete announcement | `DELETE /api/announcements/:id` | Creator or Administrator |

### Campus Events & Registrations (`renderEvents()`, `renderRegistrations()`, `renderApprovals()`, `renderParticipants()`)
| Frontend Action | Target Backend Endpoint | Roles |
| --- | --- | --- |
| Load & filter events | `GET /api/events` | All authenticated (Students see `Approved` only) |
| Inspect Event Details modal (`[data-event-details]`) | `GET /api/events/:id` | All authenticated |
| Submit `#create-evt-form` (`#open-create-event`) | `POST /api/events` | Faculty, Student Coordinator, Administrator |
| Edit proposed/created event | `PATCH /api/events/:id` | Creator or Administrator |
| Remove event | `DELETE /api/events/:id` | Creator or Administrator |
| Approve / Reject Event (`[data-approve-event]`) | `PATCH /api/events/:id/status` | Administrator |
| Register for Event (`[data-toggle-rsvp]` when unregistered) | `POST /api/events/:id/register` | Student |
| Cancel RSVP (`[data-toggle-rsvp]` when registered) | `DELETE /api/events/:id/register` | Student |
| My Registrations view (`renderRegistrations()`) | `GET /api/events/my-registrations` | Student |
| Participant Check-Ins table (`renderParticipants()`, `[data-toggle-checkin]`) | `GET /api/events/participants`, `PATCH /api/events/:id/participants/:userId/checkin` | Student Coordinator, Faculty, Administrator |

### Clubs (`renderClubs()`)
| Frontend Action | Target Backend Endpoint | Roles |
| --- | --- | --- |
| Load all available clubs | `GET /api/clubs` | All authenticated |
| Student requests to join (`[data-toggle-club]` when not joined) | `POST /api/clubs/:id/join` | Student |
| Student leaves club (`[data-toggle-club]` when joined) | `POST /api/clubs/:id/leave` | Student |
| Student views only joined clubs | `GET /api/clubs/joined` | Student |
| Coordinator views pending join requests | `GET /api/clubs/requests?status=Pending` | Student Coordinator, Administrator |
| Coordinator approves / rejects request | `PATCH /api/clubs/requests/:membershipId` | Student Coordinator, Administrator |
| Coordinator removes active member | `PATCH /api/clubs/:id/members/:userId/remove` | Student Coordinator, Administrator |

### User Directory (`renderManageUsers()`, `renderCreateUserView()` in `admin-dashboard.html`)
| Frontend Action | Target Backend Endpoint | Roles |
| --- | --- | --- |
| Load real Administrator dashboard stats | `GET /api/admin/stats` | Administrator |
| Add Faculty form (`#admin-create-banner`) | `POST /api/admin/faculty` | Administrator |
| Add Student form | `POST /api/admin/students` | Administrator |
| Add Student Coordinator form | `POST /api/admin/coordinators` | Administrator |
| Manage Users table, search & filters | `GET /api/admin/users` | Administrator |
| View user modal | `GET /api/admin/users/:id` | Administrator |
| Edit user modal | `PATCH /api/admin/users/:id` | Administrator |
| Activate / Deactivate account | `PATCH /api/admin/users/:id/status` | Administrator |
| Faculty directory lookup | `GET /api/users` | Administrator, Faculty |

### Additional Campus Modules
| Frontend View / Feature | Target Backend Endpoints |
| --- | --- |
| Competitions (`renderCompetitionsCards()`, `[data-toggle-comp]`) | `GET /api/competitions`, `POST /api/competitions`, `POST /api/competitions/:id/register`, `DELETE /api/competitions/:id/register` |
| Campus Calendar (`renderCalendar()`) | `GET /api/calendar` |
| Lost & Found (`renderLostAndFound()`, `#lf-report-form`, `[data-resolve-lf]`) | `GET /api/lost-found`, `POST /api/lost-found`, `PATCH /api/lost-found/:id/resolve` |
| Notifications (`renderNotifications()`, `[data-mark-read]`, `#mark-all-read-btn`) | `GET /api/notifications`, `PATCH /api/notifications/:id/read`, `PATCH /api/notifications/read-all` |
| Feedback (`renderFeedback()`, `#feedback-submit-form`, `[data-review-fb]`) | `GET /api/feedback`, `POST /api/feedback`, `PATCH /api/feedback/:id/review` |
| Event Gallery (`renderGallery()`) | Static showcase cards in current frontend; no mutations present |
| Faculty Courses (`renderFacultyCourses()`) | `GET /api/faculty/courses`, `POST /api/faculty/courses`, `PATCH /api/faculty/courses/:id`, `DELETE /api/faculty/courses/:id` (Faculty/Admin); `GET /api/courses` (Student read-only) |
| Student Profile (`renderProfileCard()` on `student-dashboard.html`) | `GET /api/students/me`, `PATCH /api/students/me` (Student); `GET /api/faculty/students`, `POST /api/faculty/students`, `GET /api/faculty/students/:id`, `PATCH /api/faculty/students/:id`, `DELETE /api/faculty/students/:id`, `GET /api/faculty/students/:id/overview` (Faculty/Admin) |

---

## 3. Notes for Future Frontend Integration
1. **Replace `localStorage` / `sessionStorage` auth & data state:** Remove reliance on `CampusStore` (`localStorage`) and `sessionStorage.getItem('campusconnect_active_role')` as authentication truth; always verify via `GET /api/auth/me`.
2. **Include cookies on `fetch()`:** Because authentication uses `httpOnly` session cookies, every `fetch()` call from the frontend must pass `credentials: 'include'`.
3. **CORS vs Same-Origin:**
   - If serving `CampusConnect/frontend` with Live Server (`http://127.0.0.1:5500` or `http://localhost:5500`), ensure `FRONTEND_ORIGIN` in `.env` includes that exact origin.
   - Alternatively, set `SERVE_FRONTEND=true` in `.env` to serve the frontend directly from `http://localhost:5000` (same-origin).
