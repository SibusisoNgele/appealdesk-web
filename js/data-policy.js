// =========================================================================
// 1. VERIFIED WITS POLICY, REAL CAMPUS PHOTOGRAPHY & SERVICE DATA
// =========================================================================
const REFERENCE_NOW_MS = new Date('2026-12-15T19:53:21+02:00').getTime();

// Real Verified Photographs of the University of the Witwatersrand (Wikimedia Commons)
const REAL_WITS_PHOTOS = {
  greatHallMain: "assets/images/great-hall-main.jpg",
  greatHallFallback: "assets/images/great-hall-fallback.jpg",
  jacarandas: "assets/images/jacarandas.jpg",
  libraryLawns: "assets/images/library-lawns.jpg",
  eastCampus: "assets/images/east-campus.jpg"
};

const FACULTIES = {
  Science: {
    shortCode: 'SCI',
    campusLocation: 'East Campus (Oppenheimer Life Sciences & Mathematical Sciences)',
    name: 'Faculty of Science',
    handbookUrl: 'https://www.wits.ac.za/media/wits-university/students/academic-matters/documents/Sci_eBook.pdf',
    expertName: 'Science Faculty Appeal Specialist Desk',
    expertFocus: 'BSc Biological, Physical, Mathematical, Earth & Computational Sciences. Focuses on FNQL laboratory/tutorial DP recovery, WAM BoE schedules, and N+2 major completion audits.',
    slaTurnaround: '12-hour turnaround',
    normalWindowNote: 'Normal exam results release 17–21 Dec 2026; WRC-1 online submissions close strictly at 24:00 (02–06 Jan 2027 per Faculty schedule).'
  },
  CLM: {
    shortCode: 'CLM',
    campusLocation: 'West Campus (New Commerce, Law & FNB Buildings)',
    name: 'Faculty of Commerce, Law and Management (CLM)',
    handbookUrl: 'https://www.wits.ac.za/media/wits-university/students/academic-matters/documents/CLM_eBook.pdf',
    expertName: 'CLM Commerce & Law Specialist Desk',
    expertFocus: 'BCom, BAccSci, BEconSci, Info Systems, PPE & LLB. Focuses on pre-WRC 47–49% non-exit condonation (PMP) checks and finalist >=40% Special Supplementary (WSP3) audits.',
    slaTurnaround: '12-hour turnaround',
    normalWindowNote: 'CLM BoE applies 47–49% non-exit condonation (PMP/PMNP) and >=40% Special Supplementary (WSP3) checks prior to WRC-1.'
  },
  Humanities: {
    shortCode: 'HUM',
    campusLocation: 'East Campus & Parktown Education Campus',
    name: 'Faculty of Humanities (incl. Education)',
    handbookUrl: 'https://www.wits.ac.za/media/wits-university/students/academic-matters/documents/Hum_eBook.pdf',
    expertName: 'Humanities & Education Specialist Desk',
    expertFocus: 'BA General, Media, Psychology, Social Work, Fine Arts & BEd. Focuses on FDEF deferred-refusal rebuttals, FMNR major restructuring, and teaching-experience block rules.',
    slaTurnaround: '12-hour turnaround',
    normalWindowNote: 'Includes BA, Fine Arts, Social Work, and BEd (School of Education Rules & Syllabuses).'
  },
  EBE: {
    shortCode: 'EBE',
    campusLocation: 'East Campus (Chamber of Mines, Hillman & John Moffat)',
    name: 'Faculty of Engineering and the Built Environment (EBE)',
    handbookUrl: 'https://www.wits.ac.za/media/wits-university/students/academic-matters/documents/EBE_eBook.pdf',
    expertName: 'EBE Engineering & Built Environment Desk',
    expertFocus: 'BSc Eng, BEngSc, Architecture, Construction, Property & Planning. Focuses on N=4 (N+2=6 yrs) corequisite chains, design studio rules, and FSUB sub-minimum diagnostics.',
    slaTurnaround: '12-hour turnaround',
    normalWindowNote: '4-year professional degrees carry N=4 (N+2 = 6 years); 3-year degrees carry N=3 (N+2 = 5 years).'
  },
  HealthSciences: {
    shortCode: 'HSC',
    campusLocation: 'Parktown Health Sciences Campus (7 York Road)',
    name: 'Faculty of Health Sciences',
    handbookUrl: 'https://www.wits.ac.za/media/wits-university/students/academic-matters/documents/HSCi_eBook.pdf',
    expertName: 'Health Sciences Clinical Appeal Desk',
    expertFocus: 'MBBCh, BDS, BPharm, BNurs, BHSc, Physiotherapy & OT. Focuses on the early 02 Jan 2027 cutoff, clinical attendance requirements, and Special Cases Committee conversions.',
    slaTurnaround: '8-hour priority SLA',
    normalWindowNote: 'Normal WRC-1 deadline closes 02 January 2027 (24:00). Excluded students seeking internal conversion apply via the Special Cases Committee.'
  }
};

const SERVICE_TIERS = {
  tier1: {
    id: 'tier1',
    name: 'Tier 1: Express Dossier & Letter Audit',
    priceZar: 250,
    desc: 'Automated SIMS code triage, 9-point Wits Health Form verification, and line-by-line written audit of your motivational letter by a matched Faculty Expert.'
  },
  tier2: {
    id: 'tier2',
    name: 'Tier 2: Full Case Compilation & 1-on-1 Faculty Consultation',
    priceZar: 450,
    desc: 'Guided Cohort A/B extenuating diagnostic, full Annexure-indexed motivational letter & 2027 remediation plan build, plus a 45-min 1-on-1 consultation.'
  },
  tier3: {
    id: 'tier3',
    name: 'Tier 3: WRC-2 Oral Hearing & N+2 Intensive Package',
    priceZar: 650,
    desc: 'Everything in Tier 2 plus WRC-1 refusal rebuttal, 60-min 6-member mock WRC-2 oral panel simulation, 3-min oral script prep, and Sec 4.4.2 peer-rep briefing.'
  }
};

const TICKET_STAGES = [
  { stage: 1, title: 'Submitted & Triaged', detail: 'SIMS codes parsed & pre-WRC BoE checks logged.' },
  { stage: 2, title: 'Faculty Expert Matched', detail: 'Assigned to specialist desk for your exact Wits Faculty.' },
  { stage: 3, title: 'Billing & Fee Clearance', detail: 'Invoice issued; awaiting payment or hardship voucher.' },
  { stage: 4, title: 'Expert Audit in Progress', detail: 'Specialist reviewing letter, Health Form & annexures.' },
  { stage: 5, title: 'Ready for Wits Self-Service', detail: 'Final audited pack approved for pre-24:00 Wits upload.' },
  { stage: 6, title: 'WRC-2 Oral Prep / Completed', detail: 'Oral mock hearing completed & WRC outcome tracked.' }
];

const VERIFIED_DEADLINES = [
  { iso: '2027-01-02T23:59:59+02:00', label: '02 Jan 2027 (24:00) – Normal Cycle (e.g. Health Sciences)' },
  { iso: '2027-01-03T23:59:59+02:00', label: '03 Jan 2027 (24:00) – Normal Cycle Faculty Cutoff' },
  { iso: '2027-01-04T23:59:59+02:00', label: '04 Jan 2027 (24:00) – Normal Cycle Faculty Cutoff' },
  { iso: '2027-01-06T23:59:59+02:00', label: '06 Jan 2027 (24:00) – Normal Cycle Faculty Cutoff' },
  { iso: '2027-01-26T23:59:59+02:00', label: '26 Jan 2027 (24:00) – Deferred / Supplementary Cycle (EBE)' },
  { iso: '2027-01-27T23:59:59+02:00', label: '27 Jan 2027 (24:00) – Deferred / Supplementary Cycle (CLM)' },
  { iso: '2027-01-28T23:59:59+02:00', label: '28 Jan 2027 (24:00) – Deferred / Supplementary Cycle' },
  { iso: '2027-01-29T23:59:59+02:00', label: '29 Jan 2027 (24:00) – Deferred / Supplementary Cycle' }
];

const PROGRESSION_CODES = {
  MRNM: {
    title: 'Minimum Requirements Not Met (Within Regulation / N+1)',
    committee: 'WRC-1 (Written Online Appeal)',
    appealable: true,
    badge: 'bg-amber-50 text-amber-950 border-amber-300',
    action: 'Submit online representation + all substantiated annexures on Student Self-Service (Self Service >> Application for WRC) strictly before 24:00 on your Faculty deadline.'
  },
  MRNL: {
    title: 'Minimum Requirements Not Met – Reached N+2 Ceiling',
    committee: 'WRC-2 Automatic Referral (Written + In-Person Oral Hearing)',
    appealable: true,
    badge: 'bg-orange-50 text-orange-950 border-orange-300',
    action: 'Bypasses WRC-1 and goes automatically to WRC-2 upon timely online submission. Explicit 2027 Proof of Funding (Section 4.10.3(m)) and mandatory in-person hearing attendance are required.'
  },
  M1E: {
    title: 'WRC-1 Refused Renewal – Referred to WRC-2 Appeal',
    committee: 'WRC-2 (In-Person Oral + Written Appeal)',
    appealable: true,
    badge: 'bg-rose-50 text-rose-950 border-rose-300',
    action: 'Check your Wits email for WRC-1 written refusal reasons and hearing notice (sent >=24h prior). Mandatory in-person attendance before the 6-member Dean-chaired WRC-2 panel.'
  },
  MRNX: {
    title: 'Minimum Requirements Not Met – No Right of WRC Appeal',
    committee: 'Non-Appealable via WRC (Pivot to Rule G4.14 / Section 4.15)',
    appealable: false,
    badge: 'bg-red-50 text-red-950 border-red-300',
    action: 'WRC appeal is barred by Faculty rules (neither VC, Senior DVC Academic, nor Registrar may overrule). Pivot immediately to Section 4.15 degree conversion (receiving Dean special permission) or Occasional Studies.'
  },
  MEXL: {
    title: 'Did Not Meet Mid-Year Readmission / Progression Requirements',
    committee: 'Non-Appealable via WRC (Mid-Year Exclusion Triggered)',
    appealable: false,
    badge: 'bg-red-50 text-red-950 border-red-300',
    action: 'Mid-year condition breach carries no WRC appeal right. Audit for administrative mark errors or apply for degree conversion / Occasional Studies under Rule G4.14.'
  },
  MFXL: {
    title: 'Failed to Meet Readmissions Committee (WRC) Conditions',
    committee: 'Non-Appealable via WRC (Condition Breach)',
    appealable: false,
    badge: 'bg-red-50 text-red-950 border-red-300',
    action: 'Student may not appeal to WRC after breaching prior M1C/M2C conditions. Verify whether any course mark/deferred outcome was misrecorded, or pivot to Section 4.15 conversion / Occasional Studies.'
  },
  MRNK: {
    title: 'Exclusion Waived by Home Faculty Subject to Conditions',
    committee: 'No WRC Appeal Needed (Comply with Home Faculty Conditions)',
    appealable: false,
    waived: true,
    badge: 'bg-emerald-50 text-emerald-950 border-emerald-300',
    action: 'Your exclusion was already waived at Faculty BoE level. Note: in Science N+2, MRNK requires completing all graduation requirements (Q) in the following academic year.'
  },
  MAR: {
    title: 'Exclusion Waived with Conditions – Return to Same Year of Study',
    committee: 'No WRC Appeal Needed (Sign Conditions Letter)',
    appealable: false,
    waived: true,
    badge: 'bg-emerald-50 text-emerald-950 border-emerald-300',
    action: 'Check your Wits email after registration and sign and return the mandatory Faculty readmission conditions letter by the stipulated deadline.'
  },
  MBR: {
    title: 'Minimum Requirements Not Met – Renewal Permitted by Exams Committee',
    committee: 'No WRC Appeal Needed (Returning At Risk of Exclusion)',
    appealable: false,
    waived: true,
    badge: 'bg-emerald-50 text-emerald-950 border-emerald-300',
    action: 'The Board of Examiners permitted you to return without appealing to WRC, but you are flagged at high risk of exclusion next cycle. Enrol in ADU support immediately.'
  },
  PFS: {
    title: 'Cannot Proceed in This Specific Programme',
    committee: 'Programme Conversion Advisory Required',
    appealable: false,
    badge: 'bg-slate-100 text-slate-900 border-slate-300',
    action: 'You cannot continue in your current programme track; consult an Academic Advisor / receiving Dean immediately to convert to an aligned qualification.'
  }
};

const UNIT_CODES = {
  FAL: { label: 'FAL / FAIL – Standard Fail', diagnostic: 'Standard mark deficit below 50%.' },
  FNQL: { label: 'FNQ / FNQL – Did Not Qualify to Write (DP Refused)', diagnostic: 'DP lost under Rule G6.5 before exams started. Motivation MUST explain semester-long attendance, lab, tutorial, or test disruption.' },
  FABS: { label: 'FAB / FABS – Failed, Absent from Exam', diagnostic: 'Missed final exam. WRC will check why you did not apply for a deferred assessment within 3 days on Self-Service.' },
  FDEF: { label: 'FDF / FDEF – Failed, Deferred Exam Refused', diagnostic: 'High-scrutiny WRC flag: explain why your deferred exam request was declined (e.g. late filing due to hospitalisation or wrong medical form) and supply full proof now.' },
  FSUB: { label: 'FSB / FSUB – Failed on Sub-Minimum', diagnostic: 'Composite mark cannot be condoned by the Board of Examiners under General Rule G7.10 because an exam/practical sub-minimum was missed.' },
  FMNR: { label: 'FNR / FMNR – Fail, May Not Repeat Unit', diagnostic: 'You are barred from repeating this course. Your 2027 remediation plan must propose an alternative major or degree conversion.' },
  PMP: { label: 'PMP / PMNP – Condoned Pass (50%, May Not Proceed)', diagnostic: 'Credit granted by BoE, but you cannot register for the next level in this subject without special curriculum revision.' },
  WSP3: { label: 'WS3 / WSP3 – Special Supplementary Granted', diagnostic: 'Graduating finalist special supp granted (cannot be deferred if missed).' },
  PASS: { label: 'PAS / PASS – Passed Course', diagnostic: 'Credit obtained.' }
};

const COHORT_B_DOMAINS = [
  {
    id: 'health',
    wrcRef: 'WRC Sec 5.2(e) & 5.4',
    title: '1. Physical or Chronic Ill-Health',
    question: 'Did recurring physical illness, hospitalisation, surgery, or medication side effects impair your attendance, concentration, or coursework over several weeks?',
    evidenceHint: 'Mandatory stamped 2026–2027 Wits University Health Form completed by an independent registered practitioner (standard sick notes are rejected).'
  },
  {
    id: 'mental',
    wrcRef: 'WRC Sec 5.2(d) & (h)',
    title: '2. Emotional & Psychological Distress',
    question: 'Did grief, depression, severe anxiety, trauma, or burnout cause academic paralysis (such as missing tutorials, tests, or the 3-day deferred exam window)?',
    evidenceHint: 'Stamped Wits University Health Form from psychologist/psychiatrist/doctor, plus CCDU attendance confirmation or Wits Crisis Line (0800 111 331) record.'
  },
  {
    id: 'finance',
    wrcRef: 'WRC Sec 5.2(c) & (i)',
    title: '3. Financial & Material Insecurity',
    question: 'Did NSFAS/bursary defunding, food insecurity, lack of a laptop/textbooks, transport deficits, or excessive part-time work hours disrupt your study time?',
    evidenceHint: 'NSFAS/sponsor status letter, parent retrenchment/affidavit, bank statements, plus explicit 2027 Proof of Funding (mandatory if MRNL / N+2).'
  },
  {
    id: 'housing',
    wrcRef: 'WRC Sec 5.2(b)',
    title: '4. Accommodation & Commuting Instability',
    question: 'Did you lose residence/accommodation, face eviction, live in an unsafe or overcrowded space, or spend 3+ hours daily commuting?',
    evidenceHint: 'Eviction/lease cancellation letter, Wits Residence Office correspondence, or commissioned affidavit confirming living/commuting conditions and 2027 housing fix.'
  },
  {
    id: 'family',
    wrcRef: 'WRC Sec 5.2(f)',
    title: '5. Family Difficulties & Caregiving',
    question: 'Did bereavement, critical illness of a close family member, breadwinner job loss, or emergency caregiving pull you away from academic work?',
    evidenceHint: 'Certified death certificate / funeral programme or family medical letter + commissioned SAPS affidavit confirming your relationship and dates affected.'
  },
  {
    id: 'social',
    wrcRef: 'WRC Sec 5.2(g)',
    title: '6. Crime, Safety & Acute Social Stressors',
    question: 'Were you mugged, robbed of your laptop/notes near assessments, or affected by gender-based harm or acute safety threats?',
    evidenceHint: 'Official SAPS CAS number / police affidavit, Gender Equity Office (GEO) or Campus Protection Services (CPS) incident report showing exact dates.'
  },
  {
    id: 'academic',
    wrcRef: 'WRC Sec 5.2(a)',
    title: '7. Intra-Year Academic Trajectory & Transition',
    question: 'Were your Semester 1 or mid-year Ulwazi marks solid (e.g. 50%+) before a sudden second-half drop, or did a prerequisite/timetable shock derail one subject?',
    evidenceHint: 'Ulwazi / Canvas continuous assessment mark screenshots showing strong early coursework, tutorial attendance logs, and ADU tutor reports.'
  }
];

const HEALTH_FORM_ITEMS = [
  'Official 2026–2027 Wits University Health Form used (NOT an ordinary doctor sick note or discharge slip).',
  'Practitioner is independent (not a relative, friend, colleague, or socially connected to you).',
  'Q1–Q4 completed: Period of disorder, exact consultation dates, and treatment start date entered (diagnosis disclosure itself is optional).',
  'Q5 completed: Treatment compliance box ticked by practitioner (Entirely / Erratic / Not compliant / Unknown).',
  'Q6 completed: Sustained impact rated across Attendance, Concentration, and Work Completion (confirming sustained impact rather than brief illness).',
  'Q7 completed: Impact of prescribed medication or treatment on ongoing university study documented.',
  'Q9 completed: Practitioner ticked whether your condition has stabilised/improved for 2027 (with explanation if Conditional).',
  'Practitioner full name, HPCSA/practice number, telephone number, physical address, and signature completed.',
  'Official Medical Practice Stamp clearly affixed on Page 2 (WRC checks authenticity directly).'
];

const TOUCHPOINT_OPTIONS = [
  { id: 'ADU', label: 'Academic Development Unit (ADU) / Tutorials' },
  { id: 'CCDU', label: 'CCDU Counselling / Wits Crisis Line' },
  { id: 'CampusHealth', label: 'Campus Health & Wellness / External Doctor' },
  { id: 'DeferredPortal', label: 'Applied for Deferred Exam within 3 days' },
  { id: 'FinancialAid', label: 'Financial Aid / NSFAS / Hardship Fund Office' },
  { id: 'Residence', label: 'Residence / Accommodation Officer' },
  { id: 'Lecturer', label: 'Consulted Course Coordinator / Head of School' }
];

