/**
 * CampusConnect — Unified Role Dashboard Engine
 * Renders interactive views for Student, Faculty, Student Coordinator, and Administrator dashboards
 * using local sample data from CampusStore.
 */
(() => {
  'use strict';

  const escapeHtml = (str) =>
    String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');

  const ICON_SVG = {
    home: '<path d="M3 10.5L12 3L21 10.5V20A1 1 0 0 1 20 21H4A1 1 0 0 1 3 20V10.5Z" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/><path d="M9 21V13H15V21" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/>',
    megaphone: '<path d="M3 11V13C3 14.1 3.9 15 5 15H7L13 19V5L7 9H5C3.9 9 3 9.9 3 11Z" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/><path d="M16.5 8.5C17.8 9.8 17.8 14.2 16.5 15.5" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/>',
    calendar: '<rect x="3" y="4" width="18" height="17" rx="3" stroke="currentColor" stroke-width="1.9"/><path d="M16 2V6M8 2V6M3 10H21" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/>',
    ticket: '<path d="M3 9V6A2 2 0 0 1 5 4H19A2 2 0 0 1 21 6V9A2 2 0 0 0 21 13V16A2 2 0 0 1 19 18H5A2 2 0 0 1 3 16V13A2 2 0 0 0 3 9Z" stroke="currentColor" stroke-width="1.9"/><path d="M10 4V18" stroke="currentColor" stroke-width="1.9" stroke-dasharray="2 2"/>',
    users: '<path d="M17 21V19A4 4 0 0 0 13 15H5A4 4 0 0 0 1 19V21" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/><circle cx="9" cy="7" r="4" stroke="currentColor" stroke-width="1.9"/><path d="M23 21V19A4 4 0 0 0 19 15.13M16 3.13A4 4 0 0 1 16 10.87" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/>',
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
      { id: 'competitions', label: 'Competitions', icon: 'trophy' },
      { id: 'calendar', label: 'Campus Calendar', icon: 'calendar' },
      { id: 'notifications', label: 'Notifications', icon: 'bell', hasBadge: true },
      { id: 'feedback', label: 'Feedback', icon: 'message' },
    ],
    'Student Coordinator': [
      { id: 'home', label: 'Dashboard', icon: 'home' },
      { id: 'events', label: 'Manage Events', icon: 'calendar' },
      { id: 'participants', label: 'Participant Lists', icon: 'list' },
      { id: 'clubs', label: 'Clubs & Societies', icon: 'users' },
      { id: 'competitions', label: 'Competitions', icon: 'trophy' },
      { id: 'announcements', label: 'Announcements', icon: 'megaphone' },
      { id: 'calendar', label: 'Campus Calendar', icon: 'calendar' },
      { id: 'lost-found', label: 'Lost & Found', icon: 'search' },
      { id: 'notifications', label: 'Notifications', icon: 'bell', hasBadge: true },
    ],
    Administrator: [
      { id: 'home', label: 'Dashboard', icon: 'home' },
      { id: 'approvals', label: 'Event Approvals', icon: 'shield' },
      { id: 'directory', label: 'User Directory', icon: 'users' },
      { id: 'announcements', label: 'Campus Announcements', icon: 'megaphone' },
      { id: 'clubs', label: 'Clubs & Competitions', icon: 'trophy' },
      { id: 'calendar', label: 'Campus Calendar', icon: 'calendar' },
      { id: 'lost-found', label: 'Lost & Found', icon: 'search' },
      { id: 'feedback', label: 'Feedback Inbox', icon: 'message' },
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
      Pending: 'badge-peach',
      Rejected: 'badge-danger',
      Open: 'badge-purple',
      Resolved: 'badge-success',
      Reviewed: 'badge-success',
      Lost: 'badge-danger',
      Found: 'badge-sky',
    };
    return map[cat] || 'badge-purple';
  }

  document.addEventListener('DOMContentLoaded', () => {
    const root = document.getElementById('dashboard-app');
    if (!root || !window.CampusStore) return;

    const role = root.getAttribute('data-dashboard-role') || 'Student';
    let state = window.CampusStore.loadState();
    let activeView = 'home';
    let searchQuery = '';
    let activeFilter = 'All';
    let selectedCalendarDay = '2026-12-12';

    const profile = state.profiles[role] || state.profiles.Student;
    const navItems = ROLE_NAV[role] || ROLE_NAV.Student;

    // Populate topbar user chip
    const avatarEl = document.getElementById('user-avatar');
    const nameEl = document.getElementById('user-chip-name');
    const roleEl = document.getElementById('user-chip-role');
    if (avatarEl) avatarEl.textContent = profile.initials;
    if (nameEl) nameEl.textContent = profile.name;
    if (roleEl) roleEl.textContent = role;

    const sidebarEl = document.getElementById('dashboard-sidebar');
    const backdropEl = document.getElementById('sidebar-backdrop');
    const navContainer = document.getElementById('sidebar-nav');
    const contentEl = document.getElementById('dashboard-content');
    const topbarTitle = document.getElementById('topbar-title');
    const searchInput = document.getElementById('topbar-search-input');
    const notifDot = document.getElementById('topbar-notif-dot');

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

    function unreadCount() {
      return state.notifications.filter((n) => !n.read).length;
    }

    function renderSidebar() {
      const count = unreadCount();
      if (notifDot) {
        notifDot.textContent = count;
        notifDot.style.display = count > 0 ? 'grid' : 'none';
      }

      navContainer.innerHTML = navItems
        .map((item) => {
          const isActive = item.id === activeView;
          const badge = item.hasBadge && count > 0 ? `<span class="sidebar-link-badge">${count}</span>` : '';
          return `
            <button type="button" class="sidebar-link ${isActive ? 'is-active' : ''}" data-nav-id="${item.id}">
              ${svgIcon(item.icon)}
              <span>${escapeHtml(item.label)}</span>
              ${badge}
            </button>
          `;
        })
        .join('');

      navContainer.querySelectorAll('[data-nav-id]').forEach((btn) => {
        btn.addEventListener('click', () => {
          activeView = btn.getAttribute('data-nav-id');
          activeFilter = 'All';
          closeMobileSidebar();
          render();
        });
      });

      const currentNav = navItems.find((i) => i.id === activeView);
      if (topbarTitle && currentNav) {
        topbarTitle.textContent = currentNav.label;
      }
    }

    function openModal(title, bodyHtml) {
      const modal = document.getElementById('dashboard-modal');
      const modalTitle = document.getElementById('dashboard-modal-title');
      const modalBody = document.getElementById('dashboard-modal-body');
      if (!modal || !modalTitle || !modalBody) return;
      modalTitle.textContent = title;
      modalBody.innerHTML = bodyHtml;
      modal.classList.add('is-open');
    }

    function closeModal() {
      const modal = document.getElementById('dashboard-modal');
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
      return String(text).toLowerCase().includes(searchQuery);
    }

    function renderProfileCard() {
      const entries = Object.entries(profile).filter(
        ([k]) => !['name', 'initials'].includes(k)
      );
      const labelMap = {
        id: 'Institutional ID',
        email: 'Email',
        department: 'Department',
        year: 'Academic Standing',
        gpa: 'CGPA',
        advisor: 'Faculty Advisor',
        designation: 'Designation',
        office: 'Office',
        courses: 'Assigned Courses',
        committee: 'Committee',
        term: 'Active Term',
        clearance: 'Access Scope',
      };

      return `
        <section class="panel-card">
          <div class="panel-card-header">
            <h2 class="panel-card-title">${escapeHtml(role)} Profile</h2>
            <span class="badge badge-purple">Verified Demo</span>
          </div>
          <div class="profile-card-body">
            <div class="profile-summary-top">
              <div class="profile-avatar-lg">${escapeHtml(profile.initials)}</div>
              <div>
                <div style="font-family:var(--font-heading); font-weight:700; font-size:1.05rem; color:var(--dark-navy);">
                  ${escapeHtml(profile.name)}
                </div>
                <div style="font-size:0.84rem; color:var(--body-slate);">
                  ${escapeHtml(role)} &bull; ${escapeHtml(profile.id)}
                </div>
              </div>
            </div>
            <div class="profile-detail-list">
              ${entries
                .slice(0, 4)
                .map(
                  ([key, val]) => `
                  <div class="profile-detail-item">
                    <div class="profile-detail-label">${escapeHtml(labelMap[key] || key)}</div>
                    <div class="profile-detail-value">${escapeHtml(val)}</div>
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
      const approvedEvents = state.events.filter((e) => e.status === 'Approved');
      const registeredEvents = state.events.filter((e) => e.registered);
      const joinedClubs = state.clubs.filter((c) => c.joined);
      const pendingApprovals = state.events.filter((e) => e.status === 'Pending');

      const statsByRole = {
        Student: [
          { label: 'Upcoming Events', value: approvedEvents.length, tone: 'lavender', icon: 'calendar' },
          { label: 'My Registrations', value: registeredEvents.length, tone: 'sky', icon: 'ticket' },
          { label: 'Joined Clubs', value: joinedClubs.length, tone: 'pink', icon: 'users' },
          { label: 'Unread Alerts', value: unreadCount(), tone: 'peach', icon: 'bell' },
        ],
        Faculty: [
          { label: 'Active Courses', value: 2, tone: 'lavender', icon: 'book' },
          { label: 'Upcoming Events', value: approvedEvents.length, tone: 'sky', icon: 'calendar' },
          { label: 'Notices Published', value: state.announcements.length, tone: 'pink', icon: 'megaphone' },
          { label: 'Unread Alerts', value: unreadCount(), tone: 'peach', icon: 'bell' },
        ],
        'Student Coordinator': [
          { label: 'Managed Events', value: state.events.length, tone: 'lavender', icon: 'calendar' },
          { label: 'Participant RSVPs', value: state.participants.length, tone: 'sky', icon: 'list' },
          { label: 'Active Clubs', value: state.clubs.length, tone: 'pink', icon: 'users' },
          { label: 'Pending Approvals', value: pendingApprovals.length, tone: 'peach', icon: 'shield' },
        ],
        Administrator: [
          { label: 'Total Campus Users', value: '1,420', tone: 'lavender', icon: 'users' },
          { label: 'Pending Approvals', value: pendingApprovals.length, tone: 'peach', icon: 'shield' },
          { label: 'Upcoming Events', value: approvedEvents.length, tone: 'sky', icon: 'calendar' },
          { label: 'Feedback Items', value: state.feedback.length, tone: 'pink', icon: 'message' },
        ],
      };

      const cards = statsByRole[role] || statsByRole.Student;

      return `
        <section class="welcome-banner">
          <div>
            <h2 class="welcome-title">Welcome back, ${escapeHtml(profile.name)}!</h2>
            <p class="welcome-subtitle">
              Here is your ${escapeHtml(role)} overview for CampusConnect — ${approvedEvents.length} upcoming campus events are scheduled this month.
            </p>
          </div>
          <div style="display:flex; gap:10px; flex-wrap:wrap;">
            <button type="button" class="btn-pill-primary btn-sm" data-jump-view="events">Browse Campus Events</button>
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
              <h2 class="panel-card-title">Upcoming Campus Events</h2>
              <button type="button" class="text-link-btn" data-jump-view="events">View all &rarr;</button>
            </div>
            <div class="item-stack">
              ${approvedEvents
                .slice(0, 3)
                .map(
                  (ev) => `
                  <article class="list-row-card">
                    <div>
                      <div style="display:flex; align-items:center; gap:8px; margin-bottom:4px;">
                        <span class="badge ${categoryBadgeClass(ev.category)}">${escapeHtml(ev.category)}</span>
                        <span style="font-size:0.78rem; color:var(--body-slate);">${escapeHtml(ev.dateLabel)} &bull; ${escapeHtml(ev.venue)}</span>
                      </div>
                      <div style="font-family:var(--font-heading); font-weight:600; color:var(--dark-navy);">${escapeHtml(ev.title)}</div>
                    </div>
                    <button type="button" class="btn-secondary btn-sm" data-event-details="${ev.id}">Details</button>
                  </article>
                `
                )
                .join('')}
            </div>
          </section>

          ${renderProfileCard()}
        </div>

        <section class="panel-card">
          <div class="panel-card-header">
            <h2 class="panel-card-title">Latest Campus Announcements</h2>
            <button type="button" class="text-link-btn" data-jump-view="announcements">View all &rarr;</button>
          </div>
          <div class="cards-grid-2">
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
                  <p>${escapeHtml(ann.summary)}</p>
                </article>
              `
              )
              .join('')}
          </div>
        </section>
      `;
    }

    function renderAnnouncements() {
      const categories = ['All', 'Academic', 'Event', 'Department', 'Campus'];
      const canPost = role !== 'Student';
      const items = state.announcements.filter(
        (a) => (activeFilter === 'All' || a.category === activeFilter) && matchesSearch(`${a.title} ${a.summary} ${a.author}`)
      );

      return `
        <div class="filter-bar">
          <div class="filter-pills">
            ${categories
              .map((cat) => `<button type="button" class="filter-pill ${activeFilter === cat ? 'is-active' : ''}" data-filter="${cat}">${cat}</button>`)
              .join('')}
          </div>
          ${canPost ? '<button type="button" class="btn-pill-primary btn-sm" id="open-post-announcement">+ Publish Announcement</button>' : ''}
        </div>

        <div class="item-stack">
          ${
            items.length
              ? items
                  .map(
                    (ann) => `
                  <article class="panel-card">
                    <div style="display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:10px; margin-bottom:8px;">
                      <div style="display:flex; align-items:center; gap:8px;">
                        <span class="badge ${categoryBadgeClass(ann.category)}">${escapeHtml(ann.category)}</span>
                        ${ann.pinned ? '<span class="badge badge-sky">Pinned</span>' : ''}
                      </div>
                      <span style="font-size:0.82rem; color:var(--body-slate);">${escapeHtml(ann.date)} &bull; ${escapeHtml(ann.author)}</span>
                    </div>
                    <h3 style="margin:0 0 6px; font-family:var(--font-heading); font-size:1.08rem; color:var(--dark-navy);">${escapeHtml(ann.title)}</h3>
                    <p style="margin:0; color:var(--body-slate); font-size:0.92rem;">${escapeHtml(ann.summary)}</p>
                  </article>
                `
                  )
                  .join('')
              : '<div class="empty-state">No announcements match your filter.</div>'
          }
        </div>
      `;
    }

    function renderEvents() {
      const categories = ['All', 'Technical', 'Cultural', 'Academic', 'Workshop'];
      const canCreate = role === 'Faculty' || role === 'Student Coordinator';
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
                  .map(
                    (ev) => `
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
                          ? `<button type="button" class="${ev.registered ? 'btn-outline-danger' : 'btn-pill-primary btn-sm'}" data-toggle-rsvp="${ev.id}">
                              ${ev.registered ? 'Cancel RSVP' : 'Register'}
                            </button>`
                          : ''
                      }
                    </div>
                  </article>
                `
                  )
                  .join('')
              : '<div class="empty-state" style="grid-column:1/-1;">No campus events match your filter.</div>'
          }
        </div>
      `;
    }

    function renderRegistrations() {
      const regEvents = state.events.filter((e) => e.registered && matchesSearch(e.title));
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
                        <button type="button" class="btn-outline-danger" data-toggle-rsvp="${ev.id}">Cancel</button>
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
                        <div style="font-size:0.82rem; color:var(--body-slate);">Deadline: ${escapeHtml(comp.deadline)} &bull; ${escapeHtml(comp.teamSize)}</div>
                      </div>
                      <button type="button" class="btn-outline-danger" data-toggle-comp="${comp.id}">Withdraw</button>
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

    function renderClubs() {
      const clubs = state.clubs.filter((c) => matchesSearch(`${c.name} ${c.category} ${c.description}`));
      return `
        <div class="cards-grid-2">
          ${clubs
            .map(
              (club) => `
              <article class="preview-card">
                <div style="display:flex; align-items:center; justify-content:space-between; gap:8px;">
                  <span class="badge ${categoryBadgeClass(club.category)}">${escapeHtml(club.category)}</span>
                  <span style="font-size:0.82rem; font-weight:600; color:var(--body-slate);">${club.members} members</span>
                </div>
                <h3>${escapeHtml(club.name)}</h3>
                <p>${escapeHtml(club.description)}</p>
                <div class="preview-meta">
                  <span>Lead: ${escapeHtml(club.coordinator)}</span>
                  <span>${escapeHtml(club.schedule)}</span>
                </div>
                ${
                  role === 'Student'
                    ? `<div style="margin-top:8px;">
                        <button type="button" class="${club.joined ? 'btn-secondary btn-sm' : 'btn-pill-primary btn-sm'}" data-toggle-club="${club.id}">
                          ${club.joined ? 'Joined &bull; Leave Club' : 'Join Club'}
                        </button>
                      </div>`
                    : ''
                }
              </article>
            `
            )
            .join('')}
        </div>
        ${
          role === 'Administrator'
            ? `<section class="panel-card"><div class="panel-card-header"><h2 class="panel-card-title">Active Competitions Overview</h2></div>${renderCompetitionsCards()}</section>`
            : ''
        }
      `;
    }

    function renderCompetitionsCards() {
      const comps = state.competitions.filter((c) => matchesSearch(`${c.title} ${c.category} ${c.description}`));
      return `
        <div class="cards-grid-3">
          ${comps
            .map(
              (comp) => `
              <article class="preview-card">
                <div style="display:flex; align-items:center; justify-content:space-between; gap:8px;">
                  <span class="badge ${categoryBadgeClass(comp.category)}">${escapeHtml(comp.category)}</span>
                  <span style="font-size:0.8rem; font-weight:600; color:var(--purple-700);">${escapeHtml(comp.deadline)}</span>
                </div>
                <h3>${escapeHtml(comp.title)}</h3>
                <p>${escapeHtml(comp.description)}</p>
                <div class="preview-meta">
                  <span>Team: ${escapeHtml(comp.teamSize)}</span>
                  <span>Award: ${escapeHtml(comp.prize)}</span>
                </div>
                ${
                  role === 'Student'
                    ? `<div style="margin-top:8px;">
                        <button type="button" class="${comp.registered ? 'btn-secondary btn-sm' : 'btn-pill-primary btn-sm'}" data-toggle-comp="${comp.id}">
                          ${comp.registered ? 'Registered &bull; Withdraw' : 'Register Now'}
                        </button>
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
      // December 2026 starts on Tuesday (offset 2 if Sun=0)
      const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
      const offset = 2;
      const daysInMonth = 31;
      const dayCells = [];

      for (let i = 0; i < offset; i += 1) {
        dayCells.push('<div class="calendar-day is-empty"></div>');
      }
      for (let d = 1; d <= daysInMonth; d += 1) {
        const iso = `2026-12-${String(d).padStart(2, '0')}`;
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
              <h2 class="panel-card-title">December 2026</h2>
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
                  : '<div class="empty-state">No scheduled items on this date. Select a highlighted date to inspect details.</div>'
              }
            </div>
            <div style="margin-top:20px;">
              <h3 style="margin:0 0 10px; font-family:var(--font-heading); font-size:0.94rem; color:var(--dark-navy);">All Month Highlights</h3>
              <div class="item-stack">
                ${state.calendarItems
                  .map(
                    (ci) => `
                    <div style="display:flex; justify-content:space-between; gap:8px; font-size:0.84rem; padding:8px 0; border-bottom:1px solid #f1f5f9;">
                      <span style="font-weight:600; color:var(--dark-navy);">${escapeHtml(ci.title)}</span>
                      <span style="color:var(--body-slate); white-space:nowrap;">${escapeHtml(ci.date.slice(5))}</span>
                    </div>
                  `
                  )
                  .join('')}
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
          ${items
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
            .join('')}
        </div>
      `;
    }

    function renderGallery() {
      const items = state.gallery.filter((g) => matchesSearch(`${g.title} ${g.category} ${g.caption}`));
      return `
        <div class="cards-grid-2">
          ${items
            .map(
              (g) => `
              <article class="gallery-card">
                <div class="gallery-thumb" style="background-color:${g.bg};">
                  <svg width="190" height="120" viewBox="0 0 190 120" fill="none" aria-hidden="true">
                    <rect x="12" y="14" width="166" height="92" rx="16" fill="#FFFFFF" />
                    <circle cx="52" cy="52" r="18" fill="${g.bg}" stroke="${g.accent}" stroke-width="2.5" />
                    <path d="M84 44H154M84 58H136" stroke="#171B50" stroke-width="3" stroke-linecap="round" />
                    <rect x="34" y="82" width="122" height="10" rx="5" fill="${g.accent}" opacity="0.22" />
                    <rect x="34" y="82" width="76" height="10" rx="5" fill="${g.accent}" />
                  </svg>
                </div>
                <div class="gallery-body">
                  <div style="display:flex; align-items:center; justify-content:space-between; gap:8px;">
                    <span class="badge badge-purple">${escapeHtml(g.category)}</span>
                    <span style="font-size:0.78rem; color:var(--body-slate);">${escapeHtml(g.date)}</span>
                  </div>
                  <h3 style="margin:0; font-family:var(--font-heading); font-size:1.05rem; color:var(--dark-navy);">${escapeHtml(g.title)}</h3>
                  <p style="margin:0; font-size:0.88rem; color:var(--body-slate);">${escapeHtml(g.caption)}</p>
                  <div>
                    <button type="button" class="btn-secondary btn-sm" style="margin-top:6px;" data-gallery-view="${g.id}">Inspect Highlight</button>
                  </div>
                </div>
              </article>
            `
            )
            .join('')}
        </div>
      `;
    }

    function renderNotifications() {
      const items = state.notifications.filter((n) => matchesSearch(`${n.title} ${n.detail}`));
      return `
        <div class="filter-bar">
          <div style="font-size:0.9rem; color:var(--body-slate);">
            You have <strong style="color:var(--purple-700);">${unreadCount()}</strong> unread notifications.
          </div>
          <button type="button" class="btn-secondary btn-sm" id="mark-all-read-btn">Mark All as Read</button>
        </div>

        <div class="item-stack">
          ${items
            .map(
              (n) => `
              <article class="list-row-card ${n.read ? '' : 'is-unread'}">
                <div>
                  <div style="display:flex; align-items:center; gap:8px; margin-bottom:4px;">
                    <span class="badge ${n.read ? 'badge-sky' : 'badge-purple'}">${escapeHtml(n.category)}</span>
                    <span style="font-size:0.78rem; color:var(--body-slate);">${escapeHtml(n.time)}</span>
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
            .join('')}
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
              ${state.feedback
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
                .join('')}
            </div>
          </section>
        </div>
      `;
    }

    function renderFacultyCourses() {
      return `
        <div class="cards-grid-2">
          <article class="preview-card">
            <span class="badge badge-purple">Semester 6 • CSE</span>
            <h3>CS302 — Distributed Systems</h3>
            <p>68 enrolled students &bull; Next lecture: Tomorrow at 10:00 AM in Room B-204. Lab 4 grading is 82% complete.</p>
          </article>
          <article class="preview-card">
            <span class="badge badge-sky">Semester 8 • Elective</span>
            <h3>CS410 — Cloud Architecture Lab</h3>
            <p>44 enrolled students &bull; Mentoring 12 capstone teams preparing posters for the Dec 20 Research Expo.</p>
          </article>
        </div>
        <section class="panel-card">
          <div class="panel-card-header">
            <h2 class="panel-card-title">Club Advisory Assignments</h2>
          </div>
          <div class="item-stack">
            ${state.clubs
              .slice(0, 2)
              .map(
                (c) => `
                <div class="list-row-card">
                  <div>
                    <div style="font-family:var(--font-heading); font-weight:600; color:var(--dark-navy);">${escapeHtml(c.name)}</div>
                    <div style="font-size:0.84rem; color:var(--body-slate);">Student Lead: ${escapeHtml(c.coordinator)} &bull; ${c.members} active members</div>
                  </div>
                  <span class="badge badge-success">Active Advisory</span>
                </div>
              `
              )
              .join('')}
          </div>
        </section>
      `;
    }

    function renderParticipants() {
      const list = state.participants.filter((p) => matchesSearch(`${p.name} ${p.id} ${p.event} ${p.dept}`));
      return `
        <section class="panel-card">
          <div class="panel-card-header">
            <h2 class="panel-card-title">Event Participant Check-Ins</h2>
            <span class="badge badge-purple">${list.length} Participants</span>
          </div>
          <div class="table-wrap">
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
                    (p, idx) => `
                    <tr>
                      <td><strong>${escapeHtml(p.name)}</strong></td>
                      <td>${escapeHtml(p.id)}</td>
                      <td>${escapeHtml(p.dept)}</td>
                      <td>${escapeHtml(p.event)}</td>
                      <td><span class="badge ${p.checkedIn ? 'badge-success' : 'badge-peach'}">${p.checkedIn ? 'Checked In' : 'Registered'}</span></td>
                      <td>
                        <button type="button" class="btn-secondary btn-sm" data-toggle-checkin="${idx}">
                          ${p.checkedIn ? 'Undo' : 'Check In'}
                        </button>
                      </td>
                    </tr>
                  `
                  )
                  .join('')}
              </tbody>
            </table>
          </div>
        </section>
      `;
    }

    function renderApprovals() {
      const events = state.events.filter((e) => matchesSearch(`${e.title} ${e.organizer} ${e.status}`));
      return `
        <section class="panel-card">
          <div class="panel-card-header">
            <h2 class="panel-card-title">Campus Event Proposals &amp; Approvals</h2>
          </div>
          <div class="item-stack">
            ${events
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
              .join('')}
          </div>
        </section>
      `;
    }

    function renderDirectory() {
      const rolesFilter = ['All', 'Student', 'Faculty', 'Student Coordinator', 'Administrator'];
      const users = state.directory.filter(
        (u) => (activeFilter === 'All' || u.role === activeFilter) && matchesSearch(`${u.name} ${u.email} ${u.id} ${u.dept}`)
      );

      return `
        <div class="filter-bar">
          <div class="filter-pills">
            ${rolesFilter
              .map((r) => `<button type="button" class="filter-pill ${activeFilter === r ? 'is-active' : ''}" data-filter="${r}">${r}</button>`)
              .join('')}
          </div>
        </div>
        <section class="panel-card">
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Role</th>
                  <th>ID</th>
                  <th>Department</th>
                  <th>Email</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                ${users
                  .map(
                    (u) => `
                    <tr>
                      <td><strong>${escapeHtml(u.name)}</strong></td>
                      <td><span class="badge badge-purple">${escapeHtml(u.role)}</span></td>
                      <td>${escapeHtml(u.id)}</td>
                      <td>${escapeHtml(u.dept)}</td>
                      <td>${escapeHtml(u.email)}</td>
                      <td><span class="badge badge-success">${escapeHtml(u.status)}</span></td>
                    </tr>
                  `
                  )
                  .join('')}
              </tbody>
            </table>
          </div>
        </section>
      `;
    }

    function bindContentActions() {
      contentEl.querySelectorAll('[data-jump-view]').forEach((btn) => {
        btn.addEventListener('click', () => {
          activeView = btn.getAttribute('data-jump-view');
          activeFilter = 'All';
          render();
        });
      });

      contentEl.querySelectorAll('[data-filter]').forEach((btn) => {
        btn.addEventListener('click', () => {
          activeFilter = btn.getAttribute('data-filter');
          renderContent();
        });
      });

      contentEl.querySelectorAll('[data-event-details]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const ev = state.events.find((e) => e.id === btn.getAttribute('data-event-details'));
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

      contentEl.querySelectorAll('[data-event-pass]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const ev = state.events.find((e) => e.id === btn.getAttribute('data-event-pass'));
          if (!ev) return;
          openModal(
            'Digital Event Pass',
            `
              <div style="padding:18px; border-radius:16px; background:var(--bg-lavender-soft); border:1px dashed var(--purple-400); text-align:center;">
                <span class="badge badge-success">Confirmed Attendee</span>
                <h3 style="margin:10px 0 4px; font-family:var(--font-heading); color:var(--dark-navy);">${escapeHtml(ev.title)}</h3>
                <p style="margin:0 0 12px; color:var(--body-slate); font-size:0.88rem;">${escapeHtml(ev.dateLabel)} &bull; ${escapeHtml(ev.venue)}</p>
                <div style="font-family:var(--font-heading); font-size:1.25rem; font-weight:700; color:var(--purple-700); letter-spacing:0.08em;">
                  PASS #CC-${ev.id.toUpperCase()}-${profile.id.slice(-4)}
                </div>
                <div style="font-size:0.8rem; color:var(--body-slate); margin-top:6px;">Issued to ${escapeHtml(profile.name)} (${escapeHtml(profile.id)})</div>
              </div>
            `
          );
        });
      });

      contentEl.querySelectorAll('[data-toggle-rsvp]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const ev = state.events.find((e) => e.id === btn.getAttribute('data-toggle-rsvp'));
          if (!ev) return;
          ev.registered = !ev.registered;
          ev.registeredCount += ev.registered ? 1 : -1;
          window.CampusStore.saveState(state);
          render();
        });
      });

      contentEl.querySelectorAll('[data-toggle-club]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const club = state.clubs.find((c) => c.id === btn.getAttribute('data-toggle-club'));
          if (!club) return;
          club.joined = !club.joined;
          club.members += club.joined ? 1 : -1;
          window.CampusStore.saveState(state);
          render();
        });
      });

      contentEl.querySelectorAll('[data-toggle-comp]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const comp = state.competitions.find((c) => c.id === btn.getAttribute('data-toggle-comp'));
          if (!comp) return;
          comp.registered = !comp.registered;
          window.CampusStore.saveState(state);
          render();
        });
      });

      contentEl.querySelectorAll('[data-cal-day]').forEach((btn) => {
        btn.addEventListener('click', () => {
          selectedCalendarDay = btn.getAttribute('data-cal-day');
          renderContent();
        });
      });

      contentEl.querySelectorAll('[data-mark-read]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const notif = state.notifications.find((n) => n.id === btn.getAttribute('data-mark-read'));
          if (!notif) return;
          notif.read = true;
          window.CampusStore.saveState(state);
          render();
        });
      });

      const markAllBtn = document.getElementById('mark-all-read-btn');
      if (markAllBtn) {
        markAllBtn.addEventListener('click', () => {
          state.notifications.forEach((n) => {
            n.read = true;
          });
          window.CampusStore.saveState(state);
          render();
        });
      }

      contentEl.querySelectorAll('[data-gallery-view]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const g = state.gallery.find((x) => x.id === btn.getAttribute('data-gallery-view'));
          if (!g) return;
          openModal(
            g.title,
            `
              <div style="border-radius:16px; padding:24px; background:${g.bg}; text-align:center; margin-bottom:14px;">
                <span class="badge badge-purple">${escapeHtml(g.category)}</span>
                <div style="font-family:var(--font-heading); font-weight:700; font-size:1.2rem; color:var(--dark-navy); margin-top:10px;">${escapeHtml(g.title)}</div>
                <div style="font-size:0.84rem; color:var(--body-slate); margin-top:4px;">${escapeHtml(g.date)}</div>
              </div>
              <p style="margin:0; color:var(--body-slate); font-size:0.92rem;">${escapeHtml(g.caption)}</p>
            `
          );
        });
      });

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
          const form = document.getElementById('lf-report-form');
          if (form) {
            form.addEventListener('submit', (e) => {
              e.preventDefault();
              const itemVal = document.getElementById('lf-item').value.trim();
              const locVal = document.getElementById('lf-loc').value.trim();
              const contactVal = document.getElementById('lf-contact').value.trim();
              if (!itemVal || !locVal || !contactVal) return;

              state.lostAndFound.unshift({
                id: `lf-${Date.now()}`,
                type: document.getElementById('lf-type').value,
                item: itemVal,
                location: locVal,
                date: 'Dec 04, 2026',
                contact: contactVal,
                status: 'Open',
              });
              window.CampusStore.saveState(state);
              closeModal();
              renderContent();
            });
          }
        });
      }

      contentEl.querySelectorAll('[data-resolve-lf]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const item = state.lostAndFound.find((x) => x.id === btn.getAttribute('data-resolve-lf'));
          if (!item) return;
          item.status = 'Resolved';
          window.CampusStore.saveState(state);
          renderContent();
        });
      });

      const fbForm = document.getElementById('feedback-submit-form');
      if (fbForm) {
        fbForm.addEventListener('submit', (e) => {
          e.preventDefault();
          const subject = document.getElementById('fb-subject').value.trim();
          const message = document.getElementById('fb-message').value.trim();
          if (!subject || !message) return;

          state.feedback.unshift({
            id: `fb-${Date.now()}`,
            subject,
            category: document.getElementById('fb-category').value,
            rating: Number(document.getElementById('fb-rating').value),
            author: `${profile.name} (${role})`,
            date: 'Dec 04, 2026',
            status: 'Pending',
            message,
          });
          window.CampusStore.saveState(state);
          renderContent();
        });
      }

      contentEl.querySelectorAll('[data-review-fb]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const fb = state.feedback.find((f) => f.id === btn.getAttribute('data-review-fb'));
          if (!fb) return;
          fb.status = 'Reviewed';
          window.CampusStore.saveState(state);
          renderContent();
        });
      });

      const postAnnBtn = document.getElementById('open-post-announcement');
      if (postAnnBtn) {
        postAnnBtn.addEventListener('click', () => {
          openModal(
            'Publish Announcement',
            `
              <form id="post-ann-form" class="registration-form">
                <div class="field-group">
                  <label for="ann-title" class="field-label">Headline <span class="required-mark">*</span></label>
                  <input type="text" id="ann-title" class="form-control" style="padding-left:14px;" required />
                </div>
                <div class="field-group">
                  <label for="ann-cat" class="field-label">Category</label>
                  <select id="ann-cat" class="form-control" style="padding-left:14px;">
                    <option value="Academic">Academic</option>
                    <option value="Department">Department</option>
                    <option value="Event">Event</option>
                    <option value="Campus">Campus</option>
                  </select>
                </div>
                <div class="field-group">
                  <label for="ann-summary" class="field-label">Details <span class="required-mark">*</span></label>
                  <textarea id="ann-summary" class="form-control" style="height:100px; padding:12px 14px;" required></textarea>
                </div>
                <button type="submit" class="btn-pill-primary">Publish Now</button>
              </form>
            `
          );
          const form = document.getElementById('post-ann-form');
          if (form) {
            form.addEventListener('submit', (e) => {
              e.preventDefault();
              const title = document.getElementById('ann-title').value.trim();
              const summary = document.getElementById('ann-summary').value.trim();
              if (!title || !summary) return;
              state.announcements.unshift({
                id: `ann-${Date.now()}`,
                title,
                category: document.getElementById('ann-cat').value,
                author: profile.name,
                role,
                date: 'Dec 04, 2026',
                summary,
                pinned: false,
              });
              window.CampusStore.saveState(state);
              closeModal();
              renderContent();
            });
          }
        });
      }

      const createEvtBtn = document.getElementById('open-create-event');
      if (createEvtBtn) {
        createEvtBtn.addEventListener('click', () => {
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
                <div class="field-group">
                  <label for="evt-desc" class="field-label">Description <span class="required-mark">*</span></label>
                  <textarea id="evt-desc" class="form-control" style="height:90px; padding:12px 14px;" required></textarea>
                </div>
                <button type="submit" class="btn-pill-primary">Submit Proposal</button>
              </form>
            `
          );
          const form = document.getElementById('create-evt-form');
          if (form) {
            form.addEventListener('submit', (e) => {
              e.preventDefault();
              const title = document.getElementById('evt-title').value.trim();
              const venue = document.getElementById('evt-venue').value.trim();
              const description = document.getElementById('evt-desc').value.trim();
              if (!title || !venue || !description) return;
              state.events.unshift({
                id: `evt-${Date.now()}`,
                title,
                category: document.getElementById('evt-cat').value,
                date: '2026-12-28',
                dateLabel: 'Dec 28, 2026',
                time: '2:00 PM – 4:30 PM',
                venue,
                organizer: profile.name,
                capacity: 150,
                registeredCount: 0,
                registered: false,
                status: 'Pending',
                description,
              });
              window.CampusStore.saveState(state);
              closeModal();
              renderContent();
            });
          }
        });
      }

      contentEl.querySelectorAll('[data-toggle-checkin]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const idx = Number(btn.getAttribute('data-toggle-checkin'));
          if (state.participants[idx]) {
            state.participants[idx].checkedIn = !state.participants[idx].checkedIn;
            window.CampusStore.saveState(state);
            renderContent();
          }
        });
      });

      contentEl.querySelectorAll('[data-approve-event]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const [id, status] = btn.getAttribute('data-approve-event').split('|');
          const ev = state.events.find((e) => e.id === id);
          if (!ev) return;
          ev.status = status;
          window.CampusStore.saveState(state);
          renderContent();
        });
      });
    }

    function renderContent() {
      const views = {
        home: renderHome,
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
        courses: renderFacultyCourses,
        participants: renderParticipants,
        approvals: renderApprovals,
        directory: renderDirectory,
      };

      const renderer = views[activeView] || renderHome;
      contentEl.innerHTML = renderer();
      bindContentActions();
    }

    function render() {
      renderSidebar();
      renderContent();
    }

    render();
  });
})();
