/**
 * CampusConnect — Local Sample Data & Frontend Demo State Store
 * Frontend-only demonstration data persisted in localStorage.
 */
(() => {
  'use strict';

  const STORAGE_KEY = 'campusconnect_demo_state_v1';

  const DEFAULT_DATA = {
    profiles: {
      Student: {
        name: 'Aarav Mehta',
        initials: 'AM',
        id: 'STU-2026-1042',
        email: 'student@campusconnect.edu',
        department: 'Computer Science & Engineering',
        year: '3rd Year • Semester 6',
        gpa: '9.14 CGPA',
        advisor: 'Dr. Evelyn Carter',
      },
      Faculty: {
        name: 'Dr. Evelyn Carter',
        initials: 'EC',
        id: 'FAC-2026-0418',
        email: 'faculty@campusconnect.edu',
        department: 'Computer Science & Engineering',
        designation: 'Associate Professor',
        office: 'Academic Block B • Room 312',
        courses: 'CS302 Distributed Systems, CS410 Cloud Lab',
      },
      'Student Coordinator': {
        name: 'Riya Sharma',
        initials: 'RS',
        id: 'CRD-2026-0215',
        email: 'coordinator@campusconnect.edu',
        department: 'Information Technology',
        committee: 'ACM Student Chapter & TechFest Lead',
        term: '2026–2027 Academic Term',
        advisor: 'Dr. Evelyn Carter',
      },
      Administrator: {
        name: 'Marcus Vance',
        initials: 'MV',
        id: 'ADM-2026-0109',
        email: 'admin@campusconnect.edu',
        designation: 'University Registrar',
        office: 'Administration Hall • Suite 101',
        clearance: 'Institutional Governance',
      },
    },

    announcements: [
      {
        id: 'ann-1',
        title: 'Winter Semester Exam Schedule Published',
        category: 'Academic',
        author: 'Office of the Registrar',
        role: 'Administrator',
        date: 'Dec 04, 2026',
        summary: 'Final timetable for December 2026 end-semester theory and laboratory examinations is now live on the Campus Calendar.',
        pinned: true,
      },
      {
        id: 'ann-2',
        title: 'AI & Cloud Systems Summit Registrations Open',
        category: 'Event',
        author: 'ACM Student Chapter',
        role: 'Student Coordinator',
        date: 'Dec 03, 2026',
        summary: 'Reserve your seat for hands-on cloud labs and keynote talks on Dec 12 at the Main Auditorium. Limited to 240 seats.',
        pinned: false,
      },
      {
        id: 'ann-3',
        title: 'CS302 Cloud Lab Submission Extended to Dec 10',
        category: 'Department',
        author: 'Dr. Evelyn Carter',
        role: 'Faculty',
        date: 'Dec 02, 2026',
        summary: 'Students in Computer Science Semester 6 have an additional 48 hours to finalize Docker Compose deployment reports.',
        pinned: false,
      },
      {
        id: 'ann-4',
        title: 'Central Library Extended Study Hours',
        category: 'Campus',
        author: 'Campus Operations',
        role: 'Administrator',
        date: 'Dec 01, 2026',
        summary: 'From Dec 07 to Dec 23, the Central Library reading hall will remain open until 11:30 PM with shuttle service.',
        pinned: false,
      },
    ],

    events: [
      {
        id: 'evt-1',
        title: 'AI & Cloud Systems Summit 2026',
        category: 'Technical',
        date: '2026-12-12',
        dateLabel: 'Dec 12, 2026',
        time: '10:00 AM – 4:30 PM',
        venue: 'Main Auditorium',
        organizer: 'ACM Coding Chapter',
        capacity: 240,
        registeredCount: 186,
        registered: true,
        status: 'Approved',
        description: 'Keynotes from cloud architects, live Kubernetes workshop, and faculty-mentored AI architecture showcase.',
      },
      {
        id: 'evt-2',
        title: 'Winter Harmony Cultural Night',
        category: 'Cultural',
        date: '2026-12-16',
        dateLabel: 'Dec 16, 2026',
        time: '6:00 PM – 9:30 PM',
        venue: 'Open Air Amphitheatre',
        organizer: 'Music & Performing Arts Club',
        capacity: 400,
        registeredCount: 312,
        registered: false,
        status: 'Approved',
        description: 'An evening showcase featuring campus bands, classical fusion ensembles, and student theater performances.',
      },
      {
        id: 'evt-3',
        title: 'Annual Research Poster Expo',
        category: 'Academic',
        date: '2026-12-20',
        dateLabel: 'Dec 20, 2026',
        time: '9:30 AM – 2:00 PM',
        venue: 'Innovation Atrium',
        organizer: 'Office of Research & Faculty Council',
        capacity: 180,
        registeredCount: 124,
        registered: true,
        status: 'Approved',
        description: 'Undergraduate and faculty research teams present prototypes, robotics demos, and peer-reviewed posters.',
      },
      {
        id: 'evt-4',
        title: 'Robotics Autonomous Rover Demo',
        category: 'Technical',
        date: '2026-12-22',
        dateLabel: 'Dec 22, 2026',
        time: '3:00 PM – 5:30 PM',
        venue: 'Engineering Courtyard',
        organizer: 'Robotics Guild',
        capacity: 150,
        registeredCount: 94,
        registered: false,
        status: 'Approved',
        description: 'Live obstacle-course demonstration of student-built autonomous rovers and telemetry dashboards.',
      },
      {
        id: 'evt-5',
        title: 'Campus Sustainability & Green Hackathon',
        category: 'Workshop',
        date: '2026-12-27',
        dateLabel: 'Dec 27, 2026',
        time: '11:00 AM – 5:00 PM',
        venue: 'Seminar Hall C',
        organizer: 'Eco Campus Society',
        capacity: 120,
        registeredCount: 58,
        registered: false,
        status: 'Pending',
        description: 'Student ideation sprint focused on campus energy monitoring, zero-waste dining, and smart transit.',
      },
    ],

    clubs: [
      {
        id: 'club-1',
        name: 'ACM Coding Chapter',
        category: 'Technical',
        members: 342,
        coordinator: 'Riya Sharma',
        schedule: 'Wednesdays • 5:00 PM',
        joined: true,
        description: 'Competitive programming, open-source sprints, and system design peer workshops.',
      },
      {
        id: 'club-2',
        name: 'Robotics & Automation Guild',
        category: 'Engineering',
        members: 184,
        coordinator: 'Kabir Nair',
        schedule: 'Fridays • 4:30 PM',
        joined: false,
        description: 'Hands-on embedded systems, ROS navigation, drone avionics, and inter-college robotics builds.',
      },
      {
        id: 'club-3',
        name: 'Literary & Debate Society',
        category: 'Arts & Culture',
        members: 215,
        coordinator: 'Ananya Verma',
        schedule: 'Tuesdays • 5:30 PM',
        joined: true,
        description: 'Parliamentary debates, creative writing circles, campus magazine publishing, and public speaking.',
      },
      {
        id: 'club-4',
        name: 'Eco Campus Society',
        category: 'Community',
        members: 146,
        coordinator: 'Dev Patel',
        schedule: 'Saturdays • 10:00 AM',
        joined: false,
        description: 'Campus green audits, solar awareness drives, and community sustainability workshops.',
      },
    ],

    competitions: [
      {
        id: 'comp-1',
        title: 'CampusHack 2026 (24-Hour Hackathon)',
        category: 'Hackathon',
        deadline: 'Dec 14, 2026',
        teamSize: '2–4 Members',
        prize: '$2,500 Innovation Grant',
        registered: true,
        description: 'Build campus productivity, sustainability, or edtech prototypes in 24 hours with faculty mentors.',
      },
      {
        id: 'comp-2',
        title: 'Inter-Department Debate Cup',
        category: 'Oratory',
        deadline: 'Dec 18, 2026',
        teamSize: '2 Members',
        prize: 'Chancellor’s Trophy + Medals',
        registered: false,
        description: 'British Parliamentary format debate covering AI ethics, urban policy, and higher education.',
      },
      {
        id: 'comp-3',
        title: 'Product & UI Design Sprint',
        category: 'Design',
        deadline: 'Dec 23, 2026',
        teamSize: 'Solo or Duo',
        prize: 'Design Fellowship + $800',
        registered: false,
        description: 'Redesign an everyday student service experience in 6 hours and pitch prototypes to alumni designers.',
      },
    ],

    calendarItems: [
      { date: '2026-12-08', title: 'Club Fair Registrations Close', type: 'Deadline' },
      { date: '2026-12-10', title: 'CS302 Cloud Lab Submission', type: 'Academic' },
      { date: '2026-12-12', title: 'AI & Cloud Systems Summit', type: 'Event' },
      { date: '2026-12-14', title: 'CampusHack 2026 Deadline', type: 'Competition' },
      { date: '2026-12-16', title: 'Winter Harmony Cultural Night', type: 'Event' },
      { date: '2026-12-20', title: 'Annual Research Poster Expo', type: 'Event' },
      { date: '2026-12-22', title: 'Autonomous Rover Demo', type: 'Event' },
      { date: '2026-12-25', title: 'Winter Campus Holiday', type: 'Holiday' },
    ],

    lostAndFound: [
      {
        id: 'lf-1',
        type: 'Found',
        item: 'Silver MacBook Sleeve & USB-C Hub',
        location: 'Central Library • 2nd Floor',
        date: 'Dec 03, 2026',
        contact: 'Library Helpdesk (Ext. 204)',
        status: 'Open',
      },
      {
        id: 'lf-2',
        type: 'Lost',
        item: 'Student ID Card (ID: STU-2026-0891)',
        location: 'Engineering Cafeteria',
        date: 'Dec 03, 2026',
        contact: 'rohan.k@campusconnect.edu',
        status: 'Open',
      },
      {
        id: 'lf-3',
        type: 'Found',
        item: 'Lavender Insulated Water Bottle',
        location: 'Seminar Hall B',
        date: 'Dec 01, 2026',
        contact: 'Security Desk Block A',
        status: 'Resolved',
      },
    ],

    gallery: [
      {
        id: 'gal-1',
        title: 'Freshers Welcome Convocation 2026',
        category: 'Convocation',
        date: 'Sep 18, 2026',
        bg: '#EDE9FE',
        accent: '#6D28D9',
        caption: 'Over 850 incoming students welcomed at the Main Auditorium.',
      },
      {
        id: 'gal-2',
        title: 'Autumn Robotics & Makers Expo',
        category: 'Technical',
        date: 'Oct 24, 2026',
        bg: '#EAF3FF',
        accent: '#2563EB',
        caption: '32 student hardware teams demonstrated autonomous drones and rovers.',
      },
      {
        id: 'gal-3',
        title: 'Symphony Acoustic Evening',
        category: 'Cultural',
        date: 'Nov 14, 2026',
        bg: '#FCECF5',
        accent: '#DB2777',
        caption: 'Campus acoustic bands and choir performed under the amphitheatre lights.',
      },
      {
        id: 'gal-4',
        title: 'Inter-University Sports Meet',
        category: 'Sports',
        date: 'Nov 26, 2026',
        bg: '#FFF1E5',
        accent: '#EA580C',
        caption: 'Track, basketball, and badminton finals hosted at the Sports Complex.',
      },
    ],

    notifications: [
      {
        id: 'not-1',
        title: 'Registration Confirmed: AI & Cloud Systems Summit',
        category: 'Events',
        time: '15 mins ago',
        read: false,
        detail: 'Your seat pass #CC-8841 for Dec 12 at Main Auditorium is ready.',
      },
      {
        id: 'not-2',
        title: 'New Announcement from Office of the Registrar',
        category: 'Academic',
        time: '2 hours ago',
        read: false,
        detail: 'Winter Semester Exam Schedule has been posted to your Campus Calendar.',
      },
      {
        id: 'not-3',
        title: 'ACM Coding Chapter Meetup Reminder',
        category: 'Clubs',
        time: 'Yesterday',
        read: false,
        detail: 'Weekly system design session starts at 5:00 PM in Lab 204.',
      },
      {
        id: 'not-4',
        title: 'CampusHack 2026 Team Roster Verified',
        category: 'Competitions',
        time: '2 days ago',
        read: true,
        detail: 'All 3 team members have accepted the hackathon invitation.',
      },
    ],

    feedback: [
      {
        id: 'fb-1',
        subject: 'Wi-Fi Upgrade in Innovation Atrium',
        category: 'Campus Facilities',
        rating: 5,
        author: 'Aarav Mehta (Student)',
        date: 'Dec 02, 2026',
        status: 'Reviewed',
        message: 'The new Wi-Fi access points near the atrium tables work smoothly during peak lab hours.',
      },
      {
        id: 'fb-2',
        subject: 'Extend Shuttle Timing During Exam Week',
        category: 'Transport & Services',
        rating: 4,
        author: 'Riya Sharma (Coordinator)',
        date: 'Dec 01, 2026',
        status: 'Pending',
        message: 'Adding one extra 11:30 PM library shuttle trip would help hostel residents studying late.',
      },
    ],

    participants: [
      { name: 'Aarav Mehta', id: 'STU-2026-1042', event: 'AI & Cloud Systems Summit 2026', dept: 'CSE', checkedIn: true },
      { name: 'Neha Kulkarni', id: 'STU-2026-1108', event: 'AI & Cloud Systems Summit 2026', dept: 'IT', checkedIn: false },
      { name: 'Siddharth Rao', id: 'STU-2026-0944', event: 'Annual Research Poster Expo', dept: 'ECE', checkedIn: true },
      { name: 'Priya Menon', id: 'STU-2026-1231', event: 'Winter Harmony Cultural Night', dept: 'BBA', checkedIn: false },
    ],

    directory: [
      { name: 'Aarav Mehta', role: 'Student', id: 'STU-2026-1042', dept: 'CSE', email: 'student@campusconnect.edu', status: 'Active' },
      { name: 'Dr. Evelyn Carter', role: 'Faculty', id: 'FAC-2026-0418', dept: 'CSE', email: 'faculty@campusconnect.edu', status: 'Active' },
      { name: 'Riya Sharma', role: 'Student Coordinator', id: 'CRD-2026-0215', dept: 'IT', email: 'coordinator@campusconnect.edu', status: 'Active' },
      { name: 'Marcus Vance', role: 'Administrator', id: 'ADM-2026-0109', dept: 'Governance', email: 'admin@campusconnect.edu', status: 'Active' },
      { name: 'Prof. Alan Brooks', role: 'Faculty', id: 'FAC-2026-0304', dept: 'ECE', email: 'alan.brooks@campusconnect.edu', status: 'Active' },
    ],
  };

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        const fresh = clone(DEFAULT_DATA);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
        return fresh;
      }
      return JSON.parse(raw);
    } catch {
      return clone(DEFAULT_DATA);
    }
  }

  function saveState(state) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors in private browsing
    }
  }

  function resetState() {
    const fresh = clone(DEFAULT_DATA);
    saveState(fresh);
    return fresh;
  }

  window.CampusStore = {
    loadState,
    saveState,
    resetState,
    DEFAULT_DATA,
  };
})();
