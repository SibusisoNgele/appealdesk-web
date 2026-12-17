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

function buildCountdownBadgeHtml(isoStr, mode = 'short') {
  const m = getCutoffCountdownMeta(isoStr);
  const text = mode === 'full' ? m.fullLabel : m.shortLabel;
  return `
    <span class="countdown-badge ${m.badgeClass}" data-countdown-iso="${escapeHtml(isoStr)}" data-countdown-mode="${escapeHtml(mode)}">
      <span class="urgency-dot ${m.dotClass}" data-countdown-dot></span>
      <span data-countdown-text>${escapeHtml(text)}</span>
    </span>
  `;
}

function buildCountdownMeterHtml(isoStr) {
  const m = getCutoffCountdownMeta(isoStr);
  return `
    <div class="countdown-meter-track" aria-hidden="true">
      <div class="countdown-meter-fill ${m.meterClass}" data-countdown-meter-iso="${escapeHtml(isoStr)}" style="width: ${m.pctFill}%;"></div>
    </div>
  `;
}

let _liveCountdownTimer = null;

function refreshLiveCountdownNodes() {
  document.querySelectorAll('[data-countdown-iso]').forEach(el => {
    const iso = el.getAttribute('data-countdown-iso');
    const mode = el.getAttribute('data-countdown-mode') || 'short';
    if (!iso) return;
    const m = getCutoffCountdownMeta(iso);
    el.className = `countdown-badge ${m.badgeClass}`;
    const dot = el.querySelector('[data-countdown-dot]');
    if (dot) dot.className = `urgency-dot ${m.dotClass}`;
    const txt = el.querySelector('[data-countdown-text]');
    if (txt) txt.textContent = mode === 'full' ? m.fullLabel : m.shortLabel;
  });

  document.querySelectorAll('[data-countdown-meter-iso]').forEach(bar => {
    const iso = bar.getAttribute('data-countdown-meter-iso');
    if (!iso) return;
    const m = getCutoffCountdownMeta(iso);
    bar.className = `countdown-meter-fill ${m.meterClass}`;
    bar.style.width = `${m.pctFill}%`;
  });

  // Update sticky top bar next upcoming Wits cutoff pill
  const topPill = document.getElementById('topBarDeadlinePill');
  const topText = document.getElementById('topBarDeadlineText');
  if (topPill && topText && typeof VERIFIED_DEADLINES !== 'undefined') {
    const nowMs = Date.now();
    const nextItem = VERIFIED_DEADLINES.find(d => new Date(d.iso).getTime() > nowMs) || VERIFIED_DEADLINES[VERIFIED_DEADLINES.length - 1];
    if (nextItem) {
      const m = getCutoffCountdownMeta(nextItem.iso);
      const topDot = topPill.querySelector('.urgency-dot');
      if (topDot) topDot.className = `urgency-dot ${m.dotClass}`;
      const cleanLabel = nextItem.label.replace(' (24:00)', '');
      topText.textContent = `Next Cutoff: ${cleanLabel} · ${m.shortLabel}`;
    }
  }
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
      icon: 'trending-up',
      tone: 'canva-teal',
      desc: 'We check if your 47–49% mark qualifies for a condoned pass or a finalist special supp exam.'
    },
    {
      title: 'Wits Health Form',
      icon: 'stethoscope',
      tone: 'canva-coral',
      desc: 'Normal GP sick notes are rejected. We verify all 9 fields and your doctor or CCDU stamp.'
    },
    {
      title: 'Codes & 2027 Funding',
      icon: 'wallet',
      tone: 'canva-amber',
      desc: 'We cover lost DPs (FNQL), missed exams (FDEF), and N+2 Proof of Funding letters.'
    },
    {
      title: '3-Minute Hearing Prep',
      icon: 'mic',
      tone: 'canva-violet',
      desc: 'Practice your 3-minute speech and panel questions before your in-person WRC-2 hearing.'
    }
  ];

  const heroCutoffs = [
    { key: 'HealthSciences', label: 'Health Sciences', icon: 'heart-pulse', tone: 'canva-coral', date: '02 Jan 2027', iso: '2027-01-02T23:59:59+02:00', urgent: true },
    { key: 'EBE', label: 'Engineering (EBE)', icon: 'compass', tone: 'canva-sky', date: '03 Jan 2027', iso: '2027-01-03T23:59:59+02:00', urgent: false },
    { key: 'Humanities', label: 'Humanities & Education', icon: 'palette', tone: 'canva-violet', date: '04 Jan 2027', iso: '2027-01-04T23:59:59+02:00', urgent: false },
    { key: 'CLM', label: 'Commerce, Law & Mgmt', icon: 'scale', tone: 'canva-amber', date: '06 Jan 2027', iso: '2027-01-06T23:59:59+02:00', urgent: false },
    { key: 'Science', label: 'Science', icon: 'flask-conical', tone: 'canva-teal', date: '06 Jan 2027', iso: '2027-01-06T23:59:59+02:00', urgent: false },
  ];

  const allProgressionEntries = Object.entries(PROGRESSION_CODES).map(([code, meta]) => {
    let nodeStyle = 'background:#002855;color:#ffffff;';
    if (meta.waived) nodeStyle = 'background:#166534;color:#ffffff;';
    else if (!meta.appealable) nodeStyle = 'background:#991b1b;color:#ffffff;';
    return { code, meta, nodeStyle };
  });

  const progressionEntries = state.showAllCodes ? allProgressionEntries : allProgressionEntries.slice(0, 5);

  const heroMount = document.getElementById('homeHeroFullBleed');
  if (heroMount) {
    heroMount.innerHTML = `
      <section class="hero-immersive" aria-label="Wits Exclusion Appeal Help">
        <img
          src="${REAL_WITS_PHOTOS.greatHallMain}"
          onerror="this.onerror=null;this.src='${REAL_WITS_PHOTOS.greatHallFallback}';"
          alt="Students outside sandstone university columns"
          class="hero-bg-photo"
        />
        <div class="hero-bg-scrim"></div>

        <div class="relative z-10 max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-12 pt-8 sm:pt-12 pb-8 sm:pb-12">
          <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 lg:gap-12 items-center">
            <div class="lg:col-span-7 space-y-4">
              <h1 class="cascade-item font-corporate-serif text-[27px] sm:text-[40px] lg:text-[44px] font-semibold text-white leading-[1.15]" style="--cascade-delay: 0ms;">
                Excluded at Wits? Get Help With Your Appeal.
              </h1>

              <p class="cascade-item text-[15px] sm:text-[17px] text-slate-200 leading-relaxed max-w-xl" style="--cascade-delay: 80ms;">
                We check your marks, verify your documents, and compile your single appeal PDF before midnight.
              </p>

              <div class="cascade-item flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5 pt-1" style="--cascade-delay: 150ms;">
                <button type="button" onclick="switchMode('student')" class="btn-arrow-slide hero-btn-primary-gold w-full sm:w-auto justify-center px-5 py-3 text-sm font-bold tap-target inline-flex items-center gap-2">
                  <i data-lucide="rocket" class="w-4 h-4 text-[#008294]"></i>
                  <span>Start My Appeal</span>
                  <span class="arrow-glyph">&rarr;</span>
                </button>
                <div class="grid grid-cols-2 sm:flex items-center gap-2.5">
                  <button type="button" onclick="switchMode('track')" class="hero-btn-track justify-center px-4 sm:px-5 py-3 text-xs sm:text-sm font-semibold text-white tap-target inline-flex items-center gap-1.5">
                    <i data-lucide="credit-card" class="w-4 h-4 text-cyan-300"></i>
                    <span>Track &amp; Pay</span>
                  </button>
                  <button type="button" onclick="openDocumentsCategory('all')" class="hero-btn-ghost justify-center px-4 py-3 text-xs sm:text-sm font-semibold text-white tap-target inline-flex items-center gap-1.5">
                    <i data-lucide="folder-heart" class="w-4 h-4 text-amber-300"></i>
                    <span>Official PDFs</span>
                  </button>
                </div>
              </div>
            </div>

            <!-- Interactive Live-Gliding Cutoff Schedule Card -->
            <div class="lg:col-span-5 cascade-item" style="--cascade-delay: 190ms;">
              <div class="hero-glass-callout p-5 space-y-3">
                <div class="flex items-center justify-between border-b border-slate-200 pb-2.5">
                  <div class="flex items-center gap-2.5">
                    <span class="canva-icon canva-icon-sm canva-coral"><i data-lucide="alarm-clock"></i></span>
                    <h2 class="font-corporate-serif text-base sm:text-lg font-semibold wits-navy-text">Midnight Deadlines (24:00)</h2>
                  </div>
                  <button type="button" onclick="switchMode('deadlines')" class="btn-arrow-slide text-xs font-semibold wits-navy-text hover:underline">
                    <span>All Dates</span> <span class="arrow-glyph">&rarr;</span>
                  </button>
                </div>

                <div
                  id="heroCutoffsGlideList"
                  class="glide-list divide-y divide-slate-100 text-xs sm:text-[13px]"
                  data-glide-list
                  data-auto-glide="hero"
                >
                  <div class="glide-highlight-pill" data-glide-pill></div>
                  ${heroCutoffs.map(fc => `
                    <div
                      onclick="startIntakeForFaculty('${fc.key}')"
                      title="Start ${escapeHtml(fc.label)} appeal"
                      class="glide-row py-2.5 px-2.5 space-y-1.5 cursor-pointer"
                      data-glide-row
                    >
                      <div class="flex items-center justify-between gap-2">
                        <div class="flex items-center gap-2 min-w-0">
                          <span class="canva-icon canva-icon-xs ${fc.tone}"><i data-lucide="${fc.icon}"></i></span>
                          <span class="font-semibold text-slate-800 truncate">${escapeHtml(fc.label)}</span>
                        </div>
                        <div class="flex items-center gap-2 shrink-0">
                          ${buildCountdownBadgeHtml(fc.iso, 'short')}
                          <span class="font-corporate-mono font-bold ${fc.urgent ? 'text-[#991b1b]' : 'wits-navy-text'} tabular-nums">${fc.date}</span>
                        </div>
                      </div>
                      ${buildCountdownMeterHtml(fc.iso)}
                    </div>
                  `).join('')}
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Simple Interactive Key Figures Strip with Canva Badges -->
        <div class="hero-blue-stats-strip relative z-10">
          <div class="max-w-[1440px] mx-auto px-2 sm:px-8 lg:px-12 grid grid-cols-2 lg:grid-cols-4 divide-x divide-y lg:divide-y-0 divide-white/15 text-xs sm:text-sm">
            <button type="button" onclick="switchMode('deadlines')" class="text-left px-3.5 sm:px-5 py-3 hover:bg-white/5 transition flex items-center gap-2.5">
              <span class="canva-icon canva-icon-sm canva-dark-teal"><i data-lucide="sparkles"></i></span>
              <span><span class="text-slate-300">Results:</span> <strong class="text-white tabular-nums">17–21 Dec 2026</strong></span>
            </button>
            <button type="button" onclick="switchMode('deadlines')" class="text-left px-3.5 sm:px-5 py-3 hover:bg-white/5 transition flex items-center gap-2.5">
              <span class="canva-icon canva-icon-sm canva-dark-amber"><i data-lucide="alarm-clock"></i></span>
              <span><span class="text-slate-300">Deadlines:</span> <strong class="text-amber-200 tabular-nums">02–06 Jan 2027</strong></span>
            </button>
            <button type="button" onclick="openAboutSection('desks')" class="text-left px-3.5 sm:px-5 py-3 hover:bg-white/5 transition flex items-center gap-2.5">
              <span class="canva-icon canva-icon-sm canva-dark-violet"><i data-lucide="graduation-cap"></i></span>
              <span><span class="text-slate-300">Coverage:</span> <strong class="text-white">All 5 Faculties</strong></span>
            </button>
            <button type="button" onclick="switchMode('student')" class="text-left px-3.5 sm:px-5 py-3 hover:bg-white/5 transition flex items-center gap-2.5">
              <span class="canva-icon canva-icon-sm canva-dark-mint"><i data-lucide="coins"></i></span>
              <span><span class="text-slate-300">Fees:</span> <strong class="text-white tabular-nums">R 250 – R 650</strong></span>
            </button>
          </div>
        </div>
      </section>
    `;
  }

  document.getElementById('homeView').innerHTML = `
    <!-- WHAT WE CHECK (SMOOTH FLOWING ANIMATED LIST WITH CANVA ICONS & 3-PHOTO MOSAIC) -->
    <section data-reveal class="photo-bg-panel px-4 sm:px-8 py-6 sm:py-7" style="border-top: 3px solid #002855;">
      <img src="${REAL_WITS_PHOTOS.greatHallMain}" alt="" aria-hidden="true" class="photo-bg-media" />
      <div class="photo-bg-wash" aria-hidden="true"></div>

      <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center">
        <div class="lg:col-span-7 space-y-4">
          <div class="flex items-center gap-3">
            <span class="canva-icon canva-teal"><i data-lucide="clipboard-check"></i></span>
            <h2 class="font-corporate-serif text-xl sm:text-2xl font-semibold wits-navy-text">
              What We Check Before You Submit
            </h2>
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
                  <div class="flow-list-body flex items-start gap-3.5">
                    <span class="canva-icon ${item.tone} mt-0.5"><i data-lucide="${item.icon}"></i></span>
                    <div class="min-w-0">
                      <h3 class="font-corporate-serif text-base font-semibold wits-navy-text flow-list-title">${escapeHtml(item.title)}</h3>
                      <p class="text-sm text-slate-600 flow-list-desc">${escapeHtml(item.desc)}</p>
                    </div>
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
            <i data-lucide="rocket" class="w-4 h-4 text-cyan-200"></i>
            <span>Start My Appeal</span>
            <span class="arrow-glyph">&rarr;</span>
          </button>
        </div>
      </div>
    </section>

    <!-- INTERACTIVE APPEAL GUIDE -->
    ${buildHomeVisualGuidesSectionHtml()}

    <!-- INTERACTIVE FLOWING RESULTS CODES WITH LIBRARY BACKGROUND -->
    <section data-reveal class="photo-bg-panel px-4 sm:px-8 py-6 sm:py-7 space-y-4">
      <img src="${REAL_WITS_PHOTOS.grandLibrary}" onerror="this.onerror=null;this.src='${REAL_WITS_PHOTOS.eastCampus}';" alt="" aria-hidden="true" class="photo-bg-media" />
      <div class="photo-bg-wash" aria-hidden="true"></div>
      <div class="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
        <div class="flex items-center gap-3">
          <span class="canva-icon canva-sky"><i data-lucide="scan-search"></i></span>
          <h2 class="font-corporate-serif text-xl sm:text-2xl font-semibold wits-navy-text">Results Codes</h2>
        </div>
        <button type="button" onclick="toggleShowAllSimsCodes()" class="btn-corp-neutral px-3.5 py-1.5 text-xs sm:text-sm font-semibold tap-target">
          ${state.showAllCodes ? 'Show Top 5' : `Show All ${allProgressionEntries.length}`}
        </button>
      </div>

      <div class="glide-list divide-y divide-slate-100 bg-white/85 rounded-md border border-slate-200/75" data-glide-list>
        <div class="glide-highlight-pill" data-glide-pill></div>
        ${progressionEntries.map((entry, idx) => `
          <div
            onclick="startIntakeWithCode('${entry.code}')"
            style="--cascade-delay: ${idx * 45}ms;"
            class="cascade-item glide-row p-3.5 sm:px-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 cursor-pointer"
            data-glide-row
          >
            <div class="flex items-start gap-3 min-w-0">
              <span class="font-corporate-mono text-xs font-bold px-2.5 py-1 rounded shrink-0 mt-0.5 text-center min-w-[58px]" style="${entry.nodeStyle}">${escapeHtml(entry.code)}</span>
              <div class="text-sm min-w-0">
                <strong class="font-semibold wits-navy-text">${escapeHtml(entry.meta.title)}:</strong>
                <span class="text-slate-600"> ${escapeHtml(entry.meta.action)}</span>
              </div>
            </div>
            <button type="button" onclick="event.stopPropagation(); startIntakeWithCode('${entry.code}');" class="btn-arrow-slide ${entry.meta.appealable ? 'btn-corp-primary' : 'btn-corp-neutral'} px-3.5 py-1.5 text-xs font-semibold shrink-0 self-start sm:self-center">
              <span>${entry.meta.appealable ? 'Appeal' : 'Options'}</span> <span class="arrow-glyph">&rarr;</span>
            </button>
          </div>
        `).join('')}
      </div>
    </section>

    <!-- INTERACTIVE APPEAL DEADLINES -->
    <section data-reveal class="space-y-3">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div class="flex items-center gap-3">
          <span class="canva-icon canva-coral"><i data-lucide="calendar-clock"></i></span>
          <h2 class="font-corporate-serif text-xl sm:text-2xl font-semibold wits-navy-text">Appeal Deadlines</h2>
        </div>
        <div class="flex items-center gap-1.5">
          <button type="button" onclick="setHomeScheduleTab('normal')" class="editorial-tab-btn ${state.homeScheduleTab === 'normal' ? 'is-selected' : 'is-unselected'}">
            Normal Exams
          </button>
          <button type="button" onclick="setHomeScheduleTab('deferred')" class="editorial-tab-btn ${state.homeScheduleTab === 'deferred' ? 'is-selected' : 'is-unselected'}">
            Supp / Deferred
          </button>
        </div>
      </div>
      ${buildSingleWrcMatrixHtml(state.homeScheduleTab || 'normal', state.highlightedMatrixFaculty)}
    </section>

    <!-- FULL-WIDTH SCRIMMED LECTURE HALL PHOTO BANNER -->
    <section data-reveal class="photo-banner-dark px-5 sm:px-8 py-6 sm:py-7 flex flex-col md:flex-row md:items-center justify-between gap-5">
      <img
        src="${REAL_WITS_PHOTOS.lectureHall}"
        onerror="this.onerror=null;this.src='${REAL_WITS_PHOTOS.libraryLawns}';"
        alt="University students studying in lecture hall"
        class="photo-banner-img"
      />
      <div class="photo-banner-scrim" aria-hidden="true"></div>

      <div class="flex items-start sm:items-center gap-3.5 max-w-2xl">
        <span class="canva-icon canva-icon-lg canva-dark-teal"><i data-lucide="rocket"></i></span>
        <div class="space-y-1">
          <h2 class="font-corporate-serif text-lg sm:text-xl font-semibold text-white">Ready to build your single appeal PDF before midnight?</h2>
          <p class="text-xs sm:text-sm text-slate-200">Get matched to your Faculty specialist desk in minutes, with hardship fee waivers available.</p>
        </div>
      </div>

      <div class="flex flex-wrap items-center gap-2.5 shrink-0">
        <button type="button" onclick="switchMode('student')" class="btn-arrow-slide hero-btn-primary-gold px-5 py-2.5 text-xs sm:text-sm font-bold tap-target inline-flex items-center gap-2">
          <span>Start My Appeal</span>
          <span class="arrow-glyph">&rarr;</span>
        </button>
        <button type="button" onclick="openDocumentsCategory('all')" class="hero-btn-ghost px-4 py-2.5 text-xs sm:text-sm font-semibold text-white tap-target inline-flex items-center gap-1.5">
          <i data-lucide="folder-heart" class="w-4 h-4 text-amber-300"></i>
          <span>Official PDFs</span>
        </button>
      </div>
    </section>

    <!-- 5 INTERACTIVE TILT FACULTY DESKS WITH CAMPUS PHOTO HEADERS -->
    <section data-reveal class="space-y-4">
      <div class="flex items-center gap-3">
        <span class="canva-icon canva-teal"><i data-lucide="graduation-cap"></i></span>
        <h2 class="font-corporate-serif text-xl sm:text-2xl font-semibold wits-navy-text">Faculty Desks</h2>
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
                    ${buildCountdownBadgeHtml(theme.cutoffIso, 'short')}
                    <span class="px-2 py-0.5 rounded-full bg-white/95 text-[#002855] font-corporate-mono text-[10.5px] font-bold shadow-sm">
                      ${escapeHtml(theme.normalCutoff)}
                    </span>
                  </div>
                  <div class="absolute bottom-2.5 left-3.5 right-3.5 z-10 flex items-center gap-2.5">
                    <span class="canva-icon canva-icon-sm ${fac.canvaTone || 'canva-teal'}"><i data-lucide="${fac.icon || 'graduation-cap'}"></i></span>
                    <h3 class="font-corporate-serif text-base font-semibold text-white leading-snug drop-shadow-sm truncate">${escapeHtml(fac.name)}</h3>
                  </div>
                </div>
                <div class="p-4 pb-2">
                  <p class="text-sm text-slate-600">${escapeHtml(fac.expertFocus)}</p>
                </div>
              </div>

              <div class="px-4 pb-4 pt-3 mt-1 border-t border-slate-100 flex items-center justify-between gap-2">
                <a href="${escapeHtml(fac.handbookUrl)}" target="_blank" rel="noopener noreferrer" class="text-xs sm:text-sm font-semibold wits-navy-text hover:underline inline-flex items-center gap-1">
                  <i data-lucide="book-open" class="w-3.5 h-3.5 text-slate-500"></i>
                  <span>Rules PDF &nearr;</span>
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
    <div class="corp-panel p-4 sm:p-5 bg-white space-y-3 print-box view-animate-in">
      <div class="flex items-center justify-between gap-2">
        <h3 class="font-corporate-serif text-base sm:text-lg font-semibold wits-navy-text">${simpleTitle}</h3>
        <span class="text-xs font-semibold text-slate-500">Tap a Faculty column to highlight &middot; Closes 24:00</span>
      </div>

      <!-- Mobile Faculty Switcher With Staggered Row Cascade -->
      <div class="md:hidden space-y-2.5">
        <div class="mobile-pill-scroll no-scrollbar -mx-1 px-1">
          ${cols.map(col => `
            <button type="button" onclick="selectMobileMatrixFaculty('${col.key}')" class="shrink-0 px-3.5 py-1.5 rounded text-xs font-semibold border transition ${mobCol.key === col.key ? 'bg-[#002855] text-white border-[#002855]' : 'bg-slate-50 text-slate-700 border-slate-200'}">
              ${escapeHtml(col.short)}
            </button>
          `).join('')}
        </div>

        <div class="rounded border border-slate-200 overflow-hidden divide-y divide-slate-200 bg-white">
          <div class="px-3.5 py-2 bg-[#002855] text-white text-xs font-semibold flex items-center justify-between">
            <span>${escapeHtml(mobCol.label)}</span>
            <button type="button" onclick="startIntakeForFaculty('${mobCol.key}')" class="text-amber-200 underline text-[11px]">Appeal &rarr;</button>
          </div>
          ${mat.rows.map((r, rIdx) => `
            <div style="--cascade-delay: ${rIdx * 35}ms;" class="cascade-item px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs ${r.isDeadline ? 'bg-rose-50/90 border-l-4 border-l-rose-700' : ''}">
              <span class="${r.isDeadline ? 'text-rose-950 font-bold' : 'text-slate-600'}">${escapeHtml(r.milestone)}</span>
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
        { key: 'HealthSciences', name: 'Health Sciences', date: '02 Jan 2027 (24:00)', iso: '2027-01-02T23:59:59+02:00', icon: 'heart-pulse', tone: 'canva-coral' },
        { key: 'EBE', name: 'Engineering (EBE)', date: '26 Jan 2027 (24:00)', iso: '2027-01-26T23:59:59+02:00', icon: 'compass', tone: 'canva-sky' },
        { key: 'CLM', name: 'Commerce, Law & Mgmt', date: '27 Jan 2027 (24:00)', iso: '2027-01-27T23:59:59+02:00', icon: 'scale', tone: 'canva-amber' },
        { key: 'Humanities', name: 'Humanities & Edu', date: '28 Jan 2027 (24:00)', iso: '2027-01-28T23:59:59+02:00', icon: 'palette', tone: 'canva-violet' },
        { key: 'Science', name: 'Science', date: '29 Jan 2027 (24:00)', iso: '2027-01-29T23:59:59+02:00', icon: 'flask-conical', tone: 'canva-teal' },
      ]
    : [
        { key: 'HealthSciences', name: 'Health Sciences', date: '02 Jan 2027 (24:00)', iso: '2027-01-02T23:59:59+02:00', icon: 'heart-pulse', tone: 'canva-coral' },
        { key: 'EBE', name: 'Engineering (EBE)', date: '03 Jan 2027 (24:00)', iso: '2027-01-03T23:59:59+02:00', icon: 'compass', tone: 'canva-sky' },
        { key: 'Humanities', name: 'Humanities & Edu', date: '04 Jan 2027 (24:00)', iso: '2027-01-04T23:59:59+02:00', icon: 'palette', tone: 'canva-violet' },
        { key: 'CLM', name: 'Commerce, Law & Mgmt', date: '06 Jan 2027 (24:00)', iso: '2027-01-06T23:59:59+02:00', icon: 'scale', tone: 'canva-amber' },
        { key: 'Science', name: 'Science', date: '06 Jan 2027 (24:00)', iso: '2027-01-06T23:59:59+02:00', icon: 'flask-conical', tone: 'canva-teal' },
      ];

  document.getElementById('deadlinesView').innerHTML = `
    <div class="view-animate-in space-y-5">
      <div class="corp-panel overflow-hidden">
        <div class="photo-banner-dark rounded-none border-0 px-5 sm:px-7 py-6 sm:py-7 flex flex-wrap items-center justify-between gap-3">
          <img src="${REAL_WITS_PHOTOS.libraryLawns}" onerror="this.onerror=null;this.src='${REAL_WITS_PHOTOS.greatHallMain}';" alt="Sunlit university campus lawns and jacarandas" class="photo-banner-img" />
          <div class="photo-banner-scrim" aria-hidden="true"></div>
          <div class="flex items-center gap-3">
            <span class="canva-icon canva-dark-amber"><i data-lucide="alarm-clock"></i></span>
            <h1 class="font-corporate-serif text-xl sm:text-2xl font-semibold text-white">Appeal Deadlines &amp; Live Countdowns</h1>
          </div>
          <div class="flex items-center gap-2 no-print">
            <button type="button" onclick="window.print()" class="hero-btn-ghost px-3 py-1.5 text-xs sm:text-sm font-semibold text-white inline-flex items-center gap-1.5">
              <i data-lucide="printer" class="w-3.5 h-3.5"></i>
              <span>Print</span>
            </button>
            <button type="button" onclick="openDocumentsCategory('wrc_booklets')" class="btn-arrow-slide hero-btn-primary-gold px-3.5 py-1.5 text-xs sm:text-sm font-semibold">
              <span>Official Date PDFs</span> <span class="arrow-glyph">&rarr;</span>
            </button>
          </div>
        </div>

        <div class="p-4 sm:px-6 flex flex-col md:flex-row md:items-center justify-between gap-3 bg-white no-print">
          <div class="mobile-pill-scroll no-scrollbar flex items-center gap-1.5">
            ${facPills.map(fp => `
              <button type="button" onclick="setHighlightedMatrixFaculty('${fp.key}')" class="shrink-0 px-3 py-1.5 text-xs font-semibold rounded border transition ${hl === fp.key ? 'bg-[#002855] text-white border-[#002855]' : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'}">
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
              <button type="button" onclick="setDeadlinesCycleFilter('${tab.k}')" class="px-3 py-1.5 text-xs font-semibold rounded border transition ${state.deadlinesCycleFilter === tab.k ? 'bg-[#002855] text-white border-[#002855]' : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'}">
                ${escapeHtml(tab.l)}
              </button>
            `).join('')}
          </div>
        </div>
      </div>

      <!-- Visual 5-Faculty Live Countdown Indicator Cards -->
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 no-print">
        ${countdownCards.filter(fc => !hl || hl === fc.key).map((fc, idx) => `
          <div
            onclick="setHighlightedMatrixFaculty('${fc.key}')"
            style="--cascade-delay: ${idx * 45}ms;"
            class="cascade-item card-3d interactive-card p-3.5 cursor-pointer flex flex-col justify-between gap-2.5 ${hl === fc.key ? 'ring-2 ring-[#002855]' : ''}"
          >
            <div class="space-y-2">
              <div class="flex items-center justify-between gap-2">
                <span class="canva-icon canva-icon-xs ${fc.tone}"><i data-lucide="${fc.icon}"></i></span>
                ${buildCountdownBadgeHtml(fc.iso, 'full')}
              </div>
              <div>
                <div class="font-corporate-serif text-sm font-semibold wits-navy-text leading-snug">${escapeHtml(fc.name)}</div>
                <div class="font-corporate-mono text-xs font-bold text-slate-700 tabular-nums mt-0.5">${escapeHtml(fc.date)}</div>
              </div>
              ${buildCountdownMeterHtml(fc.iso)}
            </div>
            <button type="button" onclick="event.stopPropagation(); startIntakeForFaculty('${fc.key}');" class="text-xs font-semibold text-[#0d4785] hover:underline text-left">
              Start Appeal &rarr;
            </button>
          </div>
        `).join('')}
      </div>

      ${(state.deadlinesCycleFilter === 'both' || state.deadlinesCycleFilter === 'normal') ? buildSingleWrcMatrixHtml('normal', hl) : ''}
      ${(state.deadlinesCycleFilter === 'both' || state.deadlinesCycleFilter === 'deferred') ? buildSingleWrcMatrixHtml('deferred', hl) : ''}

      <div class="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
        <div class="card-3d interactive-card p-4 flex items-start gap-3">
          <span class="canva-icon canva-icon-sm canva-amber"><i data-lucide="timer"></i></span>
          <div>
            <strong class="font-semibold wits-navy-text">Deferred Exams:</strong>
            <span class="text-slate-600"> Apply on Self-Service within 3 days of a missed exam.</span>
          </div>
        </div>
        <div class="card-3d interactive-card p-4 flex items-start gap-3">
          <span class="canva-icon canva-icon-sm canva-violet"><i data-lucide="calendar-x-2"></i></span>
          <div>
            <strong class="font-semibold wits-navy-text">Dropping Modules:</strong>
            <span class="text-slate-600"> Last dates are 30 April (Sem 1) and 30 September (Sem 2).</span>
          </div>
        </div>
        <div class="card-3d interactive-card p-4 flex items-start gap-3">
          <span class="canva-icon canva-icon-sm canva-coral"><i data-lucide="alarm-clock"></i></span>
          <div>
            <strong class="font-semibold wits-navy-text">Midnight Cutoff:</strong>
            <span class="text-slate-600"> Portal closes at 24:00 sharp. Upload a day early.</span>
          </div>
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
    { id: 'overview', label: 'Who We Are', icon: 'users' },
    { id: 'desks', label: 'Faculty Desks', icon: 'graduation-cap' },
    { id: 'governance', label: 'Privacy & Rules', icon: 'shield-check' }
  ];

  document.getElementById('aboutView').innerHTML = `
    <div class="photo-bg-panel p-5 sm:p-7 space-y-5 view-animate-in">
      <img src="${REAL_WITS_PHOTOS.libraryLawns}" onerror="this.onerror=null;this.src='${REAL_WITS_PHOTOS.greatHallMain}';" alt="" aria-hidden="true" class="photo-bg-media" />
      <div class="photo-bg-wash" aria-hidden="true"></div>

      <div class="photo-banner-dark px-5 sm:px-6 py-5 sm:py-6 flex flex-wrap items-center justify-between gap-3">
        <img src="${REAL_WITS_PHOTOS.greatHallMain}" alt="University sandstone columns" class="photo-banner-img" />
        <div class="photo-banner-scrim" aria-hidden="true"></div>
        <div class="flex items-center gap-3">
          <span class="canva-icon canva-dark-violet"><i data-lucide="sparkles"></i></span>
          <h1 class="font-corporate-serif text-xl sm:text-2xl font-semibold text-white">About Us</h1>
        </div>
        <button type="button" onclick="switchMode('student')" class="btn-arrow-slide hero-btn-primary-gold px-4 py-2 text-xs sm:text-sm font-bold inline-flex items-center gap-1.5">
          <i data-lucide="rocket" class="w-3.5 h-3.5 text-[#008294]"></i>
          <span>Start My Appeal</span> <span class="arrow-glyph">&rarr;</span>
        </button>
      </div>

      <div class="mobile-pill-scroll no-scrollbar flex gap-1.5 border-b border-slate-200 pb-3">
        ${tabs.map(t => `
          <button type="button" onclick="openAboutSection('${t.id}')" class="editorial-tab-btn shrink-0 inline-flex items-center gap-1.5 ${sec === t.id ? 'is-selected' : 'is-unselected'}">
            <i data-lucide="${t.icon}" class="w-3.5 h-3.5"></i>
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
            <div data-tilt-card class="card-3d interactive-card cascade-item p-4 space-y-2" style="--cascade-delay: 40ms;">
              <div class="flex items-center gap-2.5">
                <span class="canva-icon canva-icon-sm canva-teal"><i data-lucide="wand-sparkles"></i></span>
                <h2 class="font-corporate-serif text-base font-semibold wits-navy-text">Prevent Simple Mistakes</h2>
              </div>
              <p class="text-slate-600">Most appeals fail over a standard GP sick note or missing N+2 funding proof. We fix those gaps before you upload.</p>
            </div>
            <div data-tilt-card class="card-3d interactive-card cascade-item p-4 space-y-2" style="--cascade-delay: 110ms;">
              <div class="flex items-center gap-2.5">
                <span class="canva-icon canva-icon-sm canva-violet"><i data-lucide="graduation-cap"></i></span>
                <h2 class="font-corporate-serif text-base font-semibold wits-navy-text">Matched by Faculty</h2>
              </div>
              <p class="text-slate-600">Your case is checked against your Faculty's 2026 rules book and compiled into one clean PDF.</p>
            </div>
            <div data-tilt-card class="card-3d interactive-card cascade-item p-4 space-y-2" style="--cascade-delay: 180ms;">
              <div class="flex items-center gap-2.5">
                <span class="canva-icon canva-icon-sm canva-amber"><i data-lucide="zap"></i></span>
                <h2 class="font-corporate-serif text-base font-semibold wits-navy-text">8–12 Hour Turnaround</h2>
              </div>
              <p class="text-slate-600">Built around strict January midnight deadlines, with hardship fee waivers available.</p>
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
                      ${buildCountdownBadgeHtml(theme.cutoffIso, 'short')}
                      <span class="px-2 py-0.5 rounded-full bg-white/95 text-[#002855] font-corporate-mono text-[10.5px] font-bold shadow-sm">
                        ${escapeHtml(theme.normalCutoff)}
                      </span>
                    </div>
                    <div class="absolute bottom-2.5 left-3.5 right-3.5 z-10 flex items-center gap-2.5">
                      <span class="canva-icon canva-icon-sm ${fac.canvaTone || 'canva-teal'}"><i data-lucide="${fac.icon || 'graduation-cap'}"></i></span>
                      <h2 class="font-corporate-serif text-base font-semibold text-white leading-snug drop-shadow-sm truncate">${escapeHtml(fac.name)}</h2>
                    </div>
                  </div>
                  <div class="p-4 pb-2">
                    <p class="text-sm text-slate-600">${escapeHtml(fac.expertFocus)}</p>
                  </div>
                </div>
                <div class="px-4 pb-4 pt-3 mt-1 border-t border-slate-100 flex items-center justify-between">
                  <a href="${escapeHtml(fac.handbookUrl)}" target="_blank" rel="noopener noreferrer" class="text-xs sm:text-sm font-semibold wits-navy-text hover:underline inline-flex items-center gap-1">
                    <i data-lucide="book-open" class="w-3.5 h-3.5 text-slate-500"></i>
                    <span>Rules PDF &nearr;</span>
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
          <div data-tilt-card class="card-3d interactive-card cascade-item p-4 space-y-2" style="--cascade-delay: 40ms;">
            <div class="flex items-center gap-2.5">
              <span class="canva-icon canva-icon-sm canva-sky"><i data-lucide="users"></i></span>
              <h2 class="font-corporate-serif text-base font-semibold wits-navy-text">Independent Service</h2>
            </div>
            <p class="text-slate-600">We prepare your documents outside Wits hearings. Only a fellow registered Wits student may sit with you inside a WRC-2 hearing.</p>
          </div>
          <div data-tilt-card class="card-3d interactive-card cascade-item p-4 space-y-2" style="--cascade-delay: 110ms;">
            <div class="flex items-center gap-2.5">
              <span class="canva-icon canva-icon-sm canva-mint"><i data-lucide="heart-handshake"></i></span>
              <h2 class="font-corporate-serif text-base font-semibold wits-navy-text">Medical Privacy</h2>
            </div>
            <p class="text-slate-600">You never have to share your exact diagnosis, only the stamped Wits Health Form showing how your studies were affected.</p>
          </div>
          <div data-tilt-card class="card-3d interactive-card cascade-item p-4 space-y-2" style="--cascade-delay: 180ms;">
            <div class="flex items-center gap-2.5">
              <span class="canva-icon canva-icon-sm canva-coral"><i data-lucide="phone-call"></i></span>
              <h2 class="font-corporate-serif text-base font-semibold wits-navy-text">Free 24h Crisis Help</h2>
            </div>
            <p class="text-slate-600">Call the free Wits Crisis Line (<strong class="tabular-nums">0800 111 331</strong>) or CCDU (<strong class="tabular-nums">011 717 9140</strong>).</p>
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
    { id: 'wrc_booklets', title: 'WRC Rules & Deadlines', icon: 'calendar-range', tone: 'canva-violet' },
    { id: 'faculty_rules', title: 'Faculty Rules Books', icon: 'library', tone: 'canva-sky' },
    { id: 'forms_senate', title: 'Health Form & General Rules', icon: 'stethoscope', tone: 'canva-coral' },
    { id: 'templates', title: 'Free Templates', icon: 'file-pen-line', tone: 'canva-mint' }
  ];

  const facFilter = state.docFacultyFilter || 'All';
  const searchQ = (state.docSearchQuery || '').trim().toLowerCase();
  const facOptions = ['All', 'CLM', 'EBE', 'HealthSciences', 'Humanities', 'Science'];

  document.getElementById('documentsView').innerHTML = `
    <div class="space-y-6 view-animate-in">
      <div class="corp-panel overflow-hidden">
        <div class="photo-banner-dark rounded-none border-0 px-5 sm:px-7 py-6 sm:py-7 flex flex-wrap items-center justify-between gap-3">
          <img src="${REAL_WITS_PHOTOS.grandLibrary}" onerror="this.onerror=null;this.src='${REAL_WITS_PHOTOS.eastCampus}';" alt="University reading room library shelves" class="photo-banner-img" />
          <div class="photo-banner-scrim" aria-hidden="true"></div>
          <div class="flex items-center gap-3">
            <span class="canva-icon canva-dark-amber"><i data-lucide="folder-heart"></i></span>
            <h1 class="font-corporate-serif text-xl sm:text-2xl font-semibold text-white">Official Rules &amp; Free Templates</h1>
          </div>
          <button type="button" onclick="switchMode('student')" class="btn-arrow-slide hero-btn-primary-gold px-4 py-2 text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 no-print">
            <span>Start My Appeal</span> <span class="arrow-glyph">&rarr;</span>
          </button>
        </div>

        <div class="p-4 sm:px-6 flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-white no-print">
          <div class="mobile-pill-scroll no-scrollbar flex items-center gap-1.5">
            ${facOptions.map(f => `
              <button type="button" onclick="setDocFacultyFilter('${f}')" class="shrink-0 px-3 py-1.5 text-xs font-semibold rounded border transition ${facFilter === f ? 'bg-[#002855] text-white border-[#002855]' : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'}">
                ${f === 'HealthSciences' ? 'Health Sciences' : f}
              </button>
            `).join('')}
          </div>
          <div class="flex items-center gap-2">
            <input id="inpDocSearch" type="text" value="${escapeHtml(state.docSearchQuery || '')}" oninput="updateDocSearch(this.value)" placeholder="Search PDFs..." class="corp-input px-3.5 py-1.5 text-xs sm:text-sm w-full sm:w-56" />
            ${(facFilter !== 'All' || searchQ) ? `<button type="button" onclick="resetDocumentFilters()" class="btn-corp-neutral px-3 py-1.5 text-xs font-semibold shrink-0">Reset</button>` : ''}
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
          <section id="doc-cat-${group.id}" data-reveal class="space-y-3">
            <div class="flex items-center gap-2.5 border-b border-slate-200 pb-2">
              <span class="canva-icon canva-icon-sm ${group.tone}"><i data-lucide="${group.icon}"></i></span>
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
                        <p class="text-sm text-slate-600">${escapeHtml(doc.summary)}</p>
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
      icon: 'scan-search',
      tone: 'canva-sky',
      title: 'Check Your Results Code (17–21 Dec)',
      points: [
        'MRNK, MAR, or MBR means exclusion is already waived, so do not appeal.',
        'Check if any 47–49% fail qualifies for a condoned pass (PMP) or finalist Special Supp.',
        'MRNM appeals online to WRC-1; MRNL (N+2) goes straight to a WRC-2 hearing.'
      ]
    },
    {
      num: 2,
      icon: 'stethoscope',
      tone: 'canva-coral',
      title: 'Gather Official Proof',
      points: [
        'Use the official Wits Health Form stamped by your doctor or CCDU (normal GP sick notes fail).',
        'Attach written 2027 Proof of Funding if you are on N+2 (MRNL).',
        'Include dated death certificates, police affidavits, or NSFAS letters.'
      ]
    },
    {
      num: 3,
      icon: 'layers',
      tone: 'canva-teal',
      title: 'Merge Into One PDF & Upload Before Midnight (02–06 Jan)',
      points: [
        'Combine your appeal letter, transcript, Health Form, and proof into one single PDF.',
        'Upload on Wits Student Self-Service before 24:00 on your Faculty cutoff date.'
      ]
    },
    {
      num: 4,
      icon: 'mic',
      tone: 'canva-violet',
      title: 'WRC-2 In-Person Hearing (13–22 Jan)',
      points: [
        'Only for M1E (refused first appeal) and MRNL (N+2) students.',
        'Check your Wits email daily, because hearing times are sent 24 hours ahead.',
        'You must attend in person (outside lawyers cannot enter; one fellow Wits student may sit with you).'
      ]
    },
    {
      num: 5,
      icon: 'award',
      tone: 'canva-mint',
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
      <img src="${REAL_WITS_PHOTOS.libraryLawns}" onerror="this.onerror=null;this.src='${REAL_WITS_PHOTOS.greatHallMain}';" alt="" aria-hidden="true" class="photo-bg-media" />
      <div class="photo-bg-wash" aria-hidden="true"></div>

      <div class="photo-banner-dark px-5 sm:px-6 py-5 sm:py-6 flex flex-wrap items-center justify-between gap-3">
        <img src="${REAL_WITS_PHOTOS.jacarandas}" onerror="this.onerror=null;this.src='${REAL_WITS_PHOTOS.eastCampus}';" alt="Students preparing appeal documents together" class="photo-banner-img" />
        <div class="photo-banner-scrim" aria-hidden="true"></div>
        <div class="flex items-center gap-3">
          <span class="canva-icon canva-dark-teal"><i data-lucide="git-branch"></i></span>
          <h1 class="font-corporate-serif text-xl sm:text-2xl font-semibold text-white">Appeal Process</h1>
        </div>
        <button type="button" onclick="switchMode('student')" class="btn-arrow-slide hero-btn-primary-gold px-4 py-2 text-xs sm:text-sm font-bold inline-flex items-center gap-1.5">
          <i data-lucide="rocket" class="w-3.5 h-3.5 text-[#008294]"></i>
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
                    <div class="flex items-center gap-3 min-w-0">
                      <span class="canva-icon canva-icon-sm ${st.tone}"><i data-lucide="${st.icon}"></i></span>
                      <span class="font-corporate-serif text-base font-semibold wits-navy-text">${escapeHtml(st.title)}</span>
                    </div>
                    <span class="text-xs font-semibold text-slate-500 shrink-0">${open ? 'Open' : 'Details &darr;'}</span>
                  </div>
                  <div class="smooth-drawer ${open ? 'is-open' : ''}">
                    <div class="smooth-drawer-inner">
                      <ul class="list-disc pl-14 pt-2.5 pb-1 space-y-1.5 text-sm text-slate-700">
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
