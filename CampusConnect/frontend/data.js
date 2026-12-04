/**
 * CampusConnect — Backend API Client & Empty State Factory
 * Uses server-side express-session cookies (credentials: 'include') as the source of truth.
 */
(() => {
  'use strict';

  // Clean up any legacy demo state previously stored in browser storage
  try {
    localStorage.removeItem('campusconnect_demo_state_v1');
    sessionStorage.removeItem('campusconnect_active_role');
    sessionStorage.removeItem('campusconnect_active_email');
  } catch {
    // Ignore storage access errors
  }

  function resolveApiBase() {
    if (window.CAMPUSCONNECT_API_BASE) {
      return window.CAMPUSCONNECT_API_BASE.replace(/\/+$/, '');
    }
    if (window.location.port === '5000') {
      return '/api';
    }
    const protocol = window.location.protocol === 'https:' ? 'https:' : 'http:';
    const host = window.location.hostname || 'localhost';
    return `${protocol}//${host}:5000/api`;
  }

  const API_BASE = resolveApiBase();

  async function request(path, options = {}) {
    const { method = 'GET', body = null, headers = {} } = options;
    const fetchOptions = {
      method,
      credentials: 'include',
      headers: {
        ...headers,
      },
    };

    if (body !== null) {
      fetchOptions.headers['Content-Type'] = 'application/json';
      fetchOptions.body = JSON.stringify(body);
    }

    const response = await fetch(`${API_BASE}${path}`, fetchOptions);
    let payload = null;
    try {
      payload = await response.json();
    } catch {
      payload = { success: false, message: 'Invalid response from server.' };
    }

    if (!response.ok || (payload && payload.success === false)) {
      const error = new Error(payload?.message || `Request failed (${response.status})`);
      error.status = response.status;
      error.payload = payload;
      throw error;
    }

    return payload;
  }

  function createEmptyState() {
    return {
      user: null,
      stats: {
        totalUsers: 0,
        facultyCount: 0,
        studentCount: 0,
        coordinatorCount: 0,
        upcomingEvents: 0,
        pendingApprovals: 0,
        feedbackCount: 0,
        activeClubs: 0,
      },
      users: [],
      announcements: [],
      events: [],
      registrations: [],
      clubs: [],
      clubRequests: [],
      competitions: [],
      calendarItems: [],
      lostAndFound: [],
      notifications: [],
      unreadNotifications: 0,
      feedback: [],
      participants: [],
      courses: [],
      mentoringSessions: [],
      mentoringRegistrations: [],
      facultyStudents: [],
      facultyCoordinators: [],
      coordinatorStats: {
        assignedEvents: 0,
        upcomingEvents: 0,
        totalParticipants: 0,
        pendingTasks: 0,
        unreadNotifications: 0,
      },
    };
  }

  window.CampusAPI = {
    API_BASE,
    request,
    createEmptyState,
  };
})();
