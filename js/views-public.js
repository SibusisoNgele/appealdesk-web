// =========================================================================
// 4. PUBLIC VIEWS: INTERACTIVE, FLOWING ANIMATIONS & SIMPLE CLEAN TEXT
// =========================================================================

function getFacultyDeskTheme(facKey) {
  const specs = {
    Science: {
      borderTop: '#002855',
      normalCutoff: '06 Jan 2027',
      cutoffIso: '2027-01-06T23:59:59+02:00',
      shortCode: 'SCI',
    },
    CLM: {
      borderTop: '#1e4631',
      normalCutoff: '06 Jan 2027',
      cutoffIso: '2027-01-06T23:59:59+02:00',
      shortCode: 'CLM',
    },
    EBE: {
      borderTop: '#7c2d12',
      normalCutoff: '03 Jan 2027',
      cutoffIso: '2027-01-03T23:59:59+02:00',
      shortCode: 'EBE',
    },
    Humanities: {
      borderTop: '#4a2545',
      normalCutoff: '04 Jan 2027',
      cutoffIso: '2027-01-04T23:59:59+02:00',
      shortCode: 'HUM',
    },
    HealthSciences: {
      borderTop: '#134e4a',
      normalCutoff: '02 Jan 2027',
      cutoffIso: '2027-01-02T23:59:59+02:00',
      shortCode: 'HSC',
    }
  };
  const s = specs[facKey] || specs.Science;
  return {
    ...s,
    faceSvg: `<div class="w-full h-full flex items-center justify-center bg-white font-corporate-mono text-xs font-bold text-[#002855]">${s.shortCode}</div>`,
  };
}

function getCutoffCountdownMeta(isoStr) {
  const targetMs = new Date(isoStr).getTime();
  const nowMs = Date.now();
  const diffMs = targetMs - nowMs;

  if (!Number.isFinite(targetMs) || diffMs <= 0) {
    return {
      closed: true,
      days: 0,
      hours: 0,
      mins: 0,
      urgency: 'closed',
      statusWord: 'Closed',
      shortLabel: 'Closed (24:00)',
      fullLabel: 'Cutoff passed (24:00)',
      dotClass: 'urgency-dot-closed',
      badgeClass: 'countdown-badge-closed',
      meterClass: 'countdown-meter-closed',
      pctFill: 100,
    };
  }

  const totalMins = Math.floor(diffMs / 60000);
  const days = Math.floor(totalMins / (60 * 24));
  const hours = Math.floor((totalMins % (60 * 24)) / 60);
  const mins = totalMins % 60;

  // Urgency tiers: <= 4 days critical (red pulse), <= 18 days soon (amber pulse), > 18 days open (teal)
  let urgency = 'open';
  let statusWord = 'Open';
  if (days <= 4) {
    urgency = 'critical';
    statusWord = 'Urgent';
  } else if (days <= 18) {
    urgency = 'soon';
    statusWord = 'Closing Soon';
  }

  const shortLabel = days >= 1
    ? `${days}d ${String(hours).padStart(2, '0')}h left`
    : `${hours}h ${String(mins).padStart(2, '0')}m left`;
  const fullLabel = `${days}d ${String(hours).padStart(2, '0')}h ${String(mins).padStart(2, '0')}m left`;

  // Visual window fill from 01 Dec 2026 to target cutoff (clamped 18%..96% so bar is always legible)
  const seasonStartMs = new Date('2026-12-01T00:00:00+02:00').getTime();
  const spanMs = Math.max(1, targetMs - seasonStartMs);
  const elapsedRatio = (nowMs - seasonStartMs) / spanMs;
  const pctFill = Math.max(18, Math.min(96, Math.round(elapsedRatio * 100)));

  return {
    closed: false,
    days,
    hours,
    mins,
    urgency,
    statusWord,
    shortLabel,
    fullLabel,
    dotClass: `urgency-dot-${urgency}`,
    badgeClass: `countdown-badge-${urgency}`,
    meterClass: `countdown-meter-${urgency}`,
    pctFill,
  };
}

function getDaysUntilCutoffLabel(isoStr) {
  return getCutoffCountdownMeta(isoStr).shortLabel;
}

function buildCountdownBadgeHtml(isoStr, mode = 'short', onDark = false) {
  const m = getCutoffCountdownMeta(isoStr);
  const text = mode === 'full' ? m.fullLabel : m.shortLabel;
  const surfaceCls = onDark ? 'countdown-badge countdown-badge-on-dark' : 'countdown-badge';
  return `
    <span class="${surfaceCls}" data-countdown-iso="${escapeHtml(isoStr)}" data-countdown-mode="${escapeHtml(mode)}" data-countdown-dark="${onDark ? '1' : '0'}">
      <span data-countdown-text>${escapeHtml(text)}</span>
    </span>
  `;
}

function buildCountdownMeterHtml(isoStr, onDark = false) {
  const m = getCutoffCountdownMeta(isoStr);
  return `
    <div class="countdown-meter-track ${onDark ? 'countdown-meter-track-dark' : ''}" aria-hidden="true">
      <div class="countdown-meter-fill ${onDark ? 'countdown-meter-fill-gold' : ''}" data-countdown-meter-iso="${escapeHtml(isoStr)}" data-countdown-meter-dark="${onDark ? '1' : '0'}" style="width: ${m.pctFill}%;"></div>
    </div>
  `;
}

let _liveCountdownTimer = null;

function refreshLiveCountdownNodes() {
  document.querySelectorAll('[data-countdown-iso]').forEach(el => {
    const iso = el.getAttribute('data-countdown-iso');
    const mode = el.getAttribute('data-countdown-mode') || 'short';
    const onDark = el.getAttribute('data-countdown-dark') === '1';
    if (!iso) return;
    const m = getCutoffCountdownMeta(iso);
    el.className = onDark ? 'countdown-badge countdown-badge-on-dark' : 'countdown-badge';
    const txt = el.querySelector('[data-countdown-text]');
    if (txt) txt.textContent = mode === 'full' ? m.fullLabel : m.shortLabel;
  });

  document.querySelectorAll('[data-countdown-meter-iso]').forEach(bar => {
    const iso = bar.getAttribute('data-countdown-meter-iso');
    if (!iso) return;
    const m = getCutoffCountdownMeta(iso);
    bar.style.width = `${m.pctFill}%`;
  });
}

function initLiveDeadlineCountdowns() {
  refreshLiveCountdownNodes();
  if (!_liveCountdownTimer) {
    _liveCountdownTimer = setInterval(refreshLiveCountdownNodes, 30000);
  }
}

function toggleShowAllSimsCodes() {
  state.showAllCodes = !state.showAllCodes;
  renderHomeView();
}

function renderHomeView() {
  const checks = [
    {
      title: '47–49% Pass Rules',
      desc: 'We check if your 47–49% mark qualifies for a condoned pass or a finalist special supp exam.'
    },
    {
      title: 'Wits Health Form',
      desc: 'Normal GP sick notes are rejected. We verify all 9 fields and your doctor or CCDU stamp.'
    },
    {
      title: 'Codes & 2027 Funding',
      desc: 'We cover lost DPs (FNQL), missed exams (FDEF), and N+2 Proof of Funding letters.'
    },
    {
      title: '3-Minute Hearing Prep',
      desc: 'Practice your 3-minute speech and panel questions before your in-person WRC-2 hearing.'
    }
  ];

  const heroCutoffs = [
    { key: 'HealthSciences', label: 'Health Sciences', date: '02 Jan 2027', iso: '2027-01-02T23:59:59+02:00' },
    { key: 'EBE', label: 'Engineering (EBE)', date: '03 Jan 2027', iso: '2027-01-03T23:59:59+02:00' },
    { key: 'Humanities', label: 'Humanities & Education', date: '04 Jan 2027', iso: '2027-01-04T23:59:59+02:00' },
    { key: 'CLM', label: 'Commerce, Law & Mgmt', date: '06 Jan 2027', iso: '2027-01-06T23:59:59+02:00' },
    { key: 'Science', label: 'Science', date: '06 Jan 2027', iso: '2027-01-06T23:59:59+02:00' },
  ];

  const allProgressionEntries = Object.entries(PROGRESSION_CODES).map(([code, meta]) => {
    let badgeCls = 'bg-white/15 text-[#dfc182] border border-[#dfc182]/40';
    if (meta.waived) badgeCls = 'bg-emerald-950/70 text-emerald-200 border border-emerald-400/35';
    else if (!meta.appealable) badgeCls = 'bg-rose-950/70 text-rose-200 border border-rose-400/35';
    return { code, meta, badgeCls };
  });

  const progressionEntries = state.showAllCodes ? allProgressionEntries : allProgressionEntries.slice(0, 5);

  const heroMount = document.getElementById('homeHeroFullBleed');
  if (heroMount) {
    heroMount.innerHTML = `
      <section class="hero-immersive" aria-label="Wits Exclusion Appeal Help">
        <img
          src="${REAL_WITS_PHOTOS.greatHallMain}"
          onerror="this.onerror=null;this.src='${REAL_WITS_PHOTOS.greatHallFallback}';"
          alt="Students outside Wits Great Hall sandstone columns"
          class="hero-bg-photo"
        />
        <div class="hero-bg-scrim"></div>

        <div class="relative z-10 max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-12 pt-9 sm:pt-14 pb-9 sm:pb-14">
          <div class="grid grid-cols-1 lg:grid-cols-12 gap-7 sm:gap-9 lg:gap-12 items-center">
            <div class="lg:col-span-7 space-y-4">
              <h1 class="cascade-item font-corporate-serif text-[28px] sm:text-[40px] lg:text-[45px] font-semibold text-white leading-[1.14]" style="--cascade-delay: 0ms;">
                Excluded at Wits? Get Help With Your Appeal.
              </h1>

              <p class="cascade-item text-[15px] sm:text-[17px] text-slate-200 leading-relaxed max-w-xl" style="--cascade-delay: 80ms;">
                We check your marks, verify your documents, and compile your single appeal PDF before midnight.
              </p>

              <div class="cascade-item flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5 pt-1.5" style="--cascade-delay: 150ms;">
                <button type="button" onclick="switchMode('student')" class="btn-arrow-slide hero-btn-primary-gold w-full sm:w-auto justify-center px-5 py-3 text-sm font-bold tap-target inline-flex items-center gap-2">
                  <span>Start My Appeal</span>
                  <span class="arrow-glyph">&rarr;</span>
                </button>
                <div class="grid grid-cols-2 sm:flex items-center gap-2.5">
                  <button type="button" onclick="switchMode('track')" class="hero-btn-track justify-center px-4 sm:px-5 py-3 text-xs sm:text-sm font-semibold text-white tap-target inline-flex items-center">
                    <span>Track &amp; Pay</span>
                  </button>
                  <button type="button" onclick="openDocumentsCategory('all')" class="hero-btn-ghost justify-center px-4 py-3 text-xs sm:text-sm font-semibold text-white tap-target inline-flex items-center">
                    <span>Official PDFs</span>
                  </button>
                </div>
              </div>
            </div>

            <!-- Translucent Smoked-Navy Midnight Deadlines Panel (Connected to Great Hall Photo, Zero White Box, Zero Icons) -->
            <div class="lg:col-span-5 cascade-item" style="--cascade-delay: 190ms;">
              <div class="hero-glass-callout p-5 space-y-3">
                <div class="flex items-center justify-between border-b border-white/15 pb-2.5">
                  <h2 class="font-corporate-serif text-base sm:text-lg font-semibold text-white">Midnight Deadlines (24:00)</h2>
                  <button type="button" onclick="switchMode('deadlines')" class="btn-arrow-slide text-xs font-semibold text-[#dfc182] hover:underline">
                    <span>All Dates</span> <span class="arrow-glyph">&rarr;</span>
                  </button>
                </div>

                <div
                  id="heroCutoffsGlideList"
                  class="glide-list glide-list-dark divide-y divide-white/10 text-xs sm:text-[13.5px]"
                  data-glide-list
                  data-auto-glide="hero"
                >
                  <div class="glide-highlight-pill" data-glide-pill></div>
                  ${heroCutoffs.map(fc => `
                    <div
                      onclick="startIntakeForFaculty('${fc.key}')"
                      title="Start ${escapeHtml(fc.label)} appeal"
                      class="glide-row py-2.5 px-2.5 flex items-center justify-between gap-3 cursor-pointer"
                      data-glide-row
                    >
                      <span class="font-medium text-slate-100 truncate">${escapeHtml(fc.label)}</span>
                      <div class="flex items-center gap-2.5 shrink-0">
                        ${buildCountdownBadgeHtml(fc.iso, 'short', true)}
                        <span class="font-corporate-mono font-semibold text-white tabular-nums">${fc.date}</span>
                      </div>
                    </div>
                  `).join('')}
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- 3-Part Documentary Storyboard Index Strip (No Icons, No Price Tags) -->
        <div class="hero-blue-stats-strip relative z-10">
          <div class="max-w-[1440px] mx-auto px-3 sm:px-8 lg:px-12 grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-white/15 text-xs sm:text-sm">
            <a href="#storyChapterCodes" class="text-left px-3.5 sm:px-5 py-3.5 hover:bg-white/5 transition block">
              <span class="text-[#dfc182] font-corporate-mono text-[11px] uppercase tracking-wider block">17–21 Dec 2026</span>
              <strong class="text-white font-medium">Read your SIMS transcript code &amp; appeal path</strong>
            </a>
            <button type="button" onclick="openDocumentsCategory('forms_senate')" class="text-left px-3.5 sm:px-5 py-3.5 hover:bg-white/5 transition block">
              <span class="text-[#dfc182] font-corporate-mono text-[11px] uppercase tracking-wider block">Before You Write</span>
              <strong class="text-white font-medium">Verify Wits Health Form, 47–49% rules &amp; N+2 funding</strong>
            </button>
            <button type="button" onclick="switchMode('deadlines')" class="text-left px-3.5 sm:px-5 py-3.5 hover:bg-white/5 transition block">
              <span class="text-[#dfc182] font-corporate-mono text-[11px] uppercase tracking-wider block">02–06 Jan 2027 (24:00)</span>
              <strong class="text-white font-medium">Merge everything into one PDF before midnight</strong>
            </button>
          </div>
        </div>
      </section>
    `;
  }

  document.getElementById('homeView').innerHTML = `
    <!-- STORYBOARD ACT 1: READ YOUR RESULTS CODE (DEEP WITS BLUE + EAST CAMPUS PHOTO TEMPLATE) -->
    <section id="storyChapterCodes" data-reveal class="photo-section-blue px-4 sm:px-8 py-6 sm:py-8 space-y-4">
      <img src="${REAL_WITS_PHOTOS.eastCampus}" onerror="this.onerror=null;this.src='${REAL_WITS_PHOTOS.greatHallMain}';" alt="Student checking academic transcript in campus library" class="photo-banner-img" />
      <div class="photo-banner-scrim" aria-hidden="true"></div>

      <div class="flex flex-wrap items-end justify-between gap-3 border-b border-white/15 pb-3.5">
        <div class="space-y-1">
          <h2 class="font-corporate-serif text-xl sm:text-2xl font-semibold text-white">Results Codes on Your Transcript</h2>
          <p class="text-xs sm:text-sm text-slate-200">Find the progression code printed on your 2026 Self-Service results to see your exact next step.</p>
        </div>
        <button type="button" onclick="toggleShowAllSimsCodes()" class="hero-btn-ghost px-3.5 py-1.5 text-xs sm:text-sm font-semibold text-white tap-target">
          ${state.showAllCodes ? 'Show Top 5' : `Show All ${allProgressionEntries.length}`}
        </button>
      </div>

      <div class="glide-list glide-list-dark divide-y divide-white/10 blue-glass-panel" data-glide-list>
        <div class="glide-highlight-pill" data-glide-pill></div>
        ${progressionEntries.map((entry, idx) => `
          <div
            onclick="startIntakeWithCode('${entry.code}')"
            style="--cascade-delay: ${idx * 45}ms;"
            class="cascade-item glide-row p-3.5 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 cursor-pointer"
            data-glide-row
          >
            <div class="flex items-start gap-3.5 min-w-0">
              <span class="font-corporate-mono text-xs font-bold px-2.5 py-1 rounded shrink-0 mt-0.5 text-center min-w-[60px] ${entry.badgeCls}">${escapeHtml(entry.code)}</span>
              <div class="text-sm min-w-0">
                <strong class="font-semibold text-white">${escapeHtml(entry.meta.title)}:</strong>
                <span class="text-slate-200"> ${escapeHtml(entry.meta.action)}</span>
              </div>
            </div>
            <button type="button" onclick="event.stopPropagation(); startIntakeWithCode('${entry.code}');" class="btn-arrow-slide ${entry.meta.appealable ? 'hero-btn-primary-gold font-bold' : 'hero-btn-ghost text-white font-semibold'} px-3.5 py-1.5 text-xs shrink-0 self-start sm:self-center">
              <span>${entry.meta.appealable ? 'Start Appeal' : 'See Options'}</span> <span class="arrow-glyph">&rarr;</span>
            </button>
          </div>
        `).join('')}
      </div>
    </section>

    <!-- STORYBOARD ACT 2: WHAT WE CHECK BEFORE YOU SUBMIT (GREAT HALL BACKDROP + 3 CAMPUS PHOTOGRAPHS, ZERO ICONS) -->
    <section data-reveal class="photo-bg-panel px-4 sm:px-8 py-6 sm:py-8" style="border-top: 3px solid #002855;">
      <img src="${REAL_WITS_PHOTOS.greatHallMain}" alt="" aria-hidden="true" class="photo-bg-media" />
      <div class="photo-bg-wash" aria-hidden="true"></div>

      <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-9 items-center">
        <div class="lg:col-span-7 space-y-4">
          <div class="space-y-1">
            <h2 class="font-corporate-serif text-xl sm:text-2xl font-semibold wits-navy-text">
              What We Check Before You Submit
            </h2>
            <p class="text-xs sm:text-sm text-slate-700">Before writing your appeal letter, your Faculty specialist audits four technical rules that decide most outcomes.</p>
          </div>

          <div
            id="checksFlowWrap"
            class="flow-list-wrap"
            onmouseenter="pauseChecksFlow(true)"
            onmouseleave="pauseChecksFlow(false)"
          >
            <div class="flow-list-rail" data-flow-rail aria-hidden="true">
              <div class="flow-list-rail-fill" data-flow-fill></div>
              <div class="flow-list-runner" data-flow-runner></div>
            </div>

            <ul id="checksFlowList" class="flow-list">
              ${checks.map((item, idx) => `
                <li
                  class="flow-list-item ${idx === 0 ? 'is-current is-passed' : ''}"
                  data-flow-idx="${idx}"
                  style="--flow-delay: ${idx * 115}ms;"
                  onmouseenter="focusChecksFlowItem(${idx})"
                  onclick="focusChecksFlowItem(${idx})"
                >
                  <span class="flow-list-dot" aria-hidden="true"></span>
                  <div class="flow-list-body min-w-0">
                    <h3 class="font-corporate-serif text-base font-semibold wits-navy-text flow-list-title">${escapeHtml(item.title)}</h3>
                    <p class="text-sm text-slate-700 flow-list-desc">${escapeHtml(item.desc)}</p>
                  </div>
                </li>
              `).join('')}
            </ul>
          </div>
        </div>

        <div class="lg:col-span-5 space-y-2.5">
          <div class="photo-3d-frame overflow-hidden">
            <img
              src="${REAL_WITS_PHOTOS.eastCampus}"
              onerror="this.onerror=null;this.src='${REAL_WITS_PHOTOS.jacarandas}';"
              alt="Student reviewing appeal documents in the university library"
              class="w-full h-44 sm:h-52 object-cover object-center block transition-transform duration-500 hover:scale-[1.03]"
            />
          </div>
          <div class="grid grid-cols-2 gap-2.5">
            <div class="photo-3d-frame overflow-hidden">
              <img
                src="${REAL_WITS_PHOTOS.jacarandas}"
                onerror="this.onerror=null;this.src='${REAL_WITS_PHOTOS.greatHallMain}';"
                alt="Students collaborating over academic notebooks"
                class="w-full h-24 sm:h-28 object-cover object-center block transition-transform duration-500 hover:scale-[1.05]"
              />
            </div>
            <div class="photo-3d-frame overflow-hidden">
              <img
                src="${REAL_WITS_PHOTOS.libraryLawns}"
                onerror="this.onerror=null;this.src='${REAL_WITS_PHOTOS.greatHallMain}';"
                alt="Students walking across campus lawns with jacaranda trees"
                class="w-full h-24 sm:h-28 object-cover object-center block transition-transform duration-500 hover:scale-[1.05]"
              />
            </div>
          </div>
          <button type="button" onclick="switchMode('student')" class="btn-arrow-slide w-full btn-corp-primary py-3 px-4 text-sm font-semibold tap-target inline-flex items-center justify-center gap-2">
            <span>Start My Appeal</span>
            <span class="arrow-glyph">&rarr;</span>
          </button>
        </div>
      </div>
    </section>

    <!-- STORYBOARD ACT 3: BUILD YOUR PROOF & SINGLE MERGED PDF (LIBRARY LAWNS & JACARANDAS BACKDROP) -->
    ${buildHomeVisualGuidesSectionHtml()}

    <!-- STORYBOARD ACT 4: MIDNIGHT SUBMISSION TIMETABLE (DEEP WITS BLUE + JACARANDAS PHOTO TEMPLATE) -->
    <section data-reveal class="photo-section-blue px-4 sm:px-8 py-6 sm:py-8 space-y-4">
      <img src="${REAL_WITS_PHOTOS.jacarandas}" onerror="this.onerror=null;this.src='${REAL_WITS_PHOTOS.libraryLawns}';" alt="Students preparing academic files on campus" class="photo-banner-img" />
      <div class="photo-banner-scrim" aria-hidden="true"></div>

      <div class="flex flex-wrap items-center justify-between gap-3">
        <div class="space-y-1">
          <h2 class="font-corporate-serif text-xl sm:text-2xl font-semibold text-white">Official WRC Appeal Deadlines</h2>
          <p class="text-xs sm:text-sm text-slate-200">Wits Student Self-Service closes strictly at 24:00 on your Faculty cutoff date.</p>
        </div>
        <div class="flex items-center gap-1.5">
          <button type="button" onclick="setHomeScheduleTab('normal')" class="px-3.5 py-1.5 rounded text-xs sm:text-sm font-semibold border transition ${state.homeScheduleTab === 'normal' ? 'bg-white text-[#002855] border-white' : 'bg-white/10 text-white border-white/25 hover:bg-white/15'}">
            Normal Exams
          </button>
          <button type="button" onclick="setHomeScheduleTab('deferred')" class="px-3.5 py-1.5 rounded text-xs sm:text-sm font-semibold border transition ${state.homeScheduleTab === 'deferred' ? 'bg-white text-[#002855] border-white' : 'bg-white/10 text-white border-white/25 hover:bg-white/15'}">
            Supp / Deferred
          </button>
        </div>
      </div>
      ${buildSingleWrcMatrixHtml(state.homeScheduleTab || 'normal', state.highlightedMatrixFaculty)}
    </section>

    <!-- STORYBOARD ACT 5: YOUR FACULTY SPECIALIST DESKS (CAMPUS LAWNS BACKDROP + REAL CAMPUS PHOTOS) -->
    <section data-reveal class="photo-bg-panel px-4 sm:px-8 py-6 sm:py-8 space-y-5" style="border-top: 3px solid #002855;">
      <img src="${REAL_WITS_PHOTOS.libraryLawns}" onerror="this.onerror=null;this.src='${REAL_WITS_PHOTOS.greatHallMain}';" alt="" aria-hidden="true" class="photo-bg-media" />
      <div class="photo-bg-wash" aria-hidden="true"></div>

      <div class="space-y-1">
        <h2 class="font-corporate-serif text-xl sm:text-2xl font-semibold wits-navy-text">Faculty Desks</h2>
        <p class="text-xs sm:text-sm text-slate-700">Each appeal is matched to an advisor grounded in your Faculty's 2026 rules book and committee schedule.</p>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        ${Object.entries(FACULTIES).map(([facKey, fac], idx) => {
          const theme = getFacultyDeskTheme(facKey);
          return `
            <article
              data-reveal
              data-tilt-card
              style="border-top-color: ${theme.borderTop}; --reveal-delay: ${idx * 70}ms;"
              class="faculty-desk-card interactive-card flex flex-col justify-between"
            >
              <div>
                <div class="faculty-photo-header">
                  <img
                    src="${fac.photo || REAL_WITS_PHOTOS.eastCampus}"
                    onerror="this.onerror=null;this.src='${fac.photoFallback || REAL_WITS_PHOTOS.greatHallMain}';"
                    alt="${escapeHtml(fac.name)}"
                    loading="lazy"
                  />
                  <div class="faculty-photo-scrim" aria-hidden="true"></div>
                  <div class="absolute top-2.5 right-2.5 z-10 flex items-center gap-1.5">
                    ${buildCountdownBadgeHtml(theme.cutoffIso, 'short', true)}
                    <span class="px-2.5 py-0.5 rounded bg-slate-950/65 text-white border border-white/20 font-corporate-mono text-[10.5px] font-semibold">
                      ${escapeHtml(theme.normalCutoff)}
                    </span>
                  </div>
                  <div class="absolute bottom-2.5 left-3.5 right-3.5 z-10">
                    <h3 class="font-corporate-serif text-base font-semibold text-white leading-snug drop-shadow-sm truncate">${escapeHtml(fac.name)}</h3>
                  </div>
                </div>
                <div class="p-4 pb-2">
                  <p class="text-sm text-slate-700">${escapeHtml(fac.expertFocus)}</p>
                </div>
              </div>

              <div class="px-4 pb-4 pt-3 mt-1 border-t border-slate-300/60 flex items-center justify-between gap-2">
                <a href="${escapeHtml(fac.handbookUrl)}" target="_blank" rel="noopener noreferrer" class="text-xs sm:text-sm font-semibold wits-navy-text hover:underline">
                  Rules PDF &nearr;
                </a>
                <button type="button" onclick="startIntakeForFaculty('${facKey}')" class="btn-arrow-slide btn-corp-primary px-3.5 py-2 text-xs font-semibold tap-target">
                  <span>Start Appeal</span> <span class="arrow-glyph">&rarr;</span>
                </button>
              </div>
            </article>
          `;
        }).join('')}
      </div>
    </section>

    <!-- STORYBOARD ACT 6: TRANSPARENT ZAR ADVISORY PLANS & SECURE YOCO CHECKOUT -->
    <section id="homePlansSection" data-reveal class="photo-bg-panel px-4 sm:px-8 py-6 sm:py-8 space-y-5" style="border-top: 3px solid #002855;">
      <img src="${REAL_WITS_PHOTOS.jacarandas}" onerror="this.onerror=null;this.src='${REAL_WITS_PHOTOS.greatHallMain}';" alt="" aria-hidden="true" class="photo-bg-media" />
      <div class="photo-bg-wash" aria-hidden="true"></div>

      <div class="flex flex-col md:flex-row md:items-end justify-between gap-3 border-b border-slate-300/70 pb-3.5">
        <div class="space-y-1">
          <h2 class="font-corporate-serif text-xl sm:text-2xl font-semibold wits-navy-text">Advisory Plans &amp; Secure Online Checkout</h2>
          <p class="text-xs sm:text-sm text-slate-700">Once-off fixed South African Rand (ZAR) pricing via Yoco (Visa, Mastercard &amp; Instant EFT), with hardship waivers available.</p>
        </div>
        <div class="flex flex-wrap items-center gap-1.5" aria-label="Supported South African payment methods">
          <span class="inline-flex items-center px-2.5 py-1 rounded bg-[#002855] text-white font-corporate-mono text-[11px] font-bold tracking-wide">YOCO</span>
          <span class="inline-flex items-center px-2.5 py-1 rounded bg-[#faf8f4] border border-slate-300 text-[#1a1f71] font-bold text-[11px] tracking-wider">VISA</span>
          <span class="inline-flex items-center px-2.5 py-1 rounded bg-[#faf8f4] border border-slate-300 text-slate-800 font-semibold text-[11px]">Mastercard</span>
          <span class="inline-flex items-center px-2.5 py-1 rounded bg-emerald-50/90 border border-emerald-200 text-emerald-900 font-semibold text-[11px]">Instant EFT (ZA)</span>
        </div>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-5">
        ${[
          {
            id: 'tier1',
            name: 'Basic Check & Forms List',
            price: 250,
            sla: '12-hour reply',
            recommended: false,
            features: [
              'Faculty specialist checks your marks & codes',
              'Exact list of forms and proof you need',
              'Wits Health Form & 47-49% pass check',
              'Case Summary PDF & upload checklist',
            ],
          },
          {
            id: 'tier2',
            name: 'Full Appeal Letter & PDF Pack',
            price: 450,
            sla: '8-12 hour reply',
            recommended: true,
            features: [
              'Everything in Basic + 1-on-1 agent Q&A',
              'Custom Appeal Letter written for you',
              'Complete compiled PDF pack with annexure list',
              'Step-by-step Self-Service upload guide',
            ],
          },
          {
            id: 'tier3',
            name: 'Priority + WRC-2 Hearing Prep',
            price: 650,
            sla: '4-8 hour priority',
            recommended: false,
            features: [
              'Everything in Full Pack with fast priority reply',
              'N+2 (MRNL) 2027 Proof of Funding check',
              '3-minute WRC-2 hearing speech & Q&A prep',
              'Fellow-student hearing guide & Final PDF Pack',
            ],
          },
        ].map((pl, idx) => `
          <div data-tilt-card style="--cascade-delay: ${idx * 65}ms;" class="cascade-item interactive-card card-3d rounded-md p-5 sm:p-6 flex flex-col justify-between ${pl.recommended ? 'border-2 border-[#002855] border-t-[3px] border-t-[#8a6928]' : ''}">
            <div class="space-y-3">
              <div class="flex items-center justify-between gap-2">
                <span class="font-corporate-mono text-[11px] font-semibold px-2 py-0.5 rounded bg-slate-200/75 text-slate-800">${escapeHtml(pl.sla)}</span>
                ${pl.recommended ? `<span class="font-corporate-mono text-[10.5px] font-bold uppercase text-[#8a6928]">Most Popular</span>` : ''}
              </div>
              <h3 class="font-corporate-serif text-lg font-semibold wits-navy-text leading-snug">${escapeHtml(pl.name)}</h3>
              <div class="flex items-baseline gap-1.5">
                <span class="text-3xl font-bold wits-navy-text tabular-nums">R ${pl.price}</span>
                <span class="text-xs font-medium text-slate-500">once-off ZAR</span>
              </div>
              <ul class="space-y-2 text-sm text-slate-700 pt-2 border-t border-slate-200/80">
                ${pl.features.map(f => `<li class="flex items-start gap-2"><span class="font-bold wits-navy-text">&bull;</span><span>${escapeHtml(f)}</span></li>`).join('')}
              </ul>
            </div>
            <div class="pt-5">
              <button type="button" onclick="startAppealWithPlan('${pl.id}')" class="w-full ${pl.recommended ? 'btn-corp-primary' : 'btn-corp-secondary'} py-2.5 px-4 text-xs sm:text-sm font-semibold tap-target inline-flex items-center justify-center gap-1.5">
                <span>Choose R ${pl.price} Plan</span>
                <span>&rarr;</span>
              </button>
            </div>
          </div>
        `).join('')}
      </div>
    </section>

    <!-- FINAL BLUE CALLOUT BANNER WITH GREAT HALL PHOTOGRAPH -->
    <section data-reveal class="photo-banner-dark px-5 sm:px-8 py-6 sm:py-7 flex flex-col md:flex-row md:items-center justify-between gap-5">
      <img
        src="${REAL_WITS_PHOTOS.greatHallMain}"
        onerror="this.onerror=null;this.src='${REAL_WITS_PHOTOS.eastCampus}';"
        alt="Wits Great Hall sandstone columns"
        class="photo-banner-img"
      />
      <div class="photo-banner-scrim" aria-hidden="true"></div>

      <div class="space-y-1 max-w-2xl">
        <h2 class="font-corporate-serif text-lg sm:text-xl font-semibold text-white">Ready to build your single appeal PDF before midnight?</h2>
        <p class="text-xs sm:text-sm text-slate-200">Get matched to your Faculty specialist desk in minutes, with hardship fee waivers available.</p>
      </div>

      <div class="flex flex-wrap items-center gap-2.5 shrink-0">
        <button type="button" onclick="switchMode('student')" class="btn-arrow-slide hero-btn-primary-gold px-5 py-2.5 text-xs sm:text-sm font-bold tap-target inline-flex items-center gap-2">
          <span>Start My Appeal</span>
          <span class="arrow-glyph">&rarr;</span>
        </button>
        <button type="button" onclick="openDocumentsCategory('all')" class="hero-btn-ghost px-4 py-2.5 text-xs sm:text-sm font-semibold text-white tap-target inline-flex items-center">
          <span>Official PDFs</span>
        </button>
      </div>
    </section>
  `;
  refreshIcons();
  initSiteInteractions();
}

function buildSingleWrcMatrixHtml(scheduleKey, highlightFac) {
  const mat = OFFICIAL_WRC_MATRICES[scheduleKey];
  const simpleTitle = scheduleKey === 'deferred' ? 'Supp / Deferred Exam Appeal Dates' : 'Normal Exam Appeal Dates';
  const cols = [
    { key: 'CLM', short: 'CLM', label: 'Commerce, Law & Mgmt' },
    { key: 'EBE', short: 'EBE', label: 'Engineering (EBE)' },
    { key: 'HealthSciences', short: 'Health Sci', label: 'Health Sciences' },
    { key: 'Humanities', short: 'Humanities', label: 'Humanities' },
    { key: 'Science', short: 'Science', label: 'Science' }
  ];
  const mobFacKey = highlightFac || state.mobileMatrixFaculty || 'Science';
  const mobCol = cols.find(c => c.key === mobFacKey) || cols[4];

  return `
    <div class="corp-panel p-4 sm:p-5 space-y-3 print-box view-animate-in">
      <div class="flex items-center justify-between gap-2">
        <h3 class="font-corporate-serif text-base sm:text-lg font-semibold wits-navy-text">${simpleTitle}</h3>
        <span class="text-xs font-semibold text-slate-600">Tap a Faculty column to highlight &middot; Closes 24:00</span>
      </div>

      <!-- Mobile Faculty Switcher With Staggered Row Cascade -->
      <div class="md:hidden space-y-2.5">
        <div class="mobile-pill-scroll no-scrollbar -mx-1 px-1">
          ${cols.map(col => `
            <button type="button" onclick="selectMobileMatrixFaculty('${col.key}')" class="shrink-0 px-3.5 py-1.5 rounded text-xs font-semibold border transition ${mobCol.key === col.key ? 'bg-[#002855] text-white border-[#002855]' : 'bg-[#faf8f4]/85 text-slate-700 border-slate-300'}">
              ${escapeHtml(col.short)}
            </button>
          `).join('')}
        </div>

        <div class="rounded border border-slate-300/80 overflow-hidden divide-y divide-slate-200/80 bg-[#faf8f4]/85">
          <div class="px-3.5 py-2 bg-[#002855] text-white text-xs font-semibold flex items-center justify-between">
            <span>${escapeHtml(mobCol.label)}</span>
            <button type="button" onclick="startIntakeForFaculty('${mobCol.key}')" class="text-[#dfc182] underline text-[11px]">Appeal &rarr;</button>
          </div>
          ${mat.rows.map((r, rIdx) => `
            <div style="--cascade-delay: ${rIdx * 35}ms;" class="cascade-item px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs ${r.isDeadline ? 'bg-rose-50/85 border-l-4 border-l-rose-700' : ''}">
              <span class="${r.isDeadline ? 'text-rose-950 font-bold' : 'text-slate-700'}">${escapeHtml(r.milestone)}</span>
              <span class="tabular-nums font-bold shrink-0 text-right ${r.isDeadline ? 'text-rose-800' : 'wits-navy-text'}">${escapeHtml(r[mobCol.key])}</span>
            </div>
          `).join('')}
        </div>
      </div>

      <!-- Desktop Interactive 5-Column Spotlight Table -->
      <div class="hidden md:block wrc-table-scroll">
        <table class="wrc-matrix-table">
          <thead>
            <tr>
              <th>Milestone</th>
              ${cols.map(col => `
                <th
                  onclick="setHighlightedMatrixFaculty('${col.key}')"
                  title="Click to highlight ${escapeHtml(col.label)}"
                  class="cursor-pointer select-none transition-colors hover:bg-[#0a3668] ${highlightFac === col.key ? 'ring-2 ring-inset ring-amber-300 bg-[#001a3a]' : ''}"
                >
                  ${escapeHtml(col.label)}
                </th>
              `).join('')}
            </tr>
          </thead>
          <tbody>
            ${mat.rows.map(r => `
              <tr class="${r.isDeadline ? 'wrc-matrix-deadline-row' : ''}">
                <td>${escapeHtml(r.milestone)}</td>
                ${cols.map(col => `
                  <td
                    onclick="setHighlightedMatrixFaculty('${col.key}')"
                    class="cursor-pointer transition-colors ${r.isDeadline ? 'text-[#991b1b] font-bold' : ''} ${highlightFac === col.key ? 'wrc-matrix-col-highlight' : ''}"
                  >
                    ${escapeHtml(r[col.key])}
                  </td>
                `).join('')}
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

function renderDeadlinesView() {
  const hl = state.highlightedMatrixFaculty;
  const facPills = [
    { key: '', label: 'All' },
    { key: 'CLM', label: 'CLM' },
    { key: 'EBE', label: 'EBE' },
    { key: 'HealthSciences', label: 'Health Sciences' },
    { key: 'Humanities', label: 'Humanities' },
    { key: 'Science', label: 'Science' }
  ];

  const isDeferredOnly = state.deadlinesCycleFilter === 'deferred';
  const countdownCards = isDeferredOnly
    ? [
        { key: 'HealthSciences', name: 'Health Sciences', date: '02 Jan 2027 (24:00)', iso: '2027-01-02T23:59:59+02:00' },
        { key: 'EBE', name: 'Engineering (EBE)', date: '26 Jan 2027 (24:00)', iso: '2027-01-26T23:59:59+02:00' },
        { key: 'CLM', name: 'Commerce, Law & Mgmt', date: '27 Jan 2027 (24:00)', iso: '2027-01-27T23:59:59+02:00' },
        { key: 'Humanities', name: 'Humanities & Edu', date: '28 Jan 2027 (24:00)', iso: '2027-01-28T23:59:59+02:00' },
        { key: 'Science', name: 'Science', date: '29 Jan 2027 (24:00)', iso: '2027-01-29T23:59:59+02:00' },
      ]
    : [
        { key: 'HealthSciences', name: 'Health Sciences', date: '02 Jan 2027 (24:00)', iso: '2027-01-02T23:59:59+02:00' },
        { key: 'EBE', name: 'Engineering (EBE)', date: '03 Jan 2027 (24:00)', iso: '2027-01-03T23:59:59+02:00' },
        { key: 'Humanities', name: 'Humanities & Edu', date: '04 Jan 2027 (24:00)', iso: '2027-01-04T23:59:59+02:00' },
        { key: 'CLM', name: 'Commerce, Law & Mgmt', date: '06 Jan 2027 (24:00)', iso: '2027-01-06T23:59:59+02:00' },
        { key: 'Science', name: 'Science', date: '06 Jan 2027 (24:00)', iso: '2027-01-06T23:59:59+02:00' },
      ];

  document.getElementById('deadlinesView').innerHTML = `
    <div class="view-animate-in space-y-5">
      <div class="photo-section-blue p-5 sm:p-7 space-y-5">
        <img src="${REAL_WITS_PHOTOS.libraryLawns}" onerror="this.onerror=null;this.src='${REAL_WITS_PHOTOS.greatHallMain}';" alt="University campus lawns and jacarandas" class="photo-banner-img" />
        <div class="photo-banner-scrim" aria-hidden="true"></div>

        <div class="flex flex-wrap items-center justify-between gap-3 border-b border-white/15 pb-4">
          <h1 class="font-corporate-serif text-xl sm:text-2xl font-semibold text-white">Appeal Deadlines (24:00 Cutoffs)</h1>
          <div class="flex items-center gap-2 no-print">
            <button type="button" onclick="window.print()" class="hero-btn-ghost px-3 py-1.5 text-xs sm:text-sm font-semibold text-white">
              Print
            </button>
            <button type="button" onclick="openDocumentsCategory('wrc_booklets')" class="btn-arrow-slide hero-btn-primary-gold px-3.5 py-1.5 text-xs sm:text-sm font-semibold">
              <span>Official Date PDFs</span> <span class="arrow-glyph">&rarr;</span>
            </button>
          </div>
        </div>

        <div class="flex flex-col md:flex-row md:items-center justify-between gap-3 no-print">
          <div class="mobile-pill-scroll no-scrollbar flex items-center gap-1.5">
            ${facPills.map(fp => `
              <button type="button" onclick="setHighlightedMatrixFaculty('${fp.key}')" class="shrink-0 px-3 py-1.5 text-xs font-semibold rounded border transition ${hl === fp.key ? 'bg-white text-[#002855] border-white' : 'bg-white/10 text-white border-white/25 hover:bg-white/15'}">
                ${escapeHtml(fp.label)}
              </button>
            `).join('')}
          </div>

          <div class="flex items-center gap-1.5">
            ${[
              { k: 'both', l: 'Both' },
              { k: 'normal', l: 'Normal' },
              { k: 'deferred', l: 'Supp / Deferred' }
            ].map(tab => `
              <button type="button" onclick="setDeadlinesCycleFilter('${tab.k}')" class="px-3 py-1.5 text-xs font-semibold rounded border transition ${state.deadlinesCycleFilter === tab.k ? 'bg-white text-[#002855] border-white' : 'bg-white/10 text-white border-white/25 hover:bg-white/15'}">
                ${escapeHtml(tab.l)}
              </button>
            `).join('')}
          </div>
        </div>

        <!-- Translucent Dark-Blue 5-Faculty Cutoff Strip Integrated Into Background -->
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 no-print">
          ${countdownCards.filter(fc => !hl || hl === fc.key).map((fc, idx) => `
            <div
              onclick="setHighlightedMatrixFaculty('${fc.key}')"
              style="--cascade-delay: ${idx * 45}ms;"
              class="cascade-item blue-glass-card p-3.5 cursor-pointer flex flex-col justify-between gap-2.5 ${hl === fc.key ? 'ring-1 ring-[#dfc182]' : ''}"
            >
              <div class="space-y-1.5">
                <div class="flex items-center justify-between gap-2">
                  <span class="font-corporate-serif text-sm font-semibold text-white leading-snug truncate">${escapeHtml(fc.name)}</span>
                </div>
                <div class="font-corporate-mono text-xs font-semibold text-slate-200 tabular-nums">${escapeHtml(fc.date)}</div>
                <div class="pt-0.5">${buildCountdownBadgeHtml(fc.iso, 'short', true)}</div>
              </div>
              <button type="button" onclick="event.stopPropagation(); startIntakeForFaculty('${fc.key}');" class="text-xs font-semibold text-[#dfc182] hover:underline text-left">
                Start Appeal &rarr;
              </button>
            </div>
          `).join('')}
        </div>
      </div>

      ${(state.deadlinesCycleFilter === 'both' || state.deadlinesCycleFilter === 'normal') ? buildSingleWrcMatrixHtml('normal', hl) : ''}
      ${(state.deadlinesCycleFilter === 'both' || state.deadlinesCycleFilter === 'deferred') ? buildSingleWrcMatrixHtml('deferred', hl) : ''}

      <div class="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
        <div class="card-3d interactive-card p-4">
          <strong class="font-semibold wits-navy-text">Deferred Exams:</strong>
          <span class="text-slate-700"> Apply on Self-Service within 3 days of a missed exam.</span>
        </div>
        <div class="card-3d interactive-card p-4">
          <strong class="font-semibold wits-navy-text">Dropping Modules:</strong>
          <span class="text-slate-700"> Last dates are 30 April (Sem 1) and 30 September (Sem 2).</span>
        </div>
        <div class="card-3d interactive-card p-4">
          <strong class="font-semibold wits-navy-text">Midnight Cutoff:</strong>
          <span class="text-slate-700"> Portal closes at 24:00 sharp. Upload a day early.</span>
        </div>
      </div>
    </div>
  `;
  refreshIcons();
  initSiteInteractions();
}

function renderAboutView() {
  const sec = state.aboutSection || 'overview';
  const tabs = [
    { id: 'overview', label: 'Who We Are' },
    { id: 'desks', label: 'Faculty Desks' },
    { id: 'governance', label: 'Privacy & Rules' }
  ];

  document.getElementById('aboutView').innerHTML = `
    <div class="photo-bg-panel p-5 sm:p-7 space-y-5 view-animate-in">
      <img src="${REAL_WITS_PHOTOS.libraryLawns}" onerror="this.onerror=null;this.src='${REAL_WITS_PHOTOS.greatHallMain}';" alt="" aria-hidden="true" class="photo-bg-media" />
      <div class="photo-bg-wash" aria-hidden="true"></div>

      <div class="photo-banner-dark px-5 sm:px-6 py-5 sm:py-6 flex flex-wrap items-center justify-between gap-3">
        <img src="${REAL_WITS_PHOTOS.greatHallMain}" alt="University sandstone columns" class="photo-banner-img" />
        <div class="photo-banner-scrim" aria-hidden="true"></div>
        <h1 class="font-corporate-serif text-xl sm:text-2xl font-semibold text-white">About Us</h1>
        <button type="button" onclick="switchMode('student')" class="btn-arrow-slide hero-btn-primary-gold px-4 py-2 text-xs sm:text-sm font-bold inline-flex items-center gap-1.5">
          <span>Start My Appeal</span> <span class="arrow-glyph">&rarr;</span>
        </button>
      </div>

      <div class="mobile-pill-scroll no-scrollbar flex gap-1.5 border-b border-slate-300/70 pb-3">
        ${tabs.map(t => `
          <button type="button" onclick="openAboutSection('${t.id}')" class="editorial-tab-btn shrink-0 ${sec === t.id ? 'is-selected' : 'is-unselected'}">
            <span>${escapeHtml(t.label)}</span>
          </button>
        `).join('')}
      </div>

      ${sec === 'overview' ? `
        <div class="space-y-5 view-animate-in">
          <div class="grid grid-cols-1 md:grid-cols-3 gap-3.5">
            <div class="photo-3d-frame overflow-hidden">
              <img
                src="${REAL_WITS_PHOTOS.libraryLawns}"
                onerror="this.onerror=null;this.src='${REAL_WITS_PHOTOS.greatHallMain}';"
                alt="Students walking across campus lawns with jacarandas"
                class="w-full h-44 sm:h-52 object-cover object-center block transition-transform duration-500 hover:scale-[1.03]"
              />
            </div>
            <div class="photo-3d-frame overflow-hidden">
              <img
                src="${REAL_WITS_PHOTOS.jacarandas}"
                onerror="this.onerror=null;this.src='${REAL_WITS_PHOTOS.eastCampus}';"
                alt="Students studying together over notebooks"
                class="w-full h-44 sm:h-52 object-cover object-center block transition-transform duration-500 hover:scale-[1.03]"
              />
            </div>
            <div class="photo-3d-frame overflow-hidden">
              <img
                src="${REAL_WITS_PHOTOS.eastCampus}"
                onerror="this.onerror=null;this.src='${REAL_WITS_PHOTOS.greatHallMain}';"
                alt="Student preparing appeal documents in the university library"
                class="w-full h-44 sm:h-52 object-cover object-center block transition-transform duration-500 hover:scale-[1.03]"
              />
            </div>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
            <div data-tilt-card class="card-3d interactive-card cascade-item p-4 space-y-1.5" style="--cascade-delay: 40ms;">
              <h2 class="font-corporate-serif text-base font-semibold wits-navy-text">Prevent Simple Mistakes</h2>
              <p class="text-slate-700">Most appeals fail over a standard GP sick note or missing N+2 funding proof. We fix those gaps before you upload.</p>
            </div>
            <div data-tilt-card class="card-3d interactive-card cascade-item p-4 space-y-1.5" style="--cascade-delay: 110ms;">
              <h2 class="font-corporate-serif text-base font-semibold wits-navy-text">Matched by Faculty</h2>
              <p class="text-slate-700">Your case is checked against your Faculty's 2026 rules book and compiled into one clean PDF.</p>
            </div>
            <div data-tilt-card class="card-3d interactive-card cascade-item p-4 space-y-1.5" style="--cascade-delay: 180ms;">
              <h2 class="font-corporate-serif text-base font-semibold wits-navy-text">8–12 Hour Turnaround</h2>
              <p class="text-slate-700">Built around strict January midnight deadlines, with hardship fee waivers available.</p>
            </div>
          </div>
        </div>
      ` : sec === 'desks' ? `
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 view-animate-in">
          ${Object.entries(FACULTIES).map(([facKey, fac], idx) => {
            const theme = getFacultyDeskTheme(facKey);
            return `
              <article data-tilt-card style="border-top-color: ${theme.borderTop}; --cascade-delay: ${idx * 60}ms;" class="cascade-item faculty-desk-card interactive-card flex flex-col justify-between">
                <div>
                  <div class="faculty-photo-header">
                    <img
                      src="${fac.photo || REAL_WITS_PHOTOS.eastCampus}"
                      onerror="this.onerror=null;this.src='${fac.photoFallback || REAL_WITS_PHOTOS.greatHallMain}';"
                      alt="${escapeHtml(fac.name)}"
                      loading="lazy"
                    />
                    <div class="faculty-photo-scrim" aria-hidden="true"></div>
                    <div class="absolute top-2.5 right-2.5 z-10 flex items-center gap-1.5">
                      ${buildCountdownBadgeHtml(theme.cutoffIso, 'short', true)}
                      <span class="px-2.5 py-0.5 rounded bg-slate-950/65 text-white border border-white/20 font-corporate-mono text-[10.5px] font-semibold">
                        ${escapeHtml(theme.normalCutoff)}
                      </span>
                    </div>
                    <div class="absolute bottom-2.5 left-3.5 right-3.5 z-10">
                      <h2 class="font-corporate-serif text-base font-semibold text-white leading-snug drop-shadow-sm truncate">${escapeHtml(fac.name)}</h2>
                    </div>
                  </div>
                  <div class="p-4 pb-2">
                    <p class="text-sm text-slate-700">${escapeHtml(fac.expertFocus)}</p>
                  </div>
                </div>
                <div class="px-4 pb-4 pt-3 mt-1 border-t border-slate-300/60 flex items-center justify-between">
                  <a href="${escapeHtml(fac.handbookUrl)}" target="_blank" rel="noopener noreferrer" class="text-xs sm:text-sm font-semibold wits-navy-text hover:underline">
                    Rules PDF &nearr;
                  </a>
                  <button type="button" onclick="startIntakeForFaculty('${facKey}')" class="btn-arrow-slide btn-corp-primary px-3.5 py-2 text-xs font-semibold">
                    <span>Start Appeal</span> <span class="arrow-glyph">&rarr;</span>
                  </button>
                </div>
              </article>
            `;
          }).join('')}
        </div>
      ` : `
        <div class="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm view-animate-in">
          <div data-tilt-card class="card-3d interactive-card cascade-item p-4 space-y-1.5" style="--cascade-delay: 40ms;">
            <h2 class="font-corporate-serif text-base font-semibold wits-navy-text">Independent Service</h2>
            <p class="text-slate-700">We prepare your documents outside Wits hearings. Only a fellow registered Wits student may sit with you inside a WRC-2 hearing.</p>
          </div>
          <div data-tilt-card class="card-3d interactive-card cascade-item p-4 space-y-1.5" style="--cascade-delay: 110ms;">
            <h2 class="font-corporate-serif text-base font-semibold wits-navy-text">Medical Privacy</h2>
            <p class="text-slate-700">You never have to share your exact diagnosis, only the stamped Wits Health Form showing how your studies were affected.</p>
          </div>
          <div data-tilt-card class="card-3d interactive-card cascade-item p-4 space-y-1.5" style="--cascade-delay: 180ms;">
            <h2 class="font-corporate-serif text-base font-semibold wits-navy-text">POPIA Record Protection</h2>
            <p class="text-slate-700">Your transcript, health documentation, and appeal drafts remain strictly confidential under POPIA Act 4 of 2013.</p>
          </div>
        </div>
      `}
    </div>
  `;
  refreshIcons();
  initSiteInteractions();
}

function buildDocumentA4CoverHtml(doc) {
  const isLandscape = doc.orientation === 'landscape';
  const coverSrc = doc.coverImage || '';
  return `
    <div class="a4-sheet ${isLandscape ? 'a4-sheet-landscape' : ''} shrink-0">
      <img
        src="${escapeHtml(coverSrc)}"
        alt="Cover of ${escapeHtml(doc.title)}"
        loading="lazy"
        class="${isLandscape ? 'a4-sheet-img-landscape' : 'a4-sheet-img-portrait'}"
      />
    </div>
  `;
}

function renderDocumentsView() {
  const groups = [
    { id: 'wrc_booklets', title: 'WRC Rules & Deadlines' },
    { id: 'faculty_rules', title: 'Faculty Rules Books' },
    { id: 'forms_senate', title: 'Health Form & General Rules' },
    { id: 'templates', title: 'Free Templates' }
  ];

  const facFilter = state.docFacultyFilter || 'All';
  const searchQ = (state.docSearchQuery || '').trim().toLowerCase();
  const facOptions = ['All', 'CLM', 'EBE', 'HealthSciences', 'Humanities', 'Science'];

  document.getElementById('documentsView').innerHTML = `
    <div class="space-y-6 view-animate-in">
      <div class="photo-section-blue p-5 sm:p-7 space-y-4">
        <img src="${REAL_WITS_PHOTOS.eastCampus}" onerror="this.onerror=null;this.src='${REAL_WITS_PHOTOS.greatHallMain}';" alt="Student reviewing official rulebooks in campus library" class="photo-banner-img" />
        <div class="photo-banner-scrim" aria-hidden="true"></div>

        <div class="flex flex-wrap items-center justify-between gap-3 border-b border-white/15 pb-3.5">
          <h1 class="font-corporate-serif text-xl sm:text-2xl font-semibold text-white">Official Rules &amp; Free Templates</h1>
          <button type="button" onclick="switchMode('student')" class="btn-arrow-slide hero-btn-primary-gold px-4 py-2 text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 no-print">
            <span>Start My Appeal</span> <span class="arrow-glyph">&rarr;</span>
          </button>
        </div>

        <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-3 no-print">
          <div class="mobile-pill-scroll no-scrollbar flex items-center gap-1.5">
            ${facOptions.map(f => `
              <button type="button" onclick="setDocFacultyFilter('${f}')" class="shrink-0 px-3 py-1.5 text-xs font-semibold rounded border transition ${facFilter === f ? 'bg-white text-[#002855] border-white' : 'bg-white/10 text-white border-white/25 hover:bg-white/15'}">
                ${f === 'HealthSciences' ? 'Health Sciences' : f}
              </button>
            `).join('')}
          </div>
          <div class="flex items-center gap-2">
            <input id="inpDocSearch" type="text" value="${escapeHtml(state.docSearchQuery || '')}" oninput="updateDocSearch(this.value)" placeholder="Search PDFs..." class="corp-input px-3.5 py-1.5 text-xs sm:text-sm w-full sm:w-56 bg-[#faf8f4]" />
            ${(facFilter !== 'All' || searchQ) ? `<button type="button" onclick="resetDocumentFilters()" class="hero-btn-ghost text-white px-3 py-1.5 text-xs font-semibold shrink-0">Reset</button>` : ''}
          </div>
        </div>
      </div>

      ${groups.map(group => {
        const docsInGroup = ORGANISED_DOCUMENTS.filter(d => {
          if (d.category !== group.id) return false;
          if (facFilter !== 'All' && d.faculty !== 'All Faculties' && d.faculty !== facFilter) return false;
          if (searchQ) {
            const hay = `${d.title} ${d.summary} ${d.faculty}`.toLowerCase();
            if (!hay.includes(searchQ)) return false;
          }
          return true;
        });
        if (docsInGroup.length === 0) return '';
        return `
          <section id="doc-cat-${group.id}" data-reveal class="photo-bg-panel p-5 sm:p-6 space-y-3.5">
            <img src="${REAL_WITS_PHOTOS.greatHallMain}" alt="" aria-hidden="true" class="photo-bg-media" />
            <div class="photo-bg-wash" aria-hidden="true"></div>
            <div class="border-b border-slate-300/70 pb-2">
              <h2 class="font-corporate-serif text-lg sm:text-xl font-semibold wits-navy-text">${escapeHtml(group.title)}</h2>
            </div>

            <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
              ${docsInGroup.map((doc, dIdx) => {
                const a4Sheet = buildDocumentA4CoverHtml(doc);
                const targetHref = doc.url || doc.localPdf;
                return `
                  <article style="--cascade-delay: ${dIdx * 45}ms;" class="cascade-item a4-doc-card card-3d interactive-card p-4 flex flex-row gap-4 items-start">
                    <a href="${escapeHtml(targetHref)}" target="_blank" rel="noopener noreferrer" aria-label="Open ${escapeHtml(doc.title)}" class="shrink-0">
                      ${a4Sheet}
                    </a>

                    <div class="flex-1 min-w-0 flex flex-col justify-between self-stretch space-y-3">
                      <div class="space-y-1">
                        <h3 class="font-corporate-serif text-base font-semibold wits-navy-text leading-snug">${escapeHtml(doc.title)}</h3>
                        <p class="text-sm text-slate-700">${escapeHtml(doc.summary)}</p>
                      </div>

                      <div class="flex flex-wrap items-center gap-2">
                        ${doc.url ? `
                          <a href="${escapeHtml(doc.url)}" target="_blank" rel="noopener noreferrer" class="btn-arrow-slide btn-corp-primary px-3.5 py-1.5 text-xs font-semibold inline-flex items-center gap-1.5">
                            <span>Open PDF</span>
                            <span class="arrow-glyph">&nearr;</span>
                          </a>
                        ` : `
                          <a href="${escapeHtml(doc.localPdf)}" target="_blank" rel="noopener noreferrer" class="btn-arrow-slide btn-corp-primary px-3.5 py-1.5 text-xs font-semibold inline-flex items-center gap-1.5">
                            <span>Open PDF</span>
                            <span class="arrow-glyph">&nearr;</span>
                          </a>
                          <button type="button" onclick="downloadHelpDeskTemplate('${doc.templateKey}')" class="btn-corp-secondary px-3 py-1.5 text-xs font-semibold">
                            Download
                          </button>
                        `}
                      </div>
                    </div>
                  </article>
                `;
              }).join('')}
            </div>
          </section>
        `;
      }).join('')}
    </div>
  `;
  refreshIcons();
  initSiteInteractions();
}

function renderProcessView() {
  const stages = [
    {
      num: 1,
      title: 'Check Your Results Code (17–21 Dec)',
      points: [
        'MRNK, MAR, or MBR means exclusion is already waived, so do not appeal.',
        'Check if any 47–49% fail qualifies for a condoned pass (PMP) or finalist Special Supp.',
        'MRNM appeals online to WRC-1; MRNL (N+2) goes straight to a WRC-2 hearing.'
      ]
    },
    {
      num: 2,
      title: 'Gather Official Proof',
      points: [
        'Use the official Wits Health Form stamped by your doctor or CCDU (normal GP sick notes fail).',
        'Attach written 2027 Proof of Funding if you are on N+2 (MRNL).',
        'Include dated death certificates, police affidavits, or NSFAS letters.'
      ]
    },
    {
      num: 3,
      title: 'Merge Into One PDF & Upload Before Midnight (02–06 Jan)',
      points: [
        'Combine your appeal letter, transcript, Health Form, and proof into one single PDF.',
        'Upload on Wits Student Self-Service before 24:00 on your Faculty cutoff date.'
      ]
    },
    {
      num: 4,
      title: 'WRC-2 In-Person Hearing (13–22 Jan)',
      points: [
        'Only for M1E (refused first appeal) and MRNL (N+2) students.',
        'Check your Wits email daily, because hearing times are sent 24 hours ahead.',
        'You must attend in person (outside lawyers cannot enter; one fellow Wits student may sit with you).'
      ]
    },
    {
      num: 5,
      title: 'Register or Switch Degrees',
      points: [
        'If readmitted (M1C or M2C): Register right away and sign your Faculty conditions.',
        'If refused (M2E or MRNX): Apply to switch to another degree or Occasional Studies.'
      ]
    }
  ];

  const activeNum = state.selectedProcessStage || 1;
  const activeIdx = Math.max(0, stages.findIndex(s => s.num === activeNum));

  document.getElementById('processView').innerHTML = `
    <div class="photo-bg-panel p-5 sm:p-7 space-y-5 view-animate-in">
      <img src="${REAL_WITS_PHOTOS.jacarandas}" onerror="this.onerror=null;this.src='${REAL_WITS_PHOTOS.greatHallMain}';" alt="" aria-hidden="true" class="photo-bg-media" />
      <div class="photo-bg-wash" aria-hidden="true"></div>

      <div class="photo-banner-dark px-5 sm:px-6 py-5 sm:py-6 flex flex-wrap items-center justify-between gap-3">
        <img src="${REAL_WITS_PHOTOS.eastCampus}" onerror="this.onerror=null;this.src='${REAL_WITS_PHOTOS.greatHallMain}';" alt="Students preparing appeal documents together" class="photo-banner-img" />
        <div class="photo-banner-scrim" aria-hidden="true"></div>
        <h1 class="font-corporate-serif text-xl sm:text-2xl font-semibold text-white">Appeal Process</h1>
        <button type="button" onclick="switchMode('student')" class="btn-arrow-slide hero-btn-primary-gold px-4 py-2 text-xs sm:text-sm font-bold inline-flex items-center gap-1.5">
          <span>Start My Appeal</span> <span class="arrow-glyph">&rarr;</span>
        </button>
      </div>

      ${typeof buildStatutoryRoutingFlowchartSvgHtml === 'function' ? buildStatutoryRoutingFlowchartSvgHtml() : ''}

      <!-- Interactive Flowing Vertical Rail Stepper With Smooth Accordion Drawers -->
      <div id="processFlowWrap" class="flow-list-wrap pt-2" data-initial-idx="${activeIdx}">
        <div class="flow-list-rail" data-flow-rail aria-hidden="true">
          <div class="flow-list-rail-fill" data-flow-fill></div>
          <div class="flow-list-runner" data-flow-runner></div>
        </div>

        <ul class="flow-list">
          ${stages.map((st, idx) => {
            const open = st.num === activeNum;
            return `
              <li
                class="flow-list-item ${open ? 'is-current' : ''} ${idx <= activeIdx ? 'is-passed' : ''}"
                style="--flow-delay: ${idx * 90}ms;"
                onclick="toggleInteractiveProcessStep(${st.num}, ${idx})"
              >
                <span class="flow-list-dot" aria-hidden="true"></span>
                <div class="flow-list-body">
                  <div class="flex items-center justify-between gap-3">
                    <span class="font-corporate-serif text-base font-semibold wits-navy-text">${escapeHtml(st.title)}</span>
                    <span class="text-xs font-semibold text-slate-600 shrink-0">${open ? 'Open' : 'Details &darr;'}</span>
                  </div>
                  <div class="smooth-drawer ${open ? 'is-open' : ''}">
                    <div class="smooth-drawer-inner">
                      <ul class="list-disc pl-6 pt-2.5 pb-1 space-y-1.5 text-sm text-slate-700">
                        ${st.points.map(p => `<li>${escapeHtml(p)}</li>`).join('')}
                      </ul>
                    </div>
                  </div>
                </div>
              </li>
            `;
          }).join('')}
        </ul>
      </div>
    </div>
  `;
  refreshIcons();
  initSiteInteractions();
}

function toggleInteractiveProcessStep(stageNum, idx) {
  state.selectedProcessStage = stageNum;
  const wrap = document.getElementById('processFlowWrap');
  if (!wrap) {
    renderProcessView();
    return;
  }
  const items = Array.from(wrap.querySelectorAll('.flow-list-item'));
  items.forEach((li, i) => {
    const isCur = i === idx;
    const drawer = li.querySelector('.smooth-drawer');
    const toggleLabel = li.querySelector('.flow-list-body > div > span:last-child');
    if (drawer) drawer.classList.toggle('is-open', isCur);
    if (toggleLabel) toggleLabel.innerHTML = isCur ? 'Open' : 'Details &darr;';
  });
  syncGenericFlowList('processFlowWrap', idx);
  setTimeout(() => syncGenericFlowList('processFlowWrap', idx), 390);
}

function renderTrackAndBillingView() {
  const c = getActiveCase();
  const fac = FACULTIES[c.faculty] || FACULTIES.Science;
  const hd = c.helpDesk;
  const bill = calculateBilling(c);
  const isSettled = hd.paymentStatus === 'Paid' || hd.paymentStatus === 'Waiver Applied';

  document.getElementById('trackView').innerHTML = `
    <div class="corp-panel p-5 sm:p-6 space-y-5 bg-white view-animate-in">
      <div class="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
        <h1 class="font-corporate-serif text-lg sm:text-xl font-semibold wits-navy-text">${escapeHtml(c.name || 'Student')} &middot; ${escapeHtml(fac.name)}</h1>
        <span class="font-corporate-mono text-xs font-semibold px-2.5 py-1 rounded bg-[#002855] text-white">${escapeHtml(c.ticketRef)}</span>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div class="border border-slate-200 rounded-md p-4 space-y-3">
          <h2 class="font-corporate-serif text-base font-semibold wits-navy-text">Choose Plan</h2>
          <div class="space-y-2">
            ${Object.values(SERVICE_TIERS).map(t => `
              <label class="flex items-start gap-3 p-3 rounded border cursor-pointer transition ${hd.serviceTier === t.id ? 'border-2 border-[#002855] bg-slate-50/70' : 'border-slate-200 hover:border-slate-400'}">
                <input type="radio" name="serviceTierRadio" ${hd.serviceTier === t.id ? 'checked' : ''} onchange="changeServiceTier('${t.id}')" class="mt-1" />
                <div class="flex-1 text-sm">
                  <div class="flex items-center justify-between font-semibold wits-navy-text">
                    <span>${escapeHtml(t.name)}</span>
                    <span class="tabular-nums">R ${t.priceZar}</span>
                  </div>
                  <p class="text-xs text-slate-600 mt-0.5">${escapeHtml(t.desc)}</p>
                </div>
              </label>
            `).join('')}
          </div>

          <div class="flex items-center justify-between text-base font-bold wits-navy-text pt-1">
            <span>Total</span>
            <span class="tabular-nums">R ${bill.net}.00</span>
          </div>

          ${!isSettled ? `
            <button type="button" onclick="processStudentPayment()" class="btn-corp-primary w-full py-2.5 text-sm font-semibold">
              Pay R ${bill.net}.00
            </button>
          ` : `
            <button type="button" onclick="downloadInvoiceReceiptTxt()" class="btn-corp-primary w-full py-2.5 text-sm font-semibold">
              Download Receipt
            </button>
          `}
        </div>

        <div class="border border-slate-200 rounded-md p-4 flex flex-col justify-between space-y-3">
          <div class="space-y-2">
            <h2 class="font-corporate-serif text-base font-semibold wits-navy-text">Messages</h2>
            <div class="space-y-2 max-h-64 overflow-y-auto">
              ${(hd.messages || []).map(m => `
                <div class="p-3 rounded border border-slate-200 text-sm">
                  <div class="font-semibold wits-navy-text text-xs">${escapeHtml(m.sender)}</div>
                  <p class="text-slate-700 mt-0.5">${escapeHtml(m.text)}</p>
                </div>
              `).join('')}
            </div>
          </div>

          <div class="flex gap-2 pt-2 border-t border-slate-200">
            <input id="inpTrackMsg" type="text" value="${escapeHtml(state.newChatMessage)}" oninput="state.newChatMessage = this.value" placeholder="Type a message..." class="corp-input flex-1 px-3 py-2 text-sm" />
            <button type="button" onclick="sendStudentMessage()" class="btn-corp-primary px-4 py-2 text-sm font-semibold">Send</button>
          </div>
        </div>
      </div>
    </div>
  `;
  refreshIcons();
  initSiteInteractions();
}

// =========================================================================
// SITE-WIDE INTERACTIVE CHOREOGRAPHY ENGINE
// (Flowing Rail Lists, Gliding Row Spotlights, Scroll Reveals, 3D Cardstock)
// =========================================================================
let _checksFlowTimer = null;
let _heroGlideTimer = null;
let _revealObserver = null;
let _flowObservers = [];
let _checksFlowIndex = 0;
let _checksFlowPaused = false;
let _heroGlideIdx = 0;
let _heroGlidePaused = false;
let _flowResizeBound = false;

function syncGenericFlowList(wrapId, activeIdx) {
  const wrap = document.getElementById(wrapId);
  if (!wrap) return;
  const rail = wrap.querySelector('[data-flow-rail]') || document.getElementById('checksFlowRail');
  const fill = wrap.querySelector('[data-flow-fill]') || document.getElementById('checksFlowFill');
  const runner = wrap.querySelector('[data-flow-runner]') || document.getElementById('checksFlowRunner');
  if (!rail || !fill || !runner) return;

  const items = Array.from(wrap.querySelectorAll('.flow-list-item'));
  const dots = Array.from(wrap.querySelectorAll('.flow-list-dot'));
  if (dots.length < 2) return;

  const idx = Math.max(0, Math.min(items.length - 1, activeIdx));
  wrap._activeIdx = idx;
  if (wrapId === 'checksFlowWrap') _checksFlowIndex = idx;

  items.forEach((el, i) => {
    el.classList.toggle('is-current', i === idx);
    el.classList.toggle('is-passed', i <= idx);
  });

  const firstDot = dots[0];
  const lastDot = dots[dots.length - 1];
  const curDot = dots[idx];

  const startY = items[0].offsetTop + firstDot.offsetTop + firstDot.offsetHeight / 2;
  const endY = items[items.length - 1].offsetTop + lastDot.offsetTop + lastDot.offsetHeight / 2;
  const curY = items[idx].offsetTop + curDot.offsetTop + curDot.offsetHeight / 2;
  const centerX = items[0].offsetLeft + firstDot.offsetLeft + firstDot.offsetWidth / 2;

  const totalH = Math.max(0, endY - startY);
  const progressH = Math.max(0, Math.min(totalH, curY - startY));

  rail.style.left = `${(centerX - 1).toFixed(1)}px`;
  rail.style.top = `${startY.toFixed(1)}px`;
  rail.style.height = `${totalH.toFixed(1)}px`;
  fill.style.height = `${progressH.toFixed(1)}px`;
  runner.style.top = `${progressH.toFixed(1)}px`;
}

function focusChecksFlowItem(idx) {
  syncGenericFlowList('checksFlowWrap', idx);
}

function pauseChecksFlow(paused) {
  _checksFlowPaused = Boolean(paused);
}

function moveGlideHighlight(listEl, rowEl) {
  if (!listEl || !rowEl) return;
  const pill = listEl.querySelector('[data-glide-pill]');
  if (!pill) return;
  listEl.classList.add('has-active');
  listEl.querySelectorAll('[data-glide-row]').forEach(r => r.classList.toggle('is-gliding', r === rowEl));
  pill.style.top = `${rowEl.offsetTop}px`;
  pill.style.height = `${rowEl.offsetHeight}px`;
}

function initGlideLists() {
  if (_heroGlideTimer) {
    clearInterval(_heroGlideTimer);
    _heroGlideTimer = null;
  }

  document.querySelectorAll('[data-glide-list]').forEach(listEl => {
    if (listEl._glideBound) return;
    listEl._glideBound = true;
    const rows = Array.from(listEl.querySelectorAll('[data-glide-row]'));
    const isHero = listEl.getAttribute('data-auto-glide') === 'hero';

    rows.forEach((row, idx) => {
      row.addEventListener('mouseenter', () => {
        if (isHero) {
          _heroGlidePaused = true;
          _heroGlideIdx = idx;
        }
        moveGlideHighlight(listEl, row);
      });
      row.addEventListener('click', () => {
        moveGlideHighlight(listEl, row);
      });
    });

    listEl.addEventListener('mouseleave', () => {
      if (isHero) {
        _heroGlidePaused = false;
        return;
      }
      listEl.classList.remove('has-active');
      rows.forEach(r => r.classList.remove('is-gliding'));
    });

    if (isHero && rows.length > 0) {
      _heroGlideIdx = 0;
      _heroGlidePaused = false;
      requestAnimationFrame(() => moveGlideHighlight(listEl, rows[0]));
      const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (!reduced) {
        _heroGlideTimer = setInterval(() => {
          if (_heroGlidePaused) return;
          const liveHero = document.getElementById('heroCutoffsGlideList');
          if (!liveHero) {
            clearInterval(_heroGlideTimer);
            _heroGlideTimer = null;
            return;
          }
          const liveRows = liveHero.querySelectorAll('[data-glide-row]');
          if (!liveRows.length) return;
          _heroGlideIdx = (_heroGlideIdx + 1) % liveRows.length;
          moveGlideHighlight(liveHero, liveRows[_heroGlideIdx]);
        }, 2600);
      }
    }
  });
}

function initAllFlowLists() {
  if (_checksFlowTimer) {
    clearInterval(_checksFlowTimer);
    _checksFlowTimer = null;
  }
  _flowObservers.forEach(o => o.disconnect());
  _flowObservers = [];

  if (!_flowResizeBound) {
    window.addEventListener('resize', () => {
      document.querySelectorAll('.flow-list-wrap').forEach(w => {
        if (w.id) syncGenericFlowList(w.id, w._activeIdx || 0);
      });
    }, { passive: true });
    _flowResizeBound = true;
  }

  document.querySelectorAll('.flow-list-wrap').forEach(wrap => {
    const id = wrap.id;
    if (!id) return;
    const initIdx = Number(wrap.getAttribute('data-initial-idx') || 0);

    const revealWrap = () => {
      if (wrap.classList.contains('is-revealed')) return;
      wrap.classList.add('is-revealed');
      requestAnimationFrame(() => syncGenericFlowList(id, initIdx));
      setTimeout(() => {
        wrap.classList.add('is-ready');
        syncGenericFlowList(id, wrap._activeIdx ?? initIdx);
      }, 600);
    };

    if ('IntersectionObserver' in window) {
      const obs = new IntersectionObserver((entries) => {
        if (entries.some(e => e.isIntersecting)) {
          revealWrap();
          obs.disconnect();
        }
      }, { threshold: 0.14 });
      obs.observe(wrap);
      _flowObservers.push(obs);
    } else {
      revealWrap();
    }
  });

  // Auto-cycle primary Home "What We Check" list
  const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!reducedMotion && document.getElementById('checksFlowWrap')) {
    _checksFlowIndex = 0;
    _checksFlowPaused = false;
    _checksFlowTimer = setInterval(() => {
      if (_checksFlowPaused) return;
      const w = document.getElementById('checksFlowWrap');
      if (!w) {
        clearInterval(_checksFlowTimer);
        _checksFlowTimer = null;
        return;
      }
      const total = w.querySelectorAll('.flow-list-item').length || 4;
      syncGenericFlowList('checksFlowWrap', (_checksFlowIndex + 1) % total);
    }, 2800);
  }
}

function initScrollReveals() {
  if (_revealObserver) {
    _revealObserver.disconnect();
    _revealObserver = null;
  }
  const targets = Array.from(document.querySelectorAll('[data-reveal]:not(.is-visible)'));
  if (!targets.length) return;

  if (!('IntersectionObserver' in window)) {
    targets.forEach(el => el.classList.add('is-visible'));
    return;
  }

  _revealObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        if (_revealObserver) _revealObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.08, rootMargin: '0px 0px -24px 0px' });

  targets.forEach(el => _revealObserver.observe(el));
}

function initTactileTiltCards() {
  const canHover = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!canHover || reduced) return;

  document.querySelectorAll('[data-tilt-card]').forEach(card => {
    if (card._tiltBound) return;
    card._tiltBound = true;

    card.addEventListener('mousemove', (e) => {
      const rect = card.getBoundingClientRect();
      const xRatio = ((e.clientX - rect.left) / Math.max(1, rect.width)) - 0.5;
      const yRatio = ((e.clientY - rect.top) / Math.max(1, rect.height)) - 0.5;
      const rotY = (xRatio * 4.2).toFixed(2);
      const rotX = (-yRatio * 3.6).toFixed(2);
      card.style.transform = `perspective(900px) translateY(-3px) rotateX(${rotX}deg) rotateY(${rotY}deg)`;
    });

    card.addEventListener('mouseleave', () => {
      card.style.transform = '';
    });
  });
}

function initSiteInteractions() {
  initScrollReveals();
  initAllFlowLists();
  initGlideLists();
  initTactileTiltCards();
  initLiveDeadlineCountdowns();
  if (typeof bootGuideAnimations === 'function') {
    bootGuideAnimations();
  }
}
