// =========================================================================
// 2. PRODUCTION APPLICATION STATE STORE (CLEAN BLANK INITIALIZATION)
// =========================================================================
function getInitialCases() {
  return [
    {
      id: 'case-blank-1',
      ticketRef: 'AAD-NEW',
      name: '',
      studentNumber: '',
      email: '',
      phone: '',
      faculty: 'Science',
      degreeName: '',
      regulationYears: 3,
      currentYos: 1,
      yearsInCurrentFaculty: 1,
      priorWitsFacultyYears: 0,
      overallCode: 'MRNM',
      deadlineIso: '2027-01-06T23:59:59+02:00',
      annualAverage: 0,
      coursesOutForGrad: 1,
      priorMajorPassed: false,
      wrc1RefusalReason: '',
      courses: [
        { code: '', name: '', mark: 0, unitCode: 'FAL', isExit: false }
      ],
      cohortTrack: 'B',
      cohortAEvents: [],
      cohortBDomains: {
        health: { active: false, detail: '' },
        mental: { active: false, detail: '' },
        finance: { active: false, detail: '' },
        housing: { active: false, detail: '' },
        family: { active: false, detail: '' },
        social: { active: false, detail: '' },
        academic: { active: false, detail: '' }
      },
      touchpoints: [],
      whyNoHelpExplanation: '',
      healthGroundCited: false,
      healthFormChecks: [false, false, false, false, false, false, false, false, false],
      fundingConfirmed2027: false,
      evidenceChecks: {
        ulwaziMarks: false,
        aduCcduReport: false,
        housingProof: false,
        financialProof: false,
        familyAffidavit: false,
        sapsReport: false
      },
      remediationPlan: {
        courseLoadPlan: '',
        supportCommitment: '',
        stabilityFix: ''
      },
      helpDesk: {
        stage: 1,
        assignedDesk: 'Faculty Appeal Specialist Desk',
        serviceTier: 'tier2',
        discountPct: 0,
        voucherCode: '',
        paymentStatus: 'Unpaid',
        paymentMethod: 'Card / Instant EFT (Yoco)',
        paymentRef: '',
        messages: []
      },
      consultantAudit: {
        verifiedAnnexures: [],
        notes: '',
        peerRepReady: false,
        oralSpeaker: 'student'
      }
    }
  ];
}

const STORAGE_KEY = 'appealdesk_prod_state_v1';
let state = {
  mode: 'home',
  step: 1,
  activeCaseId: 'case-blank-1',
  cases: getInitialCases(),
  selectedHomeCode: 'MRNM',
  homeScheduleTab: 'normal',
  homeGuideFilter: 'all',
  deadlinesCycleFilter: 'both',
  highlightedMatrixFaculty: '',
  aboutSection: 'overview',
  docCategoryFilter: 'all',
  docFacultyFilter: 'All',
  docSearchQuery: '',
  openDropdown: '',
  selectedProcessStage: 1,
  ticketSearchQuery: '',
  newChatMessage: '',
  timerSeconds: 180,
  timerRunning: false,
  openQaIndex: 0
};
let timerIntervalId = null;

function ensureHelpDeskFields(c, idx = 0) {
  const fac = FACULTIES[c.faculty] || FACULTIES.Science;
  if (!c.ticketRef) {
    c.ticketRef = `WHD-2026-${fac.shortCode}-${1040 + idx}`;
  }
  if (!c.helpDesk) {
    c.helpDesk = {
      stage: 2,
      assignedDesk: fac.expertName,
      serviceTier: (c.overallCode === 'MRNL' || c.overallCode === 'M1E') ? 'tier3' : 'tier2',
      discountPct: 0,
      voucherCode: '',
      paymentStatus: 'Unpaid',
      paymentMethod: 'Instant EFT (Ozow)',
      paymentRef: '',
      messages: [
        { sender: 'System', time: '15 Dec 2026', text: `Ticket ${c.ticketRef} created and routed to ${fac.expertName}.` }
      ]
    };
  }
  return c;
}

function loadSavedState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.cases) && parsed.cases.length > 0) {
        state.cases = parsed.cases.map((c, i) => ensureHelpDeskFields(c, i));
        state.activeCaseId = parsed.activeCaseId || state.cases[0].id;
      }
    }
  } catch (err) {
    // Safe fallback
  }
}

function persistState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      activeCaseId: state.activeCaseId,
      cases: state.cases
    }));
  } catch (err) {
    // Safe fallback
  }
}

function getActiveCase() {
  const found = state.cases.find(c => c.id === state.activeCaseId) || state.cases[0];
  return ensureHelpDeskFields(found);
}

function escapeHtml(str) {
  return String(str == null ? '' : str)
    .replace(/\s*\u2014\s*/g, ' - ')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function refreshIcons() {
  try {
    if (window.lucide && typeof window.lucide.createIcons === 'function') {
      window.lucide.createIcons();
    }
  } catch (err) {
    // Ignore
  }
}

function showToast(message, tone = 'navy') {
  const container = document.getElementById('toastContainer');
  if (!container) return;
  const colors = {
    navy: 'bg-[#002855] text-white border-[#c59b43]',
    emerald: 'bg-emerald-900 text-white border-emerald-400',
    amber: 'bg-amber-900 text-white border-amber-400'
  };
  const el = document.createElement('div');
  el.className = `pointer-events-auto px-4 py-3 shadow-lg border-l-4 text-xs sm:text-sm font-medium ${colors[tone] || colors.navy}`;
  el.style.borderRadius = '2px';
  el.textContent = message;
  container.appendChild(el);
  setTimeout(() => {
    if (el.parentNode) el.parentNode.removeChild(el);
  }, 3600);
}

