// =========================================================================
// 2. BENCHMARK HELP-DESK TICKETS & STATE STORE
// =========================================================================
function getInitialCases() {
  return [
    {
      id: 'case-sci-1',
      ticketRef: 'WHD-2026-SCI-1042',
      name: 'Thabo Mokoena',
      studentNumber: '2648192',
      email: '2648192@students.wits.ac.za',
      phone: '072 419 8821',
      faculty: 'Science',
      degreeName: 'BSc (Biological Sciences)',
      regulationYears: 3,
      currentYos: 1,
      yearsInCurrentFaculty: 1,
      priorWitsFacultyYears: 0,
      overallCode: 'MRNM',
      deadlineIso: '2027-01-04T23:59:59+02:00',
      annualAverage: 44,
      coursesOutForGrad: 8,
      priorMajorPassed: false,
      wrc1RefusalReason: '',
      courses: [
        { code: 'CHEM1012A', name: 'Chemistry I', mark: 41, unitCode: 'FAL', isExit: false },
        { code: 'MATH1036A', name: 'Mathematics I (Auxiliary)', mark: 38, unitCode: 'FNQL', isExit: false },
        { code: 'INTR1004A', name: 'Introductory Life Sciences I', mark: 54, unitCode: 'PASS', isExit: false },
        { code: 'PHYS1001A', name: 'Physics I (Auxiliary)', mark: 46, unitCode: 'FAL', isExit: false }
      ],
      cohortTrack: 'B',
      cohortAEvents: [],
      cohortBDomains: {
        health: { active: false, detail: '' },
        mental: { active: true, detail: 'Severe depressive episode following maternal uncle bereavement in August 2026; attended two CCDU triage sessions in October 2026.' },
        finance: { active: true, detail: 'NSFAS accommodation allowance delayed from July to October 2026, forcing daily 3.5-hour taxi commutes from Orange Farm.' },
        housing: { active: true, detail: 'Evicted from Braamfontein private commune on 31 July 2026 due to NSFAS remittance delay; missed early-morning MATH1036A tutorials leading to FNQL.' },
        family: { active: false, detail: '' },
        social: { active: false, detail: '' },
        academic: { active: true, detail: 'Achieved 58% mid-year mark in CHEM1012A and 54% pass in INTR1004A before August housing displacement.' }
      },
      touchpoints: ['CCDU', 'ADU', 'FinancialAid'],
      whyNoHelpExplanation: 'Attended ADU Chemistry workshops in Semester 1 and visited Financial Aid in August, but waited until October to visit CCDU because I did not initially recognise depressive withdrawal.',
      healthGroundCited: true,
      healthFormChecks: [true, true, true, true, true, true, true, true, false],
      fundingConfirmed2027: true,
      evidenceChecks: {
        ulwaziMarks: true,
        aduCcduReport: true,
        housingProof: true,
        financialProof: true,
        familyAffidavit: false,
        sapsReport: false
      },
      remediationPlan: {
        courseLoadPlan: 'Repeat failed YOS 1 foundational modules (CHEM1012A, MATH1036A, PHYS1001A) on a reduced/structured repeat load as guided by Science Academic Advisors.',
        supportCommitment: 'Mandatory weekly ADU peer-tutorial attendance and fortnightly CCDU counselling check-ins already booked for Term 1 2027.',
        stabilityFix: '2027 NSFAS funding and accredited Wits Junction / Parktown campus-adjacent accommodation confirmed, eliminating the 3.5-hour commute.'
      },
      helpDesk: {
        stage: 3,
        assignedDesk: 'Science Faculty Appeal Specialist Desk',
        serviceTier: 'tier2',
        discountPct: 0,
        voucherCode: '',
        paymentStatus: 'Unpaid',
        paymentMethod: 'Instant EFT (Ozow)',
        paymentRef: '',
        messages: [
          { sender: 'System', time: '15 Dec 2026, 18:10', text: 'Ticket WHD-2026-SCI-1042 created and matched to Science Faculty Appeal Specialist Desk.' },
          { sender: 'Science Specialist', time: '15 Dec 2026, 18:40', text: 'Initial triage complete: please obtain the clinic practice stamp on Page 2 of your Wits Health Form and clear Invoice INV-1042 (or apply a hardship code) to unlock final dossier sign-off.' }
        ]
      },
      consultantAudit: {
        verifiedAnnexures: ['ulwaziMarks', 'aduCcduReport', 'housingProof'],
        notes: 'PRIORITY FIX BEFORE UPLOAD: Page 2 of the Wits University Health Form still needs the clinic practice stamp (Item 9). Because Thabo is YOS 1 entering Year 2 in Science, emphasise his October CCDU + Semester 1 ADU attendance prominently as proof of help-seeking.',
        peerRepReady: true,
        oralSpeaker: 'student'
      }
    },
    {
      id: 'case-clm-2',
      ticketRef: 'WHD-2026-CLM-1089',
      name: 'Naledi Khumalo',
      studentNumber: '2190445',
      email: '2190445@students.wits.ac.za',
      phone: '083 554 1920',
      faculty: 'CLM',
      degreeName: 'BCom (Accounting)',
      regulationYears: 3,
      currentYos: 3,
      yearsInCurrentFaculty: 4,
      priorWitsFacultyYears: 1,
      overallCode: 'MRNL',
      deadlineIso: '2027-01-06T23:59:59+02:00',
      annualAverage: 51,
      coursesOutForGrad: 2,
      priorMajorPassed: true,
      wrc1RefusalReason: '',
      courses: [
        { code: 'ACCN3008A', name: 'Financial Accounting III', mark: 45, unitCode: 'FAL', isExit: true },
        { code: 'ACCN3011A', name: 'Taxation III', mark: 47, unitCode: 'FAL', isExit: true },
        { code: 'ACCN3006A', name: 'Auditing III', mark: 56, unitCode: 'PASS', isExit: true },
        { code: 'ACCN3009A', name: 'Management Accounting III', mark: 57, unitCode: 'PASS', isExit: true }
      ],
      cohortTrack: 'A',
      cohortAEvents: [
        {
          dateRange: '14 Oct – 09 Nov 2026',
          category: 'Hospitalisation & Acute Surgery (WRC Sec 5.2(e) & 5.4)',
          description: 'Emergency laparotomy and 3-week post-operative recovery immediately prior to final October/November examinations; medication impaired concentration during ACCN3008A and ACCN3011A.',
          affectedCourses: 'ACCN3008A (45%), ACCN3011A (47%)'
        }
      ],
      cohortBDomains: {
        health: { active: false, detail: '' },
        mental: { active: false, detail: '' },
        finance: { active: false, detail: '' },
        housing: { active: false, detail: '' },
        family: { active: false, detail: '' },
        social: { active: false, detail: '' },
        academic: { active: false, detail: '' }
      },
      touchpoints: ['CampusHealth', 'Lecturer'],
      whyNoHelpExplanation: 'Notified School of Accountancy coordinator upon hospital discharge on 26 October 2026; attempted exams rather than deferring on medical expectation of recovery.',
      healthGroundCited: true,
      healthFormChecks: [true, true, true, true, true, true, true, true, true],
      fundingConfirmed2027: true,
      evidenceChecks: {
        ulwaziMarks: true,
        aduCcduReport: false,
        housingProof: false,
        financialProof: true,
        familyAffidavit: false,
        sapsReport: false
      },
      remediationPlan: {
        courseLoadPlan: 'Complete only the 2 remaining courses (ACCN3008A and ACCN3011A) to graduate, while immediately querying CLM BoE Special Supplementary (WSP3) eligibility since both marks exceed 40%.',
        supportCommitment: 'Attend all School of Accountancy tutorial blocks and submit Term 1 progress verification.',
        stabilityFix: 'Full surgical recovery confirmed by specialist on stamped Wits Health Form; signed 2027 employer-bursary funding letter attached for N+2 compliance.'
      },
      helpDesk: {
        stage: 5,
        assignedDesk: 'CLM Commerce & Law Specialist Desk',
        serviceTier: 'tier3',
        discountPct: 0,
        voucherCode: '',
        paymentStatus: 'Paid',
        paymentMethod: 'Card (Paystack)',
        paymentRef: 'PSTK-994821-ZA',
        messages: [
          { sender: 'System', time: '15 Dec 2026, 14:20', text: 'Ticket WHD-2026-CLM-1089 matched to CLM Commerce & Law Specialist Desk. Payment R650 confirmed (PSTK-994821-ZA).' },
          { sender: 'CLM Specialist', time: '15 Dec 2026, 17:05', text: 'Your audited WRC-2 N+2 dossier is approved for Self-Service upload. We also drafted an urgent inquiry to the CLM Faculty Registrar for Special Supplementary (WSP3) eligibility on ACCN3008A & ACCN3011A!' }
        ]
      },
      consultantAudit: {
        verifiedAnnexures: ['ulwaziMarks', 'financialProof', 'healthForm'],
        notes: 'CRITICAL PRE-WRC BOE FINDING: Naledi has only 2 courses left to graduate and scored 45% and 47% (>=40% in both). Query the CLM Faculty Registrar immediately for Special Supplementary Exam (WS3/WSP3) award alongside filing the MRNL WRC-2 submission! Also note 1 prior year in Humanities puts her at 5 total Wits years (N+2).',
        peerRepReady: true,
        oralSpeaker: 'student'
      }
    },
    {
      id: 'case-hum-3',
      ticketRef: 'WHD-2026-HUM-1104',
      name: 'Sipho Dlamini',
      studentNumber: '2481103',
      email: '2481103@students.wits.ac.za',
      phone: '076 902 3318',
      faculty: 'Humanities',
      degreeName: 'BA (General – Politics & Sociology)',
      regulationYears: 3,
      currentYos: 2,
      yearsInCurrentFaculty: 3,
      priorWitsFacultyYears: 0,
      overallCode: 'M1E',
      deadlineIso: '2027-01-06T23:59:59+02:00',
      annualAverage: 46,
      coursesOutForGrad: 4,
      priorMajorPassed: false,
      wrc1RefusalReason: 'WRC-1 noted unsubstantiated claim of November illness (ordinary GP sick note submitted instead of prescribed Wits University Health Form) and questioned unaddressed FDEF code in SOCL2002A.',
      courses: [
        { code: 'SOCL2002A', name: 'Sociology II', mark: 34, unitCode: 'FDEF', isExit: false },
        { code: 'POLS2006A', name: 'Political Studies II', mark: 48, unitCode: 'FAL', isExit: false },
        { code: 'HIST2003A', name: 'History II', mark: 56, unitCode: 'PASS', isExit: false }
      ],
      cohortTrack: 'A',
      cohortAEvents: [
        {
          dateRange: '02 Nov – 18 Nov 2026',
          category: 'Bereavement & Acute Grief Reaction (WRC Sec 5.2(f) & (d))',
          description: 'Sudden passing of mother (sole breadwinner) on 02 Nov 2026 during exam week; travelled to KwaZulu-Natal for funeral, missed SOCL2002A exam, and submitted deferred application 2 days late (resulting in FDEF).',
          affectedCourses: 'SOCL2002A (FDEF), POLS2006A (48%)'
        }
      ],
      cohortBDomains: {
        health: { active: false, detail: '' },
        mental: { active: false, detail: '' },
        finance: { active: false, detail: '' },
        housing: { active: false, detail: '' },
        family: { active: false, detail: '' },
        social: { active: false, detail: '' },
        academic: { active: false, detail: '' }
      },
      touchpoints: ['DeferredPortal', 'CCDU'],
      whyNoHelpExplanation: 'Filed deferred exam request on Self-Service 5 days after SOCL2002A (outside the 3-day window) due to rural travel for my mother’s funeral; now enrolled with CCDU bereavement counselling.',
      healthGroundCited: true,
      healthFormChecks: [true, true, true, true, true, true, true, true, true],
      fundingConfirmed2027: true,
      evidenceChecks: {
        ulwaziMarks: true,
        aduCcduReport: true,
        housingProof: false,
        financialProof: true,
        familyAffidavit: true,
        sapsReport: false
      },
      remediationPlan: {
        courseLoadPlan: 'Repeat SOCL2002A and POLS2006A under strict mid-year progress monitoring while taking remaining credits per Humanities Academic Advisor special curriculum.',
        supportCommitment: 'Monthly CCDU bereavement support and compulsory tutorial sign-off.',
        stabilityFix: 'Replaced rejected GP sick note with stamped 2026–2027 Wits University Health Form + certified death certificate + SAPS affidavit; NSFAS 2027 renewal confirmed.'
      },
      helpDesk: {
        stage: 6,
        assignedDesk: 'Humanities & Education Specialist Desk',
        serviceTier: 'tier3',
        discountPct: 100,
        voucherCode: 'WITS-CARE-100',
        paymentStatus: 'Waiver Applied',
        paymentMethod: 'Hardship Sponsorship Voucher',
        paymentRef: 'WAIVER-WITS-CARE-100',
        messages: [
          { sender: 'System', time: '15 Dec 2026, 12:00', text: 'Hardship Waiver WITS-CARE-100 verified (R0 payable). Matched to Humanities & Education Specialist Desk.' },
          { sender: 'Humanities Specialist', time: '15 Dec 2026, 16:30', text: 'WRC-2 oral hearing mock rehearsal scheduled. Practise the 3-minute script focusing on your newly stamped Health Form and death certificate.' }
        ]
      },
      consultantAudit: {
        verifiedAnnexures: ['ulwaziMarks', 'aduCcduReport', 'financialProof', 'familyAffidavit', 'healthForm'],
        notes: 'WRC-2 ORAL STRATEGY: Lead directly in the first 45 seconds by curing WRC-1’s two refusal points: (1) hand up/confirm the newly stamped Wits University Health Form + certified death certificate, and (2) explain the 2-day late deferred application that caused FDEF in SOCL2002A. Prepare to accept a strict mid-year satisfactory progress condition (entering Year 4 at Wits in YOS 2).',
        peerRepReady: true,
        oralSpeaker: 'student'
      }
    }
  ];
}

const STORAGE_KEY = 'wits_helpdesk_mvp_v3';
let state = {
  mode: 'home',
  step: 1,
  activeCaseId: 'case-sci-1',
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

