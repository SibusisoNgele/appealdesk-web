// =========================================================================
// 5. HEADER STRIP, STUDENT GUIDED STEPS 1-4 & CONSULTANT CONSOLE
// =========================================================================
function renderTopBarAndCountdown() {
  const c = getActiveCase();
  const navButtons = [
    ['btnModeHome', ['home']],
    ['btnModeAbout', ['about', 'process']],
    ['btnModeDocuments', ['documents']],
    ['btnModeDeadlines', ['deadlines']],
    ['btnModeStudent', ['student']],
    ['btnModeTrack', ['track']],
    ['btnModeConsultant', ['consultant']]
  ];
  navButtons.forEach(([btnId, modes]) => {
    const el = document.getElementById(btnId);
    if (!el) return;
    const extra = btnId === 'btnModeConsultant' ? ' ml-auto' : '';
    const base = 'px-3.5 sm:px-5 py-3.5 text-[15px] sm:text-base font-semibold whitespace-nowrap shrink-0 transition tap-target inline-flex items-center gap-2';
    if (modes.includes(state.mode)) {
      el.className = base + ' nav-tab-active' + extra;
    } else {
      el.className = base + ' nav-tab-inactive' + extra;
    }
  });

  const queueBadge = document.getElementById('queueCountBadge');
  if (queueBadge) queueBadge.textContent = String(state.cases.length);

  const sel = document.getElementById('caseSelector');
  if (sel) {
    sel.innerHTML = state.cases.map(item =>
      `<option value="${escapeHtml(item.id)}" ${item.id === c.id ? 'selected' : ''}>${escapeHtml(item.ticketRef)} — ${escapeHtml(item.name || 'Unnamed Student')} (${escapeHtml(item.faculty)} • ${escapeHtml(item.overallCode)})</option>`
    ).join('');
  }

  const deadlineStrip = document.getElementById('liveDeadlineStrip');
  if (deadlineStrip) {
    const deadlineMs = new Date(c.deadlineIso).getTime();
    const diffMs = Math.max(0, deadlineMs - REFERENCE_NOW_MS);
    const days = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diffMs % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const prog = PROGRESSION_CODES[c.overallCode] || PROGRESSION_CODES.MRNM;

    deadlineStrip.innerHTML = `
      <span class="font-corporate-mono px-2.5 py-1 border font-semibold ${prog.badge}" style="border-radius: 2px;">${escapeHtml(c.overallCode)}: ${escapeHtml(prog.committee)}</span>
      <button type="button" onclick="switchMode('track')" class="px-2.5 py-1 bg-white border border-slate-300 wits-navy-text font-semibold hover:bg-slate-50" style="border-radius: 2px;">
        Stage ${c.helpDesk.stage}/6 &bull; ${escapeHtml(c.helpDesk.paymentStatus)}
      </button>
      <span class="px-2.5 py-1 bg-[#002855] text-white font-semibold tabular-nums" style="border-radius: 2px;">
        Cutoff: ${days}d ${hours}h
      </span>
    `;
  }
}

function renderStudentView() {
  const c = getActiveCase();
  const steps = [
    { num: 1, title: '01. SIMS & BoE Triage', sub: 'Codes, dates & condonation' },
    { num: 2, title: '02. Circumstances', sub: 'Cohort A/B & Wits support' },
    { num: 3, title: '03. Evidence & Health', sub: '9-point form & 2027 plan' },
    { num: 4, title: '04. Submit & Match Desk', sub: 'Letter, fee tier & submission' }
  ];

  document.getElementById('studentStepper').innerHTML = steps.map(s => {
    const active = state.step === s.num;
    const done = state.step > s.num;
    const cls = active
      ? 'bg-white wits-navy-text border-2 border-[#002855] shadow-md rounded-xl'
      : done
        ? 'corp-panel bg-emerald-50/45 text-emerald-950 border-emerald-300 rounded-xl'
        : 'corp-panel bg-white/90 text-slate-600 hover:bg-sky-50/50 rounded-xl';
    return `
      <button type="button" onclick="goToStep(${s.num})" class="text-left p-3.5 transition tap-target ${cls}">
        <div class="text-xs sm:text-sm font-bold truncate">${escapeHtml(s.title)}</div>
        <div class="text-[11px] text-slate-500 truncate mt-0.5">${escapeHtml(s.sub)}</div>
      </button>
    `;
  }).join('');

  const banner = document.getElementById('studentConsultantBanner');
  if (c.consultantAudit && c.consultantAudit.notes && c.consultantAudit.notes.trim()) {
    banner.className = 'block corp-panel bg-amber-50/40 border-l-4 border-l-[#002855] p-4 text-xs sm:text-sm text-slate-800';
    banner.innerHTML = `
      <div class="flex flex-wrap items-center justify-between gap-2">
        <span class="font-bold uppercase tracking-wider text-[11px] wits-navy-text">
          Specialist Review Note — ${escapeHtml(c.faculty)} Desk (${escapeHtml(c.ticketRef)})
        </span>
        <button type="button" onclick="switchMode('track')" class="text-xs font-bold underline wits-navy-text">Open Matter Tracker &rarr;</button>
      </div>
      <p class="mt-1.5 leading-relaxed">${escapeHtml(c.consultantAudit.notes)}</p>
    `;
  } else {
    banner.className = 'hidden';
  }

  const contentEl = document.getElementById('studentStepContent');
  if (state.step === 1) contentEl.innerHTML = buildStep1Html(c);
  else if (state.step === 2) contentEl.innerHTML = buildStep2Html(c);
  else if (state.step === 3) contentEl.innerHTML = buildStep3Html(c);
  else contentEl.innerHTML = buildStep4Html(c);

  const prevBtn = document.getElementById('btnPrevStep');
  const nextBtn = document.getElementById('btnNextStep');
  document.getElementById('stepStatusIndicator').textContent = `Step ${state.step} of 4`;
  prevBtn.disabled = state.step === 1;
  prevBtn.className = state.step === 1
    ? 'px-4 py-2.5 border border-slate-200 bg-white text-xs sm:text-sm font-semibold text-slate-300 cursor-not-allowed tap-target'
    : 'btn-corp-neutral px-4 py-2.5 text-xs sm:text-sm font-semibold tap-target';

  const nextLabels = {
    1: 'Next: Extenuating Circumstances',
    2: 'Next: Health Form & Evidence',
    3: 'Next: Match Expert & Submit Appeal',
    4: 'Submit Appeal & Proceed to Billing'
  };
  nextBtn.textContent = nextLabels[state.step];
  refreshIcons();
}

function buildStep1Html(c) {
  const prog = PROGRESSION_CODES[c.overallCode] || PROGRESSION_CODES.MRNM;
  const boeFindings = evaluatePreWrcBoeAudit(c);
  const totalWitsYears = Number(c.yearsInCurrentFaculty || 0) + Number(c.priorWitsFacultyYears || 0);
  const nPlus2 = Number(c.regulationYears || 3) + 2;
  const fac = FACULTIES[c.faculty] || FACULTIES.Science;

  return `
    <div class="corp-panel-top-navy p-5 sm:p-6 space-y-5 bg-white">
      <div class="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-2 border-b border-slate-200 pb-3.5">
        <div>
          <h2 class="font-corporate-serif text-base sm:text-lg font-bold wits-navy-text">Step 1: Academic Record Triage &amp; Faculty Desk Assignment</h2>
          <p class="text-xs text-slate-500 mt-0.5">Selecting your Faculty routes this matter directly to <strong>${escapeHtml(fac.expertName)}</strong>.</p>
        </div>
        <a href="${escapeHtml(fac.handbookUrl)}" target="_blank" rel="noopener noreferrer" class="text-xs font-semibold wits-navy-text hover:underline shrink-0">
          2026 ${escapeHtml(c.faculty)} Rules &amp; Syllabuses PDF &nearr;
        </a>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1" for="inpName">Full Name &amp; Surname</label>
          <input id="inpName" type="text" value="${escapeHtml(c.name)}" oninput="updateField('name', this.value)" placeholder="e.g. Thabo Mokoena" class="corp-input w-full px-3 py-2 text-sm tap-target" />
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1" for="inpStudentNo">Wits Student Number</label>
          <input id="inpStudentNo" type="text" value="${escapeHtml(c.studentNumber)}" oninput="updateField('studentNumber', this.value)" placeholder="e.g. 2648192" class="corp-input font-corporate-mono w-full px-3 py-2 text-sm tap-target" />
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1" for="inpFaculty">Faculty (Assigns Specialist Desk)</label>
          <select id="inpFaculty" onchange="updateFacultySelection(this.value)" class="corp-input w-full px-3 py-2 text-sm tap-target">
            ${Object.entries(FACULTIES).map(([k, v]) => `<option value="${k}" ${c.faculty === k ? 'selected' : ''}>${escapeHtml(v.name)}</option>`).join('')}
          </select>
        </div>

        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1" for="inpDegree">Degree / Qualification</label>
          <input id="inpDegree" type="text" value="${escapeHtml(c.degreeName)}" oninput="updateField('degreeName', this.value)" placeholder="e.g. BSc (Biological Sciences)" class="corp-input w-full px-3 py-2 text-sm tap-target" />
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1" for="inpRegYears">Minimum Regulation Time (N)</label>
          <select id="inpRegYears" onchange="updateField('regulationYears', Number(this.value), true)" class="corp-input w-full px-3 py-2 text-sm tap-target">
            <option value="3" ${Number(c.regulationYears) === 3 ? 'selected' : ''}>3-Year Degree (N=3, N+2 = 5 yrs)</option>
            <option value="4" ${Number(c.regulationYears) === 4 ? 'selected' : ''}>4-Year Degree (N=4, N+2 = 6 yrs)</option>
            <option value="6" ${Number(c.regulationYears) === 6 ? 'selected' : ''}>6-Year MBBCh (N=6, N+2 = 8 yrs)</option>
          </select>
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1" for="inpCurrentYos">2026 Year of Study (YOS)</label>
          <select id="inpCurrentYos" onchange="updateField('currentYos', Number(this.value), true)" class="corp-input w-full px-3 py-2 text-sm tap-target">
            ${[1, 2, 3, 4, 5, 6].map(n => `<option value="${n}" ${Number(c.currentYos) === n ? 'selected' : ''}>Year of Study ${n} (YOS ${n})</option>`).join('')}
          </select>
        </div>

        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1" for="inpYearsCurr">Years Spent in Current Faculty</label>
          <input id="inpYearsCurr" type="number" min="1" max="8" value="${Number(c.yearsInCurrentFaculty)}" onchange="updateField('yearsInCurrentFaculty', Math.max(1, Number(this.value)||1), true)" class="corp-input font-corporate-mono w-full px-3 py-2 text-sm tap-target" />
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1" for="inpYearsPrior">Years in Any Prior Wits Faculty</label>
          <input id="inpYearsPrior" type="number" min="0" max="6" value="${Number(c.priorWitsFacultyYears)}" onchange="updateField('priorWitsFacultyYears', Math.max(0, Number(this.value)||0), true)" class="corp-input font-corporate-mono w-full px-3 py-2 text-sm tap-target" />
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1" for="inpDeadline">Published Faculty 24:00 Deadline</label>
          <select id="inpDeadline" onchange="updateField('deadlineIso', this.value, true)" class="corp-input w-full px-3 py-2 text-sm tap-target">
            ${VERIFIED_DEADLINES.map(d => `<option value="${d.iso}" ${c.deadlineIso === d.iso ? 'selected' : ''}>${escapeHtml(d.label)}</option>`).join('')}
          </select>
        </div>

        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1" for="inpOverallCode">Overall Progression Code (Self-Service)</label>
          <select id="inpOverallCode" onchange="updateField('overallCode', this.value, true)" class="corp-input font-corporate-mono w-full border-2 border-[#002855] px-3 py-2 text-sm font-semibold tap-target">
            ${Object.entries(PROGRESSION_CODES).map(([code, meta]) => `<option value="${code}" ${c.overallCode === code ? 'selected' : ''}>${code} – ${escapeHtml(meta.title)}</option>`).join('')}
          </select>
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1" for="inpAvg">2026 Annual Average (%)</label>
          <input id="inpAvg" type="number" min="0" max="100" value="${Number(c.annualAverage)}" onchange="updateField('annualAverage', Number(this.value)||0, true)" class="corp-input font-corporate-mono w-full px-3 py-2 text-sm tap-target" />
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1" for="inpCoursesLeft">Total Courses Left to Graduate</label>
          <input id="inpCoursesLeft" type="number" min="1" max="30" value="${Number(c.coursesOutForGrad)}" onchange="updateField('coursesOutForGrad', Math.max(1, Number(this.value)||1), true)" class="corp-input font-corporate-mono w-full px-3 py-2 text-sm tap-target" />
        </div>
      </div>

      <div class="flex flex-wrap items-center gap-4 pt-1">
        <label class="inline-flex items-center gap-2 text-xs sm:text-sm font-medium text-slate-700 cursor-pointer">
          <input type="checkbox" ${c.priorMajorPassed ? 'checked' : ''} onchange="updateField('priorMajorPassed', this.checked, true)" class="w-4 h-4" />
          <span>Final-year status with one major already passed</span>
        </label>
        <span class="font-corporate-mono text-xs font-semibold px-3 py-1 bg-slate-100 border border-slate-200 wits-navy-text">
          Combined Wits Years: ${totalWitsYears} / N+2 (${nPlus2} yrs max)
        </span>
      </div>

      ${c.overallCode === 'M1E' ? `
        <div class="bg-rose-50/50 border border-rose-200 p-4">
          <label class="block text-xs font-bold text-rose-900 mb-1" for="inpWrc1Refusal">WRC-1 Written Refusal Reasons (Section 3.8.1)</label>
          <textarea id="inpWrc1Refusal" rows="2" oninput="updateField('wrc1RefusalReason', this.value)" placeholder="Enter the refusal grounds stated in your WRC-1 decision letter..." class="corp-input w-full px-3 py-2 text-xs sm:text-sm">${escapeHtml(c.wrc1RefusalReason)}</textarea>
        </div>
      ` : ''}

      <div class="border p-4 ${prog.badge}">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <span class="text-xs font-bold uppercase tracking-wider">Procedural Routing: ${escapeHtml(prog.committee)}</span>
          <span class="text-xs font-bold">Assigned Desk: ${escapeHtml(fac.expertName)}</span>
        </div>
        <p class="text-xs sm:text-sm mt-1.5 leading-relaxed">${escapeHtml(prog.action)}</p>
      </div>
    </div>

    <div class="corp-panel p-5 sm:p-6 space-y-4 bg-white">
      <div class="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
        <div>
          <h3 class="font-corporate-serif text-sm sm:text-base font-bold wits-navy-text">2026 Course Schedule &amp; SIMS Unit Decision Codes</h3>
          <p class="text-xs text-slate-500 mt-0.5">Checks borderline condonation (47–49%), Special Supplementary eligibility (WS3), DP refusals (FNQL), and sub-minimum fails (FSUB).</p>
        </div>
        <button type="button" onclick="addCourseRow()" class="btn-corp-secondary px-3.5 py-2 text-xs font-semibold tap-target">
          + Add Course
        </button>
      </div>

      <div class="space-y-3">
        ${c.courses.map((course, idx) => `
          <div class="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center bg-slate-50/70 p-3 border border-slate-200">
            <div class="sm:col-span-2">
              <label class="block text-[11px] font-semibold text-slate-500">Course Code</label>
              <input type="text" value="${escapeHtml(course.code)}" oninput="updateCourse(${idx}, 'code', this.value)" placeholder="CHEM1012A" class="corp-input font-corporate-mono w-full px-2.5 py-1.5 text-xs font-semibold" />
            </div>
            <div class="sm:col-span-3">
              <label class="block text-[11px] font-semibold text-slate-500">Course Title</label>
              <input type="text" value="${escapeHtml(course.name)}" oninput="updateCourse(${idx}, 'name', this.value)" placeholder="Course title" class="corp-input w-full px-2.5 py-1.5 text-xs" />
            </div>
            <div class="sm:col-span-2">
              <label class="block text-[11px] font-semibold text-slate-500">Mark (%)</label>
              <input type="number" min="0" max="100" value="${Number(course.mark)}" onchange="updateCourse(${idx}, 'mark', Number(this.value)||0, true)" class="corp-input font-corporate-mono w-full px-2.5 py-1.5 text-xs" />
            </div>
            <div class="sm:col-span-3">
              <label class="block text-[11px] font-semibold text-slate-500">SIMS Unit Code</label>
              <select onchange="updateCourse(${idx}, 'unitCode', this.value, true)" class="corp-input w-full px-2 py-1.5 text-xs">
                ${Object.entries(UNIT_CODES).map(([uCode, uMeta]) => `<option value="${uCode}" ${course.unitCode === uCode ? 'selected' : ''}>${escapeHtml(uMeta.label)}</option>`).join('')}
              </select>
            </div>
            <div class="sm:col-span-2 flex items-center justify-between sm:justify-end gap-2 pt-2 sm:pt-4">
              <label class="inline-flex items-center gap-1.5 text-xs text-slate-700 cursor-pointer">
                <input type="checkbox" ${course.isExit ? 'checked' : ''} onchange="updateCourse(${idx}, 'isExit', this.checked, true)" />
                <span>Exit-level</span>
              </label>
              <button type="button" onclick="removeCourseRow(${idx})" aria-label="Remove course" class="px-2 py-1 text-xs font-semibold text-rose-800 hover:underline">
                Remove
              </button>
            </div>
          </div>
        `).join('')}
      </div>

      <div class="space-y-2.5 pt-2">
        <h4 class="text-[11px] font-bold uppercase tracking-wider text-slate-500">Board of Examiners &amp; SIMS Diagnostic Findings</h4>
        ${boeFindings.length === 0 ? `
          <div class="p-3.5 bg-slate-50 border border-slate-200 text-xs text-slate-600">
            No borderline condonation (47–49%), Special Supplementary (WS3), or adverse SIMS unit flags detected.
          </div>
        ` : boeFindings.map(f => {
          const boxCls = f.type === 'opportunity'
            ? 'bg-emerald-50/60 border-emerald-300 text-emerald-950'
            : f.type === 'warning'
              ? 'bg-amber-50/60 border-amber-300 text-amber-950'
              : 'bg-slate-50 border-slate-200 text-slate-900';
          return `
            <div class="p-3.5 border ${boxCls}">
              <div class="text-xs sm:text-sm font-bold">${escapeHtml(f.title)}</div>
              <p class="text-xs mt-1 leading-relaxed">${escapeHtml(f.detail)}</p>
            </div>
          `;
        }).join('')}
      </div>
    </div>
  `;
}

function buildStep2Html(c) {
  return `
    <div class="corp-panel-top-navy p-5 sm:p-6 space-y-5 bg-white">
      <div class="border-b border-slate-200 pb-3">
        <h2 class="font-corporate-serif text-base sm:text-lg font-bold wits-navy-text">Step 2: Extenuating Circumstances &amp; Support Systems Audit</h2>
        <p class="text-xs text-slate-500 mt-0.5">WRC committees require time-specific grounds linked directly to affected assessment periods (Section 4.10.3 &amp; 5.2).</p>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <button type="button" onclick="setCohortTrack('A')" class="text-left p-4 border transition tap-target bg-white ${c.cohortTrack === 'A' ? 'border-2 border-[#002855]' : 'border-slate-300 hover:bg-slate-50'}" style="border-radius: 2px;">
          <div class="flex items-center justify-between">
            <span class="text-sm font-bold wits-navy-text">Cohort A: Specific Dated Crisis</span>
            <span class="font-corporate-mono text-[11px] font-semibold px-2 py-0.5 ${c.cohortTrack === 'A' ? 'bg-[#002855] text-white' : 'bg-slate-100 text-slate-600'}">TIMELINE</span>
          </div>
          <p class="text-xs text-slate-600 mt-1">For applicants with clearly dated events (hospitalisation, bereavement, eviction, funding termination) mapped to affected assessments.</p>
        </button>

        <button type="button" onclick="setCohortTrack('B')" class="text-left p-4 border transition tap-target bg-white ${c.cohortTrack === 'B' ? 'border-2 border-[#002855]' : 'border-slate-300 hover:bg-slate-50'}" style="border-radius: 2px;">
          <div class="flex items-center justify-between">
            <span class="text-sm font-bold wits-navy-text">Cohort B: Guided 7-Domain Diagnostic</span>
            <span class="font-corporate-mono text-[11px] font-semibold px-2 py-0.5 ${c.cohortTrack === 'B' ? 'bg-[#002855] text-white' : 'bg-slate-100 text-slate-600'}">DIAGNOSTIC</span>
          </div>
          <p class="text-xs text-slate-600 mt-1">Structured screening across all 7 WRC Section 5.2 categories for students needing assistance identifying qualifying barriers.</p>
        </button>
      </div>

      ${c.cohortTrack === 'A' ? `
        <div class="space-y-3 pt-2">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <h3 class="text-sm font-bold wits-navy-text">Cohort A: Chronological Event-to-Assessment Schedule</h3>
            <button type="button" onclick="addCohortAEvent()" class="btn-corp-secondary px-3 py-1.5 text-xs font-semibold tap-target">+ Add Dated Event</button>
          </div>
          ${c.cohortAEvents.length === 0 ? `
            <div class="p-4 bg-slate-50 border border-slate-200 text-xs text-slate-600">
              No dated events entered yet. Click "+ Add Dated Event" to link dates to affected modules.
            </div>
          ` : c.cohortAEvents.map((ev, idx) => `
            <div class="p-4 bg-slate-50/60 border border-slate-200 space-y-3">
              <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label class="block text-[11px] font-semibold text-slate-600 mb-1">Exact Date Range (2026)</label>
                  <input type="text" value="${escapeHtml(ev.dateRange)}" oninput="updateCohortAEvent(${idx}, 'dateRange', this.value)" placeholder="14 Oct – 09 Nov 2026" class="corp-input w-full px-2.5 py-1.5 text-xs" />
                </div>
                <div>
                  <label class="block text-[11px] font-semibold text-slate-600 mb-1">WRC Section 5.2 Category</label>
                  <input type="text" value="${escapeHtml(ev.category)}" oninput="updateCohortAEvent(${idx}, 'category', this.value)" placeholder="Physical Ill-Health / Bereavement" class="corp-input w-full px-2.5 py-1.5 text-xs" />
                </div>
                <div>
                  <label class="block text-[11px] font-semibold text-slate-600 mb-1">Courses Affected</label>
                  <input type="text" value="${escapeHtml(ev.affectedCourses)}" oninput="updateCohortAEvent(${idx}, 'affectedCourses', this.value)" placeholder="ACCN3008A, ACCN3011A" class="corp-input font-corporate-mono w-full px-2.5 py-1.5 text-xs" />
                </div>
              </div>
              <div>
                <label class="block text-[11px] font-semibold text-slate-600 mb-1">Factual Impact on Attendance or Examination Performance</label>
                <textarea rows="2" oninput="updateCohortAEvent(${idx}, 'description', this.value)" placeholder="State objectively what occurred and how it impaired preparation or attendance..." class="corp-input w-full px-3 py-2 text-xs">${escapeHtml(ev.description)}</textarea>
              </div>
              <div class="text-right">
                <button type="button" onclick="removeCohortAEvent(${idx})" class="text-xs font-semibold text-rose-800 hover:underline">Remove Event</button>
              </div>
            </div>
          `).join('')}
        </div>
      ` : `
        <div class="space-y-3 pt-2">
          <h3 class="text-sm font-bold wits-navy-text">Cohort B: Seven-Domain Guided Diagnostic (WRC Section 5.2)</h3>
          <p class="text-xs text-slate-500">Select only genuine circumstances that can be independently substantiated (WRC Section 3.6.3).</p>
          <div class="space-y-2.5">
            ${COHORT_B_DOMAINS.map(d => {
              const st = (c.cohortBDomains && c.cohortBDomains[d.id]) || { active: false, detail: '' };
              return `
                <div class="p-4 border bg-white ${st.active ? 'border-2 border-[#002855]' : 'border-slate-200'}">
                  <label class="flex items-start gap-3 cursor-pointer">
                    <input type="checkbox" ${st.active ? 'checked' : ''} onchange="toggleCohortBDomain('${d.id}', this.checked)" class="mt-1 w-4 h-4" />
                    <div class="flex-1">
                      <div class="flex flex-wrap items-center justify-between gap-1">
                        <span class="text-xs sm:text-sm font-bold wits-navy-text">${escapeHtml(d.title)}</span>
                        <span class="font-corporate-mono text-[11px] font-semibold wits-navy-text bg-slate-100 px-2 py-0.5">${escapeHtml(d.wrcRef)}</span>
                      </div>
                      <p class="text-xs text-slate-600 mt-1">${escapeHtml(d.question)}</p>
                    </div>
                  </label>
                  ${st.active ? `
                    <div class="mt-3 pl-7 space-y-2">
                      <textarea rows="2" oninput="updateCohortBDetail('${d.id}', this.value)" placeholder="Specify exact 2026 dates/months, impact on coursework/exams, and affected modules..." class="corp-input w-full px-3 py-2 text-xs">${escapeHtml(st.detail)}</textarea>
                      <div class="text-[11px] text-slate-700 bg-slate-50 border border-slate-200 px-2.5 py-1.5">
                        <strong>Required Substantiation:</strong> ${escapeHtml(d.evidenceHint)}
                      </div>
                    </div>
                  ` : ''}
                </div>
              `;
            }).join('')}
          </div>
        </div>
      `}
    </div>

    <div class="corp-panel p-5 sm:p-6 space-y-4 bg-white">
      <div class="border-b border-slate-200 pb-3">
        <h3 class="font-corporate-serif text-sm sm:text-base font-bold wits-navy-text">University Support Structures Consulted (WRC Section 3.6.4)</h3>
        <p class="text-xs text-slate-500 mt-0.5">WRC-1 verifies participation in ADU tutorials, 3-day deferred examination filings, and CCDU/Campus Health records.</p>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        ${TOUCHPOINT_OPTIONS.map(tp => {
          const checked = (c.touchpoints || []).includes(tp.id);
          return `
            <label class="flex items-center gap-2.5 p-3 border cursor-pointer tap-target bg-white ${checked ? 'border-2 border-[#002855] wits-navy-text font-semibold' : 'border-slate-200 text-slate-700'}">
              <input type="checkbox" ${checked ? 'checked' : ''} onchange="toggleTouchpoint('${tp.id}', this.checked)" class="w-4 h-4" />
              <span class="text-xs">${escapeHtml(tp.label)}</span>
            </label>
          `;
        }).join('')}
      </div>

      <div>
        <label class="block text-xs font-semibold text-slate-700 mb-1" for="inpHelpExplain">Explanation of Support Engagement (or Barriers Preventing Timely Deferred Application)</label>
        <textarea id="inpHelpExplain" rows="2" oninput="updateField('whyNoHelpExplanation', this.value)" placeholder="Detail dates of consultation, or explain objectively why acute crisis prevented filing within the 3-day deferred window..." class="corp-input w-full px-3 py-2 text-xs sm:text-sm">${escapeHtml(c.whyNoHelpExplanation)}</textarea>
      </div>
    </div>
  `;
}

function buildStep3Html(c) {
  const passedHealth = (c.healthFormChecks || []).filter(Boolean).length;
  const totalYears = Number(c.yearsInCurrentFaculty || 0) + Number(c.priorWitsFacultyYears || 0);
  const isNPlus2OrNear = c.overallCode === 'MRNL' || totalYears >= Number(c.regulationYears);

  return `
    <div class="corp-panel-top-navy p-5 sm:p-6 space-y-4 bg-white">
      <div class="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 pb-3.5">
        <div>
          <h2 class="font-corporate-serif text-base sm:text-lg font-bold wits-navy-text">Step 3: Wits University Health Form &amp; Evidentiary Verification</h2>
          <p class="text-xs text-slate-500 mt-0.5">Under WRC Section 3.5 &amp; 5.4, no medical or psychological ground is considered without the prescribed Wits University Health Form.</p>
        </div>
        <a href="https://www.wits.ac.za/media/wits-university/students/academic-matters/documents/2026-2027%20WRC%20University%20Health%20Form.pdf" target="_blank" rel="noopener noreferrer" class="btn-corp-primary px-3.5 py-2 text-xs font-semibold shrink-0">
          Official 2026/27 Health Form PDF &nearr;
        </a>
      </div>

      <label class="flex items-center gap-3 p-3.5 bg-slate-50 border border-slate-200 cursor-pointer">
        <input type="checkbox" ${c.healthGroundCited ? 'checked' : ''} onchange="updateField('healthGroundCited', this.checked, true)" class="w-4 h-4" />
        <span class="text-xs sm:text-sm font-bold wits-navy-text">This appeal relies on physical illness, surgery, or psychological/mental health grounds</span>
      </label>

      ${c.healthGroundCited ? `
        <div class="space-y-2.5">
          <div class="flex items-center justify-between text-xs">
            <span class="font-bold text-slate-700">Nine-Point Statutory Health Form Audit (Confidential diagnosis disclosure is not required)</span>
            <span class="font-corporate-mono px-2.5 py-0.5 font-semibold border ${passedHealth === 9 ? 'bg-emerald-50 text-emerald-900 border-emerald-300' : 'bg-rose-50 text-rose-900 border-rose-300'}">${passedHealth}/9 Verified</span>
          </div>
          <div class="space-y-2">
            ${HEALTH_FORM_ITEMS.map((item, idx) => {
              const ok = Boolean(c.healthFormChecks && c.healthFormChecks[idx]);
              return `
                <label class="flex items-start gap-2.5 p-3 border cursor-pointer text-xs bg-white ${ok ? 'border-emerald-400 text-emerald-950 font-medium' : 'border-slate-200 text-slate-800'}">
                  <input type="checkbox" ${ok ? 'checked' : ''} onchange="toggleHealthCheck(${idx}, this.checked)" class="mt-0.5 w-4 h-4" />
                  <span>${escapeHtml(item)}</span>
                </label>
              `;
            }).join('')}
          </div>
        </div>
      ` : ''}
    </div>

    <div class="corp-panel p-5 sm:p-6 space-y-4 bg-white">
      <div class="border-b border-slate-200 pb-3">
        <h3 class="font-corporate-serif text-sm sm:text-base font-bold wits-navy-text">Supporting Annexure Schedule (WRC Section 5.3)</h3>
        <p class="text-xs text-slate-500 mt-0.5">Confirm each independent third-party document prepared for your merged Student Self-Service upload.</p>
      </div>

      ${isNPlus2OrNear ? `
        <div class="p-3.5 border-2 bg-white ${c.fundingConfirmed2027 ? 'border-emerald-600 text-emerald-950' : 'border-rose-500 text-rose-950'}">
          <label class="flex items-start gap-3 cursor-pointer">
            <input type="checkbox" ${c.fundingConfirmed2027 ? 'checked' : ''} onchange="updateField('fundingConfirmed2027', this.checked, true)" class="mt-0.5 w-4 h-4" />
            <div>
              <div class="text-xs sm:text-sm font-bold">Compulsory N+2 Requirement: Explicit 2027 Proof of Funding Attached (WRC Sec 4.10.3(m))</div>
              <p class="text-xs mt-0.5">Written 2027 bursary/NSFAS confirmation, sponsor undertaking, or fee-clearance documentation.</p>
            </div>
          </label>
        </div>
      ` : ''}

      <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        ${[
          ['ulwaziMarks', 'Ulwazi / Canvas Mid-Year Marks & Coursework Record (Sec 3.5)'],
          ['aduCcduReport', 'ADU Tutor Report and/or CCDU Attendance Confirmation (Sec 5.2(h))'],
          ['financialProof', 'Financial Hardship / NSFAS Delay / Sponsor Letters (Sec 5.2(c))'],
          ['housingProof', 'Lease / Eviction / Residence Record + 2027 Housing Confirmation (Sec 5.2(b))'],
          ['familyAffidavit', 'Certified Death Certificate / Family Medical Record + SAPS Affidavit'],
          ['sapsReport', 'Official SAPS CAS Number / Police Statement']
        ].map(([key, label]) => {
          const checked = Boolean(c.evidenceChecks && c.evidenceChecks[key]);
          return `
            <label class="flex items-center gap-2.5 p-3 border cursor-pointer tap-target bg-white ${checked ? 'border-2 border-[#002855] wits-navy-text font-semibold' : 'border-slate-200 text-slate-700'}">
              <input type="checkbox" ${checked ? 'checked' : ''} onchange="toggleEvidenceCheck('${key}', this.checked)" class="w-4 h-4" />
              <span class="text-xs">${escapeHtml(label)}</span>
            </label>
          `;
        }).join('')}
      </div>
    </div>

    <div class="corp-panel p-5 sm:p-6 space-y-4 bg-white">
      <div class="border-b border-slate-200 pb-3">
        <h3 class="font-corporate-serif text-sm sm:text-base font-bold wits-navy-text">2027 Academic Remediation &amp; Stabilisation Plan (WRC Section 3.7(2))</h3>
        <p class="text-xs text-slate-500 mt-0.5">Set out verifiable measures demonstrating likelihood of academic success if readmitted.</p>
      </div>

      <div class="space-y-3">
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1" for="inpPlanLoad">1. Proposed 2027 Course Load / Special Curriculum</label>
          <textarea id="inpPlanLoad" rows="2" oninput="updateRemediation('courseLoadPlan', this.value)" placeholder="Specify repeat modules, capped credit load, and willingness to accept mid-year progress conditions..." class="corp-input w-full px-3 py-2 text-xs sm:text-sm">${escapeHtml(c.remediationPlan.courseLoadPlan)}</textarea>
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1" for="inpPlanSupport">2. Academic Development (ADU) &amp; Clinical/Counselling Compliance</label>
          <textarea id="inpPlanSupport" rows="2" oninput="updateRemediation('supportCommitment', this.value)" placeholder="Specify scheduled weekly ADU tutorials, CCDU check-ins, and treatment adherence..." class="corp-input w-full px-3 py-2 text-xs sm:text-sm">${escapeHtml(c.remediationPlan.supportCommitment)}</textarea>
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1" for="inpPlanStability">3. Resolution of 2026 Barriers (Accommodation, Health, 2027 Funding)</label>
          <textarea id="inpPlanStability" rows="2" oninput="updateRemediation('stabilityFix', this.value)" placeholder="Specify confirmed 2027 accommodation, stabilised medical prognosis, and confirmed funding..." class="corp-input w-full px-3 py-2 text-xs sm:text-sm">${escapeHtml(c.remediationPlan.stabilityFix)}</textarea>
        </div>
      </div>
    </div>
  `;
}

function buildStep4Html(c) {
  const readiness = computeReadinessMetrics(c);
  const letterText = generateMotivationalLetter(c);
  const fac = FACULTIES[c.faculty] || FACULTIES.Science;
  const bill = calculateBilling(c);
  const scoreColor = readiness.score >= 85
    ? 'bg-emerald-700'
    : readiness.score >= 60
      ? 'bg-amber-600'
      : 'bg-rose-700';

  return `
    <!-- Faculty Desk Assignment & Submission Panel -->
    <div class="corp-panel-top-navy p-5 sm:p-6 space-y-4 bg-white no-print">
      <div class="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 pb-3.5">
        <div>
          <div class="text-xs font-semibold text-[#0d4785]">Specialist Desk Assignment</div>
          <h2 class="font-corporate-serif text-base sm:text-lg font-bold wits-navy-text mt-0.5">Matter <span class="font-corporate-mono">${escapeHtml(c.ticketRef)}</span> &rarr; ${escapeHtml(fac.expertName)}</h2>
          <p class="text-xs text-slate-600 mt-0.5">${escapeHtml(fac.expertFocus)}</p>
        </div>
        <div class="text-left sm:text-right">
          <div class="text-xs font-medium text-slate-500">Selected Fee Tier</div>
          <div class="text-lg font-bold wits-navy-text tabular-nums">R ${bill.net}.00 <span class="text-xs font-normal text-slate-500">(${escapeHtml(c.helpDesk.paymentStatus)})</span></div>
        </div>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
        ${Object.values(SERVICE_TIERS).map(t => `
          <button type="button" onclick="changeServiceTier('${t.id}')" class="text-left p-3.5 border transition bg-white ${c.helpDesk.serviceTier === t.id ? 'border-2 border-[#002855] font-bold wits-navy-text' : 'border-slate-200 text-slate-700 hover:bg-slate-50'}" style="border-radius: 2px;">
            <div class="flex justify-between">
              <span>${escapeHtml(t.name.split(':')[0])}</span>
              <span class="tabular-nums font-semibold">R ${t.priceZar}</span>
            </div>
            <div class="text-xs mt-1 font-normal text-slate-500">${escapeHtml(t.name.split(':')[1] || '')}</div>
          </button>
        `).join('')}
      </div>

      <div class="flex flex-wrap items-center gap-3 pt-1">
        <button type="button" onclick="submitAppealToHelpDesk()" class="btn-corp-primary px-5 py-2.5 text-sm font-semibold tap-target">
          Submit Matter to ${escapeHtml(c.faculty)} Desk &amp; Open Billing / Tracker &rarr;
        </button>
        <button type="button" onclick="createNewBlankCase()" class="btn-corp-neutral px-4 py-2.5 text-sm font-semibold tap-target">
          + Start Fresh Blank Intake
        </button>
      </div>
    </div>

    <!-- Evidentiary Readiness Audit -->
    <div class="corp-panel p-5 sm:p-6 space-y-4 bg-white">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 class="font-corporate-serif text-base font-bold wits-navy-text">Pre-Submission Evidentiary Audit</h3>
          <p class="text-xs text-slate-500">Resolve all flagged items prior to uploading on Wits Student Self-Service before 24:00.</p>
        </div>
        <div class="flex items-center gap-2">
          <span class="text-xs font-semibold text-slate-600">Readiness Score:</span>
          <span class="font-corporate-mono px-2.5 py-1 text-white text-xs font-semibold ${scoreColor}" style="border-radius: 2px;">${readiness.score}%</span>
        </div>
      </div>

      <div class="w-full bg-slate-100 h-2 overflow-hidden border border-slate-200">
        <div class="${scoreColor} h-2 transition-all duration-300" style="width: ${readiness.score}%"></div>
      </div>

      ${readiness.flags.length > 0 ? `
        <div class="p-3.5 bg-rose-50/60 border border-rose-200 space-y-1.5">
          <div class="text-xs font-bold uppercase tracking-wider text-rose-900">Outstanding Evidentiary Requirements</div>
          <ul class="list-disc pl-5 text-xs text-rose-950 space-y-1">
            ${readiness.flags.map(f => `<li>${escapeHtml(f)}</li>`).join('')}
          </ul>
        </div>
      ` : `
        <div class="p-3.5 bg-emerald-50/60 border border-emerald-300 text-xs sm:text-sm text-emerald-950 font-medium">
          All statutory WRC substantiation checks passed. Submit to your assigned Faculty Desk or upload via Student Self-Service before 24:00.
        </div>
      `}
    </div>

    <!-- Formal Motivational Representation Document -->
    <div class="corp-panel p-5 sm:p-6 space-y-4 bg-white print-box">
      <div class="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3 no-print">
        <div>
          <h3 class="font-corporate-serif text-sm sm:text-base font-bold wits-navy-text">Formal WRC Motivational Representation</h3>
          <p class="text-xs text-slate-500">Formatted in South African academic style and cross-referenced to Annexures.</p>
        </div>
        <div class="flex flex-wrap items-center gap-2">
          <button type="button" onclick="copyLetterToClipboard()" class="btn-corp-primary px-3.5 py-2 text-xs font-semibold tap-target">
            Copy Letter
          </button>
          <button type="button" onclick="downloadDossierTxt()" class="btn-corp-neutral px-3.5 py-2 text-xs font-semibold tap-target">
            Download .TXT Pack
          </button>
        </div>
      </div>

      <pre id="generatedLetterBox" class="whitespace-pre-wrap font-corporate-serif text-xs sm:text-sm leading-relaxed bg-white border border-slate-200 p-5 sm:p-6 text-slate-900 overflow-x-auto">${escapeHtml(letterText)}</pre>
    </div>
  `;
}

