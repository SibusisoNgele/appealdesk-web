// =========================================================================
// 1. VERIFIED WITS POLICY, REAL CAMPUS PHOTOGRAPHY & SERVICE DATA (PLAIN ENGLISH)
// =========================================================================
const REFERENCE_NOW_MS = Date.now();

const REAL_WITS_PHOTOS = {
  greatHallMain: "assets/images/great-hall-main.jpg",
  greatHallFallback: "assets/images/great-hall-fallback.jpg",
  jacarandas: "assets/images/jacarandas.jpg",
  libraryLawns: "assets/images/library-lawns.jpg",
  eastCampus: "assets/images/east-campus.jpg",
  lectureHall: "https://images.unsplash.com/photo-1606761568499-6d2451b23c66?auto=format&fit=crop&w=1400&q=80",
  grandLibrary: "https://images.unsplash.com/photo-1741699428083-ddb73b95d1b6?auto=format&fit=crop&w=1400&q=80",
  studyDesk: "https://images.unsplash.com/photo-1516321165247-4aa89a48be28?auto=format&fit=crop&w=1200&q=80",
  groupLibrary: "https://images.unsplash.com/photo-1776571661811-c311d42634d9?auto=format&fit=crop&w=1200&q=80"
};

const FACULTIES = {
  Science: {
    shortCode: 'SCI',
    icon: 'flask-conical',
    canvaTone: 'canva-teal',
    photo: "https://images.unsplash.com/photo-1606761568499-6d2451b23c66?auto=format&fit=crop&w=900&q=80",
    photoFallback: "assets/images/east-campus.jpg",
    campusLocation: 'East Campus (Oppenheimer & Math Sciences)',
    name: 'Faculty of Science',
    handbookUrl: 'https://www.wits.ac.za/media/wits-university/students/academic-matters/documents/Sci_eBook.pdf',
    expertName: 'Science Appeal Desk',
    expertFocus: 'BSc degrees • Help with lost lab/tutorial DPs, failed majors, and N+2 plans.',
    slaTurnaround: '12-hour reply',
    normalWindowNote: 'Normal deadline: 06 Jan 2027 at midnight (24:00).'
  },
  CLM: {
    shortCode: 'CLM',
    icon: 'scale',
    canvaTone: 'canva-amber',
    photo: "https://images.unsplash.com/photo-1741699428083-ddb73b95d1b6?auto=format&fit=crop&w=900&q=80",
    photoFallback: "assets/images/east-campus.jpg",
    campusLocation: 'West Campus (Commerce, Law & FNB)',
    name: 'Commerce, Law & Management (CLM)',
    handbookUrl: 'https://www.wits.ac.za/media/wits-university/students/academic-matters/documents/CLM_eBook.pdf',
    expertName: 'CLM Appeal Desk',
    expertFocus: 'BCom, BAccSci & LLB • Checks 47–49% condoned passes and finalist supp exams.',
    slaTurnaround: '12-hour reply',
    normalWindowNote: 'Normal deadline: 06 Jan 2027 at midnight (24:00).'
  },
  Humanities: {
    shortCode: 'HUM',
    icon: 'palette',
    canvaTone: 'canva-violet',
    photo: "assets/images/library-lawns.jpg",
    photoFallback: "assets/images/great-hall-main.jpg",
    campusLocation: 'East Campus & Parktown Education',
    name: 'Humanities & Education',
    handbookUrl: 'https://www.wits.ac.za/media/wits-university/students/academic-matters/documents/Hum_eBook.pdf',
    expertName: 'Humanities & Education Desk',
    expertFocus: 'BA, Social Work, Arts & BEd • Help with missed exams, major changes, and teaching blocks.',
    slaTurnaround: '12-hour reply',
    normalWindowNote: 'Normal deadline: 04 Jan 2027 at midnight (24:00).'
  },
  EBE: {
    shortCode: 'EBE',
    icon: 'compass',
    canvaTone: 'canva-sky',
    photo: "assets/images/jacarandas.jpg",
    photoFallback: "assets/images/east-campus.jpg",
    campusLocation: 'East Campus (Engineering & Built Env.)',
    name: 'Engineering & Built Environment (EBE)',
    handbookUrl: 'https://www.wits.ac.za/media/wits-university/students/academic-matters/documents/EBE_eBook.pdf',
    expertName: 'EBE Appeal Desk',
    expertFocus: 'Engineering, Architecture & Construction • Help with blocked subjects, sub-minimums, and 6-year limits.',
    slaTurnaround: '12-hour reply',
    normalWindowNote: 'Normal deadline: 03 Jan 2027 at midnight (24:00).'
  },
  HealthSciences: {
    shortCode: 'HSC',
    icon: 'heart-pulse',
    canvaTone: 'canva-coral',
    photo: "https://images.unsplash.com/photo-1516321165247-4aa89a48be28?auto=format&fit=crop&w=900&q=80",
    photoFallback: "assets/images/great-hall-main.jpg",
    campusLocation: 'Parktown Health Sciences Campus',
    name: 'Faculty of Health Sciences',
    handbookUrl: 'https://www.wits.ac.za/media/wits-university/students/academic-matters/documents/HSCi_eBook.pdf',
    expertName: 'Health Sciences Desk',
    expertFocus: 'Medicine, Pharmacy, Nursing & BHSc • Fast help for the early 02 Jan cutoff and clinical rules.',
    slaTurnaround: '8-hour priority',
    normalWindowNote: 'Early deadline: 02 Jan 2027 at midnight (24:00).'
  }
};

const SERVICE_TIERS = {
  tier1: {
    id: 'tier1',
    name: 'Basic Check & Forms List',
    priceZar: 250,
    desc: 'We check your results code, list the exact forms you need, and review your Wits Health Form.'
  },
  tier2: {
    id: 'tier2',
    name: 'Full Appeal Letter & PDF Pack',
    priceZar: 450,
    desc: 'Your specialist writes your Appeal Letter, builds your full PDF pack, and guides your upload.'
  },
  tier3: {
    id: 'tier3',
    name: 'Priority + WRC-2 Hearing Prep',
    priceZar: 650,
    desc: 'Fast 4–8h service, N+2 funding check, plus a 3-minute speech script for your WRC-2 hearing.'
  }
};

const TICKET_STAGES = [
  { stage: 1, title: 'Submitted', detail: 'Codes & marks checked.' },
  { stage: 2, title: 'Agent Matched', detail: 'Assigned to your Faculty desk.' },
  { stage: 3, title: 'Payment', detail: 'Waiting for payment or waiver.' },
  { stage: 4, title: 'In Review', detail: 'Agent checking forms & letter.' },
  { stage: 5, title: 'Ready to Upload', detail: 'Final PDF ready for Self-Service.' },
  { stage: 6, title: 'Hearing / Done', detail: 'WRC-2 prep & outcome tracked.' }
];

const VERIFIED_DEADLINES = [
  { iso: '2027-01-02T23:59:59+02:00', label: '02 Jan 2027 (24:00) – Health Sciences' },
  { iso: '2027-01-03T23:59:59+02:00', label: '03 Jan 2027 (24:00) – Engineering (EBE)' },
  { iso: '2027-01-04T23:59:59+02:00', label: '04 Jan 2027 (24:00) – Humanities & Edu' },
  { iso: '2027-01-06T23:59:59+02:00', label: '06 Jan 2027 (24:00) – CLM & Science' },
  { iso: '2027-01-26T23:59:59+02:00', label: '26 Jan 2027 (24:00) – Deferred (EBE)' },
  { iso: '2027-01-27T23:59:59+02:00', label: '27 Jan 2027 (24:00) – Deferred (CLM)' },
  { iso: '2027-01-28T23:59:59+02:00', label: '28 Jan 2027 (24:00) – Deferred (Humanities)' },
  { iso: '2027-01-29T23:59:59+02:00', label: '29 Jan 2027 (24:00) – Deferred (Science)' }
];

const PROGRESSION_CODES = {
  MRNM: {
    title: 'Excluded: Can Appeal Online',
    committee: 'WRC-1 Written Appeal',
    appealable: true,
    badge: 'bg-amber-50 text-amber-950 border-amber-300',
    action: 'Upload your appeal letter and proof on Self-Service before midnight on your Faculty deadline.'
  },
  MRNL: {
    title: 'Reached Max Years (N+2)',
    committee: 'Automatic WRC-2 Hearing',
    appealable: true,
    badge: 'bg-orange-50 text-orange-950 border-orange-300',
    action: 'Submit online on time. Goes straight to an in-person WRC-2 hearing and requires 2027 Proof of Funding.'
  },
  M1E: {
    title: 'First Appeal Refused: Final Hearing Next',
    committee: 'WRC-2 In-Person Hearing',
    appealable: true,
    badge: 'bg-rose-50 text-rose-950 border-rose-300',
    action: 'Watch your Wits email daily for your hearing time (24h notice). You must attend in person.'
  },
  MRNK: {
    title: 'Exclusion Waived by Your Faculty',
    committee: 'No Appeal Needed',
    appealable: false,
    waived: true,
    badge: 'bg-emerald-50 text-emerald-950 border-emerald-300',
    action: 'Good news: your Faculty already let you back in with conditions. Do not submit a WRC appeal.'
  },
  MRNX: {
    title: 'Final Exclusion: Cannot Appeal to WRC',
    committee: 'Switch Degree / Occasional',
    appealable: false,
    badge: 'bg-red-50 text-red-950 border-red-300',
    action: 'You cannot appeal to WRC. Ask another Dean to switch degrees or apply for Occasional Studies.'
  },
  MEXL: {
    title: 'Missed Mid-Year Conditions',
    committee: 'No WRC Appeal',
    appealable: false,
    badge: 'bg-red-50 text-red-950 border-red-300',
    action: 'No WRC appeal allowed. Check for mark errors or apply to switch degrees.'
  },
  MFXL: {
    title: 'Missed Previous Appeal Conditions',
    committee: 'No WRC Appeal',
    appealable: false,
    badge: 'bg-red-50 text-red-950 border-red-300',
    action: 'No WRC appeal after breaking past conditions. Check mark records or apply to switch degrees.'
  },
  MAR: {
    title: 'Allowed Back With Conditions',
    committee: 'No Appeal Needed',
    appealable: false,
    waived: true,
    badge: 'bg-emerald-50 text-emerald-950 border-emerald-300',
    action: 'Sign and return your Faculty conditions letter by email after registering.'
  },
  MBR: {
    title: 'Allowed Back: At Risk Warning',
    committee: 'No Appeal Needed',
    appealable: false,
    waived: true,
    badge: 'bg-emerald-50 text-emerald-950 border-emerald-300',
    action: 'You may register without appealing, but join ADU tutoring early so you stay safe next year.'
  },
  PFS: {
    title: 'Cannot Continue in This Programme',
    committee: 'Change Programme',
    appealable: false,
    badge: 'bg-slate-100 text-slate-900 border-slate-300',
    action: 'Speak to a Faculty advisor immediately to move to a related degree.'
  }
};

const UNIT_CODES = {
  FAL: { label: 'FAL / FAIL – Failed under 50%', diagnostic: 'Mark below 50%.' },
  FNQL: { label: 'FNQL – Lost DP (Could not write exam)', diagnostic: 'Explain why you missed classes, labs, or tests during the semester.' },
  FABS: { label: 'FABS – Absent from Exam', diagnostic: 'Explain why you missed the exam and could not apply for a deferred exam in 3 days.' },
  FDEF: { label: 'FDEF – Deferred Exam Refused', diagnostic: 'Explain why your deferred request was refused and attach full proof.' },
  FSUB: { label: 'FSUB – Missed Sub-Minimum', diagnostic: 'Failed the exam/practical minimum even if your total mark looked close.' },
  FMNR: { label: 'FMNR – Cannot Repeat Subject', diagnostic: 'You must pick a different major or degree plan for 2027.' },
  PMP: { label: 'PMP – Condoned Pass (50%)', diagnostic: 'Passed by condonation, though you cannot take the next level of this subject.' },
  WSP3: { label: 'WSP3 – Finalist Special Supp', diagnostic: 'Special supp exam granted for graduating finalists.' },
  PASS: { label: 'PASS – Passed', diagnostic: 'Credit earned.' }
};

const COHORT_B_DOMAINS = [
  {
    id: 'health',
    wrcRef: 'Medical',
    title: '1. Illness or Injury',
    question: 'Did illness, hospital stay, or surgery affect your classes or exams?',
    evidenceHint: 'Stamped official Wits Health Form from your doctor (normal sick notes are rejected).'
  },
  {
    id: 'mental',
    wrcRef: 'Mental Health',
    title: '2. Mental Health or Trauma',
    question: 'Did anxiety, depression, grief, or trauma hurt your studies?',
    evidenceHint: 'Stamped Wits Health Form or CCDU counselling letter.'
  },
  {
    id: 'finance',
    wrcRef: 'Funding',
    title: '3. Money or Funding Loss',
    question: 'Did losing NSFAS/bursary funding, food, transport, or a laptop affect you?',
    evidenceHint: 'NSFAS/bursary letter, affidavit, plus 2027 Proof of Funding if on N+2.'
  },
  {
    id: 'housing',
    wrcRef: 'Housing',
    title: '4. Accommodation Trouble',
    question: 'Did eviction, losing res, or long daily travel disrupt your studies?',
    evidenceHint: 'Eviction/res letter or signed police affidavit.'
  },
  {
    id: 'family',
    wrcRef: 'Family',
    title: '5. Bereavement or Family Crisis',
    question: 'Did a death or serious illness at home pull you away from campus?',
    evidenceHint: 'Certified death certificate and relationship affidavit.'
  },
  {
    id: 'social',
    wrcRef: 'Crime / Safety',
    title: '6. Crime or Safety Incident',
    question: 'Were you robbed (e.g. laptop/notes) or unsafe near exams?',
    evidenceHint: 'SAPS police case number or Campus Protection report.'
  },
  {
    id: 'academic',
    wrcRef: 'Coursework',
    title: '7. Strong Early Marks, Sudden Drop',
    question: 'Were your Term 1/2 marks good before a sudden crisis hit?',
    evidenceHint: 'Ulwazi screenshots showing your passing tests earlier in the year.'
  }
];

const HEALTH_FORM_ITEMS = [
  'Official 2026–2027 Wits Health Form used (not a normal sick note).',
  'Doctor/therapist is not a relative or friend.',
  'Q1–Q4 filled: dates affected and visit dates (exact diagnosis is optional).',
  'Q5 filled: treatment attendance ticked.',
  'Q6 filled: impact on classes, focus, and tests ticked.',
  'Q7 filled: medication effects noted.',
  'Q9 filled: confirms you are stable enough for 2027.',
  'Doctor name, registration number, phone, address, and signature filled.',
  'Official practice stamp clearly stamped on Page 2.'
];

const TOUCHPOINT_OPTIONS = [
  { id: 'ADU', label: 'ADU Tutoring' },
  { id: 'CCDU', label: 'CCDU Counselling / Crisis Line' },
  { id: 'CampusHealth', label: 'Campus Health / Doctor' },
  { id: 'DeferredPortal', label: 'Applied for Deferred Exam' },
  { id: 'FinancialAid', label: 'Financial Aid / NSFAS Office' },
  { id: 'Residence', label: 'Residence Office' },
  { id: 'Lecturer', label: 'Lecturer / Faculty Advisor' }
];
