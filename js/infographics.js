// =========================================================================
// INTERACTIVE APPEAL GUIDE & ANIMATED LIVE SCHEMATICS (CLEAN, SIMPLE TEXT)
// =========================================================================

const _guideUi = {
  activeGateIdx: 0,
  gatePaused: false,
  selectedNPlus2Year: 5,
  activePdfIdx: 0,
  pdfPaused: false,
  checkedPdfItems: {},
  checkedWitsRules: {},
  activeRouteCode: 'MRNM',
  routePaused: false,
  journeyIdx: 0,
  journeyPaused: false,
  timerId: null,
  tickCount: 0,
};

const _PDF_CONVEYOR_ITEMS = [
  { short: 'WRC-1 Form', title: 'Online WRC-1 Form', icon: 'clipboard-check', tone: 'canva-sky', summary: 'Tick and submit the appeal declaration on Wits Student Self-Service.' },
  { short: 'Appeal Letter', title: 'Appeal Letter', icon: 'pen-tool', tone: 'canva-violet', summary: 'Explain what went wrong in 2026 and your plan to pass in 2027.' },
  { short: 'Health Form', title: 'Wits Health Form', icon: 'stethoscope', tone: 'canva-coral', summary: 'Stamped by your doctor or CCDU for any health issue (normal GP notes fail).' },
  { short: 'Proof Docs', title: 'Proof Documents', icon: 'shield-check', tone: 'canva-mint', summary: 'Dated hospital records, death certificate, police affidavit, or NSFAS letter.' },
  { short: 'Transcript', title: '2026 Transcript', icon: 'file-spreadsheet', tone: 'canva-amber', summary: 'Unofficial transcript PDF downloaded from Self-Service showing your codes.' },
  { short: '2027 Plan', title: '2027 Study & Funding Plan', icon: 'rocket', tone: 'canva-teal', summary: 'Modules to repeat, tutoring, and written 2027 funding proof (if on N+2).' }
];

const _NPLUS2_NOTES = {
  1: 'Year 1: Standard first year. Normal Faculty progression rules apply.',
  2: 'Year 2: Standard progression year. Seek ADU or CCDU support early if struggling.',
  3: 'Year 3 (Minimum Duration N): Standard completion year for a 3-year degree.',
  4: 'Year 4 (N+1): Excluded students submit a written online WRC-1 appeal (MRNM).',
  5: 'Year 5 (N+2 Limit, MRNL): Direct in-person WRC-2 hearing plus written 2027 Proof of Funding required.'
};

function buildCommitteeGatesAndNPlus2InfographicHtml() {
  const gIdx = _guideUi.activeGateIdx;
  const yr = _guideUi.selectedNPlus2Year || 5;
  const gates = [
    { title: 'What Happened', sub: '2026 dates & missed exams', icon: 'calendar-clock', tone: 'canva-sky' },
    { title: 'Real Proof', sub: 'Stamped Health Form or affidavit', icon: 'file-badge', tone: 'canva-mint' },
    { title: '2027 Plan', sub: 'Repeat load, support & funding', icon: 'rocket', tone: 'canva-amber' }
  ];

  return `
    <div class="grid grid-cols-1 xl:grid-cols-12 gap-4">
      <!-- Left: Interactive 3-Gate Flow -->
      <div
        class="xl:col-span-7 infographic-canvas p-4 sm:p-5 space-y-3"
        onmouseenter="_guideUi.gatePaused = true"
        onmouseleave="_guideUi.gatePaused = false"
      >
        <div class="flex items-center gap-2.5">
          <span class="canva-icon canva-icon-sm canva-violet"><i data-lucide="sparkles"></i></span>
          <h4 class="font-corporate-serif text-base font-semibold wits-navy-text">Every Appeal Must Show Three Things</h4>
        </div>

        <div id="gatesInteractiveGrid" class="grid grid-cols-1 md:grid-cols-3 gap-2.5 relative">
          ${gates.map((g, i) => `
            <div
              data-gate-card="${i}"
              onmouseenter="setGuideGateActive(${i})"
              onclick="setGuideGateActive(${i})"
              class="relative p-3.5 rounded bg-white border cursor-pointer transition-all duration-300 ${gIdx === i ? 'border-[#002855] border-t-[3px] border-t-[#002855] shadow-sm -translate-y-0.5' : 'border-slate-200 border-t-[3px] border-t-slate-300 opacity-85 hover:opacity-100'}"
            >
              <div class="flex items-center justify-between gap-2">
                <div class="flex items-center gap-2 min-w-0">
                  <span class="canva-icon canva-icon-xs ${g.tone}"><i data-lucide="${g.icon}"></i></span>
                  <strong class="font-corporate-serif text-sm sm:text-[15px] wits-navy-text truncate">${escapeHtml(g.title)}</strong>
                </div>
                <span data-gate-dot="${i}" class="w-2 h-2 rounded-full shrink-0 transition-all duration-300 ${gIdx === i ? 'bg-[#002855] scale-125' : 'bg-slate-300'}"></span>
              </div>
              <div class="text-xs text-slate-600 mt-1.5">${escapeHtml(g.sub)}</div>
            </div>
          `).join('')}
        </div>
      </div>

      <!-- Right: Interactive Max Years (N+2) Selector -->
      <div class="xl:col-span-5 infographic-canvas p-4 sm:p-5 flex flex-col justify-between space-y-3">
        <div class="flex items-center justify-between gap-2">
          <div class="flex items-center gap-2.5">
            <span class="canva-icon canva-icon-sm canva-amber"><i data-lucide="hourglass"></i></span>
            <h4 class="font-corporate-serif text-base font-semibold wits-navy-text">Max Years Allowed (3-Year Degree)</h4>
          </div>
          <span class="text-[11px] text-slate-500">Tap a year</span>
        </div>

        <div class="space-y-2.5">
          <div id="nPlus2YearBar" class="grid grid-cols-5 divide-x divide-slate-200 border border-slate-300 rounded overflow-hidden text-center text-xs bg-white">
            ${[
              { y: 1, label: 'Yr 1' },
              { y: 2, label: 'Yr 2' },
              { y: 3, label: 'Yr 3 (N)' },
              { y: 4, label: 'Yr 4' },
              { y: 5, label: 'Yr 5 (N+2)' }
            ].map(cell => {
              const isSel = yr === cell.y;
              const isFilled = cell.y < yr;
              return `
                <button
                  type="button"
                  data-nplus-btn="${cell.y}"
                  onmouseenter="selectGuideNPlus2Year(${cell.y})"
                  onclick="selectGuideNPlus2Year(${cell.y})"
                  class="py-2.5 px-1 font-semibold transition-all duration-200 cursor-pointer ${isSel ? 'bg-[#002855] text-white font-bold' : isFilled ? 'bg-slate-100 wits-navy-text' : 'bg-white text-slate-600 hover:bg-slate-50'}"
                >
                  ${cell.label}
                </button>
              `;
            }).join('')}
          </div>
          <p id="nPlus2DynamicNote" class="text-xs text-slate-700 min-h-[32px] transition-opacity duration-200">
            ${escapeHtml(_NPLUS2_NOTES[yr])}
          </p>
        </div>
      </div>
    </div>
  `;
}

function setGuideGateActive(idx) {
  _guideUi.activeGateIdx = idx;
  const cards = document.querySelectorAll('[data-gate-card]');
  cards.forEach((el, i) => {
    const active = i === idx;
    el.className = `relative p-3.5 rounded bg-white border cursor-pointer transition-all duration-300 ${active ? 'border-[#002855] border-t-[3px] border-t-[#002855] shadow-sm -translate-y-0.5' : 'border-slate-200 border-t-[3px] border-t-slate-300 opacity-85 hover:opacity-100'}`;
    const dot = el.querySelector('[data-gate-dot]');
    if (dot) {
      dot.className = `w-2 h-2 rounded-full transition-all duration-300 ${active ? 'bg-[#002855] scale-125' : 'bg-slate-300'}`;
    }
  });
}

function selectGuideNPlus2Year(yr) {
  _guideUi.selectedNPlus2Year = yr;
  const btns = document.querySelectorAll('[data-nplus-btn]');
  btns.forEach(btn => {
    const y = Number(btn.getAttribute('data-nplus-btn'));
    const isSel = y === yr;
    const isFilled = y < yr;
    btn.className = `py-2.5 px-1 font-semibold transition-all duration-200 cursor-pointer ${isSel ? 'bg-[#002855] text-white font-bold' : isFilled ? 'bg-slate-100 wits-navy-text' : 'bg-white text-slate-600 hover:bg-slate-50'}`;
  });
  const note = document.getElementById('nPlus2DynamicNote');
  if (note && _NPLUS2_NOTES[yr]) {
    note.textContent = _NPLUS2_NOTES[yr];
  }
}

function buildIntegratedGroundsHtml() {
  const validItems = [
    { title: 'Illness or Hospital Stay', req: 'Stamped Wits Health Form.' },
    { title: 'Mental Health Crisis', req: 'CCDU record or stamped Wits Health Form.' },
    { title: 'Death in the Family', req: 'Death certificate + relationship affidavit.' },
    { title: 'Lost Funding or Housing', req: 'NSFAS letter, eviction notice, or affidavit.' },
    { title: 'Wits Admin Error', req: 'Written Faculty email confirmation.' }
  ];

  const invalidItems = [
    { title: 'No Proof Attached', desc: 'Explaining problems without dated documents.' },
    { title: 'Normal GP Sick Notes', desc: 'Doctor notes without the official Wits Health Form.' },
    { title: 'Difficult Modules', desc: 'Poor time management without an emergency.' },
    { title: 'No Help Sought in 2026', desc: 'Never visiting ADU, tutors, or CCDU.' },
    { title: 'Promises Only', desc: 'Saying "I will work harder" without a 2027 plan.' }
  ];

  return `
    <div class="space-y-4">
      <h3 class="font-corporate-serif text-lg sm:text-xl font-semibold wits-navy-text">Reasons Wits Accepts vs. Rejects</h3>

      ${buildCommitteeGatesAndNPlus2InfographicHtml()}

      <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div class="rounded-md bg-white border border-slate-200 border-t-[3px] border-t-[#166534] overflow-hidden">
          <div class="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center gap-2.5">
            <span class="canva-icon canva-icon-sm canva-mint"><i data-lucide="badge-check"></i></span>
            <h4 class="font-corporate-serif text-base font-semibold wits-navy-text">Accepted (With Proof)</h4>
          </div>
          <ul class="glide-list divide-y divide-slate-100 text-sm" data-glide-list>
            <div class="glide-highlight-pill" style="border-left-color:#166534;" data-glide-pill></div>
            ${validItems.map(item => `
              <li class="glide-row px-4 py-2.5 cursor-default flex items-start gap-2.5" data-glide-row>
                <i data-lucide="check-circle-2" class="w-4 h-4 text-emerald-600 shrink-0 mt-0.5"></i>
                <div>
                  <strong class="font-semibold wits-navy-text">${escapeHtml(item.title)}:</strong>
                  <span class="text-slate-600"> ${escapeHtml(item.req)}</span>
                </div>
              </li>
            `).join('')}
          </ul>
        </div>

        <div class="rounded-md bg-white border border-slate-200 border-t-[3px] border-t-[#991b1b] overflow-hidden">
          <div class="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center gap-2.5">
            <span class="canva-icon canva-icon-sm canva-coral"><i data-lucide="octagon-x"></i></span>
            <h4 class="font-corporate-serif text-base font-semibold text-[#7f1d1d]">Usually Rejected</h4>
          </div>
          <ul class="glide-list divide-y divide-slate-100 text-sm" data-glide-list>
            <div class="glide-highlight-pill" style="border-left-color:#991b1b;" data-glide-pill></div>
            ${invalidItems.map(item => `
              <li class="glide-row px-4 py-2.5 cursor-default flex items-start gap-2.5" data-glide-row>
                <i data-lucide="x-circle" class="w-4 h-4 text-rose-600 shrink-0 mt-0.5"></i>
                <div>
                  <strong class="font-semibold text-slate-800">${escapeHtml(item.title)}:</strong>
                  <span class="text-slate-600"> ${escapeHtml(item.desc)}</span>
                </div>
              </li>
            `).join('')}
          </ul>
        </div>
      </div>
    </div>
  `;
}

const _PUBLIC_WITS_CHECKLIST_RULES = [
  {
    key: 'sims',
    tag: 'WRC Sec 2',
    title: 'Appealable SIMS Code & 47-49% Check',
    desc: 'Transcript shows MRNM, MRNL, or M1E (not waived MRNK/MAR/MBR) and any 47-49% mark is checked for condonation.',
  },
  {
    key: 'health',
    tag: '9 Fields + Stamp',
    title: 'Official 2026-2027 Wits Health Form',
    desc: 'Normal GP sick notes fail. Independent doctor or CCDU filled Q1-Q7 & Q9 stability and stamped Page 2 (diagnosis optional).',
  },
  {
    key: 'funding',
    tag: 'Sec 4.10.3(m)',
    title: 'Written 2027 Funding Proof (N+2 / MRNL)',
    desc: 'Compulsory for N+2 students: attach 2027 NSFAS, bursary, loan, or signed sponsor financial undertaking.',
  },
  {
    key: 'proof',
    tag: 'WRC Sec 3.4',
    title: 'Independent Dated Proof for Every Claim',
    desc: 'Every date and subject code (FNQL, FABS, FDEF, FSUB) matches an attached certificate, SAPS number, or affidavit.',
  },
  {
    key: 'plan2027',
    tag: 'WRC Sec 3.5',
    title: 'Concrete 2027 Repeat & Support Plan',
    desc: 'Exact 2027 repeat modules, manageable credit load, and ADU tutoring or CCDU support specified.',
  },
  {
    key: 'onepdf',
    tag: '< 5 MB · 24:00',
    title: 'One Merged PDF Uploaded Before Midnight',
    desc: 'All scans upright and merged into one single PDF under 5 MB on Student Self-Service before 24:00.',
  },
];

function togglePublicWitsRule(key) {
  _guideUi.checkedWitsRules[key] = !_guideUi.checkedWitsRules[key];
  const isChk = Boolean(_guideUi.checkedWitsRules[key]);
  const card = document.querySelector(`[data-public-wits-rule="${key}"]`);
  const box = document.querySelector(`[data-public-wits-box="${key}"]`);
  if (card) card.classList.toggle('is-verified', isChk);
  if (box) {
    box.className = `w-4 h-4 rounded-sm border text-[10px] font-bold inline-flex items-center justify-center shrink-0 transition-colors ${isChk ? 'bg-[#166534] border-[#166534] text-white' : 'bg-white border-slate-300 text-transparent'}`;
  }
  const doneCount = Object.values(_guideUi.checkedWitsRules).filter(Boolean).length;
  const counterEl = document.getElementById('publicWitsRulesCounter');
  const barEl = document.getElementById('publicWitsRulesBar');
  if (counterEl) counterEl.textContent = `${doneCount}/${_PUBLIC_WITS_CHECKLIST_RULES.length} Verified`;
  if (barEl) barEl.style.width = `${Math.max(8, Math.round((doneCount / _PUBLIC_WITS_CHECKLIST_RULES.length) * 100))}%`;
}

function buildIntegratedChecklistHtml() {
  const activeIdx = _guideUi.activePdfIdx || 0;
  const activeItem = _PDF_CONVEYOR_ITEMS[activeIdx] || _PDF_CONVEYOR_ITEMS[0];
  const checkedCount = Object.values(_guideUi.checkedPdfItems).filter(Boolean).length;
  const verifiedRulesCount = Object.values(_guideUi.checkedWitsRules).filter(Boolean).length;

  return `
    <div
      class="space-y-4"
      onmouseenter="_guideUi.pdfPaused = true"
      onmouseleave="_guideUi.pdfPaused = false"
    >
      <div class="flex items-center justify-between flex-wrap gap-2">
        <div class="flex items-center gap-2.5">
          <span class="canva-icon canva-icon-sm canva-teal"><i data-lucide="layers"></i></span>
          <h3 class="font-corporate-serif text-lg sm:text-xl font-semibold wits-navy-text">Combine Into One PDF &amp; Wits Verification Checklist</h3>
        </div>
        <button type="button" onclick="openDocumentsCategory('forms_senate')" class="btn-arrow-slide text-xs sm:text-sm font-semibold wits-navy-text hover:underline no-print inline-flex items-center gap-1.5">
          <i data-lucide="folder-heart" class="w-4 h-4 text-amber-600"></i>
          <span>Official Forms</span> <span class="arrow-glyph">&rarr;</span>
        </button>
      </div>

      <!-- Interactive 6-into-1 Animated PDF Merger -->
      <div class="infographic-canvas p-4 sm:p-5 space-y-4">
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
          <!-- 6 Interactive Document Tiles -->
          <div class="lg:col-span-8 grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            ${_PDF_CONVEYOR_ITEMS.map((it, idx) => {
              const isAct = idx === activeIdx;
              const isChk = Boolean(_guideUi.checkedPdfItems[idx]);
              return `
                <div
                  data-pdf-tile="${idx}"
                  onmouseenter="focusPdfConveyorTile(${idx})"
                  onclick="togglePdfConveyorTile(${idx})"
                  class="pdf-conveyor-tile ${isAct ? 'is-active' : ''} ${isChk ? 'is-checked' : ''}"
                >
                  <div class="flex items-center justify-between gap-1.5">
                    <div class="flex items-center gap-2 min-w-0">
                      <span class="canva-icon canva-icon-xs ${it.tone}"><i data-lucide="${it.icon}"></i></span>
                      <span class="font-corporate-serif text-xs sm:text-[13.5px] font-semibold wits-navy-text truncate">${escapeHtml(it.short)}</span>
                    </div>
                    <span data-pdf-check="${idx}" class="w-4 h-4 rounded-sm border text-[10px] font-bold inline-flex items-center justify-center shrink-0 transition-colors ${isChk ? 'bg-[#166534] border-[#166534] text-white' : 'bg-white border-slate-300 text-transparent'}">&#10003;</span>
                  </div>
                </div>
              `;
            }).join('')}
          </div>

          <!-- Animated Flow Stream + Stacked 1 Merged PDF Preview -->
          <div class="lg:col-span-4 flex items-center gap-3">
            <div class="hidden lg:flex flex-col items-center justify-center text-[#002855] font-corporate-mono text-sm px-1 select-none" aria-hidden="true">
              <span class="conveyor-arrow-pulse">&rarr;</span>
            </div>

            <div id="mergedPdfBox" class="merged-pdf-box relative overflow-hidden flex-1 rounded-md bg-[#002855] text-white p-4 flex items-center gap-3.5">
              <img src="${REAL_WITS_PHOTOS.eastCampus}" alt="" aria-hidden="true" class="absolute inset-0 w-full h-full object-cover opacity-20 pointer-events-none" />
              <div class="merged-pdf-stack-visual relative z-10" aria-hidden="true">
                <div class="merged-pdf-sheet-back"></div>
                <div class="merged-pdf-sheet-mid"></div>
                <div class="merged-pdf-sheet-front">
                  <span class="font-corporate-mono text-[9.5px] font-bold text-[#8a6928]">1 PDF</span>
                  <span id="mergedPdfCountBadge" class="font-corporate-serif text-sm font-bold wits-navy-text tabular-nums">${checkedCount}/6</span>
                </div>
              </div>
              <div class="relative z-10 min-w-0 space-y-1">
                <div class="font-corporate-serif text-sm sm:text-base font-semibold text-white leading-snug">1 Merged PDF</div>
                <div class="text-xs text-amber-200 font-corporate-mono">Max 5 MB · Before 24:00</div>
                <div class="h-1.5 w-full rounded-full bg-white/15 overflow-hidden mt-1">
                  <div id="mergedPdfProgressFill" class="h-full bg-amber-300 transition-all duration-500" style="width: ${Math.max(10, Math.round((checkedCount / 6) * 100))}%;"></div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Dynamic Active Tile Detail Strip (Tap any tile to check off) -->
        <div class="bg-white border border-slate-200 rounded px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-sm">
          <div id="pdfConveyorDetailText" class="min-w-0">
            <strong class="wits-navy-text">${escapeHtml(activeItem.title)}:</strong>
            <span class="text-slate-600"> ${escapeHtml(activeItem.summary)}</span>
          </div>
          <span class="text-[11px] text-slate-400 shrink-0">Tap tiles to tick off</span>
        </div>

        <!-- Interactive Wits University Verification Checklist -->
        <div class="pt-2 border-t border-slate-200/90 space-y-3">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div class="flex items-center gap-2">
              <span class="canva-icon canva-icon-xs canva-mint"><i data-lucide="clipboard-check"></i></span>
              <h4 class="font-corporate-serif text-sm sm:text-base font-semibold wits-navy-text">Wits Pre-Submission Verification Checklist</h4>
            </div>
            <span id="publicWitsRulesCounter" class="font-corporate-mono text-xs font-bold px-2.5 py-0.5 rounded-full bg-slate-100 wits-navy-text tabular-nums">
              ${verifiedRulesCount}/${_PUBLIC_WITS_CHECKLIST_RULES.length} Verified
            </span>
          </div>

          <div class="countdown-meter-track">
            <div id="publicWitsRulesBar" class="countdown-meter-fill countdown-meter-open" style="width: ${Math.max(8, Math.round((verifiedRulesCount / _PUBLIC_WITS_CHECKLIST_RULES.length) * 100))}%;"></div>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            ${_PUBLIC_WITS_CHECKLIST_RULES.map(rule => {
              const isChk = Boolean(_guideUi.checkedWitsRules[rule.key]);
              return `
                <div
                  data-public-wits-rule="${rule.key}"
                  onclick="togglePublicWitsRule('${rule.key}')"
                  class="wits-check-item ${isChk ? 'is-verified' : ''} p-3 cursor-pointer flex items-start gap-2.5"
                >
                  <span data-public-wits-box="${rule.key}" class="mt-0.5 w-4 h-4 rounded-sm border text-[10px] font-bold inline-flex items-center justify-center shrink-0 transition-colors ${isChk ? 'bg-[#166534] border-[#166534] text-white' : 'bg-white border-slate-300 text-transparent'}">&#10003;</span>
                  <div class="min-w-0 flex-1 space-y-0.5">
                    <div class="flex flex-wrap items-center justify-between gap-1.5">
                      <strong class="text-xs sm:text-[13px] font-semibold wits-navy-text">${escapeHtml(rule.title)}</strong>
                      <span class="font-corporate-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">${escapeHtml(rule.tag)}</span>
                    </div>
                    <p class="text-xs text-slate-600 leading-snug">${escapeHtml(rule.desc)}</p>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      </div>
    </div>
  `;
}

function focusPdfConveyorTile(idx, pulseStack = false) {
  _guideUi.activePdfIdx = idx;
  const item = _PDF_CONVEYOR_ITEMS[idx];
  if (!item) return;

  document.querySelectorAll('[data-pdf-tile]').forEach((el, i) => {
    el.classList.toggle('is-active', i === idx);
  });

  const detail = document.getElementById('pdfConveyorDetailText');
  if (detail) {
    detail.innerHTML = `<strong class="wits-navy-text">${escapeHtml(item.title)}:</strong> <span class="text-slate-600">${escapeHtml(item.summary)}</span>`;
  }

  if (pulseStack) {
    const box = document.getElementById('mergedPdfBox');
    if (box) {
      box.classList.add('is-pulsing');
      setTimeout(() => box.classList.remove('is-pulsing'), 340);
    }
  }
}

function togglePdfConveyorTile(idx) {
  _guideUi.checkedPdfItems[idx] = !_guideUi.checkedPdfItems[idx];
  focusPdfConveyorTile(idx, true);

  const isChk = Boolean(_guideUi.checkedPdfItems[idx]);
  const tile = document.querySelector(`[data-pdf-tile="${idx}"]`);
  const chk = document.querySelector(`[data-pdf-check="${idx}"]`);
  if (tile) tile.classList.toggle('is-checked', isChk);
  if (chk) {
    chk.className = `w-4 h-4 rounded-sm border text-[10px] font-bold inline-flex items-center justify-center shrink-0 transition-colors ${isChk ? 'bg-[#166534] border-[#166534] text-white' : 'bg-white border-slate-300 text-transparent'}`;
  }

  const checkedCount = Object.values(_guideUi.checkedPdfItems).filter(Boolean).length;
  const badge = document.getElementById('mergedPdfCountBadge');
  const bar = document.getElementById('mergedPdfProgressFill');
  if (badge) badge.textContent = `${checkedCount}/6`;
  if (bar) bar.style.width = `${Math.max(12, Math.round((checkedCount / 6) * 100))}%`;
}

function buildStatutoryRoutingFlowchartSvgHtml() {
  const code = _guideUi.activeRouteCode || 'MRNM';
  const routes = [
    { key: 'ALL', label: 'All Paths' },
    { key: 'MRNM', label: 'MRNM (Written Appeal)' },
    { key: 'MRNL', label: 'MRNL (N+2 Hearing)' },
    { key: 'MRNK', label: 'MRNK (Already Waived)' },
  ];

  const isAll = code === 'ALL';
  const nodeCls = (tags) => isAll ? 'flow-node-box' : (tags.includes(code) ? 'flow-node-box is-highlighted' : 'flow-node-box is-dimmed');
  const lineCls = (tags) => isAll ? 'flow-branch-line' : (tags.includes(code) ? 'flow-branch-line is-highlighted' : 'flow-branch-line is-dimmed');

  return `
    <div
      class="infographic-canvas p-4 sm:p-5 space-y-3"
      onmouseenter="_guideUi.routePaused = true"
      onmouseleave="_guideUi.routePaused = false"
    >
      <!-- Interactive Code Path Selector Pills -->
      <div class="mobile-pill-scroll no-scrollbar flex items-center gap-1.5">
        ${routes.map(r => `
          <button
            type="button"
            data-route-pill="${r.key}"
            onmouseenter="selectFlowchartRoute('${r.key}')"
            onclick="selectFlowchartRoute('${r.key}')"
            class="shrink-0 px-3 py-1 rounded text-xs font-semibold border transition ${code === r.key ? 'bg-[#002855] text-white border-[#002855]' : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'}"
          >
            ${escapeHtml(r.label)}
          </button>
        `).join('')}
      </div>

      <!-- Mobile Vertical Interactive Routing Cards -->
      <div class="md:hidden space-y-2 text-xs">
        <div class="p-2.5 rounded bg-[#002855] text-white font-semibold text-center">17–21 Dec 2026 &middot; Exam Results</div>
        <div class="grid grid-cols-1 gap-2 pl-3 border-l-2 border-slate-300">
          <div data-mob-route="MRNK" onclick="selectFlowchartRoute('MRNK')" class="p-2.5 rounded bg-white border transition cursor-pointer ${isAll || code === 'MRNK' ? 'border-[#166534] shadow-xs' : 'border-slate-200 opacity-45'}">
            <span class="font-corporate-mono font-bold text-[#166534]">MRNK / PMP:</span> Allowed back &rarr; <strong>No appeal needed</strong>
          </div>
          <div data-mob-route="MRNM" onclick="selectFlowchartRoute('MRNM')" class="p-2.5 rounded bg-white border transition cursor-pointer ${isAll || code === 'MRNM' ? 'border-[#002855] shadow-xs' : 'border-slate-200 opacity-45'}">
            <span class="font-corporate-mono font-bold wits-navy-text">MRNM:</span> <strong>WRC-1 Written Appeal</strong> &rarr; M1C (Register) or M1E (Hearing)
          </div>
          <div data-mob-route="MRNL" onclick="selectFlowchartRoute('MRNL')" class="p-2.5 rounded bg-white border transition cursor-pointer ${isAll || code === 'MRNL' ? 'border-[#8a6928] shadow-xs' : 'border-slate-200 opacity-45'}">
            <span class="font-corporate-mono font-bold text-[#8a6928]">MRNL (N+2):</span> Direct to <strong>WRC-2 Hearing + 2027 Funding</strong>
          </div>
        </div>
      </div>

      <!-- Desktop Horizontal Animated Path-Tracing Flowchart SVG -->
      <svg id="routingFlowSvg" viewBox="0 0 920 184" class="hidden md:block w-full h-auto" role="img" aria-label="Interactive appeal routing flowchart">
        <g data-flow-node="MRNK,MRNM,MRNL" class="${nodeCls(['MRNK','MRNM','MRNL'])}" transform="translate(10, 61)" onclick="selectFlowchartRoute('ALL')">
          <rect width="144" height="58" rx="4" fill="#002855"/>
          <text x="72" y="25" text-anchor="middle" fill="#dfc182" font-size="9.5" font-weight="700" font-family="JetBrains Mono, monospace">17–21 DEC</text>
          <text x="72" y="43" text-anchor="middle" fill="#ffffff" font-size="12.5" font-weight="700" font-family="Outfit, Plus Jakarta Sans, sans-serif">Exam Results</text>
        </g>

        <!-- Split Branch Lines from Results -->
        <path data-flow-line="MRNK" class="${lineCls(['MRNK'])}" d="M154 90 H192 V30 H224" stroke="#94a3b8" stroke-width="1.6" fill="none"/>
        <path data-flow-line="MRNM" class="${lineCls(['MRNM'])}" d="M154 90 H224" stroke="#94a3b8" stroke-width="1.6" fill="none"/>
        <path data-flow-line="MRNL" class="${lineCls(['MRNL'])}" d="M154 90 H192 V154 H224" stroke="#94a3b8" stroke-width="1.6" fill="none"/>

        <g data-flow-node="MRNK" class="${nodeCls(['MRNK'])}" transform="translate(224, 6)" onclick="selectFlowchartRoute('MRNK')">
          <rect width="204" height="46" rx="4" fill="#ffffff" stroke="#cbd5e1" stroke-width="1.2"/>
          <rect x="0" y="0" width="3.5" height="46" fill="#166534"/>
          <text x="14" y="20" fill="#166534" font-size="10.5" font-weight="700" font-family="JetBrains Mono, monospace">MRNK / PMP</text>
          <text x="14" y="36" fill="#334155" font-size="11.5" font-weight="600" font-family="Plus Jakarta Sans, sans-serif">Allowed Back &rarr; No Appeal</text>
        </g>

        <g data-flow-node="MRNM" class="${nodeCls(['MRNM'])}" transform="translate(224, 66)" onclick="selectFlowchartRoute('MRNM')">
          <rect width="204" height="48" rx="4" fill="#ffffff" stroke="#002855" stroke-width="1.3"/>
          <rect x="0" y="0" width="3.5" height="48" fill="#002855"/>
          <text x="14" y="20" fill="#002855" font-size="10.5" font-weight="700" font-family="JetBrains Mono, monospace">MRNM</text>
          <text x="14" y="37" fill="#1e293b" font-size="11.8" font-weight="700" font-family="Plus Jakarta Sans, sans-serif">WRC-1 Written Appeal</text>
        </g>

        <g data-flow-node="MRNL" class="${nodeCls(['MRNL'])}" transform="translate(224, 130)" onclick="selectFlowchartRoute('MRNL')">
          <rect width="204" height="48" rx="4" fill="#ffffff" stroke="#cbd5e1" stroke-width="1.2"/>
          <rect x="0" y="0" width="3.5" height="48" fill="#8a6928"/>
          <text x="14" y="20" fill="#8a6928" font-size="10.5" font-weight="700" font-family="JetBrains Mono, monospace">MRNL (N+2)</text>
          <text x="14" y="37" fill="#1e293b" font-size="11.5" font-weight="700" font-family="Plus Jakarta Sans, sans-serif">WRC-2 + Funding Proof</text>
        </g>

        <!-- Mid Branch Lines -->
        <path data-flow-line="MRNM" class="${lineCls(['MRNM'])}" d="M428 90 H462 V50 H492" stroke="#94a3b8" stroke-width="1.6" fill="none"/>
        <path data-flow-line="MRNM" class="${lineCls(['MRNM'])}" d="M428 90 H462 V126 H492" stroke="#94a3b8" stroke-width="1.6" fill="none"/>
        <path data-flow-line="MRNL" class="${lineCls(['MRNL'])}" d="M428 154 H492" stroke="#8a6928" stroke-width="1.6" stroke-dasharray="4 3" fill="none"/>

        <g data-flow-node="MRNM" class="${nodeCls(['MRNM'])}" transform="translate(492, 26)" onclick="selectFlowchartRoute('MRNM')">
          <rect width="184" height="46" rx="4" fill="#ffffff" stroke="#cbd5e1" stroke-width="1.2"/>
          <rect x="0" y="0" width="3.5" height="46" fill="#166534"/>
          <text x="14" y="19" fill="#166534" font-size="10.5" font-weight="700" font-family="JetBrains Mono, monospace">M1C APPROVED</text>
          <text x="14" y="35" fill="#334155" font-size="11.5" font-weight="600" font-family="Plus Jakarta Sans, sans-serif">Register for 2027</text>
        </g>

        <g data-flow-node="MRNM,MRNL" class="${nodeCls(['MRNM','MRNL'])}" transform="translate(492, 106)" onclick="selectFlowchartRoute('MRNL')">
          <rect width="194" height="66" rx="4" fill="#002855"/>
          <text x="14" y="23" fill="#dfc182" font-size="10" font-weight="700" font-family="JetBrains Mono, monospace">M1E REFUSED + MRNL</text>
          <text x="14" y="42" fill="#ffffff" font-size="12" font-weight="700" font-family="Outfit, Plus Jakarta Sans, sans-serif">WRC-2 Hearing</text>
          <text x="14" y="57" fill="#cbd5e1" font-size="10.5" font-family="Plus Jakarta Sans, sans-serif">3-Minute Speech</text>
        </g>

        <!-- Final Outcome Lines -->
        <path data-flow-line="MRNM,MRNL" class="${lineCls(['MRNM','MRNL'])}" d="M686 139 H714 V100 H736" stroke="#94a3b8" stroke-width="1.6" fill="none"/>
        <path data-flow-line="MRNM,MRNL" class="${lineCls(['MRNM','MRNL'])}" d="M686 139 H714 V160 H736" stroke="#94a3b8" stroke-width="1.6" fill="none"/>

        <g data-flow-node="MRNM,MRNL" class="${nodeCls(['MRNM','MRNL'])}" transform="translate(736, 78)">
          <rect width="174" height="44" rx="4" fill="#ffffff" stroke="#cbd5e1" stroke-width="1.2"/>
          <rect x="0" y="0" width="3.5" height="44" fill="#166534"/>
          <text x="12" y="18" fill="#166534" font-size="10" font-weight="700" font-family="JetBrains Mono, monospace">M2C APPROVED</text>
          <text x="12" y="34" fill="#334155" font-size="11" font-weight="600" font-family="Plus Jakarta Sans, sans-serif">Sign Rules &amp; Register</text>
        </g>

        <g data-flow-node="MRNM,MRNL" class="${nodeCls(['MRNM','MRNL'])}" transform="translate(736, 138)">
          <rect width="174" height="42" rx="4" fill="#ffffff" stroke="#cbd5e1" stroke-width="1.2"/>
          <rect x="0" y="0" width="3.5" height="42" fill="#991b1b"/>
          <text x="12" y="17" fill="#991b1b" font-size="10" font-weight="700" font-family="JetBrains Mono, monospace">M2E / MRNX</text>
          <text x="12" y="33" fill="#334155" font-size="11" font-weight="600" font-family="Plus Jakarta Sans, sans-serif">Switch Degree Option</text>
        </g>
      </svg>
    </div>
  `;
}

function selectFlowchartRoute(code) {
  _guideUi.activeRouteCode = code;
  const isAll = code === 'ALL';

  document.querySelectorAll('[data-route-pill]').forEach(btn => {
    const k = btn.getAttribute('data-route-pill');
    btn.className = `shrink-0 px-3 py-1 rounded text-xs font-semibold border transition ${k === code ? 'bg-[#002855] text-white border-[#002855]' : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'}`;
  });

  document.querySelectorAll('[data-flow-node]').forEach(g => {
    const tags = (g.getAttribute('data-flow-node') || '').split(',');
    g.setAttribute('class', isAll ? 'flow-node-box' : (tags.includes(code) ? 'flow-node-box is-highlighted' : 'flow-node-box is-dimmed'));
  });

  document.querySelectorAll('[data-flow-line]').forEach(p => {
    const tags = (p.getAttribute('data-flow-line') || '').split(',');
    p.setAttribute('class', isAll ? 'flow-branch-line' : (tags.includes(code) ? 'flow-branch-line is-highlighted' : 'flow-branch-line is-dimmed'));
  });

  document.querySelectorAll('[data-mob-route]').forEach(card => {
    const k = card.getAttribute('data-mob-route');
    const active = isAll || k === code;
    card.style.opacity = active ? '1' : '0.42';
  });
}

function buildIntegratedJourneyHtml() {
  const stages = [
    { title: 'Check Your Results Code', window: '17–21 Dec 2026', highlight: false, icon: 'scan-search', tone: 'canva-sky', summary: 'See if your transcript says MRNM, MRNL, MRNK, or MRNX.' },
    { title: 'Collect Your Proof', window: 'Late Dec 2026', highlight: false, icon: 'folder-heart', tone: 'canva-violet', summary: 'Get your Wits Health Form stamped and gather dated proof.' },
    { title: 'Upload Before Midnight', window: '02–06 Jan 2027 (24:00)', highlight: true, icon: 'upload-cloud', tone: 'canva-coral', summary: 'Upload one combined PDF on Self-Service before midnight.' },
    { title: 'WRC-1 Decision', window: '06–12 Jan 2027', highlight: false, icon: 'mail-check', tone: 'canva-amber', summary: 'M1C means you can register; M1E can appeal to a WRC-2 hearing.' },
    { title: 'WRC-2 Hearing & Register', window: '13–25 Jan 2027', highlight: false, icon: 'award', tone: 'canva-mint', summary: 'M1E and MRNL students attend an in-person hearing, then register if approved.' }
  ];

  return `
    <div class="space-y-4">
      <div class="flex items-center gap-2.5">
        <span class="canva-icon canva-icon-sm canva-sky"><i data-lucide="git-branch"></i></span>
        <h3 class="font-corporate-serif text-lg sm:text-xl font-semibold wits-navy-text">How the Process Works</h3>
      </div>

      ${buildStatutoryRoutingFlowchartSvgHtml()}

      <!-- Open Flowing Vertical Rail List (matching "What We Check") -->
      <div
        id="journeyFlowWrap"
        class="flow-list-wrap pt-1"
        data-auto-flow="journey"
        onmouseenter="_guideUi.journeyPaused = true"
        onmouseleave="_guideUi.journeyPaused = false"
      >
        <div class="flow-list-rail" data-flow-rail aria-hidden="true">
          <div class="flow-list-rail-fill" data-flow-fill></div>
          <div class="flow-list-runner" data-flow-runner></div>
        </div>

        <ul class="flow-list">
          ${stages.map((st, idx) => `
            <li
              class="flow-list-item ${idx === 0 ? 'is-current is-passed' : ''}"
              style="--flow-delay: ${idx * 100}ms;"
              onmouseenter="syncGenericFlowList('journeyFlowWrap', ${idx})"
              onclick="syncGenericFlowList('journeyFlowWrap', ${idx})"
            >
              <span class="flow-list-dot" aria-hidden="true"></span>
              <div class="flow-list-body flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-4">
                <div class="flex items-start sm:items-center gap-3 text-sm">
                  <span class="canva-icon canva-icon-sm ${st.tone}"><i data-lucide="${st.icon}"></i></span>
                  <div>
                    <strong class="font-corporate-serif text-base font-semibold wits-navy-text">${escapeHtml(st.title)}:</strong>
                    <span class="text-slate-600"> ${escapeHtml(st.summary)}</span>
                  </div>
                </div>
                <span class="font-corporate-mono text-xs font-semibold tabular-nums shrink-0 pl-11 sm:pl-0 ${st.highlight ? 'text-[#991b1b]' : 'text-slate-500'}">${escapeHtml(st.window)}</span>
              </div>
            </li>
          `).join('')}
        </ul>
      </div>
    </div>
  `;
}

function buildHomeVisualGuidesSectionHtml() {
  const filter = state.homeGuideFilter || 'all';
  const tabs = [
    { id: 'all', label: 'All', icon: 'sparkles' },
    { id: 'grounds', label: 'Valid Reasons', icon: 'scale' },
    { id: 'checklist', label: 'One PDF', icon: 'layers' },
    { id: 'journey', label: 'Process', icon: 'git-branch' }
  ];

  const showAll = filter === 'all';
  return `
    <section id="homeVisualGuides" data-reveal class="photo-bg-panel px-4 sm:px-8 py-6 sm:py-7 space-y-6" style="border-top: 3px solid #002855;">
      <img src="${REAL_WITS_PHOTOS.libraryLawns}" onerror="this.onerror=null;this.src='${REAL_WITS_PHOTOS.greatHallMain}';" alt="" aria-hidden="true" class="photo-bg-media" />
      <div class="photo-bg-wash" aria-hidden="true"></div>
      <div class="flex flex-wrap items-center justify-between gap-3 pb-3.5 border-b border-slate-200/90">
        <div class="flex items-center gap-3">
          <span class="canva-icon canva-violet"><i data-lucide="wand-sparkles"></i></span>
          <h2 class="font-corporate-serif text-xl sm:text-2xl font-semibold wits-navy-text">
            Appeal Guide
          </h2>
        </div>

        <nav class="mobile-pill-scroll no-scrollbar flex items-center gap-1.5 no-print" aria-label="Guide sections">
          ${tabs.map(t => `
            <button type="button" onclick="setHomeGuideFilter('${t.id}')" class="editorial-tab-btn shrink-0 whitespace-nowrap inline-flex items-center gap-1.5 ${filter === t.id ? 'is-selected' : 'is-unselected'}">
              <i data-lucide="${t.icon}" class="w-3.5 h-3.5"></i>
              <span>${escapeHtml(t.label)}</span>
            </button>
          `).join('')}
        </nav>
      </div>

      <div class="space-y-7 view-animate-in">
        ${(showAll || filter === 'grounds') ? buildIntegratedGroundsHtml() : ''}
        ${(showAll) ? `<hr class="border-slate-200" />` : ''}
        ${(showAll || filter === 'checklist') ? buildIntegratedChecklistHtml() : ''}
        ${(showAll) ? `<hr class="border-slate-200" />` : ''}
        ${(showAll || filter === 'journey') ? buildIntegratedJourneyHtml() : ''}
      </div>
    </section>
  `;
}

function bootGuideAnimations() {
  if (_guideUi.timerId) {
    clearInterval(_guideUi.timerId);
    _guideUi.timerId = null;
  }
  const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reducedMotion) return;

  _guideUi.tickCount = 0;
  _guideUi.timerId = setInterval(() => {
    _guideUi.tickCount += 1;

    // 1. Auto-flow 3 Committee Gates
    if (!_guideUi.gatePaused && document.getElementById('gatesInteractiveGrid')) {
      setGuideGateActive((_guideUi.activeGateIdx + 1) % 3);
    }

    // 2. Auto-flow 6-into-1 PDF Conveyor
    if (!_guideUi.pdfPaused && document.getElementById('mergedPdfBox')) {
      focusPdfConveyorTile((_guideUi.activePdfIdx + 1) % _PDF_CONVEYOR_ITEMS.length, true);
    }

    // 3. Auto-flow 5-Step Journey Rail
    if (!_guideUi.journeyPaused && document.getElementById('journeyFlowWrap')) {
      _guideUi.journeyIdx = (_guideUi.journeyIdx + 1) % 5;
      if (typeof syncGenericFlowList === 'function') {
        syncGenericFlowList('journeyFlowWrap', _guideUi.journeyIdx);
      }
    }

    // 4. Gentle Flowchart Route Cycle (every 2 ticks = ~5.6s)
    if (_guideUi.tickCount % 2 === 0 && !_guideUi.routePaused && document.getElementById('routingFlowSvg')) {
      const order = ['MRNM', 'MRNL', 'MRNK', 'ALL'];
      const next = order[(order.indexOf(_guideUi.activeRouteCode) + 1) % order.length];
      selectFlowchartRoute(next);
    }
  }, 2700);
}
