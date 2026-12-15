// =========================================================================
// OFFICIAL WRC BOOKLET PAGES 4 & 5 KEY DATES MATRIX DATA & USAF DOCUMENT REPOSITORY
// =========================================================================
const OFFICIAL_WRC_MATRICES = {
  normal: {
    id: 'normal',
    topLabel: '2026/2027 READMISSIONS COMMITTEES',
    titlePrefix: 'DATES FOR PUBLICATION OF ',
    titleRed: 'NORMAL EXAMINATION',
    titleSuffix: ' RESULTS AND WITS RE-ADMISSIONS COMMITTEE MEETINGS (WRC 1 & 2)',
    note: "Students, please note the dates listed below on which your Faculty's WRC meetings will be held. Please ensure that you comply with your Faculty's submission deadline and take note of the outcome date.",
    sourcePage: 'Official 2026–2027 WRC Procedures Booklet, Page 4 of 28 (Office of the University Deputy Registrar)',
    rows: [
      {
        milestone: 'LATEST DATE FOR PUBLICATION OF EXAM RESULTS',
        isDeadline: false,
        CLM: '17 December 2026',
        EBE: '18 December 2026',
        HealthSciences: '21 December 2026',
        Humanities: '17 December 2026',
        Science: '18 December 2026'
      },
      {
        milestone: 'WRC1 SUBMISSION DEADLINE (24:00)',
        isDeadline: true,
        CLM: '06 January 2027',
        EBE: '03 January 2027',
        HealthSciences: '02 January 2027',
        Humanities: '04 January 2027',
        Science: '06 January 2027'
      },
      {
        milestone: 'DATES OF WRC1 MEETINGS',
        isDeadline: false,
        CLM: '11 January 2027',
        EBE: '06 January 2027',
        HealthSciences: '06 - 08 January 2027',
        Humanities: '08 January 2027',
        Science: '11 January 2027'
      },
      {
        milestone: 'DATES OF OUTCOME OF WRC1 MEETINGS',
        isDeadline: false,
        CLM: '11 January 2027',
        EBE: '06 January 2027',
        HealthSciences: '11 January 2027',
        Humanities: '11 January 2027',
        Science: '12 January 2027'
      },
      {
        milestone: 'DATES OF WRC-2 MEETINGS',
        isDeadline: false,
        CLM: '15 - 20 January 2027',
        EBE: '13 - 15 January 2027',
        HealthSciences: '13 – 14 January 2027',
        Humanities: '21 - 22 January 2027',
        Science: '18 January 2027'
      },
      {
        milestone: 'OUTCOMES OF WRC-2 MEETINGS',
        isDeadline: false,
        CLM: '20 January 2027',
        EBE: '15 January 2027',
        HealthSciences: '18 January 2027',
        Humanities: '25 January 2027',
        Science: '19 January 2027'
      }
    ]
  },
  deferred: {
    id: 'deferred',
    topLabel: '2026/2027 READMISSIONS COMMITTEES',
    titlePrefix: 'DATES FOR PUBLICATION OF ',
    titleRed: 'SUPPLEMENTARY/DEFERRED EXAMINATION',
    titleSuffix: ' RESULTS AND WITS RE-ADMISSIONS COMMITTEE MEETINGS (WRC 1 & 2)',
    note: "Students, please note the dates listed below on which your Faculty's WRC meetings will be held. Please ensure that you comply with your Faculty's submission deadline and take note of the outcome date.",
    sourcePage: 'Official 2026–2027 WRC Procedures Booklet, Page 5 of 28 (Office of the University Deputy Registrar)',
    rows: [
      {
        milestone: 'LATEST DATE FOR PUBLICATION OF DEFERRED/ SUPPLEMENTARY RESULTS',
        isDeadline: false,
        CLM: '25 January 2027',
        EBE: '22 January 2027',
        HealthSciences: '21 December 2026',
        Humanities: '25 January 2027',
        Science: '26 January 2027'
      },
      {
        milestone: 'WRC1 SUBMISSION DEADLINE (24:00)',
        isDeadline: true,
        CLM: '27 January 2027',
        EBE: '26 January 2027',
        HealthSciences: '02 January 2027',
        Humanities: '28 January 2027',
        Science: '29 January 2027'
      },
      {
        milestone: 'DATES OF WRC1 MEETINGS',
        isDeadline: false,
        CLM: '29 January 2027',
        EBE: '28 January 2027',
        HealthSciences: '06 - 08 January 2027',
        Humanities: '01 February 2027',
        Science: '02 February 2027'
      },
      {
        milestone: 'DATES OF OUTCOME OF WRC1 MEETINGS',
        isDeadline: false,
        CLM: '29 January 2027',
        EBE: '28 January 2027',
        HealthSciences: '11 January 2027',
        Humanities: '01 February 2027',
        Science: '02 February 2027'
      },
      {
        milestone: 'DATES OF WRC-2 MEETINGS',
        isDeadline: false,
        CLM: '04 February 2027',
        EBE: '02 - 03 February 2027',
        HealthSciences: '13 - 14 January 2027',
        Humanities: '03 February 2027',
        Science: '04 February 2027'
      },
      {
        milestone: 'OUTCOMES OF WRC-2 MEETINGS',
        isDeadline: false,
        CLM: '04 February 2027',
        EBE: '03 February 2027',
        HealthSciences: '18 January 2027',
        Humanities: '04 February 2027',
        Science: '04 February 2027'
      }
    ]
  }
};

const DOCUMENT_CATEGORIES = [
  { id: 'all', label: 'All Documents (16)' },
  { id: 'faculty_rules', label: '1. Faculty Rules & Syllabuses' },
  { id: 'wrc_booklets', label: '2. WRC Procedures & Key Dates' },
  { id: 'forms_senate', label: '3. Mandatory Forms & Senate Rules' },
  { id: 'templates', label: '4. Appeal Templates & Checklists' }
];

const ORGANISED_DOCUMENTS = [
  {
    id: 'doc-wrc-master',
    category: 'wrc_booklets',
    faculty: 'All Faculties',
    cycle: '2026–2027 Approved',
    format: 'Official PDF (26 Pages)',
    coverImage: 'assets/images/covers/doc-wrc-master.jpg',
    orientation: 'portrait',
    title: 'Procedures Relating to the Renewal or Refusal of Registration of Students (WRC Master Booklet)',
    summary: 'Governing procedural handbook covering Rule G5.7.2, WRC-1 (Section 3), WRC-2 6-member oral hearings (Section 4), VP and Deans Committee (Section 4.14), Supplementary Guidelines (Section 5), Exclusion Codes (Section 6.2), and the N+2 Rule.',
    url: 'https://www.wits.ac.za/media/wits-university/students/academic-matters/documents/2026%20-%202027%20WRC%20Booklet%20Master%20-%20Approved%20-%20ONLINE%20ONLY.pdf'
  },
  {
    id: 'doc-wrc-normal-dates',
    category: 'wrc_booklets',
    faculty: 'All Faculties',
    cycle: 'Dec 2026 – Jan 2027',
    format: 'Official Schedule PDF',
    coverImage: 'assets/images/covers/doc-wrc-normal-dates.png',
    orientation: 'landscape',
    title: 'Dates for Publication of Normal Examination Results and WRC-1 & WRC-2 Meetings',
    summary: 'Approved schedule of normal exam release dates (17–21 Dec 2026), strict 24:00 WRC-1 submission deadlines (02–06 Jan 2027), and WRC-1/WRC-2 sitting and outcome dates across all five Faculties.',
    url: 'https://www.wits.ac.za/media/wits-university/students/academic-matters/documents/2026%20-%202027%20Dates%20for%20Publication%20of%20Assessment%20Results%20After%20Normal%20Assessments%20Approved.pdf'
  },
  {
    id: 'doc-wrc-deferred-dates',
    category: 'wrc_booklets',
    faculty: 'All Faculties',
    cycle: 'Jan – Feb 2027',
    format: 'Official Schedule PDF',
    coverImage: 'assets/images/covers/doc-wrc-deferred-dates.png',
    orientation: 'landscape',
    title: 'Dates for Publication of Supplementary/Deferred Examination Results and WRC Meetings',
    summary: 'Approved schedule for deferred/supplementary result publication (up to 22–26 Jan 2027), 24:00 WRC-1 submission deadlines (26–29 Jan 2027), and February 2027 WRC-1/WRC-2 outcomes.',
    url: 'https://www.wits.ac.za/media/wits-university/students/academic-matters/documents/2026%20-%202027%20Dates%20for%20Publication%20of%20Deferred%20Assessment%20Results%20-%20Approved.pdf'
  },
  {
    id: 'doc-health-form',
    category: 'forms_senate',
    faculty: 'All Faculties',
    cycle: '2026–2027 Mandatory',
    format: 'Fillable PDF Form (2 Pages)',
    coverImage: 'assets/images/covers/doc-health-form.png',
    orientation: 'portrait',
    title: 'Prescribed 2026–2027 University Health Form (WRC Section 3.5 & 5.4)',
    summary: 'Mandatory medical/psychological practitioner form required for any physical or mental health ground. Ordinary sick notes are rejected; diagnosis disclosure remains optional, but practitioner registration number, official practice stamp, and 2026/2027 academic impact comment are compulsory.',
    url: 'https://www.wits.ac.za/media/wits-university/students/academic-matters/documents/2026-2027%20WRC%20University%20Health%20Form.pdf'
  },
  {
    id: 'doc-clm-ebook',
    category: 'faculty_rules',
    faculty: 'CLM',
    cycle: '2026 Handbook',
    format: 'Faculty Rules PDF (370 Pages)',
    coverImage: 'assets/images/covers/doc-clm-ebook.png',
    orientation: 'portrait',
    title: 'Faculty of Commerce, Law and Management (CLM) Rules and Syllabuses eBook',
    summary: 'Statutory minimum credit progression rules, N+2 duration limits, LLB/BCom/BAccSci curriculum prerequisites, and Faculty standing requirements.',
    url: 'https://www.wits.ac.za/media/wits-university/students/academic-matters/documents/CLM_eBook.pdf'
  },
  {
    id: 'doc-ebe-ebook',
    category: 'faculty_rules',
    faculty: 'EBE',
    cycle: '2026 Handbook',
    format: 'Faculty Rules PDF (373 Pages)',
    coverImage: 'assets/images/covers/doc-ebe-ebook.png',
    orientation: 'portrait',
    title: 'Faculty of Engineering and the Built Environment (EBE) Rules and Syllabuses eBook',
    summary: '4-year BSc Eng (N=4, N+2=6) and 3-year Built Environment progression rules, corequisite chains, design studio progression, and postgraduate FTC thresholds.',
    url: 'https://www.wits.ac.za/media/wits-university/students/academic-matters/documents/EBE_eBook.pdf'
  },
  {
    id: 'doc-hsci-ebook',
    category: 'faculty_rules',
    faculty: 'HealthSciences',
    cycle: '2026 Handbook',
    format: 'Faculty Rules PDF (295 Pages)',
    coverImage: 'assets/images/covers/doc-hsci-ebook.png',
    orientation: 'portrait',
    title: 'Faculty of Health Sciences Rules and Syllabuses eBook',
    summary: 'Clinical and preclinical progression rules across MBBCh, BDS, BPharm, BNurs, BHSc, Physiotherapy, and Occupational Therapy, including Special Cases Committee conversion rules.',
    url: 'https://www.wits.ac.za/media/wits-university/students/academic-matters/documents/HSCi_eBook.pdf'
  },
  {
    id: 'doc-hsci-returning',
    category: 'faculty_rules',
    faculty: 'HealthSciences',
    cycle: '2026 Returning UG',
    format: 'Faculty Guide PDF (10 Pages)',
    coverImage: 'assets/images/covers/doc-hsci-returning.png',
    orientation: 'portrait',
    title: 'Information for New and Returning Undergraduate Students in Health Sciences (2026)',
    summary: 'Operational registration, clinical compliance, early 02 January 2027 WRC cutoff guidance, and student support protocols for returning Health Sciences undergraduates.',
    url: 'https://www.wits.ac.za/media/wits-university/faculties-and-schools/health-sciences/student-documents/undergraduate/Information%20for%20all%20New%20and%20Returning%20Undergraduate%20Students%20in%20the%20Faculty%20of%20Health%20Sciences%20-%202026.pdf'
  },
  {
    id: 'doc-hum-ebook',
    category: 'faculty_rules',
    faculty: 'Humanities',
    cycle: '2026 Handbook',
    format: 'Faculty Rules PDF (494 Pages)',
    coverImage: 'assets/images/covers/doc-hum-ebook.png',
    orientation: 'portrait',
    title: 'Faculty of Humanities Rules and Syllabuses eBook',
    summary: 'BA General and professional Humanities progression credit thresholds, major sequence rules, and unit decision code applications.',
    url: 'https://www.wits.ac.za/media/wits-university/students/academic-matters/documents/Hum_eBook.pdf'
  },
  {
    id: 'doc-edu-ebook',
    category: 'faculty_rules',
    faculty: 'Humanities',
    cycle: '2026 Handbook',
    format: 'Faculty Rules PDF (161 Pages)',
    coverImage: 'assets/images/covers/doc-edu-ebook.png',
    orientation: 'portrait',
    title: 'School of Education (BEd & PGCE) Rules and Syllabuses eBook',
    summary: 'BEd Teaching Experience block progression rules, curriculum stream prerequisites, and readmission conditions.',
    url: 'https://www.wits.ac.za/media/wits-university/students/academic-matters/documents/Edu_eBook.pdf'
  },
  {
    id: 'doc-sci-ebook',
    category: 'faculty_rules',
    faculty: 'Science',
    cycle: '2026 Handbook',
    format: 'Faculty Rules PDF (304 Pages)',
    coverImage: 'assets/images/covers/doc-sci-ebook.png',
    orientation: 'portrait',
    title: 'Faculty of Science Rules and Syllabuses eBook',
    summary: 'BSc YOS 1–3 credit thresholds, laboratory/tutorial Satisfactory Participation (DP / Rule G6.5) rules, and two-major graduation completion rules.',
    url: 'https://www.wits.ac.za/media/wits-university/students/academic-matters/documents/Sci_eBook.pdf'
  },
  {
    id: 'doc-senate-portal',
    category: 'forms_senate',
    faculty: 'All Faculties',
    cycle: '2026 Senate Rules',
    format: 'Official Portal',
    coverImage: 'assets/images/covers/doc-senate-portal.png',
    orientation: 'portrait',
    title: 'Senate General Rules (Rule G1.6, G4.14, G5.7.2, G5.9 & G7.10) & Rules Portal',
    summary: 'Central repository for University General Rules governing registration cancellation (G5.7.2), degree conversion & Occasional Studies (G4.14), course deregistration cutoffs (G5.9: 30 April / 30 September), and examination sub-minima (G7.10).',
    url: 'https://www.wits.ac.za/students/academic-matters/rules-and-syllabuses/'
  },
  {
    id: 'doc-tpl-wrc1-letter',
    category: 'templates',
    faculty: 'All Faculties',
    cycle: 'Help-Desk Template',
    format: 'A4 PDF Template (2 Pages)',
    coverImage: 'assets/images/covers/doc-tpl-wrc1-letter.png',
    orientation: 'portrait',
    localPdf: 'assets/documents/WRC_Structured_Motivational_Letter_Template.pdf',
    title: 'WRC-1 & WRC-2 Structured Motivational Letter Template (5-Section Format)',
    summary: 'Standardised 5-section representation template covering Academic Accountability, Time-Specific Extenuating Circumstances (Sec 5.2), Intra-Year Support Engagement (Sec 3.6.4), 2027 Remediation Plan, and Indexed Annexures.',
    templateKey: 'wrc1_letter'
  },
  {
    id: 'doc-tpl-health-audit',
    category: 'templates',
    faculty: 'All Faculties',
    cycle: 'Help-Desk Checklist',
    format: 'A4 PDF Checklist (2 Pages)',
    coverImage: 'assets/images/covers/doc-tpl-health-audit.png',
    orientation: 'portrait',
    localPdf: 'assets/documents/Wits_Health_Form_9_Point_Checklist.pdf',
    title: '9-Point Prescribed University Health Form Pre-Submission Audit Checklist',
    summary: 'Practitioner briefing checklist ensuring HPCSA/SAPC/SANC registration numbers, physical practice stamp, exact consultation dates, and both 2026 impact and 2027 readiness sections are complete before upload.',
    templateKey: 'health_audit'
  },
  {
    id: 'doc-tpl-nplus2-funding',
    category: 'templates',
    faculty: 'All Faculties',
    cycle: 'MRNL / N+2 Pack',
    format: 'A4 PDF Pack (2 Pages)',
    coverImage: 'assets/images/covers/doc-tpl-nplus2-funding.png',
    orientation: 'portrait',
    localPdf: 'assets/documents/MRNL_N_Plus_2_Proof_of_Funding_Checklist.pdf',
    title: 'MRNL (N+2 Reached) Explicit 2027 Proof of Funding & Completion Plan Checklist',
    summary: 'Mandatory evidentiary checklist under WRC Section 4.10.3(m) for students at or exceeding N+2 who are automatically referred to WRC-2.',
    templateKey: 'nplus2_funding'
  },
  {
    id: 'doc-tpl-wrc2-oral',
    category: 'templates',
    faculty: 'All Faculties',
    cycle: 'WRC-2 Hearing Pack',
    format: 'A4 PDF Guide (2 Pages)',
    coverImage: 'assets/images/covers/doc-tpl-wrc2-oral.png',
    orientation: 'portrait',
    localPdf: 'assets/documents/WRC2_In_Person_Oral_Hearing_3_Min_Guide.pdf',
    title: 'WRC-2 In-Person 6-Member Oral Hearing 3-Minute Script & Section 4.4.2 Peer Guide',
    summary: 'Structured 180-second oral presentation framework, WRC-1 refusal rebuttal prompts, and rules governing optional accompaniment by a currently registered student in good standing.',
    templateKey: 'wrc2_oral'
  }
];

