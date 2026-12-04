/**
 * CampusConnect — Unified Role Dashboard Engine
 * Authenticated against /api/auth/me and backed by real SQLite REST APIs.
 */
(() => {
  'use strict';

  const escapeHtml = (str) =>
    String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');

  const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  const LOGIN_PAGE_BY_ROLE = {
    Student: 'student-login.html',
    Faculty: 'faculty-login.html',
    'Student Coordinator': 'coordinator-login.html',
    Administrator: 'admin-login.html',
  };

  const ICON_SVG = {
    home: '<path d="M3 10.5L12 3L21 10.5V20A1 1 0 0 1 20 21H4A1 1 0 0 1 3 20V10.5Z" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/><path d="M9 21V13H15V21" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/>',
    megaphone: '<path d="M3 11V13C3 14.1 3.9 15 5 15H7L13 19V5L7 9H5C3.9 9 3 9.9 3 11Z" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/><path d="M16.5 8.5C17.8 9.8 17.8 14.2 16.5 15.5" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/>',
    calendar: '<rect x="3" y="4" width="18" height="17" rx="3" stroke="currentColor" stroke-width="1.9"/><path d="M16 2V6M8 2V6M3 10H21" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/>',
    ticket: '<path d="M3 9V6A2 2 0 0 1 5 4H19A2 2 0 0 1 21 6V9A2 2 0 0 0 21 13V16A2 2 0 0 1 19 18H5A2 2 0 0 1 3 16V13A2 2 0 0 0 3 9Z" stroke="currentColor" stroke-width="1.9"/><path d="M10 4V18" stroke="currentColor" stroke-width="1.9" stroke-dasharray="2 2"/>',
    users: '<path d="M17 21V19A4 4 0 0 0 13 15H5A4 4 0 0 0 1 19V21" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/><circle cx="9" cy="7" r="4" stroke="currentColor" stroke-width="1.9"/><path d="M23 21V19A4 4 0 0 0 19 15.13M16 3.13A4 4 0 0 1 16 10.87" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/>',
    userPlus: '<path d="M16 21V19A4 4 0 0 0 12 15H5A4 4 0 0 0 1 19V21" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/><circle cx="8.5" cy="7" r="4" stroke="currentColor" stroke-width="1.9"/><path d="M20 8V14M17 11H23" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/>',
    trophy: '<path d="M8 21H16M12 17V21M7 4H17V10A5 5 0 0 1 7 10V4Z" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/><path d="M7 6H4V9A3 3 0 0 0 7 11M17 6H20V9A3 3 0 0 1 17 11" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/>',
    search: '<circle cx="11" cy="11" r="7" stroke="currentColor" stroke-width="1.9"/><path d="M20 20L16.2 16.2" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/>',
    image: '<rect x="3" y="4" width="18" height="16" rx="3" stroke="currentColor" stroke-width="1.9"/><circle cx="8.5" cy="9.5" r="1.5" fill="currentColor"/><path d="M21 15L16 10L6 20" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>',
    bell: '<path d="M18 8A6 6 0 0 0 6 8C6 15 3 17 3 17H21C21 17 18 15 18 8Z" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/><path d="M13.73 21A2 2 0 0 1 10.27 21" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/>',
    message: '<path d="M21 15A2 2 0 0 1 19 17H7L3 21V5A2 2 0 0 1 5 3H19A2 2 0 0 1 21 5V15Z" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/>',
    shield: '<path d="M12 2L4 5.5V11.5C4 16.8 7.4 21.6 12 23C16.6 21.6 20 16.8 20 11.5V5.5L12 2Z" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/><path d="M9.5 12.2L11.3 14L15 10.2" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>',
    book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/><path d="M6.5 2H20V22H6.5A2.5 2.5 0 0 1 4 19.5V4.5A2.5 2.5 0 0 1 6.5 2Z" stroke="currentColor" stroke-width="1.9"/>',
    list: '<path d="M8 6H21M8 12H21M8 18H21M3 6H3.01M3 12H3.01M3 18H3.01" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  };

  const ROLE_NAV = {
    Student: [
      { id: 'home', label: 'Dashboard', icon: 'home' },
      { id: 'announcements', label: 'Announcements', icon: 'megaphone' },
      { id: 'events', label: 'Campus Events', icon: 'calendar' },
      { id: 'registrations', label: 'My Registrations', icon: 'ticket' },
      { id: 'courses', label: 'My Courses', icon: 'book' },
      { id: 'mentoring', label: 'Mentoring', icon: 'users' },
      { id: 'clubs', label: 'Clubs', icon: 'users' },
      { id: 'competitions', label: 'Competitions', icon: 'trophy' },
      { id: 'calendar', label: 'Campus Calendar', icon: 'calendar' },
      { id: 'lost-found', label: 'Lost & Found', icon: 'search' },
      { id: 'gallery', label: 'Event Gallery', icon: 'image' },
      { id: 'notifications', label: 'Notifications', icon: 'bell', hasBadge: true },
      { id: 'feedback', label: 'Feedback', icon: 'message' },
    ],
    Faculty: [
      { id: 'home', label: 'Dashboard', icon: 'home' },
      { id: 'announcements', label: 'Announcements', icon: 'megaphone' },
      { id: 'events', label: 'Campus Events', icon: 'calendar' },
      { id: 'courses', label: 'Courses & Mentoring', icon: 'book' },
      {
        type: 'group',
        label: 'Account Management',
        icon: 'users',
        children: [
          { id: 'faculty-students', label: 'Students', icon: 'userPlus' },
          { id: 'faculty-coordinators', label: 'Coordinators', icon: 'userPlus' },
        ],
      },
      { id: 'competitions', label: 'Competitions', icon: 'trophy' },
      { id: 'calendar', label: 'Campus Calendar', icon: 'calendar' },
      { id: 'notifications', label: 'Notifications', icon: 'bell', hasBadge: true },
      { id: 'feedback', label: 'Feedback', icon: 'message' },
    ],
    'Student Coordinator': [
      { id: 'home', label: 'Dashboard', icon: 'home' },
      { id: 'events', label: 'Events', icon: 'calendar' },
      { id: 'participants', label: 'Participant Lists', icon: 'list' },
      { id: 'clubs', label: 'Clubs & Societies', icon: 'users' },
      { id: 'competitions', label: 'Competitions', icon: 'trophy' },
      { id: 'announcements', label: 'Announcements', icon: 'megaphone' },
      { id: 'calendar', label: 'Campus Calendar', icon: 'calendar' },
      { id: 'lost-found', label: 'Lost & Found', icon: 'search' },
      { id: 'notifications', label: 'Notifications', icon: 'bell', hasBadge: true },
      { id: 'profile', label: 'Profile', icon: 'shield' },
    ],
    Administrator: [
      { id: 'home', label: 'Dashboard', icon: 'home' },
      {
        type: 'group',
        label: 'User Management',
        icon: 'users',
        children: [
          { id: 'add-faculty', label: 'Add Faculty', icon: 'userPlus' },
          { id: 'add-student', label: 'Add Student', icon: 'userPlus' },
          { id: 'add-coordinator', label: 'Add Student Coordinator', icon: 'userPlus' },
          { id: 'manage-users', label: 'Manage Users', icon: 'users' },
        ],
      },
      { id: 'events', label: 'Event Management', icon: 'calendar' },
      { id: 'approvals', label: 'Event Approvals', icon: 'shield' },
      { id: 'announcements', label: 'Campus Announcements', icon: 'megaphone' },
      { id: 'clubs', label: 'Clubs and Competitions', icon: 'trophy' },
      { id: 'calendar', label: 'Campus Calendar', icon: 'calendar' },
      { id: 'lost-found', label: 'Lost and Found', icon: 'search' },
      { id: 'feedback', label: 'Feedback', icon: 'message' },
      { id: 'notifications', label: 'Notifications', icon: 'bell', hasBadge: true },
    ],
  };

  function svgIcon(name, size = 18) {
    return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" aria-hidden="true">${ICON_SVG[name] || ICON_SVG.home}</svg>`;
  }

  function categoryBadgeClass(cat) {
    const map = {
      Technical: 'badge-purple',
      Academic: 'badge-sky',
      Cultural: 'badge-pink',
      Workshop: 'badge-peach',
      Event: 'badge-purple',
      Department: 'badge-sky',
      Campus: 'badge-peach',
      Hackathon: 'badge-purple',
      Oratory: 'badge-pink',
      Design: 'badge-sky',
      Engineering: 'badge-sky',
      'Arts & Culture': 'badge-pink',
      Community: 'badge-peach',
      Approved: 'badge-success',
      Active: 'badge-success',
      Published: 'badge-success',
      Scheduled: 'badge-purple',
      Completed: 'badge-success',
      Cancelled: 'badge-danger',
      Pending: 'badge-peach',
      Draft: 'badge-peach',
      Inactive: 'badge-danger',
      Rejected: 'badge-danger',
      Open: 'badge-purple',
      Resolved: 'badge-success',
      Reviewed: 'badge-success',
      Lost: 'badge-danger',
      Found: 'badge-sky',
      Administrator: 'badge-peach',
      Faculty: 'badge-purple',
      'Student Coordinator': 'badge-pink',
      Student: 'badge-sky',
    };
    return map[cat] || 'badge-purple';
  }

  function flattenNavItems(items) {
    const flat = [];
    items.forEach((item) => {
      if (item.type === 'group' && Array.isArray(item.children)) {
        flat.push(...item.children);
      } else {
        flat.push(item);
      }
    });
    return flat;
  }

  function formatShortDate(iso) {
    if (!iso) return '—';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return String(iso);
    return d.toLocaleDateString('en-US', {
      month: 'short',
      day: '2-digit',
      year: 'numeric',
    });
  }

  document.addEventListener('DOMContentLoaded', async () => {
    const root = document.getElementById('dashboard-app');
    if (!root || !window.CampusAPI) return;

    const role = root.getAttribute('data-dashboard-role') || 'Student';
    const loginUrl = LOGIN_PAGE_BY_ROLE[role] || 'roles.html';
    const api = window.CampusAPI;
    const state = api.createEmptyState();

    let activeView = 'home';
    let searchQuery = '';
    let activeFilter = 'All';
    let statusFilter = 'All';
    let selectedCalendarDay = new Date().toISOString().slice(0, 10);

    const sidebarEl = document.getElementById('dashboard-sidebar');
    const backdropEl = document.getElementById('sidebar-backdrop');
    const navContainer = document.getElementById('sidebar-nav');
    const contentEl = document.getElementById('dashboard-content');
    const topbarTitle = document.getElementById('topbar-title');
    const searchInput = document.getElementById('topbar-search-input');
    const notifDot = document.getElementById('topbar-notif-dot');

    try {
      const meRes = await api.request('/auth/me');
      const user = meRes?.data?.user;
      if (!user || user.role !== role) {
        window.location.replace(loginUrl);
        return;
      }
      state.user = user;
    } catch {
      window.location.replace(loginUrl);
      return;
    }

    const navTree = ROLE_NAV[role] || ROLE_NAV.Student;
    const navItems = flattenNavItems(navTree);

    function syncUserChip() {
      const u = state.user;
      const avatarEl = document.getElementById('user-avatar');
      const nameEl = document.getElementById('user-chip-name');
      const roleEl = document.getElementById('user-chip-role');
      if (avatarEl) avatarEl.textContent = u.initials || 'CC';
      if (nameEl) nameEl.textContent = u.fullName;
      if (roleEl) roleEl.textContent = u.role;
    }
    syncUserChip();

    const logoutLink = document.querySelector('.sidebar-footer a');
    if (logoutLink) {
      logoutLink.addEventListener('click', async (event) => {
        event.preventDefault();
        try {
          await api.request('/auth/logout', { method: 'POST' });
        } catch {
          // Proceed regardless
        }
        window.location.href = 'roles.html';
      });
    }

    function closeMobileSidebar() {
      if (sidebarEl) sidebarEl.classList.remove('is-open');
      if (backdropEl) backdropEl.classList.remove('is-open');
    }

    const toggleSidebarBtn = document.getElementById('sidebar-toggle-btn');
    if (toggleSidebarBtn) {
      toggleSidebarBtn.addEventListener('click', () => {
        if (sidebarEl) sidebarEl.classList.toggle('is-open');
        if (backdropEl) backdropEl.classList.toggle('is-open');
      });
    }
    if (backdropEl) {
      backdropEl.addEventListener('click', closeMobileSidebar);
    }

    const notifBtn = document.getElementById('topbar-notif-btn');
    if (notifBtn) {
      notifBtn.addEventListener('click', () => {
        const hasNotifNav = navItems.some((item) => item.id === 'notifications');
        activeView = hasNotifNav ? 'notifications' : 'announcements';
        activeFilter = 'All';
        render();
      });
    }

    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        searchQuery = e.target.value.trim().toLowerCase();
        renderContent();
      });
    }

    async function safeFetch(path, fallback) {
      try {
        const res = await api.request(path);
        return res.data;
      } catch {
        return fallback;
      }
    }

    async function loadDashboardData() {
      const tasks = [
        safeFetch('/auth/me', { user: state.user }).then((d) => {
          if (d.user) {
            state.user = d.user;
            syncUserChip();
          }
        }),
        safeFetch('/calendar', { items: [] }).then((d) => {
          state.calendarItems = d.items || [];
        }),
        safeFetch('/lost-found', { items: [] }).then((d) => {
          state.lostAndFound = d.items || [];
        }),
        safeFetch('/clubs', { clubs: [] }).then((d) => {
          state.clubs = d.clubs || [];
        }),
      ];

      if (role === 'Administrator') {
        tasks.push(
          safeFetch('/announcements', { announcements: [] }).then((d) => {
            state.announcements = d.announcements || [];
          }),
          safeFetch('/events', { events: [] }).then((d) => {
            state.events = d.events || [];
          }),
          safeFetch('/competitions', { competitions: [] }).then((d) => {
            state.competitions = d.competitions || [];
          }),
          safeFetch('/notifications', { notifications: [], unreadCount: 0 }).then((d) => {
            state.notifications = d.notifications || [];
            state.unreadNotifications = Number(d.unreadCount || 0);
          }),
          safeFetch('/feedback', { feedback: [] }).then((d) => {
            state.feedback = d.feedback || [];
          }),
          safeFetch('/admin/stats', { stats: state.stats }).then((d) => {
            if (d.stats) state.stats = d.stats;
          }),
          safeFetch('/admin/users', { users: [] }).then((d) => {
            state.users = d.users || [];
          })
        );
      }

      if (role === 'Student') {
        tasks.push(
          safeFetch('/students/me', { student: state.user }).then((d) => {
            if (d.student) {
              state.user = d.student;
              syncUserChip();
            }
          }),
          safeFetch('/announcements', { announcements: [] }).then((d) => {
            state.announcements = d.announcements || [];
          }),
          safeFetch('/events', { events: [] }).then((d) => {
            state.events = d.events || [];
          }),
          safeFetch('/events/my-registrations', { registrations: [] }).then((d) => {
            state.registrations = d.registrations || [];
          }),
          safeFetch('/competitions', { competitions: [] }).then((d) => {
            state.competitions = d.competitions || [];
          }),
          safeFetch('/courses', { courses: [] }).then((d) => {
            state.courses = d.courses || [];
          }),
          safeFetch('/mentoring', { sessions: [] }).then((d) => {
            state.mentoringSessions = d.sessions || [];
          }),
          safeFetch('/mentoring/my-registrations', { sessions: [] }).then((d) => {
            state.mentoringRegistrations = d.sessions || [];
          }),
          safeFetch('/notifications', { notifications: [], unreadCount: 0 }).then((d) => {
            state.notifications = d.notifications || [];
            state.unreadNotifications = Number(d.unreadCount || 0);
          }),
          safeFetch('/feedback', { feedback: [] }).then((d) => {
            state.feedback = d.feedback || [];
          })
        );
      }

      if (role === 'Faculty') {
        tasks.push(
          safeFetch('/announcements', { announcements: [] }).then((d) => {
            state.announcements = d.announcements || [];
          }),
          safeFetch('/events', { events: [] }).then((d) => {
            state.events = d.events || [];
          }),
          safeFetch('/competitions', { competitions: [] }).then((d) => {
            state.competitions = d.competitions || [];
          }),
          safeFetch('/faculty/courses', { courses: [] }).then((d) => {
            state.courses = d.courses || [];
          }),
          safeFetch('/mentoring', { sessions: [] }).then((d) => {
            state.mentoringSessions = d.sessions || [];
          }),
          safeFetch('/faculty/students', { students: [] }).then((d) => {
            state.facultyStudents = d.students || [];
          }),
          safeFetch('/faculty/coordinators', { coordinators: [] }).then((d) => {
            state.facultyCoordinators = d.coordinators || [];
          }),
          safeFetch('/notifications', { notifications: [], unreadCount: 0 }).then((d) => {
            state.notifications = d.notifications || [];
            state.unreadNotifications = Number(d.unreadCount || 0);
          }),
          safeFetch('/feedback', { feedback: [] }).then((d) => {
            state.feedback = d.feedback || [];
          })
        );
      }

      if (role === 'Student Coordinator') {
        tasks.push(
          safeFetch('/coordinator/dashboard', {
            stats: state.coordinatorStats,
            recentNotifications: [],
          }).then((d) => {
            if (d.stats) state.coordinatorStats = d.stats;
          }),
          safeFetch('/coordinator/events', { events: [] }).then((d) => {
            state.events = d.events || [];
          }),
          safeFetch('/coordinator/announcements', { announcements: [] }).then((d) => {
            state.announcements = d.announcements || [];
          }),
          safeFetch('/coordinator/competitions', { competitions: [] }).then((d) => {
            state.competitions = d.competitions || [];
          }),
          safeFetch('/coordinator/participants', { participants: [] }).then((d) => {
            state.participants = d.participants || [];
          }),
          safeFetch('/coordinator/notifications', { notifications: [], unreadCount: 0 }).then((d) => {
            state.notifications = d.notifications || [];
            state.unreadNotifications = Number(d.unreadCount || 0);
          }),
          safeFetch('/coordinator/profile', { user: state.user }).then((d) => {
            if (d.user) {
              state.user = d.user;
              syncUserChip();
            }
          }),
          safeFetch('/clubs/requests', { requests: [] }).then((d) => {
            state.clubRequests = d.requests || [];
          })
        );
      }

      await Promise.all(tasks);
    }

    function unreadCount() {
      return state.notifications.filter((n) => !n.read).length;
    }

    function renderSidebarBtn(item, extraClass = '') {
      const count = unreadCount();
      const isActive = item.id === activeView;
      const badge = item.hasBadge && count > 0 ? `<span class="sidebar-link-badge">${count}</span>` : '';
      return `
        <button type="button" class="sidebar-link ${extraClass} ${isActive ? 'is-active' : ''}" data-nav-id="${item.id}">
          ${svgIcon(item.icon)}
          <span>${escapeHtml(item.label)}</span>
          ${badge}
        </button>
      `;
    }

    function renderSidebar() {
      const count = unreadCount();
      if (notifDot) {
        notifDot.textContent = count;
        notifDot.style.display = count > 0 ? 'grid' : 'none';
      }

      navContainer.innerHTML = navTree
        .map((item) => {
          if (item.type === 'group') {
            return `
              <div class="sidebar-nav-group">
                <div class="sidebar-group-heading">
                  ${svgIcon(item.icon, 16)}
                  <span>${escapeHtml(item.label)}</span>
                </div>
                <div class="sidebar-subnav">
                  ${item.children.map((child) => renderSidebarBtn(child, 'sidebar-sublink')).join('')}
                </div>
              </div>
            `;
          }
          return renderSidebarBtn(item);
        })
        .join('');

      navContainer.querySelectorAll('[data-nav-id]').forEach((btn) => {
        btn.addEventListener('click', () => {
          activeView = btn.getAttribute('data-nav-id');
          activeFilter = 'All';
          statusFilter = 'All';
          closeMobileSidebar();
          render();
        });
      });

      const currentNav = navItems.find((i) => i.id === activeView);
      if (topbarTitle && currentNav) {
        topbarTitle.textContent = currentNav.label;
      }
    }

    function openModal(title, bodyHtml, { wide = false } = {}) {
      const modal = document.getElementById('dashboard-modal');
      const modalCard = modal ? modal.querySelector('.modal-card') : null;
      const modalTitle = document.getElementById('dashboard-modal-title');
      const modalBody = document.getElementById('dashboard-modal-body');
      if (!modal || !modalTitle || !modalBody) return;
      if (modalCard) {
        modalCard.classList.toggle('modal-wide', Boolean(wide));
      }
      modalTitle.textContent = title;
      modalBody.innerHTML = bodyHtml;
      modal.classList.add('is-open');
    }

    function closeModal() {
      const modal = document.getElementById('dashboard-modal');
      const modalCard = modal ? modal.querySelector('.modal-card') : null;
      if (modalCard) modalCard.classList.remove('modal-wide');
      if (modal) modal.classList.remove('is-open');
    }

    const modalOverlay = document.getElementById('dashboard-modal');
    if (modalOverlay) {
      modalOverlay.querySelectorAll('[data-close-modal]').forEach((btn) => btn.addEventListener('click', closeModal));
      modalOverlay.addEventListener('click', (e) => {
        if (e.target === modalOverlay) closeModal();
      });
    }

    function matchesSearch(text) {
      if (!searchQuery) return true;
      return String(text ?? '').toLowerCase().includes(searchQuery);
    }

    function showInlineBanner(bannerId, type, title, message) {
      const banner = document.getElementById(bannerId);
      const titleEl = document.getElementById(`${bannerId}-title`);
      const textEl = document.getElementById(`${bannerId}-text`);
      if (!banner || !titleEl || !textEl) return;
      banner.className = `status-banner is-visible is-${type}`;
      titleEl.textContent = title;
      textEl.textContent = message;
    }

    function renderProfileCard() {
      const profile = state.user;
      const details = [
        { label: 'Email', value: profile.email },
        { label: 'Role', value: profile.role },
        { label: 'Status', value: profile.status },
      ];
      if (profile.role !== 'Administrator') {
        if (profile.institutionalId) {
          details.push({ label: 'Institutional ID', value: profile.institutionalId });
        }
        if (profile.department) {
          details.push({ label: 'Department', value: profile.department });
        }
      } else {
        details.push({ label: 'Member Since', value: formatShortDate(profile.createdAt) });
      }

      const canSelfEdit = role === 'Student' || role === 'Student Coordinator';

      return `
        <section class="panel-card">
          <div class="panel-card-header">
            <h2 class="panel-card-title">${escapeHtml(role)} Profile</h2>
            <div style="display:flex; gap:8px; align-items:center;">
              <span class="badge badge-success">${escapeHtml(profile.status)}</span>
              ${canSelfEdit ? '<button type="button" class="btn-secondary btn-sm" id="open-self-profile-edit">Edit Profile</button>' : ''}
            </div>
          </div>
          <div class="profile-card-body">
            <div class="profile-summary-top">
              <div class="profile-avatar-lg">${escapeHtml(profile.initials || 'CC')}</div>
              <div>
                <div style="font-family:var(--font-heading); font-weight:700; font-size:1.05rem; color:var(--dark-navy);">
                  ${escapeHtml(profile.fullName)}
                </div>
                <div style="font-size:0.84rem; color:var(--body-slate);">
                  ${escapeHtml(profile.role)}${profile.institutionalId ? ` &bull; ${escapeHtml(profile.institutionalId)}` : ''}
                </div>
              </div>
            </div>
            <div class="profile-detail-list">
              ${details
                .map(
                  (d) => `
                  <div class="profile-detail-item">
                    <div class="profile-detail-label">${escapeHtml(d.label)}</div>
                    <div class="profile-detail-value">${escapeHtml(d.value)}</div>
                  </div>
                `
                )
                .join('')}
            </div>
          </div>
        </section>
      `;
    }

    function renderHome() {
      const profile = state.user;
      const approvedEvents = state.events.filter((e) => e.status === 'Approved');
      const registeredEvents = state.events.filter((e) => e.registered);
      const joinedClubs = state.clubs.filter((c) => c.joined);

      const statsByRole = {
        Student: [
          { label: 'Upcoming Events', value: approvedEvents.length, tone: 'lavender', icon: 'calendar' },
          { label: 'My Registrations', value: registeredEvents.length, tone: 'sky', icon: 'ticket' },
          { label: 'Assigned Courses', value: state.courses.length, tone: 'pink', icon: 'book' },
          { label: 'Joined Clubs', value: joinedClubs.length, tone: 'peach', icon: 'users' },
        ],
        Faculty: [
          { label: 'Active Courses', value: state.courses.length, tone: 'lavender', icon: 'book' },
          { label: 'Mentoring Sessions', value: state.mentoringSessions.length, tone: 'sky', icon: 'users' },
          { label: 'Notices Published', value: state.announcements.length, tone: 'pink', icon: 'megaphone' },
          { label: 'Unread Alerts', value: unreadCount(), tone: 'peach', icon: 'bell' },
        ],
        'Student Coordinator': [
          { label: 'Assigned Events', value: Number(state.coordinatorStats.assignedEvents || 0), tone: 'lavender', icon: 'calendar' },
          { label: 'Upcoming Events', value: Number(state.coordinatorStats.upcomingEvents || 0), tone: 'sky', icon: 'calendar' },
          { label: 'Total Participants', value: Number(state.coordinatorStats.totalParticipants || 0), tone: 'pink', icon: 'list' },
          { label: 'Pending Tasks', value: Number(state.coordinatorStats.pendingTasks || 0), tone: 'peach', icon: 'shield' },
        ],
        Administrator: [
          { label: 'Total Users', value: Number(state.stats.totalUsers || 0), tone: 'lavender', icon: 'users' },
          { label: 'Faculty Members', value: Number(state.stats.facultyCount || 0), tone: 'sky', icon: 'book' },
          { label: 'Students', value: Number(state.stats.studentCount || 0), tone: 'pink', icon: 'users' },
          { label: 'Coordinators', value: Number(state.stats.coordinatorCount || 0), tone: 'peach', icon: 'shield' },
          { label: 'Upcoming Events', value: Number(state.stats.upcomingEvents || 0), tone: 'sky', icon: 'calendar' },
          { label: 'Pending Approvals', value: Number(state.stats.pendingApprovals || 0), tone: 'peach', icon: 'shield' },
          { label: 'Feedback Received', value: Number(state.stats.feedbackCount || 0), tone: 'pink', icon: 'message' },
        ],
      };

      const cards = statsByRole[role] || statsByRole.Student;
      const homeEventsList = role === 'Student Coordinator' ? state.events : approvedEvents;

      return `
        <section class="welcome-banner">
          <div>
            <h2 class="welcome-title">Welcome back, ${escapeHtml(profile.fullName)}!</h2>
            <p class="welcome-subtitle">
              Here is your ${escapeHtml(role)} overview for CampusConnect — ${approvedEvents.length} upcoming campus events currently scheduled.
            </p>
          </div>
          <div style="display:flex; gap:10px; flex-wrap:wrap;">
            <button type="button" class="btn-pill-primary btn-sm" data-jump-view="events">${role === 'Student Coordinator' ? 'Assigned Events' : 'Browse Campus Events'}</button>
            <button type="button" class="btn-secondary btn-sm" data-jump-view="calendar">Open Calendar</button>
          </div>
        </section>

        <section class="stats-grid" aria-label="Dashboard Summary Statistics">
          ${cards
            .map(
              (c) => `
              <article class="stat-card">
                <span class="icon-tile ${c.tone}">${svgIcon(c.icon, 22)}</span>
                <div>
                  <div class="stat-value">${escapeHtml(c.value)}</div>
                  <div class="stat-label">${escapeHtml(c.label)}</div>
                </div>
              </article>
            `
            )
            .join('')}
        </section>

        <div class="dashboard-two-col">
          <section class="panel-card">
            <div class="panel-card-header">
              <h2 class="panel-card-title">${role === 'Student Coordinator' ? 'Assigned Events' : 'Upcoming Campus Events'}</h2>
              <button type="button" class="text-link-btn" data-jump-view="events">View all &rarr;</button>
            </div>
            <div class="item-stack">
              ${
                homeEventsList.length
                  ? homeEventsList
                      .slice(0, 3)
                      .map(
                        (ev) => `
                        <article class="list-row-card">
                          <div>
                            <div style="display:flex; align-items:center; gap:8px; margin-bottom:4px;">
                              <span class="badge ${categoryBadgeClass(ev.category)}">${escapeHtml(ev.category)}</span>
                              <span class="badge ${categoryBadgeClass(ev.status)}">${escapeHtml(ev.status)}</span>
                              <span style="font-size:0.78rem; color:var(--body-slate);">${escapeHtml(ev.dateLabel)} &bull; ${escapeHtml(ev.venue)}</span>
                            </div>
                            <div style="font-family:var(--font-heading); font-weight:600; color:var(--dark-navy);">${escapeHtml(ev.title)}</div>
                          </div>
                          <button type="button" class="btn-secondary btn-sm" data-event-details="${ev.id}">Details</button>
                        </article>
                      `
                      )
                      .join('')
                  : '<div class="empty-state">No upcoming events.</div>'
              }
            </div>
          </section>

          ${renderProfileCard()}
        </div>

        <section class="panel-card">
          <div class="panel-card-header">
            <h2 class="panel-card-title">${role === 'Student Coordinator' ? 'Recent Notifications' : 'Latest Campus Announcements'}</h2>
            <button type="button" class="text-link-btn" data-jump-view="${role === 'Student Coordinator' ? 'notifications' : 'announcements'}">View all &rarr;</button>
          </div>
          ${
            role === 'Student Coordinator'
              ? state.notifications.length
                ? `<div class="item-stack">
                    ${state.notifications
                      .slice(0, 3)
                      .map(
                        (n) => `
                        <article class="list-row-card ${n.read ? '' : 'is-unread'}">
                          <div>
                            <span class="badge ${n.read ? 'badge-sky' : 'badge-purple'}">${escapeHtml(n.category)}</span>
                            <div style="font-family:var(--font-heading); font-weight:600; color:var(--dark-navy); margin-top:4px;">${escapeHtml(n.title)}</div>
                            <div style="font-size:0.84rem; color:var(--body-slate);">${escapeHtml(n.detail)}</div>
                          </div>
                        </article>
                      `
                      )
                      .join('')}
                  </div>`
                : '<div class="empty-state">No notifications yet.</div>'
              : state.announcements.length
                ? `<div class="cards-grid-2">
                    ${state.announcements
                      .slice(0, 2)
                      .map(
                        (ann) => `
                        <article class="preview-card" style="box-shadow:none;">
                          <div style="display:flex; align-items:center; justify-content:space-between; gap:8px;">
                            <span class="badge ${categoryBadgeClass(ann.category)}">${escapeHtml(ann.category)}</span>
                            <span style="font-size:0.78rem; color:var(--body-slate);">${escapeHtml(ann.date)}</span>
                          </div>
                          <h3>${escapeHtml(ann.title)}</h3>
                          <p>${escapeHtml(ann.summary || ann.description)}</p>
                        </article>
                      `
                      )
                      .join('')}
                  </div>`
                : '<div class="empty-state">No announcements available.</div>'
          }
        </section>
      `;
    }

    function renderCreateUserView({ viewKey, targetRole, title, subtitle, endpoint, requireInstitutionalId, idPlaceholder, listView }) {
      return `
        <section class="panel-card" style="max-width:740px;">
          <div class="panel-card-header">
            <div>
              <h2 class="panel-card-title">${escapeHtml(title)}</h2>
              <p style="margin:4px 0 0; font-size:0.86rem; color:var(--body-slate);">${escapeHtml(subtitle)}</p>
            </div>
            <span class="badge ${categoryBadgeClass(targetRole)}">Role: ${escapeHtml(targetRole)}</span>
          </div>

          <form class="registration-form create-user-form" data-endpoint="${escapeHtml(endpoint)}" data-target-role="${escapeHtml(targetRole)}" data-view-key="${escapeHtml(viewKey)}" novalidate>
            <div class="status-banner" id="create-user-banner" role="status" aria-live="polite">
              <div>
                <div class="status-banner-title" id="create-user-banner-title"></div>
                <p class="status-banner-text" id="create-user-banner-text"></p>
              </div>
            </div>

            <div class="form-row">
              <div class="field-group">
                <label for="cu-full-name" class="field-label">Full Name <span class="required-mark">*</span></label>
                <input type="text" id="cu-full-name" name="fullName" class="form-control" style="padding-left:14px;" placeholder="Enter full name" required />
              </div>
              <div class="field-group">
                <label for="cu-email" class="field-label">Email Address <span class="required-mark">*</span></label>
                <input type="email" id="cu-email" name="email" class="form-control" style="padding-left:14px;" placeholder="name@campusconnect.edu" required />
              </div>
            </div>

            <div class="form-row">
              <div class="field-group">
                <label for="cu-inst-id" class="field-label">
                  Institutional ID ${requireInstitutionalId ? '<span class="required-mark">*</span>' : '<span style="color:var(--body-slate); font-weight:400;">(Optional)</span>'}
                </label>
                <input type="text" id="cu-inst-id" name="institutionalId" class="form-control" style="padding-left:14px;" placeholder="${escapeHtml(idPlaceholder)}" ${requireInstitutionalId ? 'required' : ''} />
              </div>
              <div class="field-group">
                <label for="cu-department" class="field-label">Department <span class="required-mark">*</span></label>
                <input type="text" id="cu-department" name="department" class="form-control" style="padding-left:14px;" placeholder="e.g. Computer Science & Engineering" required />
              </div>
            </div>

            <div class="form-row">
              <div class="field-group">
                <label for="cu-password" class="field-label">Password <span class="required-mark">*</span></label>
                <input type="password" id="cu-password" name="password" class="form-control" style="padding-left:14px;" placeholder="Minimum 8 characters" minlength="8" required />
              </div>
              <div class="field-group">
                <label for="cu-confirm-password" class="field-label">Confirm Password <span class="required-mark">*</span></label>
                <input type="password" id="cu-confirm-password" name="confirmPassword" class="form-control" style="padding-left:14px;" placeholder="Re-enter password" minlength="8" required />
              </div>
            </div>

            <div style="display:flex; gap:12px; flex-wrap:wrap; margin-top:4px;">
              <button type="submit" class="btn-pill-primary">Create ${escapeHtml(targetRole)} Account</button>
              <button type="button" class="btn-secondary" data-jump-view="${escapeHtml(listView)}">View Directory</button>
            </div>
          </form>
        </section>
      `;
    }

    function renderManageUsers() {
      const profile = state.user;
      const rolesFilter = ['All', 'Administrator', 'Faculty', 'Student Coordinator', 'Student'];
      const statusesFilter = ['All', 'Active', 'Inactive'];
      const users = state.users.filter((u) => {
        const roleOk = activeFilter === 'All' || u.role === activeFilter;
        const statusOk = statusFilter === 'All' || u.status === statusFilter;
        return roleOk && statusOk && matchesSearch(`${u.fullName} ${u.email} ${u.institutionalId || ''} ${u.department || ''} ${u.role}`);
      });

      return `
        <div class="filter-bar">
          <div class="filter-pills">
            ${rolesFilter
              .map((r) => `<button type="button" class="filter-pill ${activeFilter === r ? 'is-active' : ''}" data-filter="${escapeHtml(r)}">${escapeHtml(r)}</button>`)
              .join('')}
          </div>
          <div class="filter-pills">
            ${statusesFilter
              .map((s) => `<button type="button" class="filter-pill ${statusFilter === s ? 'is-active' : ''}" data-status-filter="${escapeHtml(s)}">${escapeHtml(s)}</button>`)
              .join('')}
          </div>
        </div>

        <section class="panel-card">
          <div class="panel-card-header">
            <h2 class="panel-card-title">Registered Campus Accounts (${users.length})</h2>
            <div style="display:flex; gap:8px; flex-wrap:wrap;">
              <button type="button" class="btn-secondary btn-sm" data-jump-view="add-faculty">+ Faculty</button>
              <button type="button" class="btn-secondary btn-sm" data-jump-view="add-student">+ Student</button>
              <button type="button" class="btn-secondary btn-sm" data-jump-view="add-coordinator">+ Coordinator</button>
            </div>
          </div>

          ${
            state.users.length === 0
              ? '<div class="empty-state">No users registered yet.</div>'
              : users.length === 0
                ? '<div class="empty-state">No users match your current search or filter.</div>'
                : `<div class="table-wrap">
                    <table class="data-table">
                      <thead>
                        <tr>
                          <th>Name</th>
                          <th>Email</th>
                          <th>Institutional ID</th>
                          <th>Role</th>
                          <th>Department</th>
                          <th>Status</th>
                          <th>Created Date</th>
                          <th>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        ${users
                          .map((u) => {
                            const isSelf = u.id === profile.id;
                            const nextStatus = u.status === 'Active' ? 'Inactive' : 'Active';
                            return `
                              <tr>
                                <td><strong>${escapeHtml(u.fullName)}</strong></td>
                                <td>${escapeHtml(u.email)}</td>
                                <td>${escapeHtml(u.institutionalId || '—')}</td>
                                <td><span class="badge ${categoryBadgeClass(u.role)}">${escapeHtml(u.role)}</span></td>
                                <td>${escapeHtml(u.department || '—')}</td>
                                <td><span class="badge ${categoryBadgeClass(u.status)}">${escapeHtml(u.status)}</span></td>
                                <td>${escapeHtml(formatShortDate(u.createdAt))}</td>
                                <td>
                                  <div style="display:flex; gap:6px; flex-wrap:wrap;">
                                    <button type="button" class="btn-secondary btn-sm" data-view-user="${u.id}">View</button>
                                    <button type="button" class="btn-secondary btn-sm" data-edit-user="${u.id}">Edit</button>
                                    ${
                                      isSelf
                                        ? '<span class="badge badge-purple">Current Admin</span>'
                                        : `<button type="button" class="${u.status === 'Active' ? 'btn-outline-danger' : 'btn-secondary btn-sm'}" data-toggle-user-status="${u.id}|${nextStatus}">
                                            ${u.status === 'Active' ? 'Deactivate' : 'Activate'}
                                          </button>`
                                    }
                                  </div>
                                </td>
                              </tr>
                            `;
                          })
                          .join('')}
                      </tbody>
                    </table>
                  </div>`
          }
        </section>
      `;
    }

    function renderFacultyManagedAccounts(targetRole) {
      const isStudent = targetRole === 'Student';
      const list = isStudent ? state.facultyStudents : state.facultyCoordinators;
      const endpoint = isStudent ? '/faculty/students' : '/faculty/coordinators';
      const idPlaceholder = isStudent ? 'e.g. STU-2026-1001' : 'e.g. CRD-2026-0201';
      const filtered = list.filter(
        (u) =>
          (statusFilter === 'All' || u.status === statusFilter) &&
          matchesSearch(`${u.fullName} ${u.email} ${u.institutionalId || ''} ${u.department || ''}`)
      );

      return `
        ${renderCreateUserView({
          viewKey: isStudent ? 'faculty-students' : 'faculty-coordinators',
          targetRole,
          title: `Create ${targetRole} Account`,
          subtitle: `Faculty-provisioned ${targetRole} accounts are hashed with bcrypt and set to Active.`,
          endpoint,
          requireInstitutionalId: true,
          idPlaceholder,
          listView: isStudent ? 'faculty-students' : 'faculty-coordinators',
        })}

        <section class="panel-card">
          <div class="panel-card-header">
            <h2 class="panel-card-title">Manage ${escapeHtml(targetRole)}s (${filtered.length})</h2>
            <div class="filter-pills">
              ${['All', 'Active', 'Inactive']
                .map((s) => `<button type="button" class="filter-pill ${statusFilter === s ? 'is-active' : ''}" data-status-filter="${s}">${s}</button>`)
                .join('')}
            </div>
          </div>

          ${
            list.length === 0
              ? `<div class="empty-state">No ${escapeHtml(targetRole.toLowerCase())} accounts registered yet.</div>`
              : filtered.length === 0
                ? '<div class="empty-state">No matching accounts found.</div>'
                : `<div class="table-wrap">
                    <table class="data-table">
                      <thead>
                        <tr>
                          <th>Name</th>
                          <th>Institutional ID</th>
                          <th>Email</th>
                          <th>Department</th>
                          <th>Status</th>
                          <th>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        ${filtered
                          .map(
                            (u) => `
                            <tr>
                              <td><strong>${escapeHtml(u.fullName)}</strong></td>
                              <td>${escapeHtml(u.institutionalId || '—')}</td>
                              <td>${escapeHtml(u.email)}</td>
                              <td>${escapeHtml(u.department || '—')}</td>
                              <td><span class="badge ${categoryBadgeClass(u.status)}">${escapeHtml(u.status)}</span></td>
                              <td>
                                <div style="display:flex; gap:6px; flex-wrap:wrap;">
                                  ${isStudent ? `<button type="button" class="btn-secondary btn-sm" data-faculty-overview="${u.id}">Monitor</button>` : ''}
                                  <button type="button" class="btn-secondary btn-sm" data-faculty-edit="${endpoint}|${u.id}">Edit</button>
                                  ${
                                    u.status === 'Active'
                                      ? `<button type="button" class="btn-outline-danger" data-faculty-deactivate="${endpoint}|${u.id}">Deactivate</button>`
                                      : ''
                                  }
                                </div>
                              </td>
                            </tr>
                          `
                          )
                          .join('')}
                      </tbody>
                    </table>
                  </div>`
          }
        </section>
      `;
    }

    function renderAnnouncements() {
      const profile = state.user;
      const categories = ['All', 'Academic', 'Event', 'Department', 'Campus'];
      const canPost = role !== 'Student';
      const items = state.announcements.filter(
        (a) =>
          (activeFilter === 'All' || a.category === activeFilter) &&
          matchesSearch(`${a.title} ${a.summary || a.description} ${a.author}`)
      );

      return `
        <div class="filter-bar">
          <div class="filter-pills">
            ${categories
              .map((cat) => `<button type="button" class="filter-pill ${activeFilter === cat ? 'is-active' : ''}" data-filter="${cat}">${cat}</button>`)
              .join('')}
          </div>
          ${
            canPost
              ? `<button type="button" class="btn-pill-primary btn-sm" id="open-post-announcement">
                  ${role === 'Student Coordinator' ? '+ Propose Announcement' : '+ Publish Announcement'}
                </button>`
              : ''
          }
        </div>

        <div class="item-stack">
          ${
            state.announcements.length === 0
              ? '<div class="empty-state">No announcements available.</div>'
              : items.length
                ? items
                    .map((ann) => {
                      const canManage = role === 'Administrator' || ann.createdBy === profile.id;
                      return `
                        <article class="panel-card">
                          <div style="display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:10px; margin-bottom:8px;">
                            <div style="display:flex; align-items:center; gap:8px;">
                              <span class="badge ${categoryBadgeClass(ann.category)}">${escapeHtml(ann.category)}</span>
                              ${ann.status ? `<span class="badge ${categoryBadgeClass(ann.status)}">${escapeHtml(ann.status)}</span>` : ''}
                              ${ann.pinned ? '<span class="badge badge-sky">Pinned</span>' : ''}
                            </div>
                            <span style="font-size:0.82rem; color:var(--body-slate);">${escapeHtml(ann.date)} &bull; ${escapeHtml(ann.author)}</span>
                          </div>
                          <h3 style="margin:0 0 6px; font-family:var(--font-heading); font-size:1.08rem; color:var(--dark-navy);">${escapeHtml(ann.title)}</h3>
                          <p style="margin:0; color:var(--body-slate); font-size:0.92rem;">${escapeHtml(ann.summary || ann.description)}</p>
                          ${
                            canManage && role !== 'Student'
                              ? `<div style="display:flex; gap:8px; margin-top:12px; flex-wrap:wrap;">
                                  <button type="button" class="btn-secondary btn-sm" data-edit-ann="${ann.id}">Edit</button>
                                  ${
                                    role !== 'Student Coordinator' && ann.status === 'Draft'
                                      ? `<button type="button" class="btn-pill-primary btn-sm" data-publish-ann="${ann.id}">Publish</button>`
                                      : ''
                                  }
                                  ${
                                    role !== 'Student Coordinator'
                                      ? `<button type="button" class="btn-outline-danger" data-delete-ann="${ann.id}">Delete</button>`
                                      : ''
                                  }
                                </div>`
                              : ''
                          }
                        </article>
                      `;
                    })
                    .join('')
                : '<div class="empty-state">No announcements match your filter.</div>'
          }
        </div>
      `;
    }

    function renderEvents() {
      const profile = state.user;
      const categories = ['All', 'Technical', 'Cultural', 'Academic', 'Workshop'];
      const canCreate = role === 'Faculty' || role === 'Student Coordinator' || role === 'Administrator';
      const visibleEvents = state.events.filter((e) => {
        if (role === 'Student' && e.status !== 'Approved') return false;
        const catOk = activeFilter === 'All' || e.category === activeFilter;
        return catOk && matchesSearch(`${e.title} ${e.venue} ${e.organizer} ${e.description}`);
      });

      return `
        <div class="filter-bar">
          <div class="filter-pills">
            ${categories
              .map((cat) => `<button type="button" class="filter-pill ${activeFilter === cat ? 'is-active' : ''}" data-filter="${cat}">${cat}</button>`)
              .join('')}
          </div>
          ${canCreate ? '<button type="button" class="btn-pill-primary btn-sm" id="open-create-event">+ Propose Event</button>' : ''}
        </div>

        <div class="cards-grid-3">
          ${
            visibleEvents.length
              ? visibleEvents
                  .map((ev) => {
                    const canManage =
                      role === 'Administrator' ||
                      (role !== 'Student' && (ev.createdBy === profile.id || ev.coordinatorId === profile.id));
                    return `
                      <article class="preview-card">
                        <div style="display:flex; align-items:center; justify-content:space-between; gap:8px;">
                          <span class="badge ${categoryBadgeClass(ev.category)}">${escapeHtml(ev.category)}</span>
                          <span class="badge ${categoryBadgeClass(ev.status)}">${escapeHtml(ev.status)}</span>
                        </div>
                        <h3>${escapeHtml(ev.title)}</h3>
                        <p>${escapeHtml(ev.description)}</p>
                        <div class="preview-meta">
                          <span>${escapeHtml(ev.dateLabel)} &bull; ${escapeHtml(ev.time)}</span>
                          <span>${escapeHtml(ev.venue)}</span>
                          <span>${ev.registeredCount} / ${ev.capacity} registered</span>
                        </div>
                        <div style="display:flex; gap:8px; margin-top:10px; flex-wrap:wrap;">
                          <button type="button" class="btn-secondary btn-sm" data-event-details="${ev.id}">Details</button>
                          ${
                            role === 'Student'
                              ? `<button type="button" class="${ev.registered ? 'btn-outline-danger' : 'btn-pill-primary btn-sm'}" data-toggle-rsvp="${ev.id}|${ev.registered ? 'cancel' : 'register'}">
                                  ${ev.registered ? 'Cancel RSVP' : 'Register'}
                                </button>`
                              : ''
                          }
                          ${
                            canManage
                              ? `<button type="button" class="btn-secondary btn-sm" data-edit-event="${ev.id}">Edit</button>`
                              : ''
                          }
                          ${
                            (role === 'Administrator' || (role === 'Faculty' && ev.createdBy === profile.id))
                              ? `<button type="button" class="btn-outline-danger" data-delete-event="${ev.id}">Remove</button>`
                              : ''
                          }
                        </div>
                      </article>
                    `;
                  })
                  .join('')
              : '<div class="empty-state" style="grid-column:1/-1;">No upcoming events.</div>'
          }
        </div>
      `;
    }

    function renderRegistrations() {
      const regEvents = state.registrations
        .map((r) => r.event)
        .filter((e) => e && matchesSearch(e.title));
      const regComps = state.competitions.filter((c) => c.registered && matchesSearch(c.title));

      return `
        <section class="panel-card">
          <div class="panel-card-header">
            <h2 class="panel-card-title">Registered Campus Events (${regEvents.length})</h2>
            <button type="button" class="text-link-btn" data-jump-view="events">Discover more events &rarr;</button>
          </div>
          <div class="item-stack">
            ${
              regEvents.length
                ? regEvents
                    .map(
                      (ev) => `
                    <article class="list-row-card">
                      <div>
                        <div style="display:flex; align-items:center; gap:8px; margin-bottom:4px;">
                          <span class="badge badge-success">Confirmed Seat</span>
                          <span style="font-size:0.78rem; color:var(--body-slate);">${escapeHtml(ev.dateLabel)} &bull; ${escapeHtml(ev.venue)}</span>
                        </div>
                        <div style="font-family:var(--font-heading); font-weight:600; color:var(--dark-navy);">${escapeHtml(ev.title)}</div>
                      </div>
                      <div style="display:flex; gap:8px; flex-wrap:wrap;">
                        <button type="button" class="btn-secondary btn-sm" data-event-pass="${ev.id}">View Pass</button>
                        <button type="button" class="btn-outline-danger" data-toggle-rsvp="${ev.id}|cancel">Cancel</button>
                      </div>
                    </article>
                  `
                    )
                    .join('')
                : '<div class="empty-state">You have no registered campus events yet.</div>'
            }
          </div>
        </section>

        <section class="panel-card">
          <div class="panel-card-header">
            <h2 class="panel-card-title">Registered Competitions (${regComps.length})</h2>
            <button type="button" class="text-link-btn" data-jump-view="competitions">Browse competitions &rarr;</button>
          </div>
          <div class="item-stack">
            ${
              regComps.length
                ? regComps
                    .map(
                      (comp) => `
                    <article class="list-row-card">
                      <div>
                        <span class="badge ${categoryBadgeClass(comp.category)}">${escapeHtml(comp.category)}</span>
                        <div style="font-family:var(--font-heading); font-weight:600; color:var(--dark-navy); margin-top:4px;">${escapeHtml(comp.title)}</div>
                        <div style="font-size:0.82rem; color:var(--body-slate);">Deadline: ${escapeHtml(comp.deadlineLabel || comp.deadline)} &bull; ${escapeHtml(comp.teamSize)}</div>
                      </div>
                      <button type="button" class="btn-outline-danger" data-toggle-comp="${comp.id}|withdraw">Withdraw</button>
                    </article>
                  `
                    )
                    .join('')
                : '<div class="empty-state">No competition registrations yet.</div>'
            }
          </div>
        </section>
      `;
    }

    function renderStudentCourses() {
      const list = state.courses.filter((c) =>
        matchesSearch(`${c.courseCode} ${c.courseName} ${c.semester} ${c.facultyName}`)
      );
      return `
        <section class="panel-card">
          <div class="panel-card-header">
            <h2 class="panel-card-title">My Assigned Courses (${list.length})</h2>
          </div>
          ${
            list.length
              ? `<div class="cards-grid-2">
                  ${list
                    .map(
                      (c) => `
                      <article class="preview-card">
                        <div style="display:flex; justify-content:space-between; gap:8px;">
                          <span class="badge badge-purple">${escapeHtml(c.semester)}${c.academicYear ? ` • ${escapeHtml(c.academicYear)}` : ''}</span>
                          <span class="badge badge-sky">${escapeHtml(c.courseCode)}</span>
                        </div>
                        <h3>${escapeHtml(c.courseName)}</h3>
                        <p>${escapeHtml(c.description)}</p>
                        <div class="preview-meta">
                          <span>Faculty: ${escapeHtml(c.facultyName || 'Assigned Faculty')}</span>
                          ${c.department ? `<span>${escapeHtml(c.department)}</span>` : ''}
                        </div>
                      </article>
                    `
                    )
                    .join('')}
                </div>`
              : '<div class="empty-state">No courses are currently assigned to you.</div>'
          }
        </section>
      `;
    }

    function renderStudentMentoring() {
      const available = state.mentoringSessions.filter((s) =>
        matchesSearch(`${s.title} ${s.description} ${s.facultyName} ${s.meetingLocation}`)
      );
      const mySessions = state.mentoringRegistrations;

      return `
        <section class="panel-card">
          <div class="panel-card-header">
            <h2 class="panel-card-title">Available Mentoring Sessions (${available.length})</h2>
          </div>
          ${
            available.length
              ? `<div class="cards-grid-2">
                  ${available
                    .map(
                      (s) => `
                      <article class="preview-card">
                        <div style="display:flex; justify-content:space-between; gap:8px;">
                          <span class="badge ${categoryBadgeClass(s.status)}">${escapeHtml(s.status)}</span>
                          <span style="font-size:0.8rem; color:var(--body-slate);">${s.registeredCount} / ${s.maxParticipants} seats</span>
                        </div>
                        <h3>${escapeHtml(s.title)}</h3>
                        <p>${escapeHtml(s.description)}</p>
                        <div class="preview-meta">
                          <span>${escapeHtml(s.dateLabel)} &bull; ${escapeHtml(s.startTime)} – ${escapeHtml(s.endTime)}</span>
                          <span>${escapeHtml(s.meetingLocation)}</span>
                          <span>Faculty: ${escapeHtml(s.facultyName)}</span>
                        </div>
                        <div style="margin-top:8px;">
                          <button type="button" class="${s.registered ? 'btn-outline-danger' : 'btn-pill-primary btn-sm'}" data-toggle-mentoring="${s.id}|${s.registered ? 'cancel' : 'register'}" ${!s.registered && s.spotsRemaining === 0 ? 'disabled' : ''}>
                            ${s.registered ? 'Cancel Registration' : s.spotsRemaining === 0 ? 'Session Full' : 'Register'}
                          </button>
                        </div>
                      </article>
                    `
                    )
                    .join('')}
                </div>`
              : '<div class="empty-state">No mentoring sessions available right now.</div>'
          }
        </section>

        <section class="panel-card">
          <div class="panel-card-header">
            <h2 class="panel-card-title">My Registered Mentoring Sessions (${mySessions.length})</h2>
          </div>
          <div class="item-stack">
            ${
              mySessions.length
                ? mySessions
                    .map(
                      (s) => `
                      <article class="list-row-card">
                        <div>
                          <div style="display:flex; align-items:center; gap:8px; margin-bottom:4px;">
                            <span class="badge badge-success">Registered</span>
                            <span style="font-size:0.8rem; color:var(--body-slate);">${escapeHtml(s.dateLabel)} &bull; ${escapeHtml(s.startTime)} – ${escapeHtml(s.endTime)}</span>
                          </div>
                          <div style="font-family:var(--font-heading); font-weight:600; color:var(--dark-navy);">${escapeHtml(s.title)}</div>
                          <div style="font-size:0.82rem; color:var(--body-slate);">Faculty: ${escapeHtml(s.facultyName)} &bull; ${escapeHtml(s.meetingLocation)}</div>
                        </div>
                        <button type="button" class="btn-outline-danger" data-toggle-mentoring="${s.id}|cancel">Cancel</button>
                      </article>
                    `
                    )
                    .join('')
                : '<div class="empty-state">You have not registered for any mentoring sessions yet.</div>'
            }
          </div>
        </section>
      `;
    }

    function renderClubs() {
      const clubs = state.clubs.filter((c) => matchesSearch(`${c.name} ${c.category} ${c.description}`));
      const pendingRequests = state.clubRequests.filter((r) => r.status === 'Pending');

      return `
        ${
          role === 'Student Coordinator'
            ? `<section class="panel-card">
                <div class="panel-card-header">
                  <h2 class="panel-card-title">Pending Club Membership Requests (${pendingRequests.length})</h2>
                </div>
                <div class="item-stack">
                  ${
                    pendingRequests.length
                      ? pendingRequests
                          .map(
                            (req) => `
                            <article class="list-row-card">
                              <div>
                                <div style="font-family:var(--font-heading); font-weight:600; color:var(--dark-navy);">
                                  ${escapeHtml(req.studentName)} <span style="font-weight:400; color:var(--body-slate);">(${escapeHtml(req.studentInstitutionalId || req.studentEmail)})</span>
                                </div>
                                <div style="font-size:0.84rem; color:var(--body-slate);">
                                  Club: <strong>${escapeHtml(req.clubName)}</strong> &bull; ${escapeHtml(req.studentDepartment || 'Student')}
                                </div>
                              </div>
                              <div style="display:flex; gap:8px; flex-wrap:wrap;">
                                <button type="button" class="btn-pill-primary btn-sm" data-decide-club="${req.id}|Approved">Approve</button>
                                <button type="button" class="btn-outline-danger" data-decide-club="${req.id}|Rejected">Reject</button>
                              </div>
                            </article>
                          `
                          )
                          .join('')
                      : '<div class="empty-state">No pending club membership requests.</div>'
                  }
                </div>
              </section>`
            : ''
        }

        ${
          clubs.length
            ? `<div class="cards-grid-2">
                ${clubs
                  .map(
                    (club) => `
                    <article class="preview-card">
                      <div style="display:flex; align-items:center; justify-content:space-between; gap:8px;">
                        <span class="badge ${categoryBadgeClass(club.category)}">${escapeHtml(club.category)}</span>
                        <span style="font-size:0.82rem; font-weight:600; color:var(--body-slate);">${club.memberCount} members</span>
                      </div>
                      <h3>${escapeHtml(club.name)}</h3>
                      <p>${escapeHtml(club.description)}</p>
                      <div class="preview-meta">
                        <span>Lead: ${escapeHtml(club.coordinator)}</span>
                        ${club.schedule ? `<span>${escapeHtml(club.schedule)}</span>` : ''}
                      </div>
                      ${
                        role === 'Student'
                          ? `<div style="margin-top:8px;">
                              ${
                                club.membershipStatus === 'Pending'
                                  ? '<span class="badge badge-peach">Request Pending</span>'
                                  : `<button type="button" class="${club.joined ? 'btn-secondary btn-sm' : 'btn-pill-primary btn-sm'}" data-toggle-club="${club.id}|${club.joined ? 'leave' : 'join'}">
                                      ${club.joined ? 'Joined &bull; Leave Club' : 'Join Club'}
                                    </button>`
                              }
                            </div>`
                          : ''
                      }
                    </article>
                  `
                  )
                  .join('')}
              </div>`
            : '<div class="empty-state">No clubs registered yet.</div>'
        }
        ${
          role === 'Administrator'
            ? `<section class="panel-card"><div class="panel-card-header"><h2 class="panel-card-title">Active Competitions Overview</h2></div>${renderCompetitionsCards()}</section>`
            : ''
        }
      `;
    }

    function renderCompetitionsCards() {
      const comps = state.competitions.filter((c) => matchesSearch(`${c.title} ${c.category} ${c.description}`));
      if (!comps.length) {
        return '<div class="empty-state">No active competitions available.</div>';
      }
      return `
        <div class="cards-grid-3">
          ${comps
            .map(
              (comp) => `
              <article class="preview-card">
                <div style="display:flex; align-items:center; justify-content:space-between; gap:8px;">
                  <span class="badge ${categoryBadgeClass(comp.category)}">${escapeHtml(comp.category)}</span>
                  <span style="font-size:0.8rem; font-weight:600; color:var(--purple-700);">${escapeHtml(comp.deadlineLabel || comp.deadline)}</span>
                </div>
                <h3>${escapeHtml(comp.title)}</h3>
                <p>${escapeHtml(comp.description)}</p>
                <div class="preview-meta">
                  <span>Team: ${escapeHtml(comp.teamSize)}</span>
                  <span>Award: ${escapeHtml(comp.prize)}</span>
                  ${comp.registeredCount !== undefined ? `<span>${comp.registeredCount} registered</span>` : ''}
                </div>
                ${
                  role === 'Student'
                    ? `<div style="margin-top:8px;">
                        <button type="button" class="${comp.registered ? 'btn-secondary btn-sm' : 'btn-pill-primary btn-sm'}" data-toggle-comp="${comp.id}|${comp.registered ? 'withdraw' : 'register'}">
                          ${comp.registered ? 'Registered &bull; Withdraw' : 'Register Now'}
                        </button>
                      </div>`
                    : role === 'Student Coordinator'
                      ? `<div style="margin-top:8px;">
                          <button type="button" class="btn-secondary btn-sm" data-comp-participants="${comp.id}">View Registrations</button>
                        </div>`
                      : ''
                }
              </article>
            `
            )
            .join('')}
        </div>
      `;
    }

    function renderCalendar() {
      const now = new Date();
      const year = now.getUTCFullYear();
      const month = now.getUTCMonth();
      const monthLabel = now.toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' });
      const firstDayOffset = new Date(Date.UTC(year, month, 1)).getUTCDay();
      const daysInMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
      const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
      const dayCells = [];

      for (let i = 0; i < firstDayOffset; i += 1) {
        dayCells.push('<div class="calendar-day is-empty"></div>');
      }
      for (let d = 1; d <= daysInMonth; d += 1) {
        const iso = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
        const items = state.calendarItems.filter((ci) => ci.date === iso);
        const isSel = selectedCalendarDay === iso;
        dayCells.push(`
          <button type="button" class="calendar-day ${isSel ? 'is-selected' : ''}" data-cal-day="${iso}">
            <span class="calendar-day-num">${d}</span>
            ${items.map((it) => `<span class="calendar-event-chip">${escapeHtml(it.title)}</span>`).join('')}
          </button>
        `);
      }

      const selectedItems = state.calendarItems.filter((ci) => ci.date === selectedCalendarDay);

      return `
        <div class="dashboard-two-col">
          <section class="panel-card">
            <div class="panel-card-header">
              <h2 class="panel-card-title">${escapeHtml(monthLabel)}</h2>
              <span class="badge badge-purple">Academic &amp; Events</span>
            </div>
            <div class="calendar-grid">
              ${weekdays.map((w) => `<div class="calendar-weekday">${w}</div>`).join('')}
              ${dayCells.join('')}
            </div>
          </section>

          <section class="panel-card">
            <div class="panel-card-header">
              <h2 class="panel-card-title">Agenda for ${escapeHtml(selectedCalendarDay)}</h2>
            </div>
            <div class="item-stack">
              ${
                selectedItems.length
                  ? selectedItems
                      .map(
                        (item) => `
                      <div class="list-row-card">
                        <div>
                          <span class="badge ${categoryBadgeClass(item.type)}">${escapeHtml(item.type)}</span>
                          <div style="font-family:var(--font-heading); font-weight:600; color:var(--dark-navy); margin-top:4px;">${escapeHtml(item.title)}</div>
                        </div>
                      </div>
                    `
                      )
                      .join('')
                  : '<div class="empty-state">No scheduled items on this date.</div>'
              }
            </div>
            <div style="margin-top:20px;">
              <h3 style="margin:0 0 10px; font-family:var(--font-heading); font-size:0.94rem; color:var(--dark-navy);">Upcoming Schedule</h3>
              <div class="item-stack">
                ${
                  state.calendarItems.length
                    ? state.calendarItems
                        .map(
                          (ci) => `
                          <div style="display:flex; justify-content:space-between; gap:8px; font-size:0.84rem; padding:8px 0; border-bottom:1px solid #f1f5f9;">
                            <span style="font-weight:600; color:var(--dark-navy);">${escapeHtml(ci.title)}</span>
                            <span style="color:var(--body-slate); white-space:nowrap;">${escapeHtml(ci.date)}</span>
                          </div>
                        `
                        )
                        .join('')
                    : '<div style="font-size:0.84rem; color:var(--body-slate);">No calendar events scheduled yet.</div>'
                }
              </div>
            </div>
          </section>
        </div>
      `;
    }

    function renderLostAndFound() {
      const filters = ['All', 'Lost', 'Found', 'Open', 'Resolved'];
      const items = state.lostAndFound.filter((item) => {
        const filterOk =
          activeFilter === 'All' || item.type === activeFilter || item.status === activeFilter;
        return filterOk && matchesSearch(`${item.item} ${item.location} ${item.contact}`);
      });

      return `
        <div class="filter-bar">
          <div class="filter-pills">
            ${filters
              .map((f) => `<button type="button" class="filter-pill ${activeFilter === f ? 'is-active' : ''}" data-filter="${f}">${f}</button>`)
              .join('')}
          </div>
          <button type="button" class="btn-pill-primary btn-sm" id="open-lost-found-modal">+ Report Lost / Found</button>
        </div>

        <div class="cards-grid-3">
          ${
            items.length
              ? items
                  .map(
                    (item) => `
                    <article class="preview-card">
                      <div style="display:flex; align-items:center; justify-content:space-between; gap:8px;">
                        <span class="badge ${categoryBadgeClass(item.type)}">${escapeHtml(item.type)}</span>
                        <span class="badge ${categoryBadgeClass(item.status)}">${escapeHtml(item.status)}</span>
                      </div>
                      <h3>${escapeHtml(item.item)}</h3>
                      <div class="preview-meta">
                        <span>Location: ${escapeHtml(item.location)}</span>
                        <span>Reported: ${escapeHtml(item.date)}</span>
                        <span>Contact: ${escapeHtml(item.contact)}</span>
                      </div>
                      ${
                        role === 'Administrator' && item.status === 'Open'
                          ? `<button type="button" class="btn-secondary btn-sm" style="margin-top:8px;" data-resolve-lf="${item.id}">Mark Resolved</button>`
                          : ''
                      }
                    </article>
                  `
                  )
                  .join('')
              : '<div class="empty-state" style="grid-column:1/-1;">No lost or found listings reported yet.</div>'
          }
        </div>
      `;
    }

    function renderGallery() {
      return '<div class="empty-state">No event gallery highlights published yet.</div>';
    }

    function renderNotifications() {
      const items = state.notifications.filter((n) => matchesSearch(`${n.title} ${n.detail}`));
      return `
        <div class="filter-bar">
          <div style="font-size:0.9rem; color:var(--body-slate);">
            You have <strong style="color:var(--purple-700);">${unreadCount()}</strong> unread notifications.
          </div>
          ${items.length ? '<button type="button" class="btn-secondary btn-sm" id="mark-all-read-btn">Mark All as Read</button>' : ''}
        </div>

        <div class="item-stack">
          ${
            items.length
              ? items
                  .map(
                    (n) => `
                    <article class="list-row-card ${n.read ? '' : 'is-unread'}">
                      <div>
                        <div style="display:flex; align-items:center; gap:8px; margin-bottom:4px;">
                          <span class="badge ${n.read ? 'badge-sky' : 'badge-purple'}">${escapeHtml(n.category)}</span>
                          <span style="font-size:0.78rem; color:var(--body-slate);">${escapeHtml(formatShortDate(n.createdAt))}</span>
                        </div>
                        <div style="font-family:var(--font-heading); font-weight:600; color:var(--dark-navy);">${escapeHtml(n.title)}</div>
                        <div style="font-size:0.86rem; color:var(--body-slate); margin-top:2px;">${escapeHtml(n.detail)}</div>
                      </div>
                      ${
                        n.read
                          ? '<span style="font-size:0.78rem; font-weight:600; color:var(--body-slate);">Read</span>'
                          : `<button type="button" class="btn-secondary btn-sm" data-mark-read="${n.id}">Mark Read</button>`
                      }
                    </article>
                  `
                  )
                  .join('')
              : '<div class="empty-state">No notifications yet.</div>'
          }
        </div>
      `;
    }

    function renderFeedback() {
      const isAdmin = role === 'Administrator';
      return `
        <div class="${isAdmin ? '' : 'dashboard-two-col'}">
          ${
            !isAdmin
              ? `
            <section class="panel-card">
              <div class="panel-card-header">
                <h2 class="panel-card-title">Submit Campus Feedback</h2>
              </div>
              <form id="feedback-submit-form" class="registration-form">
                <div class="field-group">
                  <label for="fb-subject" class="field-label">Subject <span class="required-mark">*</span></label>
                  <input type="text" id="fb-subject" class="form-control" style="padding-left:14px;" placeholder="e.g. Auditorium Audio Clarity" required />
                </div>
                <div class="form-row">
                  <div class="field-group">
                    <label for="fb-category" class="field-label">Category</label>
                    <select id="fb-category" class="form-control" style="padding-left:14px;">
                      <option value="Campus Facilities">Campus Facilities</option>
                      <option value="Events & Clubs">Events &amp; Clubs</option>
                      <option value="Academic Support">Academic Support</option>
                      <option value="Transport & Services">Transport &amp; Services</option>
                    </select>
                  </div>
                  <div class="field-group">
                    <label for="fb-rating" class="field-label">Rating</label>
                    <select id="fb-rating" class="form-control" style="padding-left:14px;">
                      <option value="5">5 — Excellent</option>
                      <option value="4">4 — Good</option>
                      <option value="3">3 — Average</option>
                      <option value="2">2 — Needs Work</option>
                    </select>
                  </div>
                </div>
                <div class="field-group">
                  <label for="fb-message" class="field-label">Message <span class="required-mark">*</span></label>
                  <textarea id="fb-message" class="form-control" style="height:100px; padding:12px 14px;" placeholder="Share your experience or suggestion..." required></textarea>
                </div>
                <button type="submit" class="btn-pill-primary">Submit Feedback</button>
              </form>
            </section>
          `
              : ''
          }

          <section class="panel-card">
            <div class="panel-card-header">
              <h2 class="panel-card-title">${isAdmin ? 'Campus Feedback Inbox' : 'Recent Feedback Submissions'}</h2>
            </div>
            <div class="item-stack">
              ${
                state.feedback.length
                  ? state.feedback
                      .map(
                        (fb) => `
                        <article class="list-row-card">
                          <div>
                            <div style="display:flex; align-items:center; gap:8px; margin-bottom:4px;">
                              <span class="badge ${categoryBadgeClass(fb.status)}">${escapeHtml(fb.status)}</span>
                              <span class="badge badge-sky">${escapeHtml(fb.category)}</span>
                              <span style="font-size:0.78rem; color:var(--body-slate);">${fb.rating}/5 &bull; ${escapeHtml(fb.date)}</span>
                            </div>
                            <div style="font-family:var(--font-heading); font-weight:600; color:var(--dark-navy);">${escapeHtml(fb.subject)}</div>
                            <p style="margin:4px 0 0; font-size:0.86rem; color:var(--body-slate);">${escapeHtml(fb.message)}</p>
                            <div style="font-size:0.76rem; color:var(--body-slate); margin-top:4px;">Submitted by ${escapeHtml(fb.author)}</div>
                          </div>
                          ${
                            isAdmin && fb.status !== 'Reviewed'
                              ? `<button type="button" class="btn-secondary btn-sm" data-review-fb="${fb.id}">Mark Reviewed</button>`
                              : ''
                          }
                        </article>
                      `
                      )
                      .join('')
                  : '<div class="empty-state">No feedback received.</div>'
              }
            </div>
          </section>
        </div>
      `;
    }

    function renderFacultyCourses() {
      const courses = state.courses.filter((c) =>
        matchesSearch(`${c.courseCode} ${c.courseName} ${c.semester} ${c.academicYear || ''}`)
      );
      const sessions = state.mentoringSessions.filter((s) =>
        matchesSearch(`${s.title} ${s.description} ${s.meetingLocation} ${s.status}`)
      );

      return `
        <section class="panel-card">
          <div class="panel-card-header">
            <h2 class="panel-card-title">My Courses (${courses.length})</h2>
            <button type="button" class="btn-pill-primary btn-sm" id="open-create-course">+ Add Course</button>
          </div>
          ${
            courses.length
              ? `<div class="cards-grid-2">
                  ${courses
                    .map(
                      (c) => `
                      <article class="preview-card">
                        <div style="display:flex; justify-content:space-between; gap:8px;">
                          <span class="badge badge-purple">${escapeHtml(c.semester)}${c.academicYear ? ` • ${escapeHtml(c.academicYear)}` : ''}</span>
                          <span class="badge badge-sky">${c.enrolledCount} students</span>
                        </div>
                        <h3>${escapeHtml(c.courseCode)} — ${escapeHtml(c.courseName)}</h3>
                        <p>${escapeHtml(c.description)}</p>
                        <div style="display:flex; gap:8px; margin-top:8px; flex-wrap:wrap;">
                          <button type="button" class="btn-secondary btn-sm" data-course-students="${c.id}">Students</button>
                          <button type="button" class="btn-secondary btn-sm" data-edit-course="${c.id}">Edit</button>
                          <button type="button" class="btn-outline-danger" data-delete-course="${c.id}">Delete</button>
                        </div>
                      </article>
                    `
                    )
                    .join('')}
                </div>`
              : '<div class="empty-state">No courses created yet. Click "+ Add Course" to create one.</div>'
          }
        </section>

        <section class="panel-card">
          <div class="panel-card-header">
            <h2 class="panel-card-title">Mentoring Sessions (${sessions.length})</h2>
            <button type="button" class="btn-pill-primary btn-sm" id="open-create-mentoring">+ Create Mentoring Session</button>
          </div>
          ${
            sessions.length
              ? `<div class="cards-grid-2">
                  ${sessions
                    .map(
                      (s) => `
                      <article class="preview-card">
                        <div style="display:flex; justify-content:space-between; gap:8px;">
                          <span class="badge ${categoryBadgeClass(s.status)}">${escapeHtml(s.status)}</span>
                          <span style="font-size:0.8rem; color:var(--body-slate);">${s.registeredCount} / ${s.maxParticipants} registered</span>
                        </div>
                        <h3>${escapeHtml(s.title)}</h3>
                        <p>${escapeHtml(s.description)}</p>
                        <div class="preview-meta">
                          <span>${escapeHtml(s.dateLabel)} &bull; ${escapeHtml(s.startTime)} – ${escapeHtml(s.endTime)}</span>
                          <span>${escapeHtml(s.meetingLocation)}</span>
                        </div>
                        <div style="display:flex; gap:8px; margin-top:8px; flex-wrap:wrap;">
                          <button type="button" class="btn-secondary btn-sm" data-mentoring-participants="${s.id}">Participants</button>
                          <button type="button" class="btn-secondary btn-sm" data-edit-mentoring="${s.id}">Edit</button>
                          <button type="button" class="btn-outline-danger" data-delete-mentoring="${s.id}">Delete</button>
                        </div>
                      </article>
                    `
                    )
                    .join('')}
                </div>`
              : '<div class="empty-state">No mentoring sessions scheduled yet.</div>'
          }
        </section>
      `;
    }

    function renderParticipants() {
      const list = state.participants.filter((p) =>
        matchesSearch(`${p.name} ${p.institutionalId || ''} ${p.eventTitle} ${p.department || ''}`)
      );
      return `
        <section class="panel-card">
          <div class="panel-card-header">
            <h2 class="panel-card-title">Event Participant Check-Ins</h2>
            <span class="badge badge-purple">${list.length} Participants</span>
          </div>
          ${
            list.length
              ? `<div class="table-wrap">
                  <table class="data-table">
                    <thead>
                      <tr>
                        <th>Student Name</th>
                        <th>ID</th>
                        <th>Dept</th>
                        <th>Event</th>
                        <th>Status</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      ${list
                        .map(
                          (p) => `
                          <tr>
                            <td><strong>${escapeHtml(p.name)}</strong></td>
                            <td>${escapeHtml(p.institutionalId || '—')}</td>
                            <td>${escapeHtml(p.department || '—')}</td>
                            <td>${escapeHtml(p.eventTitle)}</td>
                            <td><span class="badge ${p.checkedIn ? 'badge-success' : 'badge-peach'}">${p.checkedIn ? 'Checked In' : 'Registered'}</span></td>
                            <td>
                              ${
                                p.checkedIn
                                  ? '<span class="badge badge-success">Verified</span>'
                                  : `<button type="button" class="btn-pill-primary btn-sm" data-coord-checkin="${p.registrationId}">Check In</button>`
                              }
                            </td>
                          </tr>
                        `
                        )
                        .join('')}
                    </tbody>
                  </table>
                </div>`
              : '<div class="empty-state">No event participants registered yet.</div>'
          }
        </section>
      `;
    }

    function renderApprovals() {
      const events = state.events.filter((e) => matchesSearch(`${e.title} ${e.organizer} ${e.status}`));
      const pendingCount = events.filter((e) => e.status === 'Pending').length;
      return `
        <section class="panel-card">
          <div class="panel-card-header">
            <h2 class="panel-card-title">Campus Event Proposals &amp; Approvals</h2>
            <span class="badge badge-peach">${pendingCount} Pending</span>
          </div>
          <div class="item-stack">
            ${
              events.length
                ? events
                    .map(
                      (ev) => `
                      <article class="list-row-card">
                        <div>
                          <div style="display:flex; align-items:center; gap:8px; margin-bottom:4px;">
                            <span class="badge ${categoryBadgeClass(ev.status)}">${escapeHtml(ev.status)}</span>
                            <span class="badge ${categoryBadgeClass(ev.category)}">${escapeHtml(ev.category)}</span>
                            <span style="font-size:0.8rem; color:var(--body-slate);">${escapeHtml(ev.dateLabel)} &bull; ${escapeHtml(ev.venue)}</span>
                          </div>
                          <div style="font-family:var(--font-heading); font-weight:600; color:var(--dark-navy);">${escapeHtml(ev.title)}</div>
                          <div style="font-size:0.84rem; color:var(--body-slate);">Organizer: ${escapeHtml(ev.organizer)}</div>
                        </div>
                        <div style="display:flex; gap:8px; flex-wrap:wrap;">
                          <button type="button" class="btn-pill-primary btn-sm" data-approve-event="${ev.id}|Approved">Approve</button>
                          <button type="button" class="btn-outline-danger" data-approve-event="${ev.id}|Rejected">Reject</button>
                        </div>
                      </article>
                    `
                    )
                    .join('')
                : '<div class="empty-state">No pending approvals.</div>'
            }
          </div>
        </section>
      `;
    }

    async function refreshAndRender() {
      await loadDashboardData();
      render();
    }

    function openSelfProfileModal() {
      const u = state.user;
      const endpoint = role === 'Student' ? '/students/me' : '/coordinator/profile';
      openModal(
        'Edit My Profile',
        `
          <form id="self-profile-form" class="registration-form">
            <div class="status-banner" id="self-profile-banner">
              <div>
                <div class="status-banner-title" id="self-profile-banner-title"></div>
                <p class="status-banner-text" id="self-profile-banner-text"></p>
              </div>
            </div>
            <div class="field-group">
              <label for="sp-name" class="field-label">Full Name <span class="required-mark">*</span></label>
              <input type="text" id="sp-name" class="form-control" style="padding-left:14px;" value="${escapeHtml(u.fullName)}" required />
            </div>
            <div class="field-group">
              <label for="sp-dept" class="field-label">Department</label>
              <input type="text" id="sp-dept" class="form-control" style="padding-left:14px;" value="${escapeHtml(u.department || '')}" />
            </div>
            <button type="submit" class="btn-pill-primary">Save Profile</button>
          </form>
        `
      );
      const form = document.getElementById('self-profile-form');
      if (form) {
        form.addEventListener('submit', async (e) => {
          e.preventDefault();
          try {
            await api.request(endpoint, {
              method: 'PATCH',
              body: {
                fullName: document.getElementById('sp-name').value.trim(),
                department: document.getElementById('sp-dept').value.trim(),
              },
            });
            closeModal();
            await refreshAndRender();
          } catch (err) {
            showInlineBanner('self-profile-banner', 'error', 'Update Failed', err.message);
          }
        });
      }
    }

    function bindContentActions() {
      const profile = state.user;

      contentEl.querySelectorAll('[data-jump-view]').forEach((btn) => {
        btn.addEventListener('click', () => {
          activeView = btn.getAttribute('data-jump-view');
          activeFilter = 'All';
          statusFilter = 'All';
          render();
        });
      });

      contentEl.querySelectorAll('[data-filter]').forEach((btn) => {
        btn.addEventListener('click', () => {
          activeFilter = btn.getAttribute('data-filter');
          renderContent();
        });
      });

      contentEl.querySelectorAll('[data-status-filter]').forEach((btn) => {
        btn.addEventListener('click', () => {
          statusFilter = btn.getAttribute('data-status-filter');
          renderContent();
        });
      });

      const selfEditBtn = document.getElementById('open-self-profile-edit');
      if (selfEditBtn) {
        selfEditBtn.addEventListener('click', openSelfProfileModal);
      }

      const createUserForm = contentEl.querySelector('.create-user-form');
      if (createUserForm) {
        createUserForm.addEventListener('submit', async (e) => {
          e.preventDefault();
          const endpoint = createUserForm.getAttribute('data-endpoint');
          const targetRole = createUserForm.getAttribute('data-target-role');
          const fullName = createUserForm.querySelector('[name="fullName"]').value.trim();
          const email = createUserForm.querySelector('[name="email"]').value.trim();
          const institutionalIdInput = createUserForm.querySelector('[name="institutionalId"]');
          const institutionalId = institutionalIdInput.value.trim();
          const department = createUserForm.querySelector('[name="department"]').value.trim();
          const password = createUserForm.querySelector('[name="password"]').value;
          const confirmPassword = createUserForm.querySelector('[name="confirmPassword"]').value;

          if (fullName.length < 2) {
            showInlineBanner('create-user-banner', 'error', 'Validation Error', 'Full Name must be at least 2 characters.');
            return;
          }
          if (!EMAIL_REGEX.test(email)) {
            showInlineBanner('create-user-banner', 'error', 'Validation Error', 'Please enter a valid email address.');
            return;
          }
          if (institutionalIdInput.hasAttribute('required') && !institutionalId) {
            showInlineBanner('create-user-banner', 'error', 'Validation Error', `Institutional ID is required for ${targetRole}.`);
            return;
          }
          if (department.length < 2) {
            showInlineBanner('create-user-banner', 'error', 'Validation Error', 'Department is required.');
            return;
          }
          if (password.length < 8) {
            showInlineBanner('create-user-banner', 'error', 'Validation Error', 'Password must be at least 8 characters.');
            return;
          }
          if (password !== confirmPassword) {
            showInlineBanner('create-user-banner', 'error', 'Validation Error', 'Passwords do not match.');
            return;
          }

          const submitBtn = createUserForm.querySelector('button[type="submit"]');
          if (submitBtn) submitBtn.disabled = true;

          try {
            const payload = { fullName, email, department, password, confirmPassword };
            if (institutionalId) payload.institutionalId = institutionalId;

            const res = await api.request(endpoint, { method: 'POST', body: payload });
            const created = res.data.user || res.data.student || res.data.coordinator;
            await loadDashboardData();
            renderContent();
            showInlineBanner(
              'create-user-banner',
              'success',
              `${targetRole} Created`,
              `${created.fullName} (${created.email}) is now active.`
            );
          } catch (err) {
            showInlineBanner('create-user-banner', 'error', 'Creation Failed', err.message);
          } finally {
            if (submitBtn) submitBtn.disabled = false;
          }
        });
      }

      contentEl.querySelectorAll('[data-view-user]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const userId = btn.getAttribute('data-view-user');
          try {
            const res = await api.request(`/admin/users/${userId}`);
            const u = res.data.user;
            openModal(
              'User Account Details',
              `
                <div style="display:flex; flex-direction:column; gap:14px;">
                  <div class="profile-summary-top">
                    <div class="profile-avatar-lg">${escapeHtml(u.initials || 'CC')}</div>
                    <div>
                      <div style="font-family:var(--font-heading); font-weight:700; color:var(--dark-navy);">${escapeHtml(u.fullName)}</div>
                      <div style="font-size:0.84rem; color:var(--body-slate);">${escapeHtml(u.role)} &bull; ${escapeHtml(u.status)}</div>
                    </div>
                  </div>
                  <div class="profile-detail-list">
                    <div class="profile-detail-item"><div class="profile-detail-label">Email</div><div class="profile-detail-value">${escapeHtml(u.email)}</div></div>
                    <div class="profile-detail-item"><div class="profile-detail-label">Institutional ID</div><div class="profile-detail-value">${escapeHtml(u.institutionalId || '—')}</div></div>
                    <div class="profile-detail-item"><div class="profile-detail-label">Department</div><div class="profile-detail-value">${escapeHtml(u.department || '—')}</div></div>
                    <div class="profile-detail-item"><div class="profile-detail-label">Created Date</div><div class="profile-detail-value">${escapeHtml(formatShortDate(u.createdAt))}</div></div>
                  </div>
                </div>
              `
            );
          } catch (err) {
            openModal('Error', `<p style="color:var(--error-text);">${escapeHtml(err.message)}</p>`);
          }
        });
      });

      contentEl.querySelectorAll('[data-edit-user]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const userId = Number(btn.getAttribute('data-edit-user'));
          const u = state.users.find((x) => x.id === userId);
          if (!u) return;
          const isAdminAccount = u.role === 'Administrator';
          openModal(
            `Edit ${u.role}`,
            `
              <form id="edit-user-form" class="registration-form">
                <div class="status-banner" id="edit-user-banner">
                  <div>
                    <div class="status-banner-title" id="edit-user-banner-title"></div>
                    <p class="status-banner-text" id="edit-user-banner-text"></p>
                  </div>
                </div>
                <div class="field-group">
                  <label for="eu-name" class="field-label">Full Name <span class="required-mark">*</span></label>
                  <input type="text" id="eu-name" class="form-control" style="padding-left:14px;" value="${escapeHtml(u.fullName)}" required />
                </div>
                ${
                  !isAdminAccount
                    ? `
                      <div class="field-group">
                        <label for="eu-id" class="field-label">Institutional ID</label>
                        <input type="text" id="eu-id" class="form-control" style="padding-left:14px;" value="${escapeHtml(u.institutionalId || '')}" />
                      </div>
                      <div class="field-group">
                        <label for="eu-dept" class="field-label">Department</label>
                        <input type="text" id="eu-dept" class="form-control" style="padding-left:14px;" value="${escapeHtml(u.department || '')}" />
                      </div>
                    `
                    : ''
                }
                <button type="submit" class="btn-pill-primary">Save Changes</button>
              </form>
            `
          );

          const form = document.getElementById('edit-user-form');
          if (form) {
            form.addEventListener('submit', async (e) => {
              e.preventDefault();
              const body = { fullName: document.getElementById('eu-name').value.trim() };
              if (!isAdminAccount) {
                body.institutionalId = document.getElementById('eu-id').value.trim();
                body.department = document.getElementById('eu-dept').value.trim();
              }
              try {
                await api.request(`/admin/users/${userId}`, { method: 'PATCH', body });
                closeModal();
                await refreshAndRender();
              } catch (err) {
                showInlineBanner('edit-user-banner', 'error', 'Update Failed', err.message);
              }
            });
          }
        });
      });

      contentEl.querySelectorAll('[data-toggle-user-status]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const [id, status] = btn.getAttribute('data-toggle-user-status').split('|');
          try {
            await api.request(`/admin/users/${id}/status`, { method: 'PATCH', body: { status } });
            await refreshAndRender();
          } catch (err) {
            openModal('Action Blocked', `<p style="color:var(--error-text);">${escapeHtml(err.message)}</p>`);
          }
        });
      });

      contentEl.querySelectorAll('[data-faculty-overview]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const id = btn.getAttribute('data-faculty-overview');
          try {
            const res = await api.request(`/faculty/students/${id}/overview`);
            const d = res.data;
            openModal(
              `Student Monitoring: ${d.student.fullName}`,
              `
                <div style="display:flex; flex-direction:column; gap:14px;">
                  <div class="profile-detail-list">
                    <div class="profile-detail-item"><div class="profile-detail-label">Institutional ID</div><div class="profile-detail-value">${escapeHtml(d.student.institutionalId || '—')}</div></div>
                    <div class="profile-detail-item"><div class="profile-detail-label">Department</div><div class="profile-detail-value">${escapeHtml(d.student.department || '—')}</div></div>
                    <div class="profile-detail-item"><div class="profile-detail-label">Assigned Courses</div><div class="profile-detail-value">${d.courses.length}</div></div>
                    <div class="profile-detail-item"><div class="profile-detail-label">Event Registrations</div><div class="profile-detail-value">${d.eventRegistrations.length}</div></div>
                  </div>
                  <div>
                    <strong style="font-size:0.86rem; color:var(--dark-navy);">Courses</strong>
                    <div style="font-size:0.84rem; color:var(--body-slate); margin-top:4px;">
                      ${d.courses.length ? d.courses.map((c) => `${escapeHtml(c.courseCode)} (${escapeHtml(c.courseName)})`).join(', ') : 'None assigned'}
                    </div>
                  </div>
                  <div>
                    <strong style="font-size:0.86rem; color:var(--dark-navy);">Club Memberships</strong>
                    <div style="font-size:0.84rem; color:var(--body-slate); margin-top:4px;">
                      ${d.clubMemberships.length ? d.clubMemberships.map((m) => `${escapeHtml(m.club.name)} [${escapeHtml(m.status)}]`).join(', ') : 'None'}
                    </div>
                  </div>
                </div>
              `
            );
          } catch (err) {
            openModal('Error', `<p style="color:var(--error-text);">${escapeHtml(err.message)}</p>`);
          }
        });
      });

      contentEl.querySelectorAll('[data-faculty-edit]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const [endpoint, rawId] = btn.getAttribute('data-faculty-edit').split('|');
          const id = Number(rawId);
          const list = endpoint.includes('students') ? state.facultyStudents : state.facultyCoordinators;
          const u = list.find((x) => x.id === id);
          if (!u) return;
          openModal(
            `Edit ${u.role}`,
            `
              <form id="fac-edit-user-form" class="registration-form">
                <div class="status-banner" id="fac-edit-banner"><div><div class="status-banner-title" id="fac-edit-banner-title"></div><p class="status-banner-text" id="fac-edit-banner-text"></p></div></div>
                <div class="field-group">
                  <label class="field-label">Full Name</label>
                  <input type="text" id="feu-name" class="form-control" style="padding-left:14px;" value="${escapeHtml(u.fullName)}" required />
                </div>
                <div class="field-group">
                  <label class="field-label">Institutional ID</label>
                  <input type="text" id="feu-id" class="form-control" style="padding-left:14px;" value="${escapeHtml(u.institutionalId || '')}" />
                </div>
                <div class="field-group">
                  <label class="field-label">Department</label>
                  <input type="text" id="feu-dept" class="form-control" style="padding-left:14px;" value="${escapeHtml(u.department || '')}" />
                </div>
                <button type="submit" class="btn-pill-primary">Save Changes</button>
              </form>
            `
          );
          document.getElementById('fac-edit-user-form')?.addEventListener('submit', async (e) => {
            e.preventDefault();
            try {
              await api.request(`${endpoint}/${id}`, {
                method: 'PATCH',
                body: {
                  fullName: document.getElementById('feu-name').value.trim(),
                  institutionalId: document.getElementById('feu-id').value.trim(),
                  department: document.getElementById('feu-dept').value.trim(),
                },
              });
              closeModal();
              await refreshAndRender();
            } catch (err) {
              showInlineBanner('fac-edit-banner', 'error', 'Update Failed', err.message);
            }
          });
        });
      });

      contentEl.querySelectorAll('[data-faculty-deactivate]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const [endpoint, id] = btn.getAttribute('data-faculty-deactivate').split('|');
          try {
            await api.request(`${endpoint}/${id}`, { method: 'DELETE' });
            await refreshAndRender();
          } catch (err) {
            openModal('Error', `<p style="color:var(--error-text);">${escapeHtml(err.message)}</p>`);
          }
        });
      });

      const createCourseBtn = document.getElementById('open-create-course');
      if (createCourseBtn) {
        createCourseBtn.addEventListener('click', () => {
          openModal(
            'Add Course',
            `
              <form id="create-course-form" class="registration-form">
                <div class="status-banner" id="course-form-banner"><div><div class="status-banner-title" id="course-form-banner-title"></div><p class="status-banner-text" id="course-form-banner-text"></p></div></div>
                <div class="form-row">
                  <div class="field-group">
                    <label class="field-label">Course Code *</label>
                    <input type="text" id="crs-code" class="form-control" style="padding-left:14px;" placeholder="e.g. CS302" required />
                  </div>
                  <div class="field-group">
                    <label class="field-label">Semester *</label>
                    <input type="text" id="crs-sem" class="form-control" style="padding-left:14px;" placeholder="e.g. Semester 6" required />
                  </div>
                </div>
                <div class="field-group">
                  <label class="field-label">Course Name *</label>
                  <input type="text" id="crs-name" class="form-control" style="padding-left:14px;" placeholder="e.g. Distributed Systems" required />
                </div>
                <div class="form-row">
                  <div class="field-group">
                    <label class="field-label">Academic Year</label>
                    <input type="text" id="crs-year" class="form-control" style="padding-left:14px;" placeholder="e.g. 2026-2027" />
                  </div>
                  <div class="field-group">
                    <label class="field-label">Department</label>
                    <input type="text" id="crs-dept" class="form-control" style="padding-left:14px;" value="${escapeHtml(profile.department || '')}" />
                  </div>
                </div>
                <div class="field-group">
                  <label class="field-label">Description *</label>
                  <textarea id="crs-desc" class="form-control" style="height:90px; padding:12px 14px;" required></textarea>
                </div>
                <button type="submit" class="btn-pill-primary">Create Course</button>
              </form>
            `
          );
          document.getElementById('create-course-form')?.addEventListener('submit', async (e) => {
            e.preventDefault();
            try {
              await api.request('/faculty/courses', {
                method: 'POST',
                body: {
                  courseCode: document.getElementById('crs-code').value.trim(),
                  courseName: document.getElementById('crs-name').value.trim(),
                  semester: document.getElementById('crs-sem').value.trim(),
                  academicYear: document.getElementById('crs-year').value.trim(),
                  department: document.getElementById('crs-dept').value.trim(),
                  description: document.getElementById('crs-desc').value.trim(),
                },
              });
              closeModal();
              await refreshAndRender();
            } catch (err) {
              showInlineBanner('course-form-banner', 'error', 'Error', err.message);
            }
          });
        });
      }

      contentEl.querySelectorAll('[data-edit-course]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const id = Number(btn.getAttribute('data-edit-course'));
          const c = state.courses.find((x) => x.id === id);
          if (!c) return;
          openModal(
            `Edit ${c.courseCode}`,
            `
              <form id="edit-course-form" class="registration-form">
                <div class="status-banner" id="edit-course-banner"><div><div class="status-banner-title" id="edit-course-banner-title"></div><p class="status-banner-text" id="edit-course-banner-text"></p></div></div>
                <div class="field-group">
                  <label class="field-label">Course Name</label>
                  <input type="text" id="ec-name" class="form-control" style="padding-left:14px;" value="${escapeHtml(c.courseName)}" required />
                </div>
                <div class="form-row">
                  <div class="field-group">
                    <label class="field-label">Semester</label>
                    <input type="text" id="ec-sem" class="form-control" style="padding-left:14px;" value="${escapeHtml(c.semester)}" required />
                  </div>
                  <div class="field-group">
                    <label class="field-label">Academic Year</label>
                    <input type="text" id="ec-year" class="form-control" style="padding-left:14px;" value="${escapeHtml(c.academicYear || '')}" />
                  </div>
                </div>
                <div class="field-group">
                  <label class="field-label">Description</label>
                  <textarea id="ec-desc" class="form-control" style="height:90px; padding:12px 14px;" required>${escapeHtml(c.description)}</textarea>
                </div>
                <button type="submit" class="btn-pill-primary">Save Changes</button>
              </form>
            `
          );
          document.getElementById('edit-course-form')?.addEventListener('submit', async (e) => {
            e.preventDefault();
            try {
              await api.request(`/faculty/courses/${id}`, {
                method: 'PATCH',
                body: {
                  courseName: document.getElementById('ec-name').value.trim(),
                  semester: document.getElementById('ec-sem').value.trim(),
                  academicYear: document.getElementById('ec-year').value.trim(),
                  description: document.getElementById('ec-desc').value.trim(),
                },
              });
              closeModal();
              await refreshAndRender();
            } catch (err) {
              showInlineBanner('edit-course-banner', 'error', 'Error', err.message);
            }
          });
        });
      });

      contentEl.querySelectorAll('[data-delete-course]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const id = btn.getAttribute('data-delete-course');
          await api.request(`/faculty/courses/${id}`, { method: 'DELETE' });
          await refreshAndRender();
        });
      });

      async function openCourseStudentsModal(courseId) {
        const course = state.courses.find((c) => String(c.id) === String(courseId));
        const modalTitle = course
          ? `Assigned Students — ${course.courseCode}`
          : 'Assigned Course Students';

        openModal(
          modalTitle,
          '<div class="empty-state" style="padding:28px 16px;">Loading students and course assignments...</div>',
          { wide: true }
        );

        let allActiveStudents = [];
        let enrolled = [];
        const selectedIds = new Set();
        let studentSearch = '';
        let confirmingRemoveId = null;
        let bannerState = null;

        async function fetchModalData() {
          const [studentsRes, enrolledRes] = await Promise.all([
            api.request('/faculty/students?status=Active'),
            api.request(`/faculty/courses/${courseId}/students`),
          ]);
          allActiveStudents = (studentsRes.data?.students || []).filter(
            (s) => s.role === 'Student' && s.status === 'Active'
          );
          enrolled = enrolledRes.data?.students || [];
          state.facultyStudents = allActiveStudents;
          const enrolledIdSet = new Set(enrolled.map((e) => Number(e.studentId)));
          Array.from(selectedIds).forEach((id) => {
            if (enrolledIdSet.has(id)) selectedIds.delete(id);
          });
        }

        function renderModalBody() {
          const modalBody = document.getElementById('dashboard-modal-body');
          if (!modalBody) return;

          const enrolledIdSet = new Set(enrolled.map((e) => Number(e.studentId)));
          const availableStudents = allActiveStudents.filter((s) => !enrolledIdSet.has(Number(s.id)));
          const q = studentSearch.trim().toLowerCase();
          const filteredAvailable = availableStudents.filter((s) => {
            if (!q) return true;
            return (
              String(s.fullName || '').toLowerCase().includes(q) ||
              String(s.institutionalId || '').toLowerCase().includes(q)
            );
          });

          const bannerHtml = bannerState
            ? `<div class="status-banner is-visible is-${bannerState.type}">
                <div>
                  <div class="status-banner-title">${escapeHtml(bannerState.title)}</div>
                  <p class="status-banner-text">${escapeHtml(bannerState.message)}</p>
                </div>
              </div>`
            : '';

          modalBody.innerHTML = `
            <div style="display:flex; flex-direction:column; gap:18px;">
              ${bannerHtml}

              <div class="student-assign-panel">
                <div class="student-select-toolbar">
                  <strong style="font-family:var(--font-heading); font-size:0.95rem; color:var(--dark-navy);">
                    Available Students (${availableStudents.length})
                  </strong>
                  <span class="badge badge-purple" id="selected-students-count">${selectedIds.size} selected</span>
                </div>

                ${
                  allActiveStudents.length === 0
                    ? '<div class="empty-state" style="padding:20px;">No eligible active students found in the system.</div>'
                    : availableStudents.length === 0
                      ? '<div class="empty-state" style="padding:20px;">All active registered students are already assigned to this course.</div>'
                      : `
                        <input
                          type="search"
                          id="course-student-search"
                          class="form-control"
                          style="padding-left:14px; height:40px;"
                          placeholder="Search by student name or institutional ID..."
                          value="${escapeHtml(studentSearch)}"
                        />

                        <div class="student-select-toolbar">
                          <div style="display:flex; gap:8px; flex-wrap:wrap;">
                            <button type="button" class="btn-secondary btn-sm" id="select-all-filtered-btn">Select All Filtered</button>
                            <button type="button" class="btn-secondary btn-sm" id="clear-student-selection-btn">Clear Selection</button>
                          </div>
                          <button
                            type="button"
                            class="btn-pill-primary btn-sm"
                            id="assign-selected-students-btn"
                            ${selectedIds.size === 0 ? 'disabled' : ''}
                          >
                            Assign Selected Students (${selectedIds.size})
                          </button>
                        </div>

                        <div class="student-select-list">
                          ${
                            filteredAvailable.length
                              ? filteredAvailable
                                  .map((st) => {
                                    const checked = selectedIds.has(Number(st.id));
                                    return `
                                      <label class="student-select-row">
                                        <span style="display:flex; align-items:center; gap:10px; min-width:0;">
                                          <input type="checkbox" data-student-checkbox="${st.id}" ${checked ? 'checked' : ''} />
                                          <span style="font-weight:600; color:var(--dark-navy);">${escapeHtml(st.fullName)}</span>
                                        </span>
                                        <span class="badge badge-sky">${escapeHtml(st.institutionalId || 'No ID')}</span>
                                      </label>
                                    `;
                                  })
                                  .join('')
                              : '<div class="empty-state" style="padding:18px;">No available students match your search.</div>'
                          }
                        </div>
                      `
                }
              </div>

              <div>
                <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:10px;">
                  <strong style="font-family:var(--font-heading); font-size:0.95rem; color:var(--dark-navy);">
                    Already Assigned Students (${enrolled.length})
                  </strong>
                </div>
                <div class="item-stack" style="max-height:220px; overflow-y:auto;">
                  ${
                    enrolled.length
                      ? enrolled
                          .map((st) => {
                            const isConfirming = confirmingRemoveId === Number(st.studentId);
                            return `
                              <div class="list-row-card" style="padding:12px 14px;">
                                <div>
                                  <div style="font-weight:600; color:var(--dark-navy);">${escapeHtml(st.fullName)}</div>
                                  <div style="font-size:0.8rem; color:var(--body-slate);">
                                    ${escapeHtml(st.institutionalId || st.email)} &bull; Assigned ${escapeHtml(formatShortDate(st.enrolledAt))}
                                  </div>
                                </div>
                                <div style="display:flex; gap:6px; align-items:center; flex-wrap:wrap;">
                                  ${
                                    isConfirming
                                      ? `
                                        <button type="button" class="btn-outline-danger" data-confirm-drop-student="${st.studentId}">Confirm Remove</button>
                                        <button type="button" class="btn-secondary btn-sm" data-cancel-drop-student>Cancel</button>
                                      `
                                      : `<button type="button" class="btn-outline-danger" data-prompt-drop-student="${st.studentId}">Remove</button>`
                                  }
                                </div>
                              </div>
                            `;
                          })
                          .join('')
                      : '<div class="empty-state" style="padding:20px;">No students assigned to this course yet.</div>'
                  }
                </div>
              </div>
            </div>
          `;

          const searchEl = document.getElementById('course-student-search');
          if (searchEl) {
            searchEl.addEventListener('input', (e) => {
              studentSearch = e.target.value;
              const cursorPos = e.target.selectionStart;
              renderModalBody();
              const nextSearchEl = document.getElementById('course-student-search');
              if (nextSearchEl) {
                nextSearchEl.focus();
                nextSearchEl.setSelectionRange(cursorPos, cursorPos);
              }
            });
          }

          modalBody.querySelectorAll('[data-student-checkbox]').forEach((cb) => {
            cb.addEventListener('change', () => {
              const sid = Number(cb.getAttribute('data-student-checkbox'));
              if (cb.checked) selectedIds.add(sid);
              else selectedIds.delete(sid);
              const countBadge = document.getElementById('selected-students-count');
              const assignBtn = document.getElementById('assign-selected-students-btn');
              if (countBadge) countBadge.textContent = `${selectedIds.size} selected`;
              if (assignBtn) {
                assignBtn.disabled = selectedIds.size === 0;
                assignBtn.textContent = `Assign Selected Students (${selectedIds.size})`;
              }
            });
          });

          document.getElementById('select-all-filtered-btn')?.addEventListener('click', () => {
            filteredAvailable.forEach((s) => selectedIds.add(Number(s.id)));
            renderModalBody();
          });

          document.getElementById('clear-student-selection-btn')?.addEventListener('click', () => {
            selectedIds.clear();
            renderModalBody();
          });

          document.getElementById('assign-selected-students-btn')?.addEventListener('click', async () => {
            if (selectedIds.size === 0) return;
            const assignBtn = document.getElementById('assign-selected-students-btn');
            if (assignBtn) {
              assignBtn.disabled = true;
              assignBtn.textContent = 'Assigning...';
            }
            try {
              const res = await api.request(`/faculty/courses/${courseId}/students`, {
                method: 'POST',
                body: { studentIds: Array.from(selectedIds) },
              });
              selectedIds.clear();
              bannerState = {
                type: 'success',
                title: 'Students Assigned',
                message: res.message || 'Selected students assigned to course.',
              };
              await fetchModalData();
              await loadDashboardData();
              render();
              renderModalBody();
            } catch (err) {
              bannerState = {
                type: 'error',
                title: 'Assignment Failed',
                message: err.message || 'Unable to assign selected students.',
              };
              renderModalBody();
            }
          });

          modalBody.querySelectorAll('[data-prompt-drop-student]').forEach((dropBtn) => {
            dropBtn.addEventListener('click', () => {
              confirmingRemoveId = Number(dropBtn.getAttribute('data-prompt-drop-student'));
              renderModalBody();
            });
          });

          modalBody.querySelectorAll('[data-cancel-drop-student]').forEach((cancelBtn) => {
            cancelBtn.addEventListener('click', () => {
              confirmingRemoveId = null;
              renderModalBody();
            });
          });

          modalBody.querySelectorAll('[data-confirm-drop-student]').forEach((confirmBtn) => {
            confirmBtn.addEventListener('click', async () => {
              const sid = confirmBtn.getAttribute('data-confirm-drop-student');
              confirmBtn.disabled = true;
              try {
                await api.request(`/faculty/courses/${courseId}/students/${sid}`, {
                  method: 'DELETE',
                });
                confirmingRemoveId = null;
                bannerState = {
                  type: 'success',
                  title: 'Student Removed',
                  message: 'Student removed from the course.',
                };
                await fetchModalData();
                await loadDashboardData();
                render();
                renderModalBody();
              } catch (err) {
                confirmingRemoveId = null;
                bannerState = {
                  type: 'error',
                  title: 'Removal Failed',
                  message: err.message || 'Unable to remove student.',
                };
                renderModalBody();
              }
            });
          });
        }

        try {
          await fetchModalData();
          renderModalBody();
        } catch (err) {
          const modalBody = document.getElementById('dashboard-modal-body');
          if (modalBody) {
            modalBody.innerHTML = `<div class="status-banner is-visible is-error"><div><div class="status-banner-title">Unable to Load Students</div><p class="status-banner-text">${escapeHtml(err.message)}</p></div></div>`;
          }
        }
      }

      contentEl.querySelectorAll('[data-course-students]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const courseId = btn.getAttribute('data-course-students');
          openCourseStudentsModal(courseId);
        });
      });

      const createMentoringBtn = document.getElementById('open-create-mentoring');
      if (createMentoringBtn) {
        createMentoringBtn.addEventListener('click', () => {
          openModal(
            'Create Mentoring Session',
            `
              <form id="create-mentoring-form" class="registration-form">
                <div class="status-banner" id="mentoring-form-banner"><div><div class="status-banner-title" id="mentoring-form-banner-title"></div><p class="status-banner-text" id="mentoring-form-banner-text"></p></div></div>
                <div class="field-group">
                  <label class="field-label">Session Title *</label>
                  <input type="text" id="ms-title" class="form-control" style="padding-left:14px;" required />
                </div>
                <div class="form-row">
                  <div class="field-group">
                    <label class="field-label">Date *</label>
                    <input type="date" id="ms-date" class="form-control" style="padding-left:14px;" value="${new Date().toISOString().slice(0, 10)}" required />
                  </div>
                  <div class="field-group">
                    <label class="field-label">Max Participants *</label>
                    <input type="number" id="ms-max" class="form-control" style="padding-left:14px;" value="25" min="1" required />
                  </div>
                </div>
                <div class="form-row">
                  <div class="field-group">
                    <label class="field-label">Start Time *</label>
                    <input type="text" id="ms-start" class="form-control" style="padding-left:14px;" value="3:00 PM" required />
                  </div>
                  <div class="field-group">
                    <label class="field-label">End Time *</label>
                    <input type="text" id="ms-end" class="form-control" style="padding-left:14px;" value="4:00 PM" required />
                  </div>
                </div>
                <div class="field-group">
                  <label class="field-label">Meeting Location / Link *</label>
                  <input type="text" id="ms-loc" class="form-control" style="padding-left:14px;" placeholder="Room B-312 or Meet URL" required />
                </div>
                <div class="field-group">
                  <label class="field-label">Description *</label>
                  <textarea id="ms-desc" class="form-control" style="height:80px; padding:12px 14px;" required></textarea>
                </div>
                <button type="submit" class="btn-pill-primary">Create Session</button>
              </form>
            `
          );
          document.getElementById('create-mentoring-form')?.addEventListener('submit', async (e) => {
            e.preventDefault();
            try {
              await api.request('/mentoring', {
                method: 'POST',
                body: {
                  title: document.getElementById('ms-title').value.trim(),
                  date: document.getElementById('ms-date').value,
                  maxParticipants: Number(document.getElementById('ms-max').value),
                  startTime: document.getElementById('ms-start').value.trim(),
                  endTime: document.getElementById('ms-end').value.trim(),
                  meetingLocation: document.getElementById('ms-loc').value.trim(),
                  description: document.getElementById('ms-desc').value.trim(),
                },
              });
              closeModal();
              await refreshAndRender();
            } catch (err) {
              showInlineBanner('mentoring-form-banner', 'error', 'Error', err.message);
            }
          });
        });
      }

      contentEl.querySelectorAll('[data-edit-mentoring]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const id = Number(btn.getAttribute('data-edit-mentoring'));
          const s = state.mentoringSessions.find((x) => x.id === id);
          if (!s) return;
          openModal(
            'Edit Mentoring Session',
            `
              <form id="edit-mentoring-form" class="registration-form">
                <div class="field-group">
                  <label class="field-label">Session Title</label>
                  <input type="text" id="ems-title" class="form-control" style="padding-left:14px;" value="${escapeHtml(s.title)}" required />
                </div>
                <div class="form-row">
                  <div class="field-group">
                    <label class="field-label">Status</label>
                    <select id="ems-status" class="form-control" style="padding-left:14px;">
                      <option value="Scheduled" ${s.status === 'Scheduled' ? 'selected' : ''}>Scheduled</option>
                      <option value="Completed" ${s.status === 'Completed' ? 'selected' : ''}>Completed</option>
                      <option value="Cancelled" ${s.status === 'Cancelled' ? 'selected' : ''}>Cancelled</option>
                    </select>
                  </div>
                  <div class="field-group">
                    <label class="field-label">Location / Link</label>
                    <input type="text" id="ems-loc" class="form-control" style="padding-left:14px;" value="${escapeHtml(s.meetingLocation)}" required />
                  </div>
                </div>
                <button type="submit" class="btn-pill-primary">Save Changes</button>
              </form>
            `
          );
          document.getElementById('edit-mentoring-form')?.addEventListener('submit', async (e) => {
            e.preventDefault();
            await api.request(`/mentoring/${id}`, {
              method: 'PATCH',
              body: {
                title: document.getElementById('ems-title').value.trim(),
                status: document.getElementById('ems-status').value,
                meetingLocation: document.getElementById('ems-loc').value.trim(),
              },
            });
            closeModal();
            await refreshAndRender();
          });
        });
      });

      contentEl.querySelectorAll('[data-delete-mentoring]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const id = btn.getAttribute('data-delete-mentoring');
          await api.request(`/mentoring/${id}`, { method: 'DELETE' });
          await refreshAndRender();
        });
      });

      contentEl.querySelectorAll('[data-mentoring-participants]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const id = btn.getAttribute('data-mentoring-participants');
          const res = await api.request(`/mentoring/${id}`);
          const participants = res.data.session.participants || [];
          openModal(
            `Participants: ${res.data.session.title}`,
            participants.length
              ? `<div class="item-stack">${participants
                  .map(
                    (p) => `
                    <div class="list-row-card">
                      <div>
                        <strong>${escapeHtml(p.fullName)}</strong>
                        <div style="font-size:0.8rem; color:var(--body-slate);">${escapeHtml(p.institutionalId || p.email)} &bull; ${escapeHtml(p.department || 'Student')}</div>
                      </div>
                    </div>`
                  )
                  .join('')}</div>`
              : '<div class="empty-state">No students registered for this session yet.</div>'
          );
        });
      });

      contentEl.querySelectorAll('[data-toggle-mentoring]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const [id, action] = btn.getAttribute('data-toggle-mentoring').split('|');
          try {
            await api.request(`/mentoring/${id}/register`, {
              method: action === 'cancel' ? 'DELETE' : 'POST',
            });
            await refreshAndRender();
          } catch (err) {
            openModal('Mentoring Error', `<p style="color:var(--error-text);">${escapeHtml(err.message)}</p>`);
          }
        });
      });

      contentEl.querySelectorAll('[data-event-details]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const ev = state.events.find((e) => String(e.id) === btn.getAttribute('data-event-details'));
          if (!ev) return;
          openModal(
            ev.title,
            `
              <div style="display:flex; flex-direction:column; gap:12px;">
                <div style="display:flex; gap:8px;">
                  <span class="badge ${categoryBadgeClass(ev.category)}">${escapeHtml(ev.category)}</span>
                  <span class="badge ${categoryBadgeClass(ev.status)}">${escapeHtml(ev.status)}</span>
                </div>
                <p style="margin:0; color:var(--body-slate); font-size:0.92rem;">${escapeHtml(ev.description)}</p>
                <div class="profile-detail-list">
                  <div class="profile-detail-item"><div class="profile-detail-label">Date &amp; Time</div><div class="profile-detail-value">${escapeHtml(ev.dateLabel)} • ${escapeHtml(ev.time)}</div></div>
                  <div class="profile-detail-item"><div class="profile-detail-label">Venue</div><div class="profile-detail-value">${escapeHtml(ev.venue)}</div></div>
                  <div class="profile-detail-item"><div class="profile-detail-label">Organizer</div><div class="profile-detail-value">${escapeHtml(ev.organizer)}</div></div>
                  <div class="profile-detail-item"><div class="profile-detail-label">Capacity</div><div class="profile-detail-value">${ev.registeredCount} / ${ev.capacity}</div></div>
                </div>
              </div>
            `
          );
        });
      });

      contentEl.querySelectorAll('[data-edit-event]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const id = Number(btn.getAttribute('data-edit-event'));
          const ev = state.events.find((x) => x.id === id);
          if (!ev) return;
          const endpoint = role === 'Student Coordinator' ? `/coordinator/events/${id}` : `/events/${id}`;
          openModal(
            'Edit Event',
            `
              <form id="edit-evt-form" class="registration-form">
                <div class="field-group">
                  <label class="field-label">Title</label>
                  <input type="text" id="eev-title" class="form-control" style="padding-left:14px;" value="${escapeHtml(ev.title)}" required />
                </div>
                <div class="form-row">
                  <div class="field-group">
                    <label class="field-label">Venue</label>
                    <input type="text" id="eev-venue" class="form-control" style="padding-left:14px;" value="${escapeHtml(ev.venue)}" required />
                  </div>
                  <div class="field-group">
                    <label class="field-label">Time</label>
                    <input type="text" id="eev-time" class="form-control" style="padding-left:14px;" value="${escapeHtml(ev.time)}" required />
                  </div>
                </div>
                <div class="field-group">
                  <label class="field-label">Description</label>
                  <textarea id="eev-desc" class="form-control" style="height:80px; padding:12px 14px;" required>${escapeHtml(ev.description)}</textarea>
                </div>
                <button type="submit" class="btn-pill-primary">Save Event</button>
              </form>
            `
          );
          document.getElementById('edit-evt-form')?.addEventListener('submit', async (e) => {
            e.preventDefault();
            await api.request(endpoint, {
              method: 'PATCH',
              body: {
                title: document.getElementById('eev-title').value.trim(),
                venue: document.getElementById('eev-venue').value.trim(),
                time: document.getElementById('eev-time').value.trim(),
                description: document.getElementById('eev-desc').value.trim(),
              },
            });
            closeModal();
            await refreshAndRender();
          });
        });
      });

      contentEl.querySelectorAll('[data-delete-event]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const id = btn.getAttribute('data-delete-event');
          await api.request(`/events/${id}`, { method: 'DELETE' });
          await refreshAndRender();
        });
      });

      contentEl.querySelectorAll('[data-event-pass]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const evId = btn.getAttribute('data-event-pass');
          const reg = state.registrations.find((r) => String(r.event.id) === evId);
          const ev = reg ? reg.event : null;
          if (!ev) return;
          openModal(
            'Digital Event Pass',
            `
              <div style="padding:18px; border-radius:16px; background:var(--bg-lavender-soft); border:1px dashed var(--purple-400); text-align:center;">
                <span class="badge badge-success">Confirmed Attendee</span>
                <h3 style="margin:10px 0 4px; font-family:var(--font-heading); color:var(--dark-navy);">${escapeHtml(ev.title)}</h3>
                <p style="margin:0 0 12px; color:var(--body-slate); font-size:0.88rem;">${escapeHtml(ev.dateLabel)} &bull; ${escapeHtml(ev.venue)}</p>
                <div style="font-family:var(--font-heading); font-size:1.25rem; font-weight:700; color:var(--purple-700); letter-spacing:0.08em;">
                  PASS #CC-EVT-${ev.id}-REG-${reg.registrationId}
                </div>
                <div style="font-size:0.8rem; color:var(--body-slate); margin-top:6px;">Issued to ${escapeHtml(profile.fullName)}${profile.institutionalId ? ` (${escapeHtml(profile.institutionalId)})` : ''}</div>
              </div>
            `
          );
        });
      });

      contentEl.querySelectorAll('[data-toggle-rsvp]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const [id, action] = btn.getAttribute('data-toggle-rsvp').split('|');
          try {
            await api.request(`/events/${id}/register`, {
              method: action === 'cancel' ? 'DELETE' : 'POST',
            });
            await refreshAndRender();
          } catch (err) {
            openModal('Registration Error', `<p style="color:var(--error-text);">${escapeHtml(err.message)}</p>`);
          }
        });
      });

      contentEl.querySelectorAll('[data-toggle-club]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const [id, action] = btn.getAttribute('data-toggle-club').split('|');
          try {
            await api.request(`/clubs/${id}/${action}`, { method: 'POST' });
            await refreshAndRender();
          } catch (err) {
            openModal('Club Request Error', `<p style="color:var(--error-text);">${escapeHtml(err.message)}</p>`);
          }
        });
      });

      contentEl.querySelectorAll('[data-decide-club]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const [membershipId, decision] = btn.getAttribute('data-decide-club').split('|');
          await api.request(`/clubs/requests/${membershipId}`, {
            method: 'PATCH',
            body: { decision },
          });
          await refreshAndRender();
        });
      });

      contentEl.querySelectorAll('[data-comp-participants]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const compId = btn.getAttribute('data-comp-participants');
          const res = await api.request(`/coordinator/competitions/${compId}/participants`);
          const list = res.data.participants || [];
          openModal(
            `Registrations: ${res.data.competition.title}`,
            list.length
              ? `<div class="item-stack">${list
                  .map(
                    (p) => `
                    <div class="list-row-card">
                      <div>
                        <strong>${escapeHtml(p.name)}</strong>
                        <div style="font-size:0.8rem; color:var(--body-slate);">${escapeHtml(p.institutionalId || p.email)}${p.teamName ? ` • Team: ${escapeHtml(p.teamName)}` : ''}</div>
                      </div>
                    </div>`
                  )
                  .join('')}</div>`
              : '<div class="empty-state">No registrations for this competition yet.</div>'
          );
        });
      });

      contentEl.querySelectorAll('[data-toggle-comp]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const [id, action] = btn.getAttribute('data-toggle-comp').split('|');
          try {
            await api.request(`/competitions/${id}/register`, {
              method: action === 'withdraw' ? 'DELETE' : 'POST',
            });
            await refreshAndRender();
          } catch (err) {
            openModal('Competition Error', `<p style="color:var(--error-text);">${escapeHtml(err.message)}</p>`);
          }
        });
      });

      contentEl.querySelectorAll('[data-cal-day]').forEach((btn) => {
        btn.addEventListener('click', () => {
          selectedCalendarDay = btn.getAttribute('data-cal-day');
          renderContent();
        });
      });

      contentEl.querySelectorAll('[data-mark-read]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const id = btn.getAttribute('data-mark-read');
          const base = role === 'Student Coordinator' ? '/coordinator/notifications' : '/notifications';
          await api.request(`${base}/${id}/read`, { method: 'PATCH' });
          await refreshAndRender();
        });
      });

      const markAllBtn = document.getElementById('mark-all-read-btn');
      if (markAllBtn) {
        markAllBtn.addEventListener('click', async () => {
          const base = role === 'Student Coordinator' ? '/coordinator/notifications' : '/notifications';
          await api.request(`${base}/read-all`, { method: 'PATCH' });
          await refreshAndRender();
        });
      }

      const lfBtn = document.getElementById('open-lost-found-modal');
      if (lfBtn) {
        lfBtn.addEventListener('click', () => {
          openModal(
            'Report Lost or Found Item',
            `
              <form id="lf-report-form" class="registration-form">
                <div class="field-group">
                  <label for="lf-type" class="field-label">Listing Type</label>
                  <select id="lf-type" class="form-control" style="padding-left:14px;">
                    <option value="Lost">Lost Item</option>
                    <option value="Found">Found Item</option>
                  </select>
                </div>
                <div class="field-group">
                  <label for="lf-item" class="field-label">Item Name <span class="required-mark">*</span></label>
                  <input type="text" id="lf-item" class="form-control" style="padding-left:14px;" placeholder="e.g. Blue Calculator or Student ID" required />
                </div>
                <div class="field-group">
                  <label for="lf-loc" class="field-label">Campus Location <span class="required-mark">*</span></label>
                  <input type="text" id="lf-loc" class="form-control" style="padding-left:14px;" placeholder="e.g. Library 1st Floor" required />
                </div>
                <div class="field-group">
                  <label for="lf-contact" class="field-label">Contact Info <span class="required-mark">*</span></label>
                  <input type="text" id="lf-contact" class="form-control" style="padding-left:14px;" value="${escapeHtml(profile.email)}" required />
                </div>
                <button type="submit" class="btn-pill-primary">Submit Listing</button>
              </form>
            `
          );
          document.getElementById('lf-report-form')?.addEventListener('submit', async (e) => {
            e.preventDefault();
            await api.request('/lost-found', {
              method: 'POST',
              body: {
                type: document.getElementById('lf-type').value,
                item: document.getElementById('lf-item').value.trim(),
                location: document.getElementById('lf-loc').value.trim(),
                contact: document.getElementById('lf-contact').value.trim(),
              },
            });
            closeModal();
            await refreshAndRender();
          });
        });
      }

      contentEl.querySelectorAll('[data-resolve-lf]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const id = btn.getAttribute('data-resolve-lf');
          await api.request(`/lost-found/${id}/resolve`, { method: 'PATCH' });
          await refreshAndRender();
        });
      });

      const fbForm = document.getElementById('feedback-submit-form');
      if (fbForm) {
        fbForm.addEventListener('submit', async (e) => {
          e.preventDefault();
          await api.request('/feedback', {
            method: 'POST',
            body: {
              subject: document.getElementById('fb-subject').value.trim(),
              category: document.getElementById('fb-category').value,
              rating: Number(document.getElementById('fb-rating').value),
              message: document.getElementById('fb-message').value.trim(),
            },
          });
          await refreshAndRender();
        });
      }

      contentEl.querySelectorAll('[data-review-fb]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const id = btn.getAttribute('data-review-fb');
          await api.request(`/feedback/${id}/review`, { method: 'PATCH' });
          await refreshAndRender();
        });
      });

      const postAnnBtn = document.getElementById('open-post-announcement');
      if (postAnnBtn) {
        postAnnBtn.addEventListener('click', () => {
          const isCoord = role === 'Student Coordinator';
          openModal(
            isCoord ? 'Propose Announcement' : 'Publish Announcement',
            `
              <form id="post-ann-form" class="registration-form">
                <div class="field-group">
                  <label for="ann-title" class="field-label">Headline <span class="required-mark">*</span></label>
                  <input type="text" id="ann-title" class="form-control" style="padding-left:14px;" required />
                </div>
                <div class="form-row">
                  <div class="field-group">
                    <label for="ann-cat" class="field-label">Category</label>
                    <select id="ann-cat" class="form-control" style="padding-left:14px;">
                      <option value="Academic">Academic</option>
                      <option value="Department">Department</option>
                      <option value="Event">Event</option>
                      <option value="Campus">Campus</option>
                    </select>
                  </div>
                  ${
                    !isCoord
                      ? `<div class="field-group">
                          <label for="ann-status" class="field-label">Status</label>
                          <select id="ann-status" class="form-control" style="padding-left:14px;">
                            <option value="Published">Published</option>
                            <option value="Draft">Save as Draft</option>
                          </select>
                        </div>`
                      : ''
                  }
                </div>
                <div class="field-group">
                  <label for="ann-summary" class="field-label">Details <span class="required-mark">*</span></label>
                  <textarea id="ann-summary" class="form-control" style="height:100px; padding:12px 14px;" required></textarea>
                </div>
                <button type="submit" class="btn-pill-primary">${isCoord ? 'Submit Proposal' : 'Save Announcement'}</button>
              </form>
            `
          );
          document.getElementById('post-ann-form')?.addEventListener('submit', async (e) => {
            e.preventDefault();
            const endpoint = isCoord ? '/coordinator/announcements' : '/announcements';
            const body = {
              title: document.getElementById('ann-title').value.trim(),
              category: document.getElementById('ann-cat').value,
              description: document.getElementById('ann-summary').value.trim(),
            };
            if (!isCoord) {
              body.status = document.getElementById('ann-status').value;
            }
            await api.request(endpoint, { method: 'POST', body });
            closeModal();
            await refreshAndRender();
          });
        });
      }

      contentEl.querySelectorAll('[data-edit-ann]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const id = Number(btn.getAttribute('data-edit-ann'));
          const ann = state.announcements.find((a) => a.id === id);
          if (!ann) return;
          const endpoint =
            role === 'Student Coordinator' ? `/coordinator/announcements/${id}` : `/announcements/${id}`;
          openModal(
            'Edit Announcement',
            `
              <form id="edit-ann-form" class="registration-form">
                <div class="field-group">
                  <label class="field-label">Headline</label>
                  <input type="text" id="eann-title" class="form-control" style="padding-left:14px;" value="${escapeHtml(ann.title)}" required />
                </div>
                <div class="field-group">
                  <label class="field-label">Details</label>
                  <textarea id="eann-desc" class="form-control" style="height:100px; padding:12px 14px;" required>${escapeHtml(ann.description || ann.summary)}</textarea>
                </div>
                <button type="submit" class="btn-pill-primary">Save Changes</button>
              </form>
            `
          );
          document.getElementById('edit-ann-form')?.addEventListener('submit', async (e) => {
            e.preventDefault();
            await api.request(endpoint, {
              method: 'PATCH',
              body: {
                title: document.getElementById('eann-title').value.trim(),
                description: document.getElementById('eann-desc').value.trim(),
              },
            });
            closeModal();
            await refreshAndRender();
          });
        });
      });

      contentEl.querySelectorAll('[data-publish-ann]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const id = btn.getAttribute('data-publish-ann');
          await api.request(`/announcements/${id}`, { method: 'PATCH', body: { status: 'Published' } });
          await refreshAndRender();
        });
      });

      contentEl.querySelectorAll('[data-delete-ann]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const id = btn.getAttribute('data-delete-ann');
          await api.request(`/announcements/${id}`, { method: 'DELETE' });
          await refreshAndRender();
        });
      });

      const createEvtBtn = document.getElementById('open-create-event');
      if (createEvtBtn) {
        createEvtBtn.addEventListener('click', () => {
          const endpoint = role === 'Student Coordinator' ? '/coordinator/events' : '/events';
          openModal(
            'Propose Campus Event',
            `
              <form id="create-evt-form" class="registration-form">
                <div class="field-group">
                  <label for="evt-title" class="field-label">Event Title <span class="required-mark">*</span></label>
                  <input type="text" id="evt-title" class="form-control" style="padding-left:14px;" required />
                </div>
                <div class="form-row">
                  <div class="field-group">
                    <label for="evt-cat" class="field-label">Category</label>
                    <select id="evt-cat" class="form-control" style="padding-left:14px;">
                      <option value="Technical">Technical</option>
                      <option value="Academic">Academic</option>
                      <option value="Cultural">Cultural</option>
                      <option value="Workshop">Workshop</option>
                    </select>
                  </div>
                  <div class="field-group">
                    <label for="evt-venue" class="field-label">Venue <span class="required-mark">*</span></label>
                    <input type="text" id="evt-venue" class="form-control" style="padding-left:14px;" required />
                  </div>
                </div>
                <div class="form-row">
                  <div class="field-group">
                    <label for="evt-date" class="field-label">Date <span class="required-mark">*</span></label>
                    <input type="date" id="evt-date" class="form-control" style="padding-left:14px;" value="${new Date().toISOString().slice(0, 10)}" required />
                  </div>
                  <div class="field-group">
                    <label for="evt-time" class="field-label">Time <span class="required-mark">*</span></label>
                    <input type="text" id="evt-time" class="form-control" style="padding-left:14px;" value="10:00 AM - 1:00 PM" required />
                  </div>
                </div>
                <div class="field-group">
                  <label for="evt-desc" class="field-label">Description <span class="required-mark">*</span></label>
                  <textarea id="evt-desc" class="form-control" style="height:90px; padding:12px 14px;" required></textarea>
                </div>
                <button type="submit" class="btn-pill-primary">Submit Event</button>
              </form>
            `
          );
          document.getElementById('create-evt-form')?.addEventListener('submit', async (e) => {
            e.preventDefault();
            await api.request(endpoint, {
              method: 'POST',
              body: {
                title: document.getElementById('evt-title').value.trim(),
                category: document.getElementById('evt-cat').value,
                venue: document.getElementById('evt-venue').value.trim(),
                date: document.getElementById('evt-date').value,
                time: document.getElementById('evt-time').value.trim(),
                description: document.getElementById('evt-desc').value.trim(),
              },
            });
            closeModal();
            await refreshAndRender();
          });
        });
      }

      contentEl.querySelectorAll('[data-coord-checkin]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const regId = btn.getAttribute('data-coord-checkin');
          try {
            await api.request(`/coordinator/participants/${regId}/checkin`, {
              method: 'PATCH',
              body: { checkedIn: true },
            });
            await refreshAndRender();
          } catch (err) {
            openModal('Check-In Notice', `<p style="color:var(--error-text);">${escapeHtml(err.message)}</p>`);
          }
        });
      });

      contentEl.querySelectorAll('[data-approve-event]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const [id, status] = btn.getAttribute('data-approve-event').split('|');
          await api.request(`/events/${id}/status`, { method: 'PATCH', body: { status } });
          await refreshAndRender();
        });
      });
    }

    function renderContent() {
      const views = {
        home: renderHome,
        'add-faculty': () =>
          renderCreateUserView({
            viewKey: 'add-faculty',
            targetRole: 'Faculty',
            title: 'Add Faculty Account',
            subtitle: 'Provision a new Faculty account with Active status.',
            endpoint: '/admin/faculty',
            requireInstitutionalId: false,
            idPlaceholder: 'e.g. FAC-2026-0101',
            listView: 'manage-users',
          }),
        'add-student': () =>
          renderCreateUserView({
            viewKey: 'add-student',
            targetRole: 'Student',
            title: 'Add Student Account',
            subtitle: 'Provision a new Student account with Active status.',
            endpoint: '/admin/students',
            requireInstitutionalId: true,
            idPlaceholder: 'e.g. STU-2026-1001',
            listView: 'manage-users',
          }),
        'add-coordinator': () =>
          renderCreateUserView({
            viewKey: 'add-coordinator',
            targetRole: 'Student Coordinator',
            title: 'Add Student Coordinator Account',
            subtitle: 'Provision a new Student Coordinator account with Active status.',
            endpoint: '/admin/coordinators',
            requireInstitutionalId: true,
            idPlaceholder: 'e.g. CRD-2026-0201',
            listView: 'manage-users',
          }),
        'manage-users': renderManageUsers,
        'faculty-students': () => renderFacultyManagedAccounts('Student'),
        'faculty-coordinators': () => renderFacultyManagedAccounts('Student Coordinator'),
        announcements: renderAnnouncements,
        events: renderEvents,
        registrations: renderRegistrations,
        clubs: renderClubs,
        competitions: renderCompetitionsCards,
        calendar: renderCalendar,
        'lost-found': renderLostAndFound,
        gallery: renderGallery,
        notifications: renderNotifications,
        feedback: renderFeedback,
        courses: role === 'Student' ? renderStudentCourses : renderFacultyCourses,
        mentoring: renderStudentMentoring,
        participants: renderParticipants,
        approvals: renderApprovals,
        profile: renderProfileCard,
      };

      const renderer = views[activeView] || renderHome;
      contentEl.innerHTML = renderer();
      bindContentActions();
    }

    function render() {
      renderSidebar();
      renderContent();
    }

    await loadDashboardData();
    render();
  });
})();
