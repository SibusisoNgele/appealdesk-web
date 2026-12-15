// =========================================================================
// DEDICATED ADMIN PORTAL APPLICATION (/admin)
// Manage all clients, inspect profile summaries, update stages, send forms
// & follow-up questions, review uploads, and publish final PDF packs.
// =========================================================================

const adminState = {
  authenticated: false,
  admin: null,
  config: null,
  stages: [],
  stats: null,
  clients: [],
  search: '',
  stageFilter: 'all',
  facultyFilter: 'all',
  selectedCaseId: null,
  selectedProfile: null,
  draftForms: [],
  draftQuestions: [],
  agentMessageDraft: '',
  busy: false,
  error: '',
};

function esc(val) {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function showAdminToast(msg, tone = 'navy') {
  const host = document.getElementById('adminToastContainer');
  if (!host) return;
  const palette = tone === 'emerald'
    ? 'bg-emerald-900 text-white border-emerald-700'
    : tone === 'amber'
      ? 'bg-amber-900 text-white border-amber-700'
      : 'bg-[#002855] text-white border-[#0d4785]';
  const el = document.createElement('div');
  el.className = `pointer-events-auto px-4 py-3 rounded-xl border shadow-lg text-sm font-medium ${palette}`;
  el.textContent = msg;
  host.appendChild(el);
  setTimeout(() => el.remove(), 4200);
}

async function adminApi(url, options = {}) {
  const opts = {
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  };
  const res = await fetch(url, opts);
  const data = await res.json().catch(() => ({ ok: false, error: 'Invalid JSON response.' }));
  if (!res.ok) {
    throw new Error(data.error || `Admin request failed (${res.status})`);
  }
  return data;
}

function refreshAdminIcons() {
  if (window.lucide && typeof window.lucide.createIcons === 'function') {
    window.lucide.createIcons();
  }
}

async function bootAdminPortal() {
  try {
    const pub = await adminApi('/api/config/public');
    adminState.config = pub;
    renderIntegrationStatusBar(pub);
  } catch (_) {}

  try {
    const me = await adminApi('/api/admin/me');
    if (me.ok && me.admin) {
      adminState.authenticated = true;
      adminState.admin = me.admin;
      adminState.stages = me.stages || [];
      adminState.config = me.config || adminState.config;
      renderIntegrationStatusBar(adminState.config);
      await loadAdminClients();
      return;
    }
  } catch (_) {}
  renderAdminApp();
}

function renderIntegrationStatusBar(cfg) {
  const bar = document.getElementById('adminIntegrationBar');
  if (!bar || !cfg) return;
  bar.textContent = `DB: ${(cfg.databaseMode || 'sqlite').toUpperCase()}  |  Gmail SMTP: ${cfg.gmailConfigured ? 'Connected' : 'Local Preview (.env)'}  |  Google OAuth: ${cfg.googleConfigured ? 'Connected' : 'Pending .env'}  |  Yoco: ${cfg.yocoConfigured ? (cfg.yocoTestMode ? 'Sandbox' : 'Live') : 'Test Mode (.env)'}`;
}

async function handleAdminLogin(ev) {
  ev.preventDefault();
  adminState.busy = true;
  adminState.error = '';
  const email = document.getElementById('adminLoginEmail').value.trim();
  const password = document.getElementById('adminLoginPassword').value;
  renderAdminApp();
  try {
    const res = await adminApi('/api/admin/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    adminState.authenticated = true;
    adminState.admin = res.admin;
    showAdminToast(`Signed in as ${res.admin.full_name}`, 'emerald');
    await loadAdminClients();
  } catch (err) {
    adminState.error = err.message;
  } finally {
    adminState.busy = false;
    renderAdminApp();
  }
}

async function handleAdminLogout() {
  try {
    await adminApi('/api/admin/logout', { method: 'POST' });
  } catch (_) {}
  adminState.authenticated = false;
  adminState.admin = null;
  adminState.selectedCaseId = null;
  adminState.selectedProfile = null;
  renderAdminApp();
}

async function loadAdminClients() {
  try {
    const res = await adminApi('/api/admin/clients');
    adminState.stats = res.stats;
    adminState.clients = res.clients || [];
    adminState.stages = res.stages || adminState.stages;
    if (res.config) {
      adminState.config = res.config;
      renderIntegrationStatusBar(res.config);
    }
  } catch (err) {
    showAdminToast(err.message, 'amber');
  }
  renderAdminApp();
}

async function openClientProfile(caseId) {
  adminState.busy = true;
  adminState.selectedCaseId = caseId;
  renderAdminApp();
  try {
    const res = await adminApi(`/api/admin/clients/${caseId}`);
    adminState.selectedProfile = res.profile;
    syncAdminDraftEditors(res.profile);
  } catch (err) {
    showAdminToast(err.message, 'amber');
    adminState.selectedCaseId = null;
  } finally {
    adminState.busy = false;
    renderAdminApp();
  }
}

function syncAdminDraftEditors(profile) {
  const c = profile?.case;
  if (!c) return;
  adminState.draftForms = Array.isArray(c.agent_forms) ? JSON.parse(JSON.stringify(c.agent_forms)) : [];
  adminState.draftQuestions = Array.isArray(c.agent_questions) ? JSON.parse(JSON.stringify(c.agent_questions)) : [];
  adminState.agentMessageDraft = `Hi ${profile.user.full_name}, I have reviewed your ${c.diagnostic?.faculty_name || ''} (${c.diagnostic?.code || ''}) application. Please fill and upload the required forms listed below and answer my follow-up questions so I can finalise your tailored Appeal Letter and Compiled Application Pack.`;
}

function backToClientsList() {
  adminState.selectedCaseId = null;
  adminState.selectedProfile = null;
  loadAdminClients();
}

function renderAdminApp() {
  const headerActions = document.getElementById('adminHeaderActions');
  const root = document.getElementById('adminAppRoot');
  if (!root) return;

  if (!adminState.authenticated) {
    headerActions.innerHTML = `<a href="/" class="btn-corp-neutral px-3.5 py-2 text-xs sm:text-sm font-semibold">Client Website &rarr;</a>`;
    root.innerHTML = buildAdminLoginHtml();
    refreshAdminIcons();
    return;
  }

  headerActions.innerHTML = `
    <span class="text-xs sm:text-sm text-slate-600 hidden md:inline">${esc(adminState.admin?.email || '')}</span>
    <button type="button" onclick="${adminState.selectedCaseId ? `openClientProfile(${adminState.selectedCaseId})` : 'loadAdminClients()'}" class="btn-corp-neutral px-3.5 py-2 text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5">
      <i data-lucide="refresh-cw" class="w-4 h-4"></i>
      <span>Refresh</span>
    </button>
    <button type="button" onclick="handleAdminLogout()" class="btn-corp-secondary px-3.5 py-2 text-xs sm:text-sm font-semibold">Sign Out</button>
  `;

  if (adminState.selectedCaseId && adminState.selectedProfile) {
    root.innerHTML = buildAdminClientProfileHtml(adminState.selectedProfile);
  } else {
    root.innerHTML = buildAdminDashboardHtml();
  }
  refreshAdminIcons();
}

function buildAdminLoginHtml() {
  return `
    <div class="max-w-lg mx-auto editorial-gradient-surface p-8 sm:p-10 space-y-6 mt-6">
      <div class="space-y-2 text-center">
        <span class="inline-block px-3 py-1 rounded-full bg-sky-100 text-[#002855] text-xs font-bold">Staff &amp; Specialist Access</span>
        <h1 class="font-corporate-serif text-2xl sm:text-3xl font-semibold wits-navy-text">Dedicated Admin Portal Sign In</h1>
        <p class="text-sm text-slate-600">Manage all student clients, view executive case summaries, update appeal stages, send forms &amp; follow-up questions, and deliver final PDF packages.</p>
      </div>

      ${adminState.error ? `<div class="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-900 text-sm">${esc(adminState.error)}</div>` : ''}

      <form onsubmit="handleAdminLogin(event)" class="bg-white rounded-2xl border border-slate-200 p-6 space-y-4 shadow-sm">
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1" for="adminLoginEmail">Admin Email</label>
          <input id="adminLoginEmail" type="email" required value="admin@appealdesk.co.za" class="corp-input w-full px-3.5 py-2.5 text-sm rounded-lg" />
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1" for="adminLoginPassword">Password</label>
          <input id="adminLoginPassword" type="password" required placeholder="Enter admin password" class="corp-input w-full px-3.5 py-2.5 text-sm rounded-lg" />
        </div>
        <button type="submit" ${adminState.busy ? 'disabled' : ''} class="w-full btn-corp-primary py-3 text-sm font-semibold tap-target">
          ${adminState.busy ? 'Signing In...' : 'Open Admin Portal &rarr;'}
        </button>
        <p class="text-[11.5px] text-slate-500 text-center">
          Configured via <code class="font-corporate-mono">ADMIN_EMAIL</code> &amp; <code class="font-corporate-mono">ADMIN_PASSWORD</code> in <code class="font-corporate-mono">.env</code> / Vercel Settings.
        </p>
      </form>
    </div>
  `;
}

function buildAdminDashboardHtml() {
  const st = adminState.stats || { total: 0, paid: 0, in_review: 0, final_ready: 0, revenue_zar: 0 };
  const q = adminState.search.trim().toLowerCase();
  const filtered = (adminState.clients || []).filter(cl => {
    if (adminState.stageFilter !== 'all' && cl.stage !== adminState.stageFilter) return false;
    if (adminState.facultyFilter !== 'all' && cl.faculty !== adminState.facultyFilter) return false;
    if (q) {
      const hay = `${cl.full_name} ${cl.email} ${cl.ticket_ref} ${cl.faculty_name} ${cl.sims_code} ${cl.assigned_agent_name}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  return `
    <div class="space-y-6">
      <!-- Top KPI Metrics -->
      <div class="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <div class="corp-panel p-5">
          <div class="text-xs font-semibold text-slate-500">Total Clients</div>
          <div class="text-2xl font-bold wits-navy-text tabular-nums mt-1">${st.total}</div>
        </div>
        <div class="corp-panel p-5">
          <div class="text-xs font-semibold text-slate-500">Paid / Waived</div>
          <div class="text-2xl font-bold text-emerald-700 tabular-nums mt-1">${st.paid}</div>
        </div>
        <div class="corp-panel p-5">
          <div class="text-xs font-semibold text-slate-500">In Agent Review</div>
          <div class="text-2xl font-bold text-[#0d4785] tabular-nums mt-1">${st.in_review}</div>
        </div>
        <div class="corp-panel p-5">
          <div class="text-xs font-semibold text-slate-500">Final PDFs Ready</div>
          <div class="text-2xl font-bold text-indigo-700 tabular-nums mt-1">${st.final_ready}</div>
        </div>
        <div class="corp-panel p-5 col-span-2 lg:col-span-1">
          <div class="text-xs font-semibold text-slate-500">Settled Revenue</div>
          <div class="text-2xl font-bold wits-navy-text tabular-nums mt-1">R ${st.revenue_zar}</div>
        </div>
      </div>

      <!-- Filter & Search Controls -->
      <div class="corp-panel p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div class="flex flex-wrap items-center gap-3 flex-1">
          <input type="text" value="${esc(adminState.search)}" oninput="adminState.search = this.value; renderAdminApp();" placeholder="Search client name, email, ticket ref, or SIMS code..." class="corp-input px-3.5 py-2 text-sm rounded-lg w-full sm:w-80" />
          <select onchange="adminState.stageFilter = this.value; renderAdminApp();" class="corp-input px-3 py-2 text-sm rounded-lg">
            <option value="all">All 8 Stages</option>
            ${(adminState.stages || []).map(s => `<option value="${s.key}" ${adminState.stageFilter === s.key ? 'selected' : ''}>${s.order}. ${esc(s.label)}</option>`).join('')}
          </select>
          <select onchange="adminState.facultyFilter = this.value; renderAdminApp();" class="corp-input px-3 py-2 text-sm rounded-lg">
            <option value="all">All 5 Faculties</option>
            <option value="Science" ${adminState.facultyFilter === 'Science' ? 'selected' : ''}>Science</option>
            <option value="CLM" ${adminState.facultyFilter === 'CLM' ? 'selected' : ''}>CLM</option>
            <option value="EBE" ${adminState.facultyFilter === 'EBE' ? 'selected' : ''}>EBE</option>
            <option value="Humanities" ${adminState.facultyFilter === 'Humanities' ? 'selected' : ''}>Humanities</option>
            <option value="HealthSciences" ${adminState.facultyFilter === 'HealthSciences' ? 'selected' : ''}>Health Sciences</option>
          </select>
        </div>
        <div class="text-xs font-semibold text-slate-500">Showing ${filtered.length} of ${adminState.clients.length} client profiles</div>
      </div>

      <!-- All Clients Directory Table -->
      <div class="corp-panel overflow-hidden">
        <div class="overflow-x-auto">
          <table class="w-full text-left border-collapse text-sm">
            <thead>
              <tr class="bg-[#002855] text-white text-xs uppercase tracking-wider">
                <th class="px-4 py-3.5">Client &amp; Reference</th>
                <th class="px-4 py-3.5">Faculty &amp; SIMS</th>
                <th class="px-4 py-3.5">Current Stage</th>
                <th class="px-4 py-3.5">Payment / Plan</th>
                <th class="px-4 py-3.5">Assigned Agent</th>
                <th class="px-4 py-3.5 text-right">Manage</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-200 bg-white">
              ${filtered.map(cl => `
                <tr onclick="openClientProfile(${cl.case_id})" class="hover:bg-sky-50/60 cursor-pointer transition">
                  <td class="px-4 py-3.5">
                    <div class="font-semibold wits-navy-text">${esc(cl.full_name)}</div>
                    <div class="text-xs text-slate-500">${esc(cl.email)} &middot; <span class="font-corporate-mono text-[#0d4785]">${esc(cl.ticket_ref)}</span></div>
                  </td>
                  <td class="px-4 py-3.5">
                    <div class="font-medium text-slate-800">${esc(cl.faculty_name)}</div>
                    <div class="text-xs text-slate-500"><span class="font-corporate-mono font-bold text-[#002855]">${esc(cl.sims_code)}</span> &middot; Cutoff: ${esc(cl.cutoff)}</div>
                  </td>
                  <td class="px-4 py-3.5">
                    <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${cl.stage === 'final_ready' ? 'bg-emerald-100 text-emerald-900' : cl.stage_order >= 4 ? 'bg-sky-100 text-[#0b4f8a]' : 'bg-amber-100 text-amber-900'}">
                      <span>Stage ${cl.stage_order}/8:</span>
                      <span>${esc(cl.stage_label)}</span>
                    </span>
                  </td>
                  <td class="px-4 py-3.5">
                    <div class="font-semibold ${cl.payment_status === 'Paid' || cl.payment_status === 'Waiver Applied' ? 'text-emerald-700' : 'text-amber-700'}">${esc(cl.payment_status)}</div>
                    <div class="text-xs text-slate-500 tabular-nums">${cl.plan_tier ? `${cl.plan_tier.toUpperCase()} &middot; R ${cl.net_amount_zar}` : 'No plan yet'}</div>
                  </td>
                  <td class="px-4 py-3.5 text-xs sm:text-sm text-slate-700">${esc(cl.assigned_agent_name)}</td>
                  <td class="px-4 py-3.5 text-right">
                    <button type="button" onclick="event.stopPropagation(); openClientProfile(${cl.case_id});" class="btn-corp-primary px-3.5 py-1.5 text-xs font-semibold">Open Profile &rarr;</button>
                  </td>
                </tr>
              `).join('') || `<tr><td colspan="6" class="px-6 py-10 text-center text-slate-500">No clients match the selected filters.</td></tr>`}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `;
}

function buildAdminClientProfileHtml(p) {
  const u = p.user;
  const c = p.case;
  const diag = c.diagnostic || {};
  const stages = p.stages || [];
  const files = p.files || [];
  const emails = p.emails || [];
  const messages = p.messages || [];

  return `
    <div class="space-y-6">
      <!-- Top Back Bar & Profile Header -->
      <div class="editorial-gradient-surface p-6 sm:p-8 space-y-5">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <button type="button" onclick="backToClientsList()" class="btn-corp-neutral px-3.5 py-2 text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5">
            <span>&larr; Back to All Clients</span>
          </button>
          <div class="flex flex-wrap items-center gap-2">
            <a href="/api/admin/clients/${c.id}/pdf/case-summary" class="btn-corp-neutral px-3 py-1.5 text-xs font-semibold">Case Summary PDF &darr;</a>
            <a href="/api/admin/clients/${c.id}/pdf/appeal-letter" class="btn-corp-neutral px-3 py-1.5 text-xs font-semibold">Appeal Letter PDF &darr;</a>
            <a href="/api/admin/clients/${c.id}/pdf/compiled-pack" class="btn-corp-primary px-3 py-1.5 text-xs font-semibold">Compiled Pack PDF &darr;</a>
            <a href="/api/admin/clients/${c.id}/pdf/receipt" class="btn-corp-neutral px-3 py-1.5 text-xs font-semibold">Receipt PDF &darr;</a>
          </div>
        </div>

        <div class="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200/80 pb-4">
          <div>
            <div class="flex flex-wrap items-center gap-2 text-xs">
              <span class="font-corporate-mono font-bold px-2.5 py-0.5 rounded-full bg-[#002855] text-white">${esc(c.ticket_ref)}</span>
              <span class="px-2.5 py-0.5 rounded-full font-semibold ${c.is_paid ? 'bg-emerald-100 text-emerald-900' : 'bg-amber-100 text-amber-900'}">${esc(c.payment_status)} (R ${c.net_amount_zar})</span>
              <span class="px-2.5 py-0.5 rounded-full font-semibold bg-sky-100 text-[#0b4f8a]">Stage ${c.stage_order}/8: ${esc(c.stage_label)}</span>
            </div>
            <h1 class="font-corporate-serif text-2xl font-semibold wits-navy-text mt-1.5">${esc(u.full_name)}</h1>
            <p class="text-sm text-slate-600">${esc(u.email)} ${u.phone ? `&middot; ${esc(u.phone)}` : ''} &middot; ${esc(diag.faculty_name)} (${esc(diag.code)}) &middot; Cutoff: <strong>${esc(diag.cutoff)}</strong></p>
          </div>
        </div>

        <!-- 8-Stage Visual Pipeline -->
        <div class="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2">
          ${stages.map(st => {
            const done = c.stage_order > st.order;
            const cur = c.stage_order === st.order;
            return `
              <div class="p-2.5 rounded-xl border text-left ${cur ? 'bg-[#002855] text-white border-[#002855]' : done ? 'bg-emerald-50 text-emerald-950 border-emerald-200' : 'bg-white/75 text-slate-500 border-slate-200'}">
                <div class="text-[11px] font-bold">0${st.order} ${done ? '&#10003;' : ''}</div>
                <div class="text-xs font-semibold mt-0.5 leading-snug">${esc(st.label)}</div>
              </div>
            `;
          }).join('')}
        </div>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <!-- Left Column: Profile Summary, Stage Control, Forms & Questions -->
        <div class="lg:col-span-7 space-y-6">
          <!-- 1. Executive Profile Summary -->
          <section class="corp-panel p-6 space-y-3">
            <h2 class="font-corporate-serif text-lg font-semibold wits-navy-text">Executive Profile Summary &amp; Diagnostic</h2>
            <pre class="whitespace-pre-wrap font-sans text-sm text-slate-700 leading-relaxed bg-slate-50 border border-slate-200 rounded-xl p-4">${esc(c.case_summary_text || diag.summary_text)}</pre>
            ${c.application?.circumstanceNarrative ? `
              <div class="text-sm space-y-1 pt-1">
                <div class="font-semibold wits-navy-text text-xs uppercase tracking-wide">Client 2026 Narrative</div>
                <p class="text-slate-600 leading-relaxed">${esc(c.application.circumstanceNarrative)}</p>
              </div>
            ` : ''}
            ${c.application?.remediationPlan ? `
              <div class="text-sm space-y-1 pt-1">
                <div class="font-semibold wits-navy-text text-xs uppercase tracking-wide">Client 2027 Remediation Plan</div>
                <p class="text-slate-600 leading-relaxed">${esc(c.application.remediationPlan)}</p>
              </div>
            ` : ''}
          </section>

          <!-- 2. Update Client Stage & Status -->
          <form onsubmit="handleAdminUpdateStage(event)" class="corp-panel p-6 space-y-4">
            <h2 class="font-corporate-serif text-lg font-semibold wits-navy-text">Update Client Stage, Agent &amp; Status</h2>
            <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label class="block text-xs font-semibold text-slate-700 mb-1">Stage</label>
                <select id="admStageSelect" class="corp-input w-full px-3 py-2 text-sm rounded-lg">
                  ${stages.map(s => `<option value="${s.key}" ${c.stage === s.key ? 'selected' : ''}>${s.order}. ${esc(s.label)}</option>`).join('')}
                </select>
              </div>
              <div>
                <label class="block text-xs font-semibold text-slate-700 mb-1">Assigned Specialist Agent</label>
                <input id="admAgentName" type="text" value="${esc(c.assigned_agent_name)}" class="corp-input w-full px-3 py-2 text-sm rounded-lg" />
              </div>
              <div>
                <label class="block text-xs font-semibold text-slate-700 mb-1">Payment Status</label>
                <select id="admPayStatus" class="corp-input w-full px-3 py-2 text-sm rounded-lg">
                  ${['Unpaid', 'Pending Yoco', 'Paid', 'Waiver Applied'].map(ps => `<option value="${ps}" ${c.payment_status === ps ? 'selected' : ''}>${ps}</option>`).join('')}
                </select>
              </div>
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-700 mb-1">Live Status Note (Visible in Client Profile)</label>
              <input id="admStatusNote" type="text" value="${esc(c.status_note)}" class="corp-input w-full px-3.5 py-2 text-sm rounded-lg" />
            </div>
            <button type="submit" class="btn-corp-primary px-5 py-2.5 text-sm font-semibold">Save Stage &amp; Status Update</button>
          </form>

          <!-- 3. Contact Client: Forms, Documents & Follow-Up Questions -->
          <form onsubmit="handleAdminContactClient(event)" class="corp-panel p-6 space-y-4">
            <div>
              <h2 class="font-corporate-serif text-lg font-semibold wits-navy-text">Contact Client: Required Forms, Documents &amp; Follow-Up Questions</h2>
              <p class="text-xs sm:text-sm text-slate-600 mt-0.5">Send the exact forms they must fill, documents to gather, and follow-up questions. Updates client profile to Stage 5 and emails them directly.</p>
            </div>

            <div>
              <label class="block text-xs font-semibold text-slate-700 mb-1">Agent Message to Client</label>
              <textarea id="admContactMsg" rows="3" class="corp-input w-full px-3.5 py-2 text-sm rounded-lg">${esc(adminState.agentMessageDraft)}</textarea>
            </div>

            <div class="space-y-2">
              <div class="flex items-center justify-between">
                <span class="text-xs font-bold uppercase tracking-wide wits-navy-text">Forms &amp; Documents Checklist (${adminState.draftForms.length})</span>
                <button type="button" onclick="addAdminDraftForm()" class="text-xs font-semibold text-[#0d4785] hover:underline">+ Add Form / Document</button>
              </div>
              ${adminState.draftForms.map((f, idx) => `
                <div class="p-3 rounded-xl bg-slate-50 border border-slate-200 grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                  <input type="text" value="${esc(f.title)}" onchange="adminState.draftForms[${idx}].title = this.value" placeholder="Form / Document title" class="corp-input sm:col-span-5 px-2.5 py-1.5 text-xs rounded" />
                  <input type="text" value="${esc(f.note || '')}" onchange="adminState.draftForms[${idx}].note = this.value" placeholder="Instructions for client" class="corp-input sm:col-span-6 px-2.5 py-1.5 text-xs rounded" />
                  <button type="button" onclick="adminState.draftForms.splice(${idx}, 1); renderAdminApp();" class="text-xs text-rose-700 font-semibold sm:col-span-1">Remove</button>
                </div>
              `).join('')}
            </div>

            <div class="space-y-2">
              <div class="flex items-center justify-between">
                <span class="text-xs font-bold uppercase tracking-wide wits-navy-text">Follow-Up Questions (${adminState.draftQuestions.length})</span>
                <button type="button" onclick="addAdminDraftQuestion()" class="text-xs font-semibold text-[#0d4785] hover:underline">+ Add Follow-Up Question</button>
              </div>
              ${adminState.draftQuestions.map((q, idx) => `
                <div class="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                  <div class="flex gap-2 items-center">
                    <input type="text" value="${esc(q.question)}" onchange="adminState.draftQuestions[${idx}].question = this.value" placeholder="Question for the student..." class="corp-input flex-1 px-2.5 py-1.5 text-xs rounded" />
                    <button type="button" onclick="adminState.draftQuestions.splice(${idx}, 1); renderAdminApp();" class="text-xs text-rose-700 font-semibold">Remove</button>
                  </div>
                  ${q.answer ? `<div class="text-xs bg-emerald-50 border border-emerald-200 text-emerald-950 rounded px-2.5 py-1.5"><strong>Client Answer:</strong> ${esc(q.answer)}</div>` : `<div class="text-[11px] text-slate-400">Awaiting client answer...</div>`}
                </div>
              `).join('')}
            </div>

            <button type="submit" class="btn-corp-primary px-5 py-2.5 text-sm font-semibold">Contact Client &amp; Send Forms / Questions &rarr;</button>
          </form>

          <!-- 4. Appeal Letter & Final Compiled PDF Publisher -->
          <div class="corp-panel p-6 space-y-4">
            <div>
              <h2 class="font-corporate-serif text-lg font-semibold wits-navy-text">Appeal Letter &amp; Final Compiled Application Publisher</h2>
              <p class="text-xs sm:text-sm text-slate-600 mt-0.5">Edit the client's tailored Motivational Appeal Letter and final Wits Student Self-Service submission instructions, then publish the Final PDF Package directly to their profile and inbox.</p>
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-700 mb-1">Tailored Motivational Appeal Letter</label>
              <textarea id="admAppealLetter" rows="12" class="corp-input w-full px-3.5 py-2.5 text-xs sm:text-sm font-corporate-mono rounded-lg leading-relaxed">${esc(c.appeal_letter_text)}</textarea>
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-700 mb-1">Final Submission Instructions (Included in Compiled Pack PDF &amp; Email)</label>
              <textarea id="admCompiledInstr" rows="6" class="corp-input w-full px-3.5 py-2.5 text-xs sm:text-sm rounded-lg leading-relaxed">${esc(c.compiled_instructions_text)}</textarea>
            </div>
            <div class="flex flex-wrap items-center gap-3">
              <button type="button" onclick="handleAdminSaveLetter()" class="btn-corp-secondary px-4 py-2.5 text-sm font-semibold">Save Draft Letter</button>
              <button type="button" onclick="handleAdminPublishFinal()" class="btn-corp-primary px-5 py-2.5 text-sm font-semibold">Publish Final PDF Package &amp; Email Client to Send &rarr;</button>
            </div>
          </div>
        </div>

        <!-- Right Column: Uploaded Files, Messages & Email Audit Log -->
        <div class="lg:col-span-5 space-y-6">
          <section class="corp-panel p-6 space-y-4">
            <div class="flex items-center justify-between gap-2">
              <h2 class="font-corporate-serif text-lg font-semibold wits-navy-text">Uploaded Documents (${files.length})</h2>
              <label class="btn-corp-secondary px-3 py-1.5 text-xs font-semibold cursor-pointer">
                + Attach Form for Client
                <input type="file" accept=".pdf,.png,.jpg,.jpeg,.doc,.docx" onchange="handleAdminUploadFile(this)" class="hidden" />
              </label>
            </div>
            <div class="space-y-2">
              ${files.map(fl => `
                <div class="flex items-center justify-between gap-2 p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                  <div class="truncate">
                    <div class="font-semibold wits-navy-text truncate">${esc(fl.filename)}</div>
                    <div class="text-slate-500">${esc(fl.uploader_name)} (${esc(fl.category)}) &middot; ${Math.max(1, Math.round((fl.size_bytes || 0) / 1024))} KB</div>
                  </div>
                  <a href="/api/admin/files/${fl.id}" class="text-[#0d4785] font-semibold hover:underline shrink-0">Download &darr;</a>
                </div>
              `).join('') || '<p class="text-xs text-slate-500">No files uploaded yet.</p>'}
            </div>
          </section>

          <section class="corp-panel p-6 space-y-3">
            <h2 class="font-corporate-serif text-lg font-semibold wits-navy-text">Case Messages Timeline (${messages.length})</h2>
            <div class="space-y-2.5 max-h-80 overflow-y-auto pr-1">
              ${messages.map(m => `
                <div class="p-3 rounded-xl text-xs ${m.sender_role === 'client' ? 'bg-sky-50 border border-sky-200' : 'bg-slate-50 border border-slate-200'}">
                  <div class="flex items-center justify-between font-semibold wits-navy-text">
                    <span>${esc(m.sender_name)} (${esc(m.sender_role)})</span>
                    <span class="text-[10px] text-slate-400">${esc((m.created_at || '').slice(0, 16).replace('T', ' '))}</span>
                  </div>
                  <p class="mt-1 text-slate-700 whitespace-pre-wrap leading-relaxed">${esc(m.body)}</p>
                </div>
              `).join('') || '<p class="text-xs text-slate-500">No messages yet.</p>'}
            </div>
          </section>

          <section class="corp-panel p-6 space-y-3">
            <h2 class="font-corporate-serif text-lg font-semibold wits-navy-text">Email Outbox Log (${emails.length})</h2>
            <div class="divide-y divide-slate-200 max-h-96 overflow-y-auto pr-1">
              ${emails.map(em => `
                <details class="py-2.5">
                  <summary class="cursor-pointer text-xs font-semibold wits-navy-text flex items-center justify-between gap-2">
                    <span class="truncate">${esc(em.subject)}</span>
                    <span class="px-2 py-0.5 rounded-full text-[10px] shrink-0 ${em.delivery_status === 'sent_gmail' ? 'bg-emerald-100 text-emerald-900' : 'bg-amber-100 text-amber-900'}">${esc(em.delivery_status)}</span>
                  </summary>
                  <pre class="mt-2 whitespace-pre-wrap font-sans text-[11.5px] text-slate-600 bg-slate-50 border border-slate-200 rounded-lg p-3 leading-relaxed">${esc(em.body_text)}</pre>
                </details>
              `).join('') || '<p class="text-xs text-slate-500">No emails logged yet.</p>'}
            </div>
          </section>
        </div>
      </div>
    </div>
  `;
}

function addAdminDraftForm() {
  adminState.draftForms.push({ id: 'f_' + Date.now(), title: '', note: '', url: '', required: true });
  renderAdminApp();
}

function addAdminDraftQuestion() {
  adminState.draftQuestions.push({ id: 'q_' + Date.now(), question: '', answer: '' });
  renderAdminApp();
}

async function handleAdminUpdateStage(ev) {
  ev.preventDefault();
  const cid = adminState.selectedCaseId;
  try {
    const res = await adminApi(`/api/admin/clients/${cid}/stage`, {
      method: 'POST',
      body: JSON.stringify({
        stage: document.getElementById('admStageSelect').value,
        assignedAgentName: document.getElementById('admAgentName').value.trim(),
        paymentStatus: document.getElementById('admPayStatus').value,
        statusNote: document.getElementById('admStatusNote').value.trim(),
      }),
    });
    adminState.selectedProfile = res.profile;
    showAdminToast('Client stage and status updated!', 'emerald');
    renderAdminApp();
  } catch (err) {
    showAdminToast(err.message, 'amber');
  }
}

async function handleAdminContactClient(ev) {
  ev.preventDefault();
  const cid = adminState.selectedCaseId;
  const forms = adminState.draftForms.filter(f => (f.title || '').trim());
  const questions = adminState.draftQuestions.filter(q => (q.question || '').trim());
  const message = document.getElementById('admContactMsg').value.trim();
  try {
    const res = await adminApi(`/api/admin/clients/${cid}/contact`, {
      method: 'POST',
      body: JSON.stringify({ forms, questions, message }),
    });
    adminState.selectedProfile = res.profile;
    syncAdminDraftEditors(res.profile);
    showAdminToast(res.message, 'emerald');
    renderAdminApp();
  } catch (err) {
    showAdminToast(err.message, 'amber');
  }
}

async function handleAdminSaveLetter() {
  const cid = adminState.selectedCaseId;
  try {
    const res = await adminApi(`/api/admin/clients/${cid}/letter`, {
      method: 'POST',
      body: JSON.stringify({
        appealLetterText: document.getElementById('admAppealLetter').value,
        compiledInstructionsText: document.getElementById('admCompiledInstr').value,
      }),
    });
    adminState.selectedProfile = res.profile;
    showAdminToast('Draft appeal letter & submission instructions saved.', 'emerald');
    renderAdminApp();
  } catch (err) {
    showAdminToast(err.message, 'amber');
  }
}

async function handleAdminPublishFinal() {
  const cid = adminState.selectedCaseId;
  try {
    const res = await adminApi(`/api/admin/clients/${cid}/publish-final`, {
      method: 'POST',
      body: JSON.stringify({
        appealLetterText: document.getElementById('admAppealLetter').value,
        compiledInstructionsText: document.getElementById('admCompiledInstr').value,
      }),
    });
    adminState.selectedProfile = res.profile;
    showAdminToast(res.message, 'emerald');
    renderAdminApp();
  } catch (err) {
    showAdminToast(err.message, 'amber');
  }
}

function handleAdminUploadFile(inputEl) {
  const file = inputEl.files && inputEl.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = async () => {
    try {
      const res = await adminApi(`/api/admin/clients/${adminState.selectedCaseId}/files`, {
        method: 'POST',
        body: JSON.stringify({
          filename: file.name,
          mimeType: file.type || 'application/pdf',
          category: 'agent_form',
          contentBase64: reader.result,
        }),
      });
      adminState.selectedProfile = res.profile;
      showAdminToast(`Attached ${file.name} to client profile.`, 'emerald');
      renderAdminApp();
    } catch (err) {
      showAdminToast(err.message, 'amber');
    }
  };
  reader.readAsDataURL(file);
}

window.addEventListener('DOMContentLoaded', bootAdminPortal);
