// =========================================================================
// 6. CONSULTANT HELP-DESK CONSOLE & WRC-2 ORAL SIMULATOR
// =========================================================================
function generateOralScriptAndQa(c) {
  const totalYears = Number(c.yearsInCurrentFaculty || 0) + Number(c.priorWitsFacultyYears || 0);
  const failed = c.courses.filter(x => x.unitCode !== 'PASS' && x.unitCode !== 'PMP');
  const annexures = buildAnnexureList(c);

  const oralScript = `[0:00 – 0:35 | Greeting & Accountability]
"Good day Chairperson and members of the WRC-2 Committee. My name is ${c.name || 'the applicant'} (Student Number ${c.studentNumber || 'N/A'}), applying for readmission into Year of Study ${c.currentYos} of ${c.degreeName}. I accept full responsibility for not meeting minimum requirements in 2026, with ${c.coursesOutForGrad} course(s) remaining to complete my qualification."

[0:35 – 1:35 | Direct Rebuttal & Substantiated Extenuating Cause]
${c.overallCode === 'M1E' && c.wrc1RefusalReason ? `"First, to address the specific concern raised by WRC-1 (${c.wrc1RefusalReason}): I have rectified that gap directly in ${annexures.map(a => a.code).join(', ') || 'my attached annexures'}."` : `"Because I have reached ${c.overallCode} status (${totalYears} total years at Wits), I want to show clearly why 2026 was an anomaly backed by independent proof."`}
"During the critical 2026 assessment window, my performance in ${failed.map(x => x.code).join(', ') || 'my failed units'} was derailed by documented extenuating circumstances, substantiated via ${annexures.map(a => `${a.code} (${a.title.split('(')[0].trim()})`).join('; ') || 'independent third-party proof'}."

[1:35 – 2:35 | What Has Concretely Changed for 2027]
"Crucially, the barriers that disrupted 2026 have been stabilised for 2027: ${c.remediationPlan.stabilityFix || 'my health, accommodation, and 2027 funding are now confirmed'}. Academically, I have committed to ${c.remediationPlan.courseLoadPlan || 'a structured repeat load'} supported by ${c.remediationPlan.supportCommitment || 'weekly ADU and CCDU monitoring'}."

[2:35 – 3:00 | Acceptance of Strict Conditions]
"I respectfully ask the Committee for a final opportunity to complete my degree and willingly accept strict readmission conditions, including mandatory mid-year satisfactory progress verification. Thank you, Chairperson. I welcome your questions."`;

  const qaCards = [
    {
      q: '1. Dean / Chair: "What concrete evidence proves 2027 will not repeat 2026 if we readmit you?"',
      a: `Point directly to your verified change in circumstances (${c.remediationPlan.stabilityFix || 'confirmed 2027 housing, stabilised medical prognosis on Q9 of the Wits Health Form, and confirmed funding'}) plus your intra-year passing coursework (${c.annualAverage}% annual average) showing academic capability prior to crisis.`
    },
    {
      q: '2. Academic Panel Member: "Why did you not cancel before 30 September (Rule G5.9) or file a deferred exam within 3 days?"',
      a: c.whyNoHelpExplanation.trim()
        ? `Give your candid, non-defensive factual timeline: "${c.whyNoHelpExplanation.trim()}"`
        : 'Explain objectively when the crisis struck relative to the 30 September cancellation cutoff and why acute illness, bereavement travel, or expectation of recovery prevented a 3-day deferred filing.'
    },
    {
      q: `3. WRC-1 Observer / ADU Adviser: "You have spent ${totalYears} year(s) at Wits (${c.coursesOutForGrad} course(s) left). How will you fund 2027 and handle mid-year conditions?"`,
      a: `${c.fundingConfirmed2027 ? 'Confirm that explicit 2027 Proof of Funding is in the pack (Section 4.10.3(m)).' : 'URGENT: Secure and present written 2027 funding confirmation before the hearing.'} Explicitly state that you understand a conditional readmission (M2C) may carry a mid-year progress gate where failure triggers automatic exclusion without returning to WRC.`
    },
    {
      q: '4. CCDU / Counselling Member (Non-Voting): "What ongoing support structure do you have in place from Week 1 of Term 1?"',
      a: `Detail your scheduled routine: "${c.remediationPlan.supportCommitment || 'booked CCDU check-ins, medical treatment compliance, and weekly ADU tutorials'}", showing proactive scheduling rather than vague promises.`
    }
  ];

  return { oralScript, qaCards };
}

function renderConsultantView() {
  const c = getActiveCase();
  const calib = evaluateConsultantCalibration(c);
  const boe = evaluatePreWrcBoeAudit(c);
  const annexures = buildAnnexureList(c);
  const bill = calculateBilling(c);
  const { oralScript, qaCards } = generateOralScriptAndQa(c);
  const audit = c.consultantAudit || { verifiedAnnexures: [], notes: '', peerRepReady: false, oralSpeaker: 'student' };

  const mins = String(Math.floor(state.timerSeconds / 60)).padStart(2, '0');
  const secs = String(state.timerSeconds % 60).padStart(2, '0');

  document.getElementById('consultantContent').innerHTML = `
    <div class="corp-panel-top-navy p-5 sm:p-6 space-y-5 bg-white">
      <div class="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3.5">
        <div>
          <div class="text-[11px] font-bold uppercase tracking-[0.1em] wits-gold-text">Internal Specialist Console</div>
          <h2 class="font-corporate-serif text-base sm:text-lg font-bold wits-navy-text mt-0.5">Faculty Desk Queue, Matter Lifecycle &amp; Fee Clearance</h2>
        </div>
        <button type="button" onclick="switchMode('student')" class="btn-corp-neutral px-3.5 py-2 text-xs font-semibold tap-target">
          Edit Active Case in Student Flow
        </button>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-3 gap-3.5">
        ${state.cases.map(item => {
          const m = computeReadinessMetrics(item);
          const b = calculateBilling(item);
          const active = item.id === c.id;
          const p = PROGRESSION_CODES[item.overallCode] || PROGRESSION_CODES.MRNM;
          return `
            <button type="button" onclick="selectCase('${escapeHtml(item.id)}')" class="text-left p-4 border transition bg-white ${active ? 'border-2 border-[#002855]' : 'border-slate-200 hover:bg-slate-50'}" style="border-radius: 2px;">
              <div class="flex items-center justify-between gap-2">
                <span class="font-corporate-mono text-xs font-semibold wits-navy-text">${escapeHtml(item.ticketRef)}</span>
                <span class="font-corporate-mono text-[11px] font-semibold px-2 py-0.5 border ${p.badge}">${escapeHtml(item.overallCode)}</span>
              </div>
              <div class="text-sm font-bold text-slate-900 mt-1.5 truncate">${escapeHtml(item.name || 'Unnamed Student')}</div>
              <div class="text-xs text-slate-500 truncate">${escapeHtml(item.faculty)} &bull; Stage ${item.helpDesk.stage}/6</div>
              <div class="flex items-center justify-between mt-3 pt-2 border-t border-slate-100 text-xs">
                <span class="font-medium text-slate-700">Readiness: ${m.score}%</span>
                <span class="font-corporate-mono text-[11px] font-semibold ${item.helpDesk.paymentStatus === 'Unpaid' ? 'text-rose-800' : 'text-emerald-800'}">R${b.net} (${escapeHtml(item.helpDesk.paymentStatus)})</span>
              </div>
            </button>
          `;
        }).join('')}
      </div>

      <div class="p-4 bg-slate-50 border border-slate-200 grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
        <div>
          <label class="block text-xs font-bold text-slate-700 mb-1" for="inpAdminStage">Advance Matter Stage (${escapeHtml(c.ticketRef)})</label>
          <select id="inpAdminStage" onchange="adminSetTicketStage(Number(this.value))" class="corp-input w-full px-3 py-2 text-xs tap-target">
            ${TICKET_STAGES.map(st => `<option value="${st.stage}" ${c.helpDesk.stage === st.stage ? 'selected' : ''}>Stage ${st.stage}: ${escapeHtml(st.title)}</option>`).join('')}
          </select>
        </div>
        <div>
          <label class="block text-xs font-bold text-slate-700 mb-1" for="inpAdminPayStatus">Invoice Status (R ${bill.net}.00)</label>
          <select id="inpAdminPayStatus" onchange="adminSetPaymentStatus(this.value)" class="corp-input w-full px-3 py-2 text-xs tap-target">
            ${['Unpaid', 'Pending EFT Check', 'Waiver Applied', 'Paid'].map(st => `<option value="${st}" ${c.helpDesk.paymentStatus === st ? 'selected' : ''}>${st}</option>`).join('')}
          </select>
        </div>
        <div>
          <button type="button" onclick="switchMode('track')" class="btn-corp-primary w-full px-3.5 py-2.5 text-xs font-semibold tap-target">
            Open Student Tracker &amp; Billing &rarr;
          </button>
        </div>
      </div>
    </div>

    <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <div class="lg:col-span-6 space-y-6">
        <div class="corp-panel-top-gold p-5 space-y-3 bg-white">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <span class="text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 bg-[#002855] text-white">
              Internal Calibration Firewall (Never Exported to Letter)
            </span>
            <span class="font-corporate-mono text-xs font-semibold text-slate-500">YOS ${c.currentYos} &bull; Wits Yr ${calib.totalWitsYears} &rarr; ${calib.nextWitsYear}</span>
          </div>
          <div class="p-3 border font-bold text-xs sm:text-sm ${calib.badge}">
            ${escapeHtml(calib.tier)}
          </div>
          <ul class="list-disc pl-5 text-xs text-slate-700 space-y-1.5 leading-relaxed">
            ${calib.notes.map(n => `<li>${escapeHtml(n)}</li>`).join('')}
          </ul>
          ${boe.length > 0 ? `
            <div class="pt-2 border-t border-slate-200 space-y-1.5">
              <div class="text-xs font-bold wits-navy-text">Pre-WRC BoE &amp; SIMS Unit Flags (${boe.length}):</div>
              ${boe.map(f => `<div class="text-xs text-slate-600">&bull; <strong>${escapeHtml(f.title)}:</strong> ${escapeHtml(f.detail)}</div>`).join('')}
            </div>
          ` : ''}
        </div>

        <div class="corp-panel p-5 space-y-4 bg-white">
          <h3 class="font-corporate-serif text-sm sm:text-base font-bold wits-navy-text">Annexure Audit &amp; Specialist Instructions</h3>
          ${annexures.length === 0 ? `
            <p class="text-xs text-slate-500 bg-slate-50 p-3 border border-slate-200">No annexures ticked by applicant yet.</p>
          ` : `
            <div class="space-y-2">
              ${annexures.map(a => {
                const verified = (audit.verifiedAnnexures || []).includes(a.key);
                return `
                  <label class="flex items-start gap-2.5 p-2.5 border cursor-pointer text-xs bg-white ${verified ? 'border-emerald-500 text-emerald-950 font-medium' : 'border-slate-200 text-slate-700'}">
                    <input type="checkbox" ${verified ? 'checked' : ''} onchange="toggleConsultantAnnexure('${a.key}', this.checked)" class="mt-0.5 w-4 h-4" />
                    <span><strong>${escapeHtml(a.code)}:</strong> ${escapeHtml(a.title)}</span>
                  </label>
                `;
              }).join('')}
            </div>
          `}

          <div>
            <label class="block text-xs font-bold text-slate-700 mb-1" for="inpConsultantNotes">Specialist Directives (Syncs to Student Flow &amp; Correspondence Log)</label>
            <textarea id="inpConsultantNotes" rows="3" oninput="updateConsultantNotes(this.value)" placeholder="Record required evidentiary fixes or oral hearing strategy..." class="corp-input w-full px-3 py-2 text-xs sm:text-sm">${escapeHtml(audit.notes || '')}</textarea>
          </div>
          <button type="button" onclick="saveConsultantFeedbackToast()" class="btn-corp-primary px-4 py-2.5 text-xs font-semibold tap-target">
            Save Audit Feedback to Student Profile
          </button>
        </div>
      </div>

      <div class="lg:col-span-6 space-y-6">
        <div class="corp-panel p-5 space-y-4 bg-white">
          <div class="border-b border-slate-200 pb-3">
            <h3 class="font-corporate-serif text-sm sm:text-base font-bold wits-navy-text">WRC-2 In-Person Oral Hearing Simulator (Sec 4.2, 4.4 &amp; 4.9)</h3>
            <p class="text-xs text-slate-500 mt-0.5">Preparation protocol for M1E appeals and MRNL (N+2) hearings (13–22 January 2027).</p>
          </div>

          <div>
            <div class="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-2">Statutory Six-Member WRC-2 Committee Composition</div>
            <div class="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
              <div class="p-2.5 border-2 border-[#002855] wits-navy-text font-bold">1. Dean / Nominee (Chair)</div>
              <div class="p-2.5 border border-slate-200 text-slate-800 font-medium">2. Home-Faculty Academic</div>
              <div class="p-2.5 border border-slate-200 text-slate-800 font-medium">3. External-Faculty Academic</div>
              <div class="p-2.5 border border-slate-200 text-slate-800 font-medium">4. Student Council / SRC Rep</div>
              <div class="p-2.5 border border-slate-200 text-slate-600">5. CCDU Staff (Non-Voting)</div>
              <div class="p-2.5 border border-slate-200 text-slate-600">6. WRC-1 Observer (Non-Voting)</div>
            </div>
          </div>

          <div class="p-3.5 bg-slate-50 border border-slate-200 space-y-2 text-xs text-slate-700">
            <div class="font-bold wits-navy-text">WRC-2 Appearance Rules (Sections 4.4.2, 4.9.1 &amp; 4.9.4):</div>
            <p>&bull; <strong>Mandatory Personal Appearance:</strong> External legal counsel or consultants cannot attend. Absence at the scheduled slot leaves WRC-1 final.</p>
            <p>&bull; <strong>Registered Peer Accompaniment:</strong> Optional accompaniment is restricted to a currently registered Wits student in good standing (not on WRC-1). Only one speaker may deliver the brief oral presentation.</p>
            <div class="flex flex-wrap items-center gap-2 pt-1">
              <span class="font-bold wits-navy-text">Oral Presenter:</span>
              <button type="button" onclick="setOralSpeaker('student')" class="px-2.5 py-1 text-xs font-semibold border ${audit.oralSpeaker !== 'peer' ? 'bg-[#002855] text-white border-[#002855]' : 'bg-white border-slate-300'}">Applicant Speaks Directly</button>
              <button type="button" onclick="setOralSpeaker('peer')" class="px-2.5 py-1 text-xs font-semibold border ${audit.oralSpeaker === 'peer' ? 'bg-[#002855] text-white border-[#002855]' : 'bg-white border-slate-300'}">Registered Peer Rep Speaks</button>
            </div>
          </div>

          <div class="corp-panel-top-navy p-4 bg-white flex flex-wrap items-center justify-between gap-3">
            <div>
              <div class="text-[11px] uppercase tracking-wider text-slate-500 font-semibold">3-Minute Oral Presentation Clock</div>
              <div class="font-corporate-mono text-2xl font-bold wits-navy-text" id="timerReadout">${mins}:${secs}</div>
            </div>
            <div class="flex items-center gap-2">
              <button type="button" onclick="toggleOralTimer()" class="btn-corp-primary px-3.5 py-2 text-xs font-semibold tap-target">
                ${state.timerRunning ? 'Pause' : 'Start Rehearsal'}
              </button>
              <button type="button" onclick="resetOralTimer()" class="btn-corp-neutral px-3 py-2 text-xs font-semibold tap-target">
                Reset (03:00)
              </button>
            </div>
          </div>

          <div>
            <div class="text-xs font-bold text-slate-700 mb-1">Structured 3-Minute Oral Presentation Script</div>
            <pre class="whitespace-pre-wrap font-sans text-xs leading-relaxed bg-slate-50 border border-slate-200 p-3.5 text-slate-800 max-h-56 overflow-y-auto">${escapeHtml(oralScript)}</pre>
          </div>

          <div class="space-y-2">
            <div class="text-xs font-bold text-slate-700">Anticipated WRC-2 Committee Questions</div>
            ${qaCards.map((card, idx) => {
              const open = state.openQaIndex === idx;
              return `
                <div class="border border-slate-200 bg-white">
                  <button type="button" onclick="toggleQaCard(${idx})" class="w-full text-left px-3.5 py-2.5 bg-white hover:bg-slate-50 flex items-center justify-between gap-2 text-xs font-semibold wits-navy-text tap-target">
                    <span>${escapeHtml(card.q)}</span>
                    <span class="text-slate-500 shrink-0">${open ? 'Hide' : 'View'}</span>
                  </button>
                  ${open ? `
                    <div class="p-3.5 bg-slate-50 text-xs text-slate-700 leading-relaxed border-t border-slate-200">
                      ${escapeHtml(card.a)}
                    </div>
                  ` : ''}
                </div>
              `;
            }).join('')}
          </div>
        </div>
      </div>
    </div>
  `;
  refreshIcons();
}

