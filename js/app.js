// =========================================================================
// 7. EVENT HANDLERS, EXPERT MATCHING, TRACKING & ZAR BILLING ACTIONS
// =========================================================================
function renderAll() {
  renderTopBarAndCountdown();
  const views = {
    home: 'homeView',
    about: 'aboutView',
    documents: 'documentsView',
    deadlines: 'deadlinesView',
    process: 'processView',
    student: 'studentView',
    track: 'trackView',
    consultant: 'consultantView'
  };
  Object.entries(views).forEach(([m, elId]) => {
    const el = document.getElementById(elId);
    if (!el) return;
    if (state.mode === m) el.classList.remove('hidden');
    else el.classList.add('hidden');
  });

  const heroMount = document.getElementById('homeHeroFullBleed');
  if (heroMount) {
    if (state.mode === 'home') heroMount.classList.remove('hidden');
    else heroMount.classList.add('hidden');
  }

  if (state.mode === 'home') renderHomeView();
  else if (state.mode === 'about') renderAboutView();
  else if (state.mode === 'documents') renderDocumentsView();
  else if (state.mode === 'deadlines') renderDeadlinesView();
  else if (state.mode === 'process') renderProcessView();
  else if (state.mode === 'student') {
    if (typeof renderPortalWorkspace === 'function') renderPortalWorkspace();
    else renderStudentView();
  }
  else if (state.mode === 'track') {
    if (typeof renderPortalWorkspace === 'function') renderPortalWorkspace();
    else renderTrackAndBillingView();
  }
  else if (state.mode === 'consultant') renderConsultantView();
  syncMobileBottomNav();
  refreshIcons();
  if (typeof initSiteInteractions === 'function') initSiteInteractions();
}

function syncMobileBottomNav() {
  const map = {
    mobTabHome: ['home', 'about', 'process'],
    mobTabDeadlines: ['deadlines'],
    mobTabStudent: ['student'],
    mobTabDocuments: ['documents'],
    mobTabTrack: ['track', 'consultant'],
  };
  Object.entries(map).forEach(([id, modes]) => {
    const el = document.getElementById(id);
    if (!el) return;
    if (modes.includes(state.mode)) el.classList.add('is-active');
    else el.classList.remove('is-active');
  });
}

function toggleMobileMenuDrawer() {
  const drawer = document.getElementById('mobileMenuDrawer');
  const backdrop = document.getElementById('mobileMenuBackdrop');
  const btn = document.getElementById('btnMobileMenuToggle');
  if (!drawer || !backdrop) return;
  const opening = !drawer.classList.contains('is-open');
  if (opening) {
    backdrop.classList.remove('hidden');
    drawer.classList.add('is-open');
    document.body.style.overflow = 'hidden';
    if (btn) btn.setAttribute('aria-expanded', 'true');
  } else {
    closeMobileMenuDrawer();
  }
}

function closeMobileMenuDrawer() {
  const drawer = document.getElementById('mobileMenuDrawer');
  const backdrop = document.getElementById('mobileMenuBackdrop');
  const btn = document.getElementById('btnMobileMenuToggle');
  if (drawer) drawer.classList.remove('is-open');
  if (backdrop) backdrop.classList.add('hidden');
  document.body.style.overflow = '';
  if (btn) btn.setAttribute('aria-expanded', 'false');
}

function mobileNavTo(mode) {
  closeMobileMenuDrawer();
  switchMode(mode);
}

document.addEventListener('keydown', (ev) => {
  if (ev.key === 'Escape') closeMobileMenuDrawer();
});

function closeNavDropdowns() {
  state.openDropdown = '';
  ['navDropdownAbout', 'navDropdownDocuments'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.classList.add('hidden');
  });
}

function toggleNavDropdown(which, ev) {
  if (ev) ev.stopPropagation();
  const targetId = which === 'about' ? 'navDropdownAbout' : 'navDropdownDocuments';
  const otherId = which === 'about' ? 'navDropdownDocuments' : 'navDropdownAbout';
  const targetEl = document.getElementById(targetId);
  const otherEl = document.getElementById(otherId);
  if (otherEl) otherEl.classList.add('hidden');
  if (!targetEl) return;
  const isHidden = targetEl.classList.contains('hidden');
  if (isHidden) {
    targetEl.classList.remove('hidden');
    state.openDropdown = which;
  } else {
    targetEl.classList.add('hidden');
    state.openDropdown = '';
  }
}

function openNavDropdownHover(which) {
  if (window.innerWidth < 768) return;
  const targetId = which === 'about' ? 'navDropdownAbout' : 'navDropdownDocuments';
  const otherId = which === 'about' ? 'navDropdownDocuments' : 'navDropdownAbout';
  const targetEl = document.getElementById(targetId);
  const otherEl = document.getElementById(otherId);
  if (otherEl) otherEl.classList.add('hidden');
  if (targetEl) targetEl.classList.remove('hidden');
}

function closeNavDropdownHover(which) {
  if (window.innerWidth < 768) return;
  const targetId = which === 'about' ? 'navDropdownAbout' : 'navDropdownDocuments';
  const targetEl = document.getElementById(targetId);
  if (targetEl) targetEl.classList.add('hidden');
}

document.addEventListener('click', () => {
  closeNavDropdowns();
});

function switchMode(mode) {
  closeNavDropdowns();
  closeMobileMenuDrawer();
  state.mode = mode === 'consultant' ? 'track' : mode;
  renderAll();
  window.scrollTo(0, 0);
}

function openAboutSection(secId) {
  closeNavDropdowns();
  closeMobileMenuDrawer();
  state.aboutSection = secId;
  state.mode = 'about';
  renderAll();
  window.scrollTo(0, 0);
}

function openDocumentsCategory(catId) {
  closeNavDropdowns();
  closeMobileMenuDrawer();
  state.docCategoryFilter = catId;
  state.mode = 'documents';
  renderAll();
  if (catId && catId !== 'all') {
    const target = document.getElementById('doc-cat-' + catId);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
  }
  window.scrollTo(0, 0);
}

function setDocFacultyFilter(val) {
  state.docFacultyFilter = val;
  renderDocumentsView();
}

function updateDocSearch(val) {
  state.docSearchQuery = val;
  renderDocumentsView();
  const inp = document.getElementById('inpDocSearch');
  if (inp) {
    inp.focus();
    inp.setSelectionRange(val.length, val.length);
  }
}

function resetDocumentFilters() {
  state.docCategoryFilter = 'all';
  state.docFacultyFilter = 'All';
  state.docSearchQuery = '';
  renderDocumentsView();
}

function setHomeScheduleTab(tab) {
  state.homeScheduleTab = tab;
  renderHomeView();
}

function setHomeGuideFilter(val) {
  state.homeGuideFilter = val;
  renderHomeView();
}

function setDeadlinesCycleFilter(val) {
  state.deadlinesCycleFilter = val;
  renderDeadlinesView();
}

function setHighlightedMatrixFaculty(facKey) {
  state.highlightedMatrixFaculty = state.highlightedMatrixFaculty === facKey ? '' : facKey;
  if (facKey) state.mobileMatrixFaculty = facKey;
  if (state.mode === 'deadlines') renderDeadlinesView();
  else if (state.mode === 'home') renderHomeView();
}

function selectMobileMatrixFaculty(facKey) {
  state.mobileMatrixFaculty = facKey;
  if (state.mode === 'deadlines') renderDeadlinesView();
  else if (state.mode === 'home') renderHomeView();
}

function downloadHelpDeskTemplate(templateKey) {
  const doc = ORGANISED_DOCUMENTS.find(d => d.templateKey === templateKey);
  if (doc && doc.localPdf) {
    const filename = doc.localPdf.split('/').pop();
    const a = document.createElement('a');
    a.href = doc.localPdf;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    showToast(`Downloaded ${filename}`, 'emerald');
    return;
  }
  showToast('Template PDF not found.', 'amber');
}

function selectHomeCode(code) {
  state.selectedHomeCode = code;
  renderHomeView();
}

function selectProcessStage(stageNum) {
  state.selectedProcessStage = state.selectedProcessStage === stageNum ? 0 : stageNum;
  renderProcessView();
}

function startIntakeWithCode(_code) {
  switchMode('student');
}

function startIntakeForFaculty(_facKey) {
  if (_facKey && typeof portalState !== 'undefined' && portalState.authDraft) {
    portalState.authDraft.faculty = _facKey;
  }
  switchMode('student');
}

function startAppealWithPlan(tierId) {
  if (typeof portalState !== 'undefined') {
    portalState.selectedTier = tierId || 'tier2';
    if (portalState.authenticated && portalState.profile) {
      if (typeof selectPortalPlan === 'function') selectPortalPlan(portalState.selectedTier);
      if (typeof openClientPortalTab === 'function') {
        openClientPortalTab('plan');
        return;
      }
    }
  }
  switchMode('student');
}

function selectCase(caseId) {
  state.activeCaseId = caseId;
  resetOralTimer(false);
  persistState();
  renderAll();
}

function createNewBlankCase(defaultFaculty = 'Science') {
  const fac = FACULTIES[defaultFaculty] || FACULTIES.Science;
  const randNum = Math.floor(1110 + Math.random() * 880);
  const newId = 'case-' + Date.now();
  const ticketRef = `WHD-2026-${fac.shortCode}-${randNum}`;
  const blank = {
    id: newId,
    ticketRef,
    name: '',
    studentNumber: '',
    faculty: defaultFaculty,
    degreeName: '',
    regulationYears: defaultFaculty === 'EBE' ? 4 : 3,
    currentYos: 1,
    yearsInCurrentFaculty: 1,
    priorWitsFacultyYears: 0,
    overallCode: 'MRNM',
    deadlineIso: defaultFaculty === 'HealthSciences' ? '2027-01-02T23:59:59+02:00' : '2027-01-04T23:59:59+02:00',
    annualAverage: 45,
    coursesOutForGrad: 6,
    priorMajorPassed: false,
    wrc1RefusalReason: '',
    courses: [
      { code: '', name: '', mark: 45, unitCode: 'FAL', isExit: false }
    ],
    cohortTrack: 'B',
    cohortAEvents: [],
    cohortBDomains: {
      health: { active: false, detail: '' },
      mental: { active: false, detail: '' },
      finance: { active: false, detail: '' },
      housing: { active: false, detail: '' },
      family: { active: false, detail: '' },
      social: { active: false, detail: '' },
      academic: { active: false, detail: '' }
    },
    touchpoints: [],
    whyNoHelpExplanation: '',
    healthGroundCited: false,
    healthFormChecks: [false, false, false, false, false, false, false, false, false],
    fundingConfirmed2027: false,
    evidenceChecks: {
      ulwaziMarks: false,
      aduCcduReport: false,
      housingProof: false,
      financialProof: false,
      familyAffidavit: false,
      sapsReport: false
    },
    remediationPlan: {
      courseLoadPlan: '',
      supportCommitment: '',
      stabilityFix: ''
    },
    helpDesk: {
      stage: 1,
      assignedDesk: fac.expertName,
      serviceTier: 'tier2',
      discountPct: 0,
      voucherCode: '',
      paymentStatus: 'Unpaid',
      paymentMethod: 'Instant EFT (Ozow)',
      paymentRef: '',
      messages: [
        { sender: 'System', time: 'Just now', text: `New Help-Desk intake ${ticketRef} opened and assigned to ${fac.expertName}.` }
      ]
    },
    consultantAudit: {
      verifiedAnnexures: [],
      notes: '',
      peerRepReady: false,
      oralSpeaker: 'student'
    }
  };
  state.cases.unshift(blank);
  state.activeCaseId = newId;
  state.mode = 'student';
  state.step = 1;
  persistState();
  renderAll();
  showToast(`Matter ${ticketRef} opened & assigned to ${fac.expertName}.`, 'emerald');
}

function updateFacultySelection(facKey) {
  const c = getActiveCase();
  const fac = FACULTIES[facKey] || FACULTIES.Science;
  c.faculty = facKey;
  c.helpDesk.assignedDesk = fac.expertName;
  const numSuffix = (c.ticketRef || '1050').split('-').pop();
  c.ticketRef = `WHD-2026-${fac.shortCode}-${numSuffix}`;
  if (facKey === 'HealthSciences') {
    c.deadlineIso = '2027-01-02T23:59:59+02:00';
  }
  persistState();
  renderAll();
  showToast(`Assigned to ${fac.expertName} (${c.ticketRef}).`, 'navy');
}

function goToStep(stepNum) {
  state.step = Math.max(1, Math.min(4, stepNum));
  renderAll();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function changeStep(delta) {
  if (state.step === 4 && delta > 0) {
    submitAppealToHelpDesk();
    return;
  }
  goToStep(state.step + delta);
}

function submitAppealToHelpDesk() {
  const c = getActiveCase();
  const fac = FACULTIES[c.faculty] || FACULTIES.Science;
  c.helpDesk.assignedDesk = fac.expertName;
  const isSettled = c.helpDesk.paymentStatus === 'Paid' || c.helpDesk.paymentStatus === 'Waiver Applied';
  if (c.helpDesk.stage < 3) {
    c.helpDesk.stage = isSettled ? 4 : 3;
  }
  c.helpDesk.messages.push({
    sender: 'System',
    time: new Date().toLocaleString('en-ZA'),
    text: `Appeal dossier submitted by ${c.name || 'Applicant'} and assigned to ${fac.expertName}. ${isSettled ? 'Queued for immediate specialist audit.' : 'Awaiting fee/waiver clearance to initiate specialist review.'}`
  });
  persistState();
  state.mode = 'track';
  renderAll();
  window.scrollTo({ top: 0, behavior: 'smooth' });
  showToast(`Submitted. Matter ${c.ticketRef} routed to ${fac.expertName}.`, 'emerald');
}

function changeServiceTier(tierId) {
  const c = getActiveCase();
  c.helpDesk.serviceTier = tierId;
  persistState();
  renderAll();
}

function updateVoucherInput(val) {
  const c = getActiveCase();
  c.helpDesk.voucherCode = val.trim().toUpperCase();
  persistState();
}

function applyVoucherCode() {
  const c = getActiveCase();
  const code = (c.helpDesk.voucherCode || '').trim().toUpperCase();
  if (code === 'WITS-CARE-100' || code === 'SRC-WAIVER') {
    c.helpDesk.discountPct = 100;
    showToast('100% Hardship Fee Waiver applied (R 0.00 payable).', 'emerald');
  } else if (code === 'WITS-50') {
    c.helpDesk.discountPct = 50;
    showToast('50% Student Subsidy applied to invoice.', 'emerald');
  } else if (!code) {
    c.helpDesk.discountPct = 0;
    showToast('Cleared voucher code.', 'navy');
  } else {
    showToast('Invalid or expired voucher code.', 'amber');
  }
  persistState();
  renderAll();
}

function updatePaymentMethod(method) {
  const c = getActiveCase();
  c.helpDesk.paymentMethod = method;
  persistState();
}

function processStudentPayment() {
  if (typeof portalState !== 'undefined') {
    if (portalState.authenticated && typeof handleStartYocoCheckout === 'function') {
      openClientPortalTab('plan');
      handleStartYocoCheckout();
      return;
    }
    switchMode('student');
    showToast('Please sign in or create an account to complete secure Yoco checkout.', 'navy');
    return;
  }
  showToast('Payment gateway requires server connection.', 'amber');
}

function downloadInvoiceReceiptTxt() {
  const c = getActiveCase();
  const bill = calculateBilling(c);
  const receipt = `WITS EXCLUSION APPEAL HELP-DESK – TAX STATEMENT & RECEIPT
Date: ${new Date().toLocaleDateString('en-ZA', { day: 'numeric', month: 'long', year: 'numeric' })}
Matter Reference: ${c.ticketRef}
Applicant: ${c.name || 'Student Applicant'} | Student Number: ${c.studentNumber || 'N/A'}
Assigned Desk: ${c.helpDesk.assignedDesk}

Advisory Package: ${bill.tier.name}
Standard Fee: R ${bill.gross}.00
Hardship Subsidy (${bill.discPct}%): -R ${bill.discountZar}.00
Net Amount Settled: R ${bill.net}.00
Status: ${c.helpDesk.paymentStatus}
Payment Channel: ${c.helpDesk.paymentMethod}
Reference: ${c.helpDesk.paymentRef || 'N/A'}
`;
  const blob = new Blob([receipt], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `Receipt_${c.ticketRef}.txt`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  showToast('Downloaded itemised ZAR receipt.', 'emerald');
}

function updateTicketSearch(val) {
  state.ticketSearchQuery = val;
  renderTrackAndBillingView();
}

function sendStudentMessage() {
  const msg = (state.newChatMessage || '').trim();
  if (!msg) {
    showToast('Enter a message before sending.', 'amber');
    return;
  }
  const c = getActiveCase();
  c.helpDesk.messages.push({
    sender: 'Student',
    time: 'Just now',
    text: msg
  });
  state.newChatMessage = '';
  persistState();
  renderTrackAndBillingView();
  showToast('Message logged to specialist correspondence thread.', 'emerald');
}

function goToDossierFromTracker() {
  state.mode = 'student';
  state.step = 4;
  renderAll();
}

function adminSetTicketStage(stageNum) {
  const c = getActiveCase();
  c.helpDesk.stage = stageNum;
  const st = TICKET_STAGES.find(s => s.stage === stageNum);
  c.helpDesk.messages.push({
    sender: c.helpDesk.assignedDesk,
    time: 'Just now',
    text: `Matter advanced to Stage ${stageNum}: ${st ? st.title : ''}.`
  });
  persistState();
  renderAll();
  showToast(`Updated ${c.ticketRef} to Stage ${stageNum}.`, 'emerald');
}

function adminSetPaymentStatus(status) {
  const c = getActiveCase();
  c.helpDesk.paymentStatus = status;
  if ((status === 'Paid' || status === 'Waiver Applied') && !c.helpDesk.paymentRef) {
    c.helpDesk.paymentRef = 'ADMIN-VERIFIED-' + Math.floor(1000 + Math.random() * 9000);
  }
  persistState();
  renderAll();
  showToast(`Invoice status set to ${status}.`, 'emerald');
}

function updateField(field, value, rerender = false) {
  const c = getActiveCase();
  c[field] = value;
  persistState();
  if (rerender) {
    renderAll();
  } else {
    renderTopBarAndCountdown();
  }
}

function addCourseRow() {
  const c = getActiveCase();
  c.courses.push({ code: '', name: '', mark: 45, unitCode: 'FAL', isExit: false });
  persistState();
  renderAll();
}

function removeCourseRow(idx) {
  const c = getActiveCase();
  if (c.courses.length <= 1) {
    showToast('Retain at least one course row for diagnostic checks.', 'amber');
    return;
  }
  c.courses.splice(idx, 1);
  persistState();
  renderAll();
}

function updateCourse(idx, key, val, rerender = false) {
  const c = getActiveCase();
  if (!c.courses[idx]) return;
  c.courses[idx][key] = val;
  persistState();
  if (rerender) renderAll();
}

function setCohortTrack(track) {
  const c = getActiveCase();
  c.cohortTrack = track;
  if (track === 'A' && c.cohortAEvents.length === 0) {
    c.cohortAEvents.push({ dateRange: '', category: '', description: '', affectedCourses: '' });
  }
  persistState();
  renderAll();
}

function addCohortAEvent() {
  const c = getActiveCase();
  c.cohortAEvents.push({ dateRange: '', category: '', description: '', affectedCourses: '' });
  persistState();
  renderAll();
}

function removeCohortAEvent(idx) {
  const c = getActiveCase();
  c.cohortAEvents.splice(idx, 1);
  persistState();
  renderAll();
}

function updateCohortAEvent(idx, key, val) {
  const c = getActiveCase();
  if (!c.cohortAEvents[idx]) return;
  c.cohortAEvents[idx][key] = val;
  persistState();
}

function toggleCohortBDomain(domainId, checked) {
  const c = getActiveCase();
  if (!c.cohortBDomains[domainId]) c.cohortBDomains[domainId] = { active: false, detail: '' };
  c.cohortBDomains[domainId].active = checked;
  if ((domainId === 'health' || domainId === 'mental') && checked) {
    c.healthGroundCited = true;
  }
  persistState();
  renderAll();
}

function updateCohortBDetail(domainId, text) {
  const c = getActiveCase();
  if (!c.cohortBDomains[domainId]) c.cohortBDomains[domainId] = { active: true, detail: '' };
  c.cohortBDomains[domainId].detail = text;
  persistState();
}

function toggleTouchpoint(tpId, checked) {
  const c = getActiveCase();
  const set = new Set(c.touchpoints || []);
  if (checked) set.add(tpId);
  else set.delete(tpId);
  c.touchpoints = Array.from(set);
  persistState();
  renderAll();
}

function toggleHealthCheck(idx, checked) {
  const c = getActiveCase();
  if (!Array.isArray(c.healthFormChecks)) {
    c.healthFormChecks = new Array(9).fill(false);
  }
  c.healthFormChecks[idx] = checked;
  persistState();
  renderAll();
}

function toggleEvidenceCheck(key, checked) {
  const c = getActiveCase();
  if (!c.evidenceChecks) c.evidenceChecks = {};
  c.evidenceChecks[key] = checked;
  persistState();
  renderAll();
}

function updateRemediation(key, val) {
  const c = getActiveCase();
  c.remediationPlan[key] = val;
  persistState();
}

function copyLetterToClipboard() {
  const c = getActiveCase();
  const text = generateMotivationalLetter(c);
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(() => {
      showToast('Motivational representation copied to clipboard.', 'emerald');
    }).catch(() => fallbackCopy(text));
  } else {
    fallbackCopy(text);
  }
}

function fallbackCopy(text) {
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.style.position = 'fixed';
  ta.style.opacity = '0';
  document.body.appendChild(ta);
  ta.select();
  try {
    document.execCommand('copy');
    showToast('Motivational representation copied to clipboard.', 'emerald');
  } catch (err) {
    showToast('Select the letter text manually to copy.', 'amber');
  }
  document.body.removeChild(ta);
}

function downloadDossierTxt() {
  const c = getActiveCase();
  const text = generateMotivationalLetter(c);
  const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const safeId = (c.studentNumber || 'student').replace(/[^a-zA-Z0-9_-]/g, '');
  a.href = url;
  a.download = `Wits_WRC_Appeal_${safeId}_2026_2027.txt`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  showToast('Downloaded WRC motivational letter & annexure schedule.', 'emerald');
}

function sendToConsultantQueue() {
  persistState();
  state.mode = 'track';
  renderAll();
  window.scrollTo(0, 0);
  showToast('Application queued for Faculty Specialist desk review.', 'emerald');
}

function toggleConsultantAnnexure(key, checked) {
  const c = getActiveCase();
  if (!c.consultantAudit) c.consultantAudit = { verifiedAnnexures: [], notes: '', oralSpeaker: 'student' };
  const set = new Set(c.consultantAudit.verifiedAnnexures || []);
  if (checked) set.add(key);
  else set.delete(key);
  c.consultantAudit.verifiedAnnexures = Array.from(set);
  persistState();
  renderAll();
}

function updateConsultantNotes(val) {
  const c = getActiveCase();
  if (!c.consultantAudit) c.consultantAudit = { verifiedAnnexures: [], notes: '', oralSpeaker: 'student' };
  c.consultantAudit.notes = val;
  persistState();
}

function saveConsultantFeedbackToast() {
  const c = getActiveCase();
  if (c.consultantAudit && c.consultantAudit.notes.trim()) {
    c.helpDesk.messages.push({
      sender: c.helpDesk.assignedDesk,
      time: 'Just now',
      text: c.consultantAudit.notes.trim()
    });
  }
  persistState();
  showToast('Specialist directives saved to Student Flow & correspondence log.', 'emerald');
}

function setOralSpeaker(who) {
  const c = getActiveCase();
  if (!c.consultantAudit) c.consultantAudit = { verifiedAnnexures: [], notes: '', oralSpeaker: 'student' };
  c.consultantAudit.oralSpeaker = who;
  persistState();
  renderAll();
}

function toggleQaCard(idx) {
  state.openQaIndex = state.openQaIndex === idx ? -1 : idx;
  renderConsultantView();
}

function toggleOralTimer() {
  if (state.timerRunning) {
    if (timerIntervalId) {
      clearInterval(timerIntervalId);
      timerIntervalId = null;
    }
    state.timerRunning = false;
    renderConsultantView();
    return;
  }
  if (timerIntervalId) {
    clearInterval(timerIntervalId);
    timerIntervalId = null;
  }
  if (state.timerSeconds <= 0) state.timerSeconds = 180;
  state.timerRunning = true;
  renderConsultantView();
  timerIntervalId = setInterval(() => {
    if (state.timerSeconds > 0) {
      state.timerSeconds -= 1;
      const el = document.getElementById('timerReadout');
      if (el) {
        const m = String(Math.floor(state.timerSeconds / 60)).padStart(2, '0');
        const s = String(state.timerSeconds % 60).padStart(2, '0');
        el.textContent = `${m}:${s}`;
      }
      if (state.timerSeconds === 0) {
        clearInterval(timerIntervalId);
        timerIntervalId = null;
        state.timerRunning = false;
        showToast('3-minute WRC-2 oral presentation limit reached.', 'amber');
        if (state.mode === 'consultant') renderConsultantView();
      }
    }
  }, 1000);
}

function resetOralTimer(rerender = true) {
  if (timerIntervalId) {
    clearInterval(timerIntervalId);
    timerIntervalId = null;
  }
  state.timerRunning = false;
  state.timerSeconds = 180;
  if (rerender && state.mode === 'consultant') renderConsultantView();
}

// Scroll-Following Curved & Vertical Progress Rail Controller (Governance & SIMS Progression Lists)
let scrollRailBound = false;
let scrollRailRaf = 0;

function syncBentRailGeometry(rail) {
  const svg = rail.querySelector('[data-bent-svg]');
  const track = rail.querySelector('[data-bent-track]');
  const progress = rail.querySelector('[data-bent-progress]');
  const anchors = rail.querySelectorAll('[data-bent-anchor]');
  if (!svg || !track || !progress || anchors.length < 2) return;

  const railRect = rail.getBoundingClientRect();
  if (railRect.height < 10) return;

  const pts = Array.from(anchors).map(a => {
    const r = a.getBoundingClientRect();
    return {
      cx: (r.left - railRect.left) + (r.width / 2),
      cy: (r.top - railRect.top) + (r.height / 2)
    };
  });

  let d = `M ${pts[0].cx.toFixed(1)} ${pts[0].cy.toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i];
    const p1 = pts[i + 1];
    const midY = (p0.cy + p1.cy) / 2;
    const bow = (i % 2 === 0 ? 12 : -12);
    const c1x = p0.cx + bow;
    const c2x = p1.cx - bow;
    d += ` C ${c1x.toFixed(1)} ${midY.toFixed(1)}, ${c2x.toFixed(1)} ${midY.toFixed(1)}, ${p1.cx.toFixed(1)} ${p1.cy.toFixed(1)}`;
  }

  const svgW = Math.max(72, Math.round(svg.getBoundingClientRect().width || 120));
  svg.setAttribute('viewBox', `0 0 ${svgW} ${Math.ceil(railRect.height)}`);
  track.setAttribute('d', d);
  progress.setAttribute('d', d);

  const totalLen = progress.getTotalLength ? progress.getTotalLength() : 0;
  rail._bentTotalLen = totalLen;
  rail._bentPts = pts;
  if (totalLen > 0) {
    progress.style.strokeDasharray = `${totalLen.toFixed(1)} ${totalLen.toFixed(1)}`;
  }
}

function updateScrollRails(forceGeometry = false) {
  scrollRailRaf = 0;
  const focalY = window.innerHeight * 0.56;

  // 1. Gently Bent SVG Curved Rails
  const bentRails = document.querySelectorAll('[data-bent-rail]');
  bentRails.forEach(rail => {
    if (forceGeometry || !rail._bentTotalLen || rail._bentLastHeight !== Math.round(rail.offsetHeight)) {
      syncBentRailGeometry(rail);
      rail._bentLastHeight = Math.round(rail.offsetHeight);
    }
    const progress = rail.querySelector('[data-bent-progress]');
    const orb = rail.querySelector('[data-bent-orb]');
    const orbHalo = rail.querySelector('[data-bent-orb-halo]');
    const steps = rail.querySelectorAll('[data-bent-step]');
    const anchors = rail.querySelectorAll('[data-bent-anchor]');
    const totalLen = rail._bentTotalLen || 0;

    if (progress && totalLen > 0 && anchors.length >= 2) {
      const firstR = anchors[0].getBoundingClientRect();
      const lastR = anchors[anchors.length - 1].getBoundingClientRect();
      const firstY = firstR.top + firstR.height / 2;
      const lastY = lastR.top + lastR.height / 2;
      const ratio = Math.max(0, Math.min(1, (focalY - firstY) / Math.max(1, lastY - firstY)));
      const drawLen = totalLen * ratio;
      progress.style.strokeDashoffset = (totalLen - drawLen).toFixed(1);

      if (progress.getPointAtLength) {
        const pt = progress.getPointAtLength(drawLen);
        if (orb) {
          orb.setAttribute('cx', pt.x.toFixed(1));
          orb.setAttribute('cy', pt.y.toFixed(1));
        }
        if (orbHalo) {
          orbHalo.setAttribute('cx', pt.x.toFixed(1));
          orbHalo.setAttribute('cy', pt.y.toFixed(1));
        }
      }
    }

    steps.forEach((stepEl, idx) => {
      const anchor = stepEl.querySelector('[data-bent-anchor]') || stepEl;
      const aRect = anchor.getBoundingClientRect();
      const reached = idx === 0 || (aRect.top + aRect.height / 2) <= focalY;
      stepEl.classList.toggle('is-active', reached);
    });
  });

  // 2. Fallback Straight Rails (if any remain on secondary views)
  const rails = document.querySelectorAll('[data-scroll-rail]');
  rails.forEach(rail => {
    const rect = rail.getBoundingClientRect();
    const usableHeight = Math.max(1, rect.height - 44);
    const fillEl = rail.querySelector('[data-rail-fill]');
    const dotEl = rail.querySelector('[data-rail-dot]');
    const steps = rail.querySelectorAll('[data-rail-step]');

    const rawPx = focalY - (rect.top + 22);
    const clampedPx = Math.max(0, Math.min(usableHeight, rawPx));

    if (fillEl) fillEl.style.height = `${clampedPx.toFixed(1)}px`;
    if (dotEl) dotEl.style.top = `${(22 + clampedPx).toFixed(1)}px`;

    steps.forEach((stepEl, idx) => {
      const sRect = stepEl.getBoundingClientRect();
      const reached = idx === 0 || (sRect.top + 32) <= focalY;
      stepEl.classList.toggle('is-active', reached);
    });
  });
}

function scheduleScrollRailUpdate() {
  if (!scrollRailRaf) {
    scrollRailRaf = window.requestAnimationFrame(() => updateScrollRails(false));
  }
}

function initScrollRails() {
  if (!scrollRailBound) {
    window.addEventListener('scroll', scheduleScrollRailUpdate, { passive: true });
    window.addEventListener('resize', () => {
      window.requestAnimationFrame(() => updateScrollRails(true));
    }, { passive: true });
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => updateScrollRails(true));
    }
    scrollRailBound = true;
  }
  updateScrollRails(true);
  setTimeout(() => updateScrollRails(true), 120);
}

// Boot
window.addEventListener('DOMContentLoaded', () => {
  loadSavedState();
  renderAll();
  initScrollRails();
  if (typeof initClientPortal === 'function') initClientPortal();
});
