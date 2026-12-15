// =========================================================================
// INTEGRATED STUDENT READMISSION HANDBOOK (2026/2027 CYCLE — OPEN EDITORIAL)
// =========================================================================

function buildIntegratedGroundsHtml() {
  const validItems = [
    {
      title: 'Severe Medical Illness or Physical Injury',
      desc: 'Major medical condition, surgery, chronic illness, or hospitalisation during the academic cycle.',
      req: 'Signed medical reports & Prescribed 2026–2027 University Health Form.'
    },
    {
      title: 'Documented Mental Health or Psycho-Social Crisis',
      desc: 'Severe anxiety, depression, trauma, or acute psychological distress impairing assessments.',
      req: 'CCDU or registered practitioner University Health Form (diagnosis optional under POPIA; impact required).'
    },
    {
      title: 'Family Bereavement',
      desc: 'Death of an immediate family member or dependant during critical study or examination periods.',
      req: 'Certified death certificate & affidavit confirming family relationship.'
    },
    {
      title: 'Acute Domestic or Financial Trauma',
      desc: 'Severe unexpected hardship, eviction, trauma, or sudden loss of primary funding or accommodation.',
      req: 'Supporting sworn affidavits, eviction notices, or official funding/bursary records.'
    },
    {
      title: 'Validated System or Administrative Error',
      desc: 'Documented university administrative errors or proven forced academic disruptions.',
      req: 'Official Faculty confirmation or dated university correspondence.'
    }
  ];

  const invalidItems = [
    {
      title: 'Unsubstantiated or Unverified Claims',
      desc: 'General explanations submitted without independent documentary proof or official certificates.'
    },
    {
      title: 'Lack of Effort or Disengagement',
      desc: '"I didn\'t study enough", "I felt unmotivated", or "The modules were too difficult."'
    },
    {
      title: 'Failure to Seek Timely Help',
      desc: 'Chronic ongoing difficulties never reported to CCDU, Campus Health, ADU, or Faculty tutors during the year.'
    },
    {
      title: 'Complaints About Staff or Curriculum',
      desc: 'Blaming lecturers, assessment difficulty, or university rules without formal, timely grievance filings.'
    },
    {
      title: 'Vague Promises Without a Plan',
      desc: 'Stating "I will try harder next year" without a viable, structured 2027 academic recovery strategy.'
    }
  ];

  const checkBadge = `<span class="w-6 h-6 rounded-full bg-emerald-100/90 text-emerald-700 inline-flex items-center justify-center shrink-0 mt-0.5"><svg class="w-3.5 h-3.5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clip-rule="evenodd"/></svg></span>`;
  const crossBadge = `<span class="w-6 h-6 rounded-full bg-rose-100/90 text-rose-700 inline-flex items-center justify-center shrink-0 mt-0.5"><svg class="w-3.5 h-3.5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clip-rule="evenodd"/></svg></span>`;

  return `
    <div class="space-y-8" aria-label="Valid Grounds for Appeal and Progression Rules">
      <div class="flex items-start sm:items-center gap-4">
        <div class="character-medallion char-delay-1 shrink-0" aria-hidden="true">
          ${typeof getIllustratedCharacterSvg === 'function' ? getIllustratedCharacterSvg('grounds') : ''}
        </div>
        <div class="space-y-1">
          <h3 class="font-corporate-serif text-xl sm:text-2xl font-semibold wits-navy-text leading-snug">
            Valid Grounds for Appeal &amp; Governing Progression Rules
          </h3>
          <p class="text-[14.5px] sm:text-[15px] text-slate-600 max-w-3xl leading-relaxed">
            Readmissions committees assess documented circumstances that disrupted your academic year alongside Senate General Rule G and your Faculty's standing progression rules.
          </p>
        </div>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-12">
        <!-- Acceptable Extenuating Grounds (Open Flowing Copy) -->
        <div class="space-y-5">
          <div class="flex items-center gap-2.5 pb-2 border-b border-emerald-200/80">
            ${checkBadge}
            <h4 class="font-corporate-serif text-lg font-semibold wits-navy-text">Acceptable Extenuating Grounds</h4>
          </div>
          <ul class="space-y-5">
            ${validItems.map(item => `
              <li class="flex items-start gap-3">
                ${checkBadge}
                <div class="space-y-1">
                  <div class="font-semibold text-[15px] wits-navy-text leading-snug">${escapeHtml(item.title)}</div>
                  <p class="text-sm text-slate-600 leading-relaxed">${escapeHtml(item.desc)}</p>
                  <p class="text-[13px] text-emerald-900/90 leading-snug"><strong class="font-semibold">Proof required:</strong> ${escapeHtml(item.req)}</p>
                </div>
              </li>
            `).join('')}
          </ul>
        </div>

        <!-- Grounds Commonly Refused (Open Flowing Copy) -->
        <div class="space-y-5 lg:border-l lg:border-slate-200/75 lg:pl-10">
          <div class="flex items-center gap-2.5 pb-2 border-b border-rose-200/80">
            ${crossBadge}
            <h4 class="font-corporate-serif text-lg font-semibold text-[#7f1d1d]">Grounds Committees Refuse</h4>
          </div>
          <ul class="space-y-5">
            ${invalidItems.map(item => `
              <li class="flex items-start gap-3">
                ${crossBadge}
                <div class="space-y-1">
                  <div class="font-semibold text-[15px] text-[#7f1d1d] leading-snug">${escapeHtml(item.title)}</div>
                  <p class="text-sm text-slate-600 leading-relaxed">${escapeHtml(item.desc)}</p>
                </div>
              </li>
            `).join('')}
          </ul>
        </div>
      </div>

      <!-- Governing Senate Progression Rules (Open 3-Column Editorial Strip, Zero Boxes) -->
      <div class="pt-6 border-t border-slate-200/75 space-y-4">
        <div class="flex flex-wrap items-baseline justify-between gap-2">
          <h4 class="font-corporate-serif text-lg font-semibold wits-navy-text">Key Senate Progression Policies</h4>
          <span class="text-xs font-medium text-slate-500">Senate General Rule G &amp; 2026 Faculty Handbooks</span>
        </div>
        <div class="grid grid-cols-1 md:grid-cols-3 gap-7">
          <div class="flex items-start gap-3.5">
            <div class="soft-icon-medallion bg-sky-100/80 text-[#0d4785]">
              <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M9 12h6m-6 4h4m5-10V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2h10a2 2 0 002-2V9l-4-3z"/></svg>
            </div>
            <div class="space-y-1">
              <div class="font-semibold text-[15px] wits-navy-text">Rule G (Academic Progression)</div>
              <p class="text-sm text-slate-600 leading-relaxed">Students must meet minimum annual credit thresholds specified in 2026 Faculty Handbooks. Falling below triggers academic exclusion.</p>
            </div>
          </div>
          <div class="flex items-start gap-3.5">
            <div class="soft-icon-medallion bg-indigo-100/75 text-indigo-800">
              <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="3" y="4" width="18" height="17" rx="2"/><path stroke-linecap="round" d="M16 2v4M8 2v4M3 10h18"/><circle cx="15" cy="15" r="2.5"/></svg>
            </div>
            <div class="space-y-1">
              <div class="font-semibold text-[15px] wits-navy-text">The N+2 Rule (Maximum Duration)</div>
              <p class="text-sm text-slate-600 leading-relaxed">Degrees must finish within N+2 years. Reaching N+2 (<span class="font-corporate-mono text-xs font-semibold text-[#002855]">MRNL</span>) triggers automatic WRC-2 referral with compulsory 2027 funding proof.</p>
            </div>
          </div>
          <div class="flex items-start gap-3.5">
            <div class="soft-icon-medallion bg-emerald-100/80 text-emerald-800">
              <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4"/></svg>
            </div>
            <div class="space-y-1">
              <div class="font-semibold text-[15px] wits-navy-text">Committee Evaluation Criteria</div>
              <p class="text-sm text-slate-600 leading-relaxed">Panels test three factors: direct causation of the deficit, independent verifiable proof, and a realistic 2027 recovery plan.</p>
            </div>
          </div>
        </div>
      </div>

      <p class="text-xs sm:text-[13px] text-slate-500 pt-1">
        Need immediate emotional support while preparing your appeal? Wits Crisis Line: <strong class="font-semibold text-slate-700 tabular-nums">0800 111 331</strong> &middot; CCDU: <strong class="font-semibold text-slate-700 tabular-nums">011 717 9140</strong> &middot; Campus Health: <strong class="font-semibold text-slate-700 tabular-nums">011 717 9111</strong>.
      </p>
    </div>
  `;
}

function buildIntegratedChecklistHtml() {
  const items = [
    {
      num: '01',
      tint: 'bg-sky-100/85 text-[#0b4f8a]',
      title: 'Completed & Signed Official WRC-1 Form',
      icon: `<svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M9 12h6m-6 4h3m4-12H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V8l-4-4z"/><path stroke-linecap="round" stroke-linejoin="round" d="M14 17l4-4 2 2-4 4h-2v-2z"/></svg>`,
      summary: 'Complete the official 2026/2027 Student Self-Service WRC-1 portal form, verify your student number, Faculty, degree code, and contact details, and confirm the electronic declaration before upload.'
    },
    {
      num: '02',
      tint: 'bg-indigo-100/80 text-indigo-800',
      title: 'Personal Motivational Letter',
      icon: `<svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M7 8h10M7 12h10M7 16h6M5 4h14a2 2 0 012 2v12a2 2 0 01-2 2H5a2 2 0 01-2-2V6a2 2 0 012-2z"/></svg>`,
      summary: 'Explain your unexpected extenuating factors with an exact 2026 timeline, detail any intra-year support used (CCDU, ADU, tutors, Faculty office), and set out concrete 2027 recovery steps linked to your annexures.'
    },
    {
      num: '03',
      tint: 'bg-teal-100/85 text-teal-800',
      title: 'Official University Health Form (If Applicable)',
      icon: `<svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="4" y="3" width="16" height="18" rx="2"/><path stroke-linecap="round" d="M12 8v6M9 11h6M8 17h8"/></svg>`,
      summary: 'Mandatory for any physical or mental health ground—ordinary GP sick notes are rejected. Must be completed, signed, and stamped by a registered practitioner or CCDU (diagnosis optional under POPIA; 2026 impact and 2027 readiness compulsory).'
    },
    {
      num: '04',
      tint: 'bg-emerald-100/85 text-emerald-800',
      title: 'Verified Supporting Evidence & Documentation',
      icon: `<svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M3 7a2 2 0 012-2h5l2 2h7a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2V7z"/><path stroke-linecap="round" stroke-linejoin="round" d="M9 13l2 2 4-4"/></svg>`,
      summary: 'Attach independent proof tied directly to your 2026 period of difficulty: hospital records, certified death certificates, sworn affidavits, CCDU letters, or official NSFAS, bursary, and housing records.'
    },
    {
      num: '05',
      tint: 'bg-violet-100/80 text-violet-800',
      title: 'Academic Transcript & Results Statement',
      icon: `<svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="4" y="3" width="16" height="18" rx="2"/><path stroke-linecap="round" d="M8 7h8M8 11h8M8 15h4M15 15h1"/></svg>`,
      summary: 'Download your complete unofficial transcript from Student Self-Service to verify your full history, 2026 marks, credits, and SIMS progression code—and flag any borderline 47–49% non-exit marks for pre-WRC BoE condonation.'
    },
    {
      num: '06',
      tint: 'bg-amber-100/85 text-amber-800',
      title: 'Realistic 2027 Academic Recovery Plan',
      icon: `<svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><path stroke-linecap="round" d="M12 2v2M12 20v2M2 12h2M20 12h2"/></svg>`,
      summary: 'Specify repeating courses, a sustainable 2027 credit load, prerequisites, and scheduled ADU tutoring or CCDU milestones—plus explicit 2027 proof of funding if you have reached N+2 (MRNL).'
    }
  ];

  return `
    <div class="space-y-7" aria-label="Mandatory WRC-1 Appeal Pack">
      <div class="flex items-start sm:items-center gap-4">
        <div class="character-medallion char-delay-2 shrink-0" aria-hidden="true">
          ${typeof getIllustratedCharacterSvg === 'function' ? getIllustratedCharacterSvg('pack') : ''}
        </div>
        <div class="space-y-1">
          <h3 class="font-corporate-serif text-xl sm:text-2xl font-semibold wits-navy-text leading-snug">
            What Belongs in Your WRC-1 Appeal Pack
          </h3>
          <p class="text-[14.5px] sm:text-[15px] text-slate-600 max-w-3xl leading-relaxed">
            Six essential elements that make up a complete, verifiable readmission representation before you upload to Student Self-Service.
          </p>
        </div>
      </div>

      <div class="editorial-warning-note text-sm text-slate-700 leading-relaxed max-w-4xl">
        <strong class="font-semibold text-[#92400e]">Do not submit an incomplete appeal:</strong>
        Under WRC Section 5.3, unsubstantiated claims or missing mandatory forms lead to summary refusal.
      </div>

      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-9 gap-y-8 pt-1">
        ${items.map(it => `
          <div class="space-y-2.5">
            <div class="flex items-center gap-3">
              <div class="soft-icon-medallion ${it.tint}">
                ${it.icon}
              </div>
              <span class="text-xs font-bold tracking-wider uppercase text-slate-400 tabular-nums">Item ${it.num}</span>
            </div>
            <h4 class="font-corporate-serif text-[16.5px] font-semibold wits-navy-text leading-snug">${escapeHtml(it.title)}</h4>
            <p class="text-sm text-slate-600 leading-relaxed">${escapeHtml(it.summary)}</p>
          </div>
        `).join('')}
      </div>

      <div class="editorial-accent-note flex flex-col lg:flex-row lg:items-center justify-between gap-3 text-sm text-slate-700">
        <div class="leading-relaxed">
          <strong class="font-semibold wits-navy-text">Submission Protocol:</strong>
          Merge all annexures into one clear PDF named <span class="font-corporate-mono text-xs font-semibold text-[#002855]">StudentNo_WRC1_Appeal_2026_2027.pdf</span>, and keep your Student Self-Service upload confirmation email and timestamp.
        </div>
        <button type="button" onclick="openDocumentsCategory('forms_senate')" class="text-sm font-semibold text-[#0d4785] hover:underline whitespace-nowrap self-start lg:self-center no-print">
          Open Official Forms &amp; Templates &rarr;
        </button>
      </div>
    </div>
  `;
}

function buildIntegratedJourneyHtml() {
  const stages = [
    {
      num: '01',
      title: 'Exclusion Notification',
      window: '17–21 December 2026',
      highlight: false,
      summary: 'Year-end normal exam results are published on Student Self-Service. Confirm your exact SIMS progression code (MRNM, MRNL, M1E, or MRNX), audit your credit deficit immediately, and check pre-WRC BoE condonation entitlements.'
    },
    {
      num: '02',
      title: 'Appeal Preparation & Evidence Gathering',
      window: 'Dec 2026 – Early Jan 2027',
      highlight: false,
      summary: 'Compile independent proof—a stamped Prescribed University Health Form, sworn affidavits, CCDU/ADU records, or funding letters—and draft your 5-section motivational representation and realistic 2027 recovery plan.'
    },
    {
      num: '03',
      title: 'WRC-1 Online Submission Deadline',
      window: '02–06 January 2027 (24:00)',
      highlight: true,
      summary: 'Strict midnight (24:00) cutoff by Faculty: Health Sciences (02 Jan), EBE (03 Jan), Humanities (04 Jan), CLM & Science (06 Jan). Deferred/Supplementary appeals close 26–29 January 2027 (24:00). Upload one consolidated PDF via Self-Service.'
    },
    {
      num: '04',
      title: 'Faculty WRC-1 Committee Review',
      window: '06–12 January 2027',
      highlight: false,
      summary: 'Faculty Readmissions Committees deliberate on written representations (06–11 Jan) and release outcomes via Student Self-Service (06–12 Jan): either Conditionally Readmitted (M1C) or Appeal Refused (M1E — eligible for WRC-2).'
    },
    {
      num: '05',
      title: 'WRC-2 In-Person Oral Hearing & Registration',
      window: '13–25 Jan / Early Feb 2027',
      highlight: false,
      summary: 'M1E refusals and automatic MRNL (N+2) cases appear before the 6-member Dean-chaired WRC-2 panel (mandatory attendance; optional fellow-student peer accompaniment under Sec 4.4.2). Check Wits email daily for 24-hour slot notices, and register immediately if readmitted (M1C or M2C).'
    }
  ];

  return `
    <div class="space-y-7" aria-label="The 5-Stage Appeal Journey">
      <div class="flex items-start sm:items-center gap-4">
        <div class="character-medallion char-delay-3 shrink-0" aria-hidden="true">
          ${typeof getIllustratedCharacterSvg === 'function' ? getIllustratedCharacterSvg('journey') : ''}
        </div>
        <div class="space-y-1">
          <h3 class="font-corporate-serif text-xl sm:text-2xl font-semibold wits-navy-text leading-snug">
            The 5-Stage Readmission Journey
          </h3>
          <p class="text-[14.5px] sm:text-[15px] text-slate-600 max-w-3xl leading-relaxed">
            How an exclusion notice progresses step-by-step from December results publication through WRC-1 review, WRC-2 oral hearings, and 2027 registration.
          </p>
        </div>
      </div>

      <div class="relative pl-12 sm:pl-14 space-y-7">
        <div class="absolute left-[19px] sm:left-[21px] top-3 bottom-4 w-0.5 bg-gradient-to-b from-[#002855] via-[#2563eb] to-[#38bdf8] opacity-35 rounded-full" aria-hidden="true"></div>
        ${stages.map(st => `
          <div class="relative space-y-1">
            <div class="absolute -left-12 sm:-left-14 top-0.5 w-10 h-10 rounded-full flex items-center justify-center font-bold text-xs tabular-nums shadow-sm ${st.highlight ? 'bg-amber-600 text-white ring-4 ring-amber-100' : 'bg-[#002855] text-white ring-4 ring-sky-100/80'}">
              ${st.num}
            </div>
            <div class="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <h4 class="font-corporate-serif text-[17px] font-semibold ${st.highlight ? 'text-[#92400e]' : 'wits-navy-text'} leading-snug">
                Stage ${Number(st.num)}: ${escapeHtml(st.title)}
              </h4>
              <span class="text-xs font-semibold tabular-nums px-2.5 py-0.5 rounded-full ${st.highlight ? 'bg-amber-100 text-[#92400e]' : 'bg-sky-100/80 text-[#0b4f8a]'}">
                ${escapeHtml(st.window)}
              </span>
            </div>
            <p class="text-sm sm:text-[14.5px] text-slate-600 leading-relaxed max-w-3xl">${escapeHtml(st.summary)}</p>
          </div>
        `).join('')}
      </div>

      <div class="editorial-accent-note flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm text-slate-700">
        <div>
          <strong class="font-semibold wits-navy-text">Helpful tip:</strong>
          Start collecting medical stamps and Faculty confirmations right after December results release rather than waiting for January.
        </div>
        <button type="button" onclick="switchMode('process')" class="text-sm font-semibold text-[#0d4785] hover:underline whitespace-nowrap self-start sm:self-center no-print">
          Read Detailed Procedural Rules &rarr;
        </button>
      </div>
    </div>
  `;
}

function buildIntegratedTimelineHtml() {
  const milestones = [
    {
      num: '1',
      date: '17–21 December 2026',
      title: 'Year-End Academic Results Publication',
      desc: 'Official normal exam results published on Student Self-Service. Exclusion notifications and SIMS progression codes issued.',
      phase: 'Results Release',
      highlight: false
    },
    {
      num: '2',
      date: 'Late Dec – 02 Jan 2027',
      title: 'WRC-1 Application Portal Active',
      desc: 'Online WRC submission portal open on Student Self-Service. Health Sciences reaches its earliest cutoff on 02 January 2027.',
      phase: 'Portal Open',
      highlight: false
    },
    {
      num: '3',
      date: '02–06 January 2027 (24:00)',
      title: 'Strict Normal WRC-1 Submission Cutoff',
      desc: 'Final midnight deadlines by Faculty: Health Sciences (02 Jan), EBE (03 Jan), Humanities (04 Jan), CLM & Science (06 Jan). Zero late uploads accepted.',
      phase: 'Strict Cutoff',
      highlight: true
    },
    {
      num: '4',
      date: '06–12 January 2027',
      title: 'Faculty WRC-1 Committee Sittings & Outcomes',
      desc: 'Faculty committees review written representations (06–11 Jan) and release official WRC-1 outcomes via Self-Service (06–12 Jan).',
      phase: 'WRC-1 Review',
      highlight: false
    },
    {
      num: '5',
      date: '13–25 January 2027',
      title: 'Normal Cycle WRC-2 Oral Hearings & Outcomes',
      desc: 'In-person 6-member Dean-chaired WRC-2 hearings (13–22 Jan) and outcomes (15–25 Jan) for M1E refusals and MRNL (N+2) matters.',
      phase: 'WRC-2 Hearings',
      highlight: false
    },
    {
      num: '6',
      date: '22 Jan – 04 Feb 2027',
      title: 'Supplementary & Deferred Exam Appeals Window',
      desc: 'Supp/Deferred results published (22–26 Jan), strict 24:00 WRC-1 deadlines (26–29 Jan), and WRC-1/WRC-2 outcomes through 04 Feb 2027.',
      phase: 'Supp / Deferred',
      highlight: false
    },
    {
      num: '7',
      date: 'Post-Outcome – Mid-Feb 2027',
      title: 'Conditional Readmission & Final Registration',
      desc: 'Approved students (M1C / M2C) sign Faculty conditions, complete curriculum advising, register online, and resume academic studies.',
      phase: 'Registration',
      highlight: false
    }
  ];

  return `
    <div class="space-y-6" aria-label="2026 and 2027 Critical Deadlines and Key Dates">
      <div class="flex items-start sm:items-center gap-4">
        <div class="character-medallion char-delay-4 shrink-0" aria-hidden="true">
          ${typeof getIllustratedCharacterSvg === 'function' ? getIllustratedCharacterSvg('calendar') : ''}
        </div>
        <div class="space-y-1">
          <h3 class="font-corporate-serif text-xl sm:text-2xl font-semibold wits-navy-text leading-snug">
            2026/2027 Critical Deadlines &amp; Key Dates
          </h3>
          <p class="text-[14.5px] sm:text-[15px] text-slate-600 max-w-3xl leading-relaxed">
            Aligned directly to Pages 4 and 5 of the official 2026/2027 WRC Booklet—from result publication through Faculty midnight cutoffs and registration.
          </p>
        </div>
      </div>

      <div class="editorial-warning-note text-sm text-slate-700 leading-relaxed max-w-4xl">
        <strong class="font-semibold text-[#92400e]">Critical Normal Cycle Cutoff: 02 – 06 January 2027 at 24:00 (Midnight).</strong>
        Deadlines vary by Faculty—late representations are not considered under Section 3.1.2.
      </div>

      <ol class="divide-y divide-slate-200/75">
        ${milestones.map(m => `
          <li class="py-4 first:pt-1 last:pb-1 grid grid-cols-1 md:grid-cols-12 gap-2 md:gap-5 items-baseline">
            <div class="md:col-span-3 flex items-center gap-2.5">
              <span class="w-6 h-6 rounded-full text-xs font-bold tabular-nums inline-flex items-center justify-center shrink-0 ${m.highlight ? 'bg-amber-600 text-white' : 'bg-[#002855]/10 wits-navy-text'}">${m.num}</span>
              <span class="text-sm font-semibold tabular-nums ${m.highlight ? 'text-[#92400e]' : 'wits-navy-text'}">${escapeHtml(m.date)}</span>
            </div>
            <div class="md:col-span-7 space-y-0.5">
              <div class="font-semibold text-[15px] ${m.highlight ? 'text-[#92400e]' : 'wits-navy-text'}">${escapeHtml(m.title)}</div>
              <p class="text-sm text-slate-600 leading-relaxed">${escapeHtml(m.desc)}</p>
            </div>
            <div class="md:col-span-2 flex md:justify-end">
              <span class="text-xs font-semibold whitespace-nowrap px-2.5 py-0.5 rounded-full ${m.highlight ? 'bg-amber-100 text-[#92400e]' : 'bg-sky-50 text-[#0d4785]'}">${escapeHtml(m.phase)}</span>
            </div>
          </li>
        `).join('')}
      </ol>

      <div class="editorial-accent-note flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm text-slate-700">
        <div>
          <strong class="font-semibold wits-navy-text">Portal traffic reminder:</strong>
          Student Self-Service peaks between 02 and 06 January—upload your complete PDF at least 48 hours early.
        </div>
        <button type="button" onclick="switchMode('deadlines')" class="text-sm font-semibold text-[#0d4785] hover:underline whitespace-nowrap self-start sm:self-center no-print">
          Compare All 5 Faculty Columns &rarr;
        </button>
      </div>
    </div>
  `;
}

function buildHomeVisualGuidesSectionHtml() {
  const filter = state.homeGuideFilter || 'all';
  const tabs = [
    { id: 'all', label: 'Complete Overview' },
    { id: 'grounds', label: 'Valid Grounds & Rules' },
    { id: 'checklist', label: 'WRC-1 Appeal Pack' },
    { id: 'journey', label: '5-Stage Journey' },
    { id: 'timeline', label: 'Key Deadlines' }
  ];

  const showAll = filter === 'all';
  return `
    <section id="homeVisualGuides" class="editorial-gradient-surface px-6 sm:px-10 lg:px-14 py-9 sm:py-12 space-y-10" aria-label="Readmission Appeal Handbook">
      <div class="relative z-10 flex flex-col lg:flex-row lg:items-end justify-between gap-5 pb-6 border-b border-slate-200/80">
        <div class="space-y-2 max-w-3xl">
          <h2 class="font-corporate-serif text-2xl sm:text-[30px] font-semibold wits-navy-text leading-snug">
            Preparing a Compliant Readmission Appeal
          </h2>
          <p class="text-[15px] sm:text-base text-slate-600 leading-relaxed">
            Everything you need to understand before lodging your representation—acceptable grounds, required documents, the five statutory stages, and 2026/2027 deadlines.
          </p>
        </div>

        <nav class="flex flex-wrap items-center gap-2 no-print" aria-label="Readmission handbook sections">
          ${tabs.map(t => `
            <button type="button" onclick="setHomeGuideFilter('${t.id}')" class="editorial-tab-btn ${filter === t.id ? 'is-selected' : 'is-unselected'}">
              ${escapeHtml(t.label)}
            </button>
          `).join('')}
        </nav>
      </div>

      <div class="relative z-10 space-y-12">
        ${(showAll || filter === 'grounds') ? buildIntegratedGroundsHtml() : ''}
        ${(showAll) ? `<hr class="border-slate-200/75" />` : ''}
        ${(showAll || filter === 'checklist') ? buildIntegratedChecklistHtml() : ''}
        ${(showAll) ? `<hr class="border-slate-200/75" />` : ''}
        ${(showAll || filter === 'journey') ? buildIntegratedJourneyHtml() : ''}
        ${(showAll) ? `<hr class="border-slate-200/75" />` : ''}
        ${(showAll || filter === 'timeline') ? buildIntegratedTimelineHtml() : ''}
      </div>
    </section>
  `;
}
