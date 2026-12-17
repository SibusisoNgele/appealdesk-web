// =========================================================================
// OFFICIAL WRC BOOKLET PAGES 4 & 5 KEY DATES MATRIX DATA & USAF DOCUMENT REPOSITORY
// =========================================================================
const OFFICIAL_WRC_MATRICES = {
  normal: {
    id: 'normal',
    topLabel: '2026/2027 READMISSIONS COMMITTEES',
    titlePrefix: 'DATES FOR PUBLICATION OF ',
    titleRed: 'NORMAL EXAM',
    titleSuffix: ' RESULTS & APPEAL DATES (WRC-1 & WRC-2)',
    note: 'Find your Faculty column below. Submit before midnight (24:00) on your WRC-1 deadline.',
    sourcePage: 'Official 2026–2027 Wits WRC Booklet (Page 4)',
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
    titleRed: 'SUPP / DEFERRED EXAM',
    titleSuffix: ' RESULTS & APPEAL DATES (WRC-1 & WRC-2)',
    note: 'For students writing January supplementary or deferred exams. Submit before midnight (24:00).',
    sourcePage: 'Official 2026–2027 Wits WRC Booklet (Page 5)',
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
    cycle: '2026–2027',
    format: 'Official PDF (26p)',
    coverImage: 'assets/images/covers/doc-wrc-master.jpg',
    orientation: 'portrait',
    title: 'Wits WRC Appeal Rules Booklet (2026/2027)',
    summary: 'Full official rules for WRC-1 written appeals, WRC-2 hearings, exclusion codes, and the N+2 rule.',
    url: 'https://www.wits.ac.za/media/wits-university/students/academic-matters/documents/2026%20-%202027%20WRC%20Booklet%20Master%20-%20Approved%20-%20ONLINE%20ONLY.pdf'
  },
  {
    id: 'doc-wrc-normal-dates',
    category: 'wrc_booklets',
    faculty: 'All Faculties',
    cycle: 'Dec 2026 – Jan 2027',
    format: 'Schedule PDF',
    coverImage: 'assets/images/covers/doc-wrc-normal-dates.png',
    orientation: 'landscape',
    title: 'Normal Exam Results & Appeal Deadlines',
    summary: 'Official Dec 2026 result dates, Jan 2027 midnight deadlines, and outcome dates for all 5 Faculties.',
    url: 'https://www.wits.ac.za/media/wits-university/students/academic-matters/documents/2026%20-%202027%20Dates%20for%20Publication%20of%20Assessment%20Results%20After%20Normal%20Assessments%20Approved.pdf'
  },
  {
    id: 'doc-wrc-deferred-dates',
    category: 'wrc_booklets',
    faculty: 'All Faculties',
    cycle: 'Jan – Feb 2027',
    format: 'Schedule PDF',
    coverImage: 'assets/images/covers/doc-wrc-deferred-dates.png',
    orientation: 'landscape',
    title: 'Supp & Deferred Exam Appeal Deadlines',
    summary: 'Late January deadlines and February outcome dates for supplementary and deferred exams.',
    url: 'https://www.wits.ac.za/media/wits-university/students/academic-matters/documents/2026%20-%202027%20Dates%20for%20Publication%20of%20Deferred%20Assessment%20Results%20-%20Approved.pdf'
  },
  {
    id: 'doc-health-form',
    category: 'forms_senate',
    faculty: 'All Faculties',
    cycle: 'Compulsory',
    format: 'Fillable PDF (2p)',
    coverImage: 'assets/images/covers/doc-health-form.png',
    orientation: 'portrait',
    title: 'Official Wits University Health Form (2026–2027)',
    summary: 'Compulsory form your doctor or CCDU must sign and stamp for any health appeal. Normal sick notes are rejected.',
    url: 'https://www.wits.ac.za/media/wits-university/students/academic-matters/documents/2026-2027%20WRC%20University%20Health%20Form.pdf'
  },
  {
    id: 'doc-clm-ebook',
    category: 'faculty_rules',
    faculty: 'CLM',
    cycle: '2026 Rules',
    format: 'Handbook PDF',
    coverImage: 'assets/images/covers/doc-clm-ebook.png',
    orientation: 'portrait',
    title: 'Commerce, Law & Management (CLM) Rules Book',
    summary: 'Minimum credits, N+2 limits, and rules for BCom, BAccSci, and LLB degrees.',
    url: 'https://www.wits.ac.za/media/wits-university/students/academic-matters/documents/CLM_eBook.pdf'
  },
  {
    id: 'doc-ebe-ebook',
    category: 'faculty_rules',
    faculty: 'EBE',
    cycle: '2026 Rules',
    format: 'Handbook PDF',
    coverImage: 'assets/images/covers/doc-ebe-ebook.png',
    orientation: 'portrait',
    title: 'Engineering & Built Environment (EBE) Rules Book',
    summary: 'Pass rules and prerequisites for Engineering, Architecture, and Construction degrees.',
    url: 'https://www.wits.ac.za/media/wits-university/students/academic-matters/documents/EBE_eBook.pdf'
  },
  {
    id: 'doc-hsci-ebook',
    category: 'faculty_rules',
    faculty: 'HealthSciences',
    cycle: '2026 Rules',
    format: 'Handbook PDF',
    coverImage: 'assets/images/covers/doc-hsci-ebook.png',
    orientation: 'portrait',
    title: 'Health Sciences Rules Book',
    summary: 'Clinical and pass rules for Medicine, Pharmacy, Nursing, BHSc, Physio, and OT.',
    url: 'https://www.wits.ac.za/media/wits-university/students/academic-matters/documents/HSCi_eBook.pdf'
  },
  {
    id: 'doc-hsci-returning',
    category: 'faculty_rules',
    faculty: 'HealthSciences',
    cycle: '2026 Guide',
    format: 'Guide PDF (10p)',
    coverImage: 'assets/images/covers/doc-hsci-returning.png',
    orientation: 'portrait',
    title: 'Health Sciences Returning Student Guide',
    summary: 'Registration steps, clinical rules, and the early 02 Jan appeal deadline.',
    url: 'https://www.wits.ac.za/media/wits-university/faculties-and-schools/health-sciences/student-documents/undergraduate/Information%20for%20all%20New%20and%20Returning%20Undergraduate%20Students%20in%20the%20Faculty%20of%20Health%20Sciences%20-%202026.pdf'
  },
  {
    id: 'doc-hum-ebook',
    category: 'faculty_rules',
    faculty: 'Humanities',
    cycle: '2026 Rules',
    format: 'Handbook PDF',
    coverImage: 'assets/images/covers/doc-hum-ebook.png',
    orientation: 'portrait',
    title: 'Humanities Rules Book',
    summary: 'Credit rules and major requirements for BA, Social Work, Media, and Fine Arts.',
    url: 'https://www.wits.ac.za/media/wits-university/students/academic-matters/documents/Hum_eBook.pdf'
  },
  {
    id: 'doc-edu-ebook',
    category: 'faculty_rules',
    faculty: 'Humanities',
    cycle: '2026 Rules',
    format: 'Handbook PDF',
    coverImage: 'assets/images/covers/doc-edu-ebook.png',
    orientation: 'portrait',
    title: 'School of Education (BEd & PGCE) Rules Book',
    summary: 'Teaching Experience rules and pass requirements for Education students.',
    url: 'https://www.wits.ac.za/media/wits-university/students/academic-matters/documents/Edu_eBook.pdf'
  },
  {
    id: 'doc-sci-ebook',
    category: 'faculty_rules',
    faculty: 'Science',
    cycle: '2026 Rules',
    format: 'Handbook PDF',
    coverImage: 'assets/images/covers/doc-sci-ebook.png',
    orientation: 'portrait',
    title: 'Faculty of Science Rules Book',
    summary: 'Credit rules, lab DP requirements, and major completion rules for BSc students.',
    url: 'https://www.wits.ac.za/media/wits-university/students/academic-matters/documents/Sci_eBook.pdf'
  },
  {
    id: 'doc-senate-portal',
    category: 'forms_senate',
    faculty: 'All Faculties',
    cycle: 'General Rules',
    format: 'Wits Portal',
    coverImage: 'assets/images/covers/doc-senate-portal.png',
    orientation: 'portrait',
    title: 'Wits General Rules (Rule G)',
    summary: 'University-wide rules on exclusions, course drop dates, and switching degrees.',
    url: 'https://www.wits.ac.za/students/academic-matters/rules-and-syllabuses/'
  },
  {
    id: 'doc-tpl-wrc1-letter',
    category: 'templates',
    faculty: 'All Faculties',
    cycle: 'Free Template',
    format: 'PDF Template (2p)',
    coverImage: 'assets/images/covers/doc-tpl-wrc1-letter.png',
    orientation: 'portrait',
    localPdf: 'assets/documents/WRC_Structured_Motivational_Letter_Template.pdf',
    title: 'Appeal Motivational Letter Template',
    summary: 'Easy 5-part structure for writing a clear Wits readmission appeal letter.',
    templateKey: 'wrc1_letter'
  },
  {
    id: 'doc-tpl-health-audit',
    category: 'templates',
    faculty: 'All Faculties',
    cycle: 'Free Checklist',
    format: 'PDF Checklist (2p)',
    coverImage: 'assets/images/covers/doc-tpl-health-audit.png',
    orientation: 'portrait',
    localPdf: 'assets/documents/Wits_Health_Form_9_Point_Checklist.pdf',
    title: '9-Point Wits Health Form Checklist',
    summary: 'Quick checklist to take to your doctor so no stamp or field is missed.',
    templateKey: 'health_audit'
  },
  {
    id: 'doc-tpl-nplus2-funding',
    category: 'templates',
    faculty: 'All Faculties',
    cycle: 'N+2 Checklist',
    format: 'PDF Checklist (2p)',
    coverImage: 'assets/images/covers/doc-tpl-nplus2-funding.png',
    orientation: 'portrait',
    localPdf: 'assets/documents/MRNL_N_Plus_2_Proof_of_Funding_Checklist.pdf',
    title: 'N+2 (MRNL) 2027 Proof of Funding Checklist',
    summary: 'What your sponsor, bursary, or NSFAS letter must show for an N+2 appeal.',
    templateKey: 'nplus2_funding'
  },
  {
    id: 'doc-tpl-wrc2-oral',
    category: 'templates',
    faculty: 'All Faculties',
    cycle: 'Hearing Guide',
    format: 'PDF Guide (2p)',
    coverImage: 'assets/images/covers/doc-tpl-wrc2-oral.png',
    orientation: 'portrait',
    localPdf: 'assets/documents/WRC2_In_Person_Oral_Hearing_3_Min_Guide.pdf',
    title: 'WRC-2 In-Person Hearing 3-Minute Speech Guide',
    summary: 'Simple 3-minute speech outline and rules on bringing a fellow Wits student.',
    templateKey: 'wrc2_oral'
  }
];

