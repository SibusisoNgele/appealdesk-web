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
  yocoPanelOpen: false,
  yocoShowSecrets: false,
  yocoTestUrl: '',
  busy: false,
  error: '',
};

function esc(val) {
  return String(val ?? '')
    .replace(/\s*\u2014\s*/g, ' - ')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function escSrcdoc(rawHtml) {
  let localized = String(rawHtml || '');
  if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
    localized = localized.replace(/https:\/\/appealdesk\.co\.za\/assets\/images\//g, `${window.location.origin}/assets/images/`);
  }
  return localized
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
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
  if (!cfg.databaseMode) {
    bar.textContent = 'Sign in to view live production integration status';
    return;
  }
  const mailLabel = cfg.mailConfigured ? `Connected (${(cfg.mailProvider || 'smtp').toUpperCase()})` : 'Instant Signup (No SMTP)';
  const yocoLabel = cfg.yocoConfigured ? (cfg.yocoLiveMode ? 'Live' : 'Sandbox') : 'Setup Needed';
  bar.textContent = `DB: ${(cfg.databaseMode || 'sqlite').toUpperCase()}  |  Mail: ${mailLabel}  |  Google: ${cfg.googleConfigured ? 'ON' : 'Hidden'}  |  Yoco: ${yocoLabel}`;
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
  adminState._kpisAnimated = false;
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
  adminState.agentMessageDraft = '';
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
    <span class="text-xs sm:text-sm text-slate-700 hidden md:inline">${esc(adminState.admin?.email || '')}</span>
    <button type="button" onclick="${adminState.selectedCaseId ? `openClientProfile(${adminState.selectedCaseId})` : 'loadAdminClients()'}" class="btn-corp-neutral px-3.5 py-2 text-xs sm:text-sm font-semibold">
      Refresh
    </button>
    <button type="button" onclick="handleAdminLogout()" class="btn-corp-secondary px-3.5 py-2 text-xs sm:text-sm font-semibold">Sign Out</button>
  `;

  if (adminState.selectedCaseId && adminState.selectedProfile) {
    root.innerHTML = buildAdminClientProfileHtml(adminState.selectedProfile);
  } else {
    root.innerHTML = buildAdminDashboardHtml();
    if (!adminState._kpisAnimated) {
      animateAdminKpis();
      adminState._kpisAnimated = true;
    }
  }
  refreshAdminIcons();
}

function handleAdminSearchInput(val) {
  adminState.search = val;
  renderAdminApp();
  const inp = document.getElementById('adminSearchInput');
  if (inp) {
    inp.focus();
    inp.setSelectionRange(val.length, val.length);
  }
}

async function handleAdminSendTestEmail(ev) {
  ev.preventDefault();
  const inp = document.getElementById('inpAdminTestEmail');
  const toEmail = (inp?.value || '').trim();
  if (!toEmail) return;
  try {
    const res = await adminApi('/api/admin/test-email', {
      method: 'POST',
      body: JSON.stringify({ toEmail }),
    });
    showAdminToast(res.message || `Test email sent to ${toEmail}`, 'emerald');
    if (inp) inp.value = '';
  } catch (err) {
    showAdminToast(err.message, 'amber');
  }
}

function toggleAdminYocoPanel() {
  adminState.yocoPanelOpen = !adminState.yocoPanelOpen;
  renderAdminApp();
}

function toggleAdminYocoSecretVisibility() {
  adminState.yocoShowSecrets = !adminState.yocoShowSecrets;
  ['inpYocoSecretKey', 'inpYocoWebhookSecret'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.type = adminState.yocoShowSecrets ? 'text' : 'password';
  });
  const btn = document.getElementById('btnToggleYocoSecrets');
  if (btn) btn.textContent = adminState.yocoShowSecrets ? 'Hide Keys' : 'Show Keys';
}

async function handleAdminSaveYocoSettings(ev) {
  ev.preventDefault();
  const secretKey = (document.getElementById('inpYocoSecretKey')?.value || '').trim();
  const publicKey = (document.getElementById('inpYocoPublicKey')?.value || '').trim();
  const webhookSecret = (document.getElementById('inpYocoWebhookSecret')?.value || '').trim();
  const paymentLink = (document.getElementById('inpYocoPaymentLink')?.value || '').trim();
  adminState.busy = true;
  renderAdminApp();
  try {
    const res = await adminApi('/api/admin/settings/yoco', {
      method: 'POST',
      body: JSON.stringify({ secretKey, publicKey, webhookSecret, paymentLink, autoRegisterWebhook: true }),
    });
    if (res.config) {
      adminState.config = res.config;
      renderIntegrationStatusBar(res.config);
    }
    adminState.yocoTestUrl = '';
    adminState.yocoPanelOpen = false;
    showAdminToast(res.message || 'Yoco Payment Gateway activated!', 'emerald');
  } catch (err) {
    showAdminToast(err.message, 'amber');
  } finally {
    adminState.busy = false;
    renderAdminApp();
  }
}

async function handleAdminRegisterYocoWebhook() {
  adminState.busy = true;
  renderAdminApp();
  try {
    const res = await adminApi('/api/admin/settings/yoco/register-webhook', {
      method: 'POST',
      body: JSON.stringify({}),
    });
    if (res.config) {
      adminState.config = res.config;
      renderIntegrationStatusBar(res.config);
    }
    showAdminToast(res.message || 'Yoco webhook registered!', 'emerald');
  } catch (err) {
    showAdminToast(err.message, 'amber');
  } finally {
    adminState.busy = false;
    renderAdminApp();
  }
}

async function handleAdminTestYocoCheckout() {
  adminState.busy = true;
  renderAdminApp();
  try {
    const res = await adminApi('/api/admin/settings/yoco/test-checkout', {
      method: 'POST',
      body: JSON.stringify({}),
    });
    adminState.yocoTestUrl = res.redirectUrl || '';
    adminState.yocoPanelOpen = true;
    showAdminToast(res.message || 'Yoco Checkout session verified!', 'emerald');
  } catch (err) {
    showAdminToast(err.message, 'amber');
  } finally {
    adminState.busy = false;
    renderAdminApp();
  }
}

async function handleAdminClearYocoSettings() {
  if (!window.confirm('Clear saved Yoco API keys from this server? Online card checkout will pause until a key is saved again.')) {
    return;
  }
  adminState.busy = true;
  renderAdminApp();
  try {
    const res = await adminApi('/api/admin/settings/yoco', {
      method: 'POST',
      body: JSON.stringify({ clearKeys: true }),
    });
    if (res.config) {
      adminState.config = res.config;
      renderIntegrationStatusBar(res.config);
    }
    adminState.yocoTestUrl = '';
    adminState.yocoPanelOpen = true;
    showAdminToast(res.message || 'Cleared Yoco keys.', 'navy');
  } catch (err) {
    showAdminToast(err.message, 'amber');
  } finally {
    adminState.busy = false;
    renderAdminApp();
  }
}

function buildAdminYocoSettingsHtml(cfg) {
  const isConfigured = Boolean(cfg.yocoConfigured);
  const isLive = Boolean(cfg.yocoLiveMode);
  const isOpen = !isConfigured || Boolean(adminState.yocoPanelOpen);
  const secretType = adminState.yocoShowSecrets ? 'text' : 'password';
  const webhookUrl = `${window.location.origin}/api/webhooks/yoco`;
  const isHttps = window.location.protocol === 'https:';

  if (isConfigured && !isOpen) {
    return `
      <div class="corp-panel p-3.5 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3" style="border-left: 3px solid ${isLive ? '#059669' : '#0d4785'};">
        <div class="text-xs sm:text-sm flex flex-wrap items-center gap-2">
          <strong class="wits-navy-text">Yoco Card &amp; Instant EFT Checkout:</strong>
          <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${isLive ? 'bg-emerald-100 text-emerald-900' : 'bg-sky-100 text-[#0b4f8a]'}">
            ${isLive ? 'LIVE ACTIVE' : 'TEST / SANDBOX ACTIVE'} (${esc(cfg.yocoSecretMasked || 'sk_••••')})
          </span>
          <span class="text-xs text-slate-500">
            ${cfg.yocoWebhookConfigured ? `Webhook Signed (${esc(cfg.yocoWebhookMasked)})` : 'API-Verified Settlement Active'}
          </span>
        </div>
        <div class="flex flex-wrap items-center gap-2 shrink-0">
          <button type="button" onclick="handleAdminTestYocoCheckout()" ${adminState.busy ? 'disabled' : ''} class="btn-corp-secondary px-3 py-1.5 text-xs font-semibold">
            Test Checkout
          </button>
          <button type="button" onclick="toggleAdminYocoPanel()" class="btn-corp-neutral px-3 py-1.5 text-xs font-semibold">
            Manage Keys
          </button>
        </div>
      </div>
    `;
  }

  return `
    <form onsubmit="handleAdminSaveYocoSettings(event)" class="corp-panel p-4 sm:p-6 space-y-4" style="border-top: 3px solid ${isConfigured ? (isLive ? '#059669' : '#002855') : '#b45309'};">
      <div class="flex flex-col sm:flex-row sm:items-start justify-between gap-3 border-b border-slate-200 pb-3">
        <div class="space-y-1">
          <div class="flex flex-wrap items-center gap-2">
            <h2 class="font-corporate-serif text-base sm:text-lg font-semibold wits-navy-text">Yoco Online Card &amp; Instant EFT Gateway</h2>
            <span class="px-2.5 py-0.5 rounded-full text-xs font-semibold ${isConfigured ? (isLive ? 'bg-emerald-100 text-emerald-900' : 'bg-sky-100 text-[#0b4f8a]') : 'bg-amber-100 text-amber-900'}">
              ${isConfigured ? (isLive ? `LIVE (${esc(cfg.yocoSecretMasked)})` : `TEST / SANDBOX (${esc(cfg.yocoSecretMasked)})`) : 'Paste Key to Finalize Online Checkout'}
            </span>
          </div>
          <p class="text-xs text-slate-600">
            In <a href="https://portal.yoco.com" target="_blank" rel="noopener noreferrer" class="font-semibold text-[#0d4785] underline">Yoco Business Portal</a>, open <strong>Sales &rarr; Online &rarr; Checkout API</strong> (or <strong>Payment Gateway</strong>), copy your <strong>Live Secret Key</strong> (<code class="font-corporate-mono">yoco_live_...</code> / <code class="font-corporate-mono">sk_live_...</code>) or <strong>Test Key</strong>, and save below. Keys persist immediately in your database without redeploying.
          </p>
        </div>
        <div class="flex items-center gap-2 shrink-0">
          <button id="btnToggleYocoSecrets" type="button" onclick="toggleAdminYocoSecretVisibility()" class="text-xs font-semibold text-[#0d4785] hover:underline">
            ${adminState.yocoShowSecrets ? 'Hide Keys' : 'Show Keys'}
          </button>
          ${isConfigured ? `
            <button type="button" onclick="toggleAdminYocoPanel()" class="btn-corp-neutral px-3 py-1 text-xs font-semibold">Collapse</button>
          ` : ''}
        </div>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1" for="inpYocoSecretKey">
            Yoco Secret Key <span class="font-normal text-slate-500">(yoco_live_... / sk_live_...)</span>
          </label>
          <input
            id="inpYocoSecretKey"
            type="${secretType}"
            autocomplete="off"
            placeholder="${cfg.yocoApiConfigured ? `Saved (${esc(cfg.yocoSecretMasked)}) - paste new key` : 'yoco_live_... or sk_live_...'}"
            class="corp-input w-full px-3 py-2 text-xs sm:text-sm font-corporate-mono rounded"
          />
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1" for="inpYocoPaymentLink">
            Yoco Payment Link <span class="font-normal text-slate-500">(optional fallback)</span>
          </label>
          <input
            id="inpYocoPaymentLink"
            type="url"
            autocomplete="off"
            value="${esc(cfg.yocoPaymentLink || '')}"
            placeholder="https://pay.yoco.com/your-business"
            class="corp-input w-full px-3 py-2 text-xs sm:text-sm font-corporate-mono rounded"
          />
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1" for="inpYocoPublicKey">
            Yoco Public Key <span class="font-normal text-slate-500">(optional, pk_live_...)</span>
          </label>
          <input
            id="inpYocoPublicKey"
            type="text"
            autocomplete="off"
            value="${esc(cfg.yocoPublicKey || '')}"
            placeholder="pk_live_... (optional)"
            class="corp-input w-full px-3 py-2 text-xs sm:text-sm font-corporate-mono rounded"
          />
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1" for="inpYocoWebhookSecret">
            Webhook Secret <span class="font-normal text-slate-500">(${isHttps ? 'auto-registered' : 'optional, whsec_...'})</span>
          </label>
          <input
            id="inpYocoWebhookSecret"
            type="${secretType}"
            autocomplete="off"
            placeholder="${cfg.yocoWebhookConfigured ? `Saved (${esc(cfg.yocoWebhookMasked)})` : (isHttps ? 'Leave blank to auto-register' : 'whsec_... (optional locally)')}"
            class="corp-input w-full px-3 py-2 text-xs sm:text-sm font-corporate-mono rounded"
          />
        </div>
      </div>

      ${adminState.yocoTestUrl ? `
        <div class="p-3 rounded-lg bg-emerald-50 border border-emerald-300 text-emerald-950 text-xs sm:text-sm flex flex-wrap items-center justify-between gap-2">
          <span><strong>Checkout Verified!</strong> Yoco generated a live hosted payment session.</span>
          <a href="${esc(adminState.yocoTestUrl)}" target="_blank" rel="noopener noreferrer" class="btn-corp-primary px-3.5 py-1.5 text-xs font-semibold">
            Preview Hosted Yoco Checkout &nearr;
          </a>
        </div>
      ` : ''}

      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
        <div class="text-[11.5px] text-slate-500">
          Webhook Endpoint: <code class="font-corporate-mono text-slate-700">${esc(webhookUrl)}</code>
        </div>
        <div class="flex flex-wrap items-center gap-2">
          ${isConfigured ? `
            <button type="button" onclick="handleAdminClearYocoSettings()" ${adminState.busy ? 'disabled' : ''} class="px-3 py-2 text-xs font-semibold text-rose-700 hover:underline">
              Clear Keys
            </button>
            ${isHttps && !cfg.yocoWebhookConfigured ? `
              <button type="button" onclick="handleAdminRegisterYocoWebhook()" ${adminState.busy ? 'disabled' : ''} class="btn-corp-neutral px-3.5 py-2 text-xs font-semibold">
                Auto-Register Webhook
              </button>
            ` : ''}
            <button type="button" onclick="handleAdminTestYocoCheckout()" ${adminState.busy ? 'disabled' : ''} class="btn-corp-secondary px-3.5 py-2 text-xs font-semibold">
              Test Checkout (R2.00)
            </button>
          ` : ''}
          <button type="submit" ${adminState.busy ? 'disabled' : ''} class="btn-corp-primary px-5 py-2 text-xs sm:text-sm font-semibold">
            ${adminState.busy ? 'Verifying with Yoco...' : 'Save & Activate Yoco Checkout &rarr;'}
          </button>
        </div>
      </div>
    </form>
  `;
}

function animateAdminKpis() {
  const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduced) return;
  document.querySelectorAll('[data-kpi-val]').forEach(el => {
    const target = Number(el.getAttribute('data-kpi-val') || 0);
    const prefix = el.getAttribute('data-kpi-prefix') || '';
    if (!target) return;
    const dur = 520;
    const t0 = performance.now();
    const step = (now) => {
      const p = Math.min(1, (now - t0) / dur);
      const eased = 1 - Math.pow(1 - p, 3);
      el.textContent = `${prefix}${Math.round(target * eased)}`;
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  });
}

function buildAdminLoginHtml() {
  return `
    <div class="max-w-md mx-auto mt-6 sm:mt-10 view-animate-in corp-panel overflow-hidden">
      <div class="photo-banner-dark rounded-none border-0 px-5 sm:px-6 py-6">
        <img src="assets/images/great-hall-main.jpg" alt="University campus columns" class="photo-banner-img" />
        <div class="photo-banner-scrim" aria-hidden="true"></div>
        <h1 class="font-corporate-serif text-2xl font-semibold text-white">Admin Sign In</h1>
      </div>

      <div class="p-5 sm:p-6 space-y-4">
        ${adminState.error ? `<div class="p-3.5 rounded-md bg-rose-50 border border-rose-200 text-rose-900 text-sm">${esc(adminState.error)}</div>` : ''}

        <form onsubmit="handleAdminLogin(event)" class="space-y-4">
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1" for="adminLoginEmail">Email</label>
            <input id="adminLoginEmail" type="email" required value="" autocomplete="email" placeholder="Administrator email" class="corp-input w-full px-3.5 py-2.5 text-sm rounded" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1" for="adminLoginPassword">Password</label>
            <input id="adminLoginPassword" type="password" required placeholder="Password" class="corp-input w-full px-3.5 py-2.5 text-sm rounded" />
          </div>
          <button type="submit" ${adminState.busy ? 'disabled' : ''} class="w-full btn-corp-primary py-3 text-sm font-semibold tap-target">
            ${adminState.busy ? 'Signing In...' : 'Sign In &rarr;'}
          </button>
        </form>
      </div>
    </div>
  `;
}

function buildAdminDashboardHtml() {
  const st = adminState.stats || { total: 0, paid: 0, in_review: 0, final_ready: 0, revenue_zar: 0 };
  const cfg = adminState.config || {};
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
    <div class="space-y-5 sm:space-y-6 view-animate-in">
      <!-- Campus Photo Banner -->
      <div class="photo-banner-dark px-5 sm:px-7 py-5 flex flex-wrap items-center justify-between gap-3">
        <img src="assets/images/library-lawns.jpg" onerror="this.onerror=null;this.src='assets/images/great-hall-main.jpg';" alt="University campus lawns" class="photo-banner-img" />
        <div class="photo-banner-scrim" aria-hidden="true"></div>
        <div>
          <h1 class="font-corporate-serif text-lg sm:text-xl font-semibold text-white">Specialist &amp; Admin Case Console</h1>
          <p class="text-xs text-slate-200">Review appeals, send checklists, and publish final PDF packs.</p>
        </div>
        <div class="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold">
          <span class="px-2.5 py-1 rounded-full ${cfg.databaseMode === 'postgres' ? 'bg-emerald-400/20 text-emerald-100 border border-emerald-300/40' : 'bg-amber-400/20 text-amber-100 border border-amber-300/40'}">
            DB: ${(cfg.databaseMode || 'sqlite').toUpperCase()}
          </span>
          <span class="px-2.5 py-1 rounded-full ${cfg.mailConfigured ? 'bg-emerald-400/20 text-emerald-100 border border-emerald-300/40' : 'bg-sky-400/20 text-sky-100 border border-sky-300/40'}">
            ${cfg.mailConfigured ? `Email OTP (${(cfg.mailProvider || 'smtp').toUpperCase()})` : 'Instant Signup Active'}
          </span>
          <span class="px-2.5 py-1 rounded-full ${cfg.googleConfigured ? 'bg-emerald-400/20 text-emerald-100 border border-emerald-300/40' : 'bg-slate-400/20 text-slate-100 border border-slate-300/40'}" title="Ensure ${esc(window.location.origin)} is added under Authorized JavaScript origins in Google Cloud Console">
            Google: ${cfg.googleConfigured ? 'ON' : 'Hidden'}
          </span>
          <span class="px-2.5 py-1 rounded-full ${cfg.yocoConfigured ? (cfg.yocoLiveMode ? 'bg-emerald-400/20 text-emerald-100 border border-emerald-300/40' : 'bg-sky-400/20 text-sky-100 border border-sky-300/40') : 'bg-amber-400/20 text-amber-100 border border-amber-300/40'}">
            Yoco: ${cfg.yocoConfigured ? (cfg.yocoLiveMode ? 'Live Connected' : 'Sandbox Connected') : 'Setup Needed'}
          </span>
        </div>
      </div>

      ${cfg.ephemeralDbWarning ? `
        <div class="p-4 rounded-xl bg-rose-50 border border-rose-300 text-rose-950 text-xs sm:text-sm font-medium">
          <strong>Action Required for Customer Accounts on Vercel:</strong> Connect a PostgreSQL database (<code class="font-corporate-mono">DATABASE_URL</code> or Vercel Storage <code class="font-corporate-mono">POSTGRES_URL</code>) in Vercel Project Settings so customer accounts persist permanently.
        </div>
      ` : ''}

      ${cfg.defaultSecretWarning ? `
        <div class="p-3.5 rounded-xl bg-amber-50 border border-amber-300 text-amber-950 text-xs sm:text-sm font-medium">
          <strong>Security Notice:</strong> Replace the default <code class="font-corporate-mono">APP_SECRET</code> with a unique 64-character random string in your production environment variables.
        </div>
      ` : ''}

      <!-- Live Yoco Payment Gateway Configuration & Verification Panel -->
      ${buildAdminYocoSettingsHtml(cfg)}

      <!-- Live Outbound Email Verification Strip -->
      <form onsubmit="handleAdminSendTestEmail(event)" class="corp-panel p-3.5 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div class="text-xs sm:text-sm">
          <strong class="wits-navy-text">Outbound Email:</strong>
          <span class="text-slate-700"> ${cfg.mailConfigured ? `Active (${esc(cfg.mailFrom || 'SMTP')})` : 'Not configured yet'}</span>
        </div>
        <div class="flex items-center gap-2 w-full sm:w-auto">
          <input id="inpAdminTestEmail" type="email" required value="" placeholder="Enter recipient email to test..." class="corp-input px-3 py-1.5 text-xs sm:text-sm rounded flex-1 sm:w-64" />
          <button type="submit" ${adminState.busy || !cfg.mailConfigured ? 'disabled' : ''} class="btn-corp-primary px-3.5 py-1.5 text-xs sm:text-sm font-semibold shrink-0">
            Send Test
          </button>
        </div>
      </form>

      <!-- Top KPI Metrics with Canva Icons -->
      <div class="grid grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4">
        <div class="kpi-stat-card interactive-card flex items-center justify-between gap-3" style="border-top: 2.5px solid #002855;">
          <div>
            <div class="text-xs font-medium text-slate-500">Clients</div>
            <div data-kpi-val="${st.total}" class="text-2xl font-bold wits-navy-text tabular-nums mt-1">${st.total}</div>
          </div>
          <span class="canva-icon canva-icon-sm canva-sky"><i data-lucide="users"></i></span>
        </div>
        <div class="kpi-stat-card interactive-card flex items-center justify-between gap-3" style="border-top: 2.5px solid #002855;">
          <div>
            <div class="text-xs font-medium text-slate-500">Paid / Waived</div>
            <div data-kpi-val="${st.paid}" class="text-2xl font-bold wits-navy-text tabular-nums mt-1">${st.paid}</div>
          </div>
          <span class="canva-icon canva-icon-sm canva-mint"><i data-lucide="badge-check"></i></span>
        </div>
        <div class="kpi-stat-card interactive-card flex items-center justify-between gap-3" style="border-top: 2.5px solid #002855;">
          <div>
            <div class="text-xs font-medium text-slate-500">In Review</div>
            <div data-kpi-val="${st.in_review}" class="text-2xl font-bold wits-navy-text tabular-nums mt-1">${st.in_review}</div>
          </div>
          <span class="canva-icon canva-icon-sm canva-violet"><i data-lucide="sparkles"></i></span>
        </div>
        <div class="kpi-stat-card interactive-card flex items-center justify-between gap-3" style="border-top: 2.5px solid #002855;">
          <div>
            <div class="text-xs font-medium text-slate-500">PDFs Ready</div>
            <div data-kpi-val="${st.final_ready}" class="text-2xl font-bold wits-navy-text tabular-nums mt-1">${st.final_ready}</div>
          </div>
          <span class="canva-icon canva-icon-sm canva-teal"><i data-lucide="file-check-2"></i></span>
        </div>
        <div class="kpi-stat-card interactive-card col-span-2 lg:col-span-1 flex items-center justify-between gap-3" style="border-top: 2.5px solid #8a6928;">
          <div>
            <div class="text-xs font-medium text-slate-500">Revenue</div>
            <div data-kpi-val="${st.revenue_zar}" data-kpi-prefix="R " class="text-2xl font-bold wits-navy-text tabular-nums mt-1">R ${st.revenue_zar}</div>
          </div>
          <span class="canva-icon canva-icon-sm canva-amber"><i data-lucide="coins"></i></span>
        </div>
      </div>

      <!-- Filter & Search Controls -->
      <div class="corp-panel p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div class="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5 sm:gap-3 flex-1">
          <input id="adminSearchInput" type="text" value="${esc(adminState.search)}" oninput="handleAdminSearchInput(this.value)" placeholder="Search name, email, ticket ref, or SIMS code..." class="corp-input px-3.5 py-2.5 sm:py-2 text-sm rounded-lg w-full sm:w-80" />
          <div class="grid grid-cols-2 sm:flex items-center gap-2.5 sm:gap-3">
            <select onchange="adminState.stageFilter = this.value; renderAdminApp();" class="corp-input px-3 py-2.5 sm:py-2 text-sm rounded-lg w-full sm:w-auto">
              <option value="all">All 8 Stages</option>
              ${(adminState.stages || []).map(s => `<option value="${s.key}" ${adminState.stageFilter === s.key ? 'selected' : ''}>${s.order}. ${esc(s.label)}</option>`).join('')}
            </select>
            <select onchange="adminState.facultyFilter = this.value; renderAdminApp();" class="corp-input px-3 py-2.5 sm:py-2 text-sm rounded-lg w-full sm:w-auto">
              <option value="all">All 5 Faculties</option>
              <option value="Science" ${adminState.facultyFilter === 'Science' ? 'selected' : ''}>Science</option>
              <option value="CLM" ${adminState.facultyFilter === 'CLM' ? 'selected' : ''}>CLM</option>
              <option value="EBE" ${adminState.facultyFilter === 'EBE' ? 'selected' : ''}>EBE</option>
              <option value="Humanities" ${adminState.facultyFilter === 'Humanities' ? 'selected' : ''}>Humanities</option>
              <option value="HealthSciences" ${adminState.facultyFilter === 'HealthSciences' ? 'selected' : ''}>Health Sciences</option>
            </select>
          </div>
        </div>
        <div class="text-xs font-semibold text-slate-500">Showing ${filtered.length} of ${adminState.clients.length} client profiles</div>
      </div>

      <!-- Mobile Touch Client Cards (< 768px) -->
      <div class="md:hidden space-y-3">
        ${filtered.map((cl, cIdx) => {
          const initials = (cl.full_name || 'ST').split(/\s+/).map(w => w[0] || '').join('').slice(0, 2).toUpperCase();
          const rScore = Number(cl.readiness_score) || 60;
          const isPaid = cl.payment_status === 'Paid' || cl.payment_status === 'Waiver Applied';
          return `
            <div onclick="openClientProfile(${cl.case_id})" style="--cascade-delay: ${cIdx * 45}ms;" class="cascade-item interactive-card corp-panel p-4 space-y-3 active:scale-[0.99] transition cursor-pointer">
              <div class="flex items-start justify-between gap-2.5">
                <div class="flex items-center gap-3 min-w-0">
                  <div class="w-9 h-9 rounded bg-slate-100 border border-slate-300 text-[#002855] font-corporate-mono text-xs font-bold flex items-center justify-center shrink-0">${esc(initials)}</div>
                  <div class="min-w-0">
                    <div class="font-semibold wits-navy-text text-sm truncate">${esc(cl.full_name)}</div>
                    <div class="text-[11.5px] text-slate-500 truncate">${esc(cl.email)}</div>
                  </div>
                </div>
                <span class="font-corporate-mono text-[11px] font-bold px-2 py-0.5 rounded-full bg-[#002855] text-white shrink-0">${esc(cl.ticket_ref)}</span>
              </div>

              <div class="flex flex-wrap items-center gap-1.5 text-[11.5px]">
                <span class="font-corporate-mono font-bold px-2 py-0.5 rounded bg-slate-100 text-[#002855]">${esc(cl.sims_code)}</span>
                <span class="font-medium text-slate-700">${esc(cl.faculty_name)}</span>
                <span class="text-slate-400">&middot;</span>
                <span class="text-slate-500">Cutoff: ${esc(cl.cutoff)}</span>
              </div>

              <div class="flex items-center justify-between gap-2 pt-1 border-t border-slate-100">
                <span class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${cl.stage === 'final_ready' ? 'bg-emerald-100 text-emerald-900' : cl.stage_order >= 4 ? 'bg-sky-100 text-[#0b4f8a]' : 'bg-amber-100 text-amber-900'}">
                  Stage ${cl.stage_order}/8: ${esc(cl.stage_label)}
                </span>
                <span class="text-xs font-semibold tabular-nums ${isPaid ? 'text-emerald-700' : 'text-amber-700'}">
                  ${esc(cl.payment_status)}${cl.plan_tier ? ` &middot; R ${cl.net_amount_zar}` : ''}
                </span>
              </div>

              <div class="flex items-center justify-between gap-3 pt-1">
                <div class="flex items-center gap-2 min-w-0">
                  <div class="w-20 h-1.5 rounded-full bg-slate-200 overflow-hidden shrink-0"><div class="h-full rounded-full ${rScore >= 75 ? 'bg-emerald-600' : 'bg-[#0d4785]'}" style="width:${rScore}%;"></div></div>
                  <span class="text-[11px] font-semibold text-slate-500 tabular-nums shrink-0">${rScore}% ready</span>
                </div>
                <span class="text-xs font-semibold text-[#0d4785] shrink-0">Open Profile &rarr;</span>
              </div>
            </div>
          `;
        }).join('') || `<div class="corp-panel p-8 text-center text-sm text-slate-500">No clients match the selected filters.</div>`}
      </div>

      <!-- Desktop All Clients Directory Table (>= 768px) -->
      <div class="hidden md:block corp-panel overflow-hidden">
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
              ${filtered.map(cl => {
                const initials = (cl.full_name || 'ST').split(/\s+/).map(w => w[0] || '').join('').slice(0, 2).toUpperCase();
                const rScore = Number(cl.readiness_score) || 60;
                return `
                <tr onclick="openClientProfile(${cl.case_id})" class="hover:bg-sky-50/60 cursor-pointer transition">
                  <td class="px-4 py-3.5">
                    <div class="flex items-center gap-3">
                      <div class="w-8 h-8 rounded bg-slate-100 border border-slate-300 text-[#002855] font-corporate-mono text-xs font-bold flex items-center justify-center shrink-0">${esc(initials)}</div>
                      <div class="min-w-0">
                        <div class="font-semibold wits-navy-text truncate">${esc(cl.full_name)}</div>
                        <div class="text-xs text-slate-500 truncate">${esc(cl.email)} &middot; <span class="font-corporate-mono text-[#0d4785]">${esc(cl.ticket_ref)}</span></div>
                      </div>
                    </div>
                  </td>
                  <td class="px-4 py-3.5">
                    <div class="font-medium text-slate-800">${esc(cl.faculty_name)}</div>
                    <div class="flex items-center gap-2 text-xs text-slate-500 mt-0.5">
                      <span class="font-corporate-mono font-bold px-1.5 py-0.2 rounded bg-slate-100 text-[#002855]">${esc(cl.sims_code)}</span>
                      <span>Cutoff: ${esc(cl.cutoff)}</span>
                    </div>
                  </td>
                  <td class="px-4 py-3.5">
                    <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${cl.stage === 'final_ready' ? 'bg-emerald-100 text-emerald-900' : cl.stage_order >= 4 ? 'bg-sky-100 text-[#0b4f8a]' : 'bg-amber-100 text-amber-900'}">
                      <span>Stage ${cl.stage_order}/8:</span>
                      <span>${esc(cl.stage_label)}</span>
                    </span>
                    <div class="flex items-center gap-2 mt-1.5">
                      <div class="w-20 h-1.5 rounded-full bg-slate-200 overflow-hidden"><div class="h-full rounded-full ${rScore >= 75 ? 'bg-emerald-600' : 'bg-[#0d4785]'}" style="width:${rScore}%;"></div></div>
                      <span class="text-[11px] font-semibold text-slate-500 tabular-nums">${rScore}% ready</span>
                    </div>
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
              `;}).join('') || `<tr><td colspan="6" class="px-6 py-10 text-center text-slate-500">No clients match the selected filters.</td></tr>`}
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
    <div class="space-y-5 sm:space-y-6 view-animate-in">
      <!-- Top Back Bar & Profile Header -->
      <div class="photo-bg-panel p-4 sm:p-8 space-y-4 sm:space-y-5">
        <img src="assets/images/east-campus.jpg" alt="" aria-hidden="true" class="photo-bg-media" />
        <div class="photo-bg-wash" aria-hidden="true"></div>
        <div class="flex flex-col sm:flex-row sm:flex-wrap sm:items-center justify-between gap-3">
          <button type="button" onclick="backToClientsList()" class="btn-corp-neutral px-3.5 py-2 text-xs sm:text-sm font-semibold tap-target inline-flex items-center justify-center sm:justify-start gap-1.5">
            <span>&larr; Back to All Clients</span>
          </button>
          <div class="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 w-full sm:w-auto">
            <a href="/api/admin/clients/${c.id}/pdf/case-summary" class="btn-corp-neutral px-3 py-2 sm:py-1.5 text-xs font-semibold text-center inline-flex items-center justify-center">Case Summary PDF &darr;</a>
            <a href="/api/admin/clients/${c.id}/pdf/appeal-letter" class="btn-corp-neutral px-3 py-2 sm:py-1.5 text-xs font-semibold text-center inline-flex items-center justify-center">Appeal Letter PDF &darr;</a>
            <a href="/api/admin/clients/${c.id}/pdf/compiled-pack" class="btn-corp-primary px-3 py-2 sm:py-1.5 text-xs font-semibold text-center inline-flex items-center justify-center">Compiled Pack PDF &darr;</a>
            <a href="/api/admin/clients/${c.id}/pdf/receipt" class="btn-corp-neutral px-3 py-2 sm:py-1.5 text-xs font-semibold text-center inline-flex items-center justify-center">Receipt PDF &darr;</a>
          </div>
        </div>

        <div class="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200/80 pb-4">
          <div class="min-w-0">
            <div class="flex flex-wrap items-center gap-1.5 sm:gap-2 text-[11px] sm:text-xs">
              <span class="font-corporate-mono font-bold px-2.5 py-0.5 rounded-full bg-[#002855] text-white">${esc(c.ticket_ref)}</span>
              <span class="px-2.5 py-0.5 rounded-full font-semibold ${c.is_paid ? 'bg-emerald-100 text-emerald-900' : 'bg-amber-100 text-amber-900'}">${esc(c.payment_status)} (R ${c.net_amount_zar})</span>
              <span class="px-2.5 py-0.5 rounded-full font-semibold bg-sky-100 text-[#0b4f8a]">Stage ${c.stage_order}/8: ${esc(c.stage_label)}</span>
            </div>
            <h1 class="font-corporate-serif text-xl sm:text-2xl font-semibold wits-navy-text mt-1.5">${esc(u.full_name)}</h1>
            <p class="text-xs sm:text-sm text-slate-600 break-words">${esc(u.email)} ${u.phone ? `&middot; ${esc(u.phone)}` : ''} &middot; ${esc(diag.faculty_name)} (${esc(diag.code)}) &middot; Cutoff: <strong>${esc(diag.cutoff)}</strong></p>
          </div>
        </div>

        <!-- Mobile Collapsible 8-Stage Visual Pipeline -->
        <details class="sm:hidden rounded border border-slate-200 bg-slate-50 px-3.5 py-2">
          <summary class="cursor-pointer flex items-center justify-between gap-2 text-xs font-semibold wits-navy-text">
            <span class="truncate">${esc(c.stage_label)}</span>
            <span class="text-slate-500 shrink-0">Stages &darr;</span>
          </summary>
          <div class="grid grid-cols-2 gap-1.5 pt-2 mt-2 border-t border-slate-200">
            ${stages.map(st => {
              const done = c.stage_order > st.order;
              const cur = c.stage_order === st.order;
              return `
                <div class="p-2 rounded border text-xs font-semibold ${cur ? 'bg-[#002855] text-white border-[#002855]' : done ? 'bg-emerald-50 text-emerald-950 border-emerald-200' : 'bg-white text-slate-500 border-slate-200'}">
                  ${done ? '&#10003; ' : ''}${esc(st.label)}
                </div>
              `;
            }).join('')}
          </div>
        </details>

        <!-- Tablet & Desktop 8-Stage Visual Pipeline -->
        <div class="hidden sm:grid sm:grid-cols-4 lg:grid-cols-8 gap-1.5">
          ${stages.map(st => {
            const done = c.stage_order > st.order;
            const cur = c.stage_order === st.order;
            return `
              <div class="p-2 rounded border text-xs font-semibold ${cur ? 'bg-[#002855] text-white border-[#002855]' : done ? 'bg-emerald-50 text-emerald-950 border-emerald-200' : 'bg-white text-slate-500 border-slate-200'}">
                ${done ? '&#10003; ' : ''}${esc(st.label)}
              </div>
            `;
          }).join('')}
        </div>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6">
        <div class="lg:col-span-7 space-y-5">
          <!-- Case Summary -->
          <section class="corp-panel p-4 sm:p-6 space-y-3">
            <div class="flex items-center gap-2.5">
              <span class="canva-icon canva-icon-sm canva-sky"><i data-lucide="clipboard-list"></i></span>
              <h2 class="font-corporate-serif text-lg font-semibold wits-navy-text">Case Summary</h2>
            </div>
            <pre class="whitespace-pre-wrap font-sans text-sm text-slate-700 leading-relaxed bg-slate-50 border border-slate-200 rounded p-3.5">${esc(c.case_summary_text || diag.summary_text)}</pre>
            ${c.application?.circumstanceNarrative ? `
              <div class="text-sm pt-1">
                <strong class="font-semibold wits-navy-text">2026 Details:</strong>
                <span class="text-slate-600"> ${esc(c.application.circumstanceNarrative)}</span>
              </div>
            ` : ''}
            ${c.application?.remediationPlan ? `
              <div class="text-sm pt-1">
                <strong class="font-semibold wits-navy-text">2027 Plan:</strong>
                <span class="text-slate-600"> ${esc(c.application.remediationPlan)}</span>
              </div>
            ` : ''}
          </section>

          <!-- Update Status -->
          <form onsubmit="handleAdminUpdateStage(event)" class="corp-panel p-4 sm:p-6 space-y-4">
            <div class="flex items-center gap-2.5">
              <span class="canva-icon canva-icon-sm canva-violet"><i data-lucide="sliders-horizontal"></i></span>
              <h2 class="font-corporate-serif text-lg font-semibold wits-navy-text">Update Status</h2>
            </div>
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
            <button type="submit" class="w-full sm:w-auto btn-corp-primary px-5 py-2.5 text-sm font-semibold tap-target inline-flex items-center justify-center">Save Stage &amp; Status Update</button>
          </form>

          <!-- Send Forms & Questions -->
          <form onsubmit="handleAdminContactClient(event)" class="corp-panel p-4 sm:p-6 space-y-4">
            <div class="flex items-center gap-2.5">
              <span class="canva-icon canva-icon-sm canva-teal"><i data-lucide="send"></i></span>
              <h2 class="font-corporate-serif text-lg font-semibold wits-navy-text">Send Forms &amp; Questions</h2>
            </div>

            <div>
              <label class="block text-xs font-semibold text-slate-700 mb-1">Agent Message to Client</label>
              <textarea id="admContactMsg" rows="3" placeholder="Write your message to the client..." class="corp-input w-full px-3.5 py-2 text-sm rounded-lg">${esc(adminState.agentMessageDraft)}</textarea>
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

            <button type="submit" class="w-full sm:w-auto btn-corp-primary px-5 py-2.5 text-sm font-semibold tap-target inline-flex items-center justify-center">Contact Client &amp; Send Forms / Questions &rarr;</button>
          </form>

          <!-- Appeal Letter & Final PDFs -->
          <div class="corp-panel p-4 sm:p-6 space-y-4">
            <div class="flex items-center gap-2.5">
              <span class="canva-icon canva-icon-sm canva-amber"><i data-lucide="pen-tool"></i></span>
              <h2 class="font-corporate-serif text-lg font-semibold wits-navy-text">Appeal Letter &amp; Final PDFs</h2>
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-700 mb-1">Tailored Motivational Appeal Letter</label>
              <textarea id="admAppealLetter" rows="12" class="corp-input w-full px-3.5 py-2.5 text-xs sm:text-sm font-corporate-mono rounded-lg leading-relaxed">${esc(c.appeal_letter_text)}</textarea>
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-700 mb-1">Final Submission Instructions (Included in Compiled Pack PDF &amp; Email)</label>
              <textarea id="admCompiledInstr" rows="6" class="corp-input w-full px-3.5 py-2.5 text-xs sm:text-sm rounded-lg leading-relaxed">${esc(c.compiled_instructions_text)}</textarea>
            </div>
            <div class="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5 sm:gap-3">
              <button type="button" onclick="handleAdminSaveLetter()" class="btn-corp-secondary px-4 py-2.5 text-sm font-semibold tap-target inline-flex items-center justify-center">Save Draft Letter</button>
              <button type="button" onclick="handleAdminPublishFinal()" class="btn-corp-primary px-5 py-2.5 text-sm font-semibold tap-target inline-flex items-center justify-center">Publish Final PDFs &amp; Email Client &rarr;</button>
            </div>
          </div>
        </div>

        <!-- Right Column: Uploaded Files, Messages & Email Audit Log -->
        <div class="lg:col-span-5 space-y-5 sm:space-y-6">
          <section class="corp-panel p-4 sm:p-6 space-y-4">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div class="flex items-center gap-2.5">
                <span class="canva-icon canva-icon-sm canva-sky"><i data-lucide="folder-open"></i></span>
                <h2 class="font-corporate-serif text-lg font-semibold wits-navy-text">Uploaded Documents (${files.length})</h2>
              </div>
              <label class="btn-corp-secondary px-3 py-1.5 text-xs font-semibold cursor-pointer tap-target inline-flex items-center">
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

          <section class="corp-panel p-4 sm:p-6 space-y-3">
            <div class="flex items-center gap-2.5">
              <span class="canva-icon canva-icon-sm canva-mint"><i data-lucide="messages-square"></i></span>
              <h2 class="font-corporate-serif text-lg font-semibold wits-navy-text">Case Messages Timeline (${messages.length})</h2>
            </div>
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

          <section class="corp-panel p-4 sm:p-6 space-y-3">
            <div class="flex items-center gap-2.5">
              <span class="canva-icon canva-icon-sm canva-coral"><i data-lucide="mail"></i></span>
              <h2 class="font-corporate-serif text-lg font-semibold wits-navy-text">Email Outbox Log (${emails.length})</h2>
            </div>
            <div class="divide-y divide-slate-200 max-h-[620px] overflow-y-auto pr-1">
              ${emails.map(em => {
                const sentOk = ['sent_gmail', 'sent_smtp', 'sent_resend'].includes(em.delivery_status);
                const hasRichHtml = Boolean(em.body_html && (em.body_html.includes('<table') || em.body_html.includes('<!DOCTYPE')));
                return `
                <details class="py-2.5">
                  <summary class="cursor-pointer text-xs font-semibold wits-navy-text flex items-center justify-between gap-2">
                    <span class="truncate">${esc(em.subject)}</span>
                    <span class="px-2 py-0.5 rounded-full text-[10px] shrink-0 ${sentOk ? 'bg-emerald-100 text-emerald-900' : 'bg-amber-100 text-amber-900'}">${esc(em.delivery_status)}</span>
                  </summary>
                  ${hasRichHtml ? `
                    <div class="mt-2 rounded-lg overflow-hidden border border-slate-300 bg-[#eae6df]">
                      <iframe
                        sandbox="allow-same-origin allow-popups"
                        loading="lazy"
                        title="${esc(em.subject)}"
                        class="w-full block border-0 bg-[#eae6df]"
                        style="height: 480px;"
                        srcdoc="${escSrcdoc(em.body_html)}"
                      ></iframe>
                    </div>
                  ` : `
                    <pre class="mt-2 whitespace-pre-wrap font-sans text-[11.5px] text-slate-600 bg-slate-50 border border-slate-200 rounded-lg p-3 leading-relaxed">${esc(em.body_text)}</pre>
                  `}
                </details>
              `;}).join('') || '<p class="text-xs text-slate-500">No emails logged yet.</p>'}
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
