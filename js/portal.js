// =========================================================================
// FULL-STACK CLIENT PORTAL: AUTH (EMAIL+OTP / GOOGLE / RESET),
// COMPREHENSIVE APPLICATION, YOCO CHECKOUT, AGENT WORKSPACE & CASE PDFS
// =========================================================================

const portalState = {
  loaded: false,
  publicConfig: null,
  authenticated: false,
  profile: null,
  authTab: 'signup', // 'signup' | 'otp' | 'login' | 'forgot' | 'reset'
  pendingEmail: '',
  showPassword: false,
  authDraft: {
    fullName: '',
    faculty: '',
    email: '',
    phone: '',
    needsAppealHelp: true,
    loginEmail: '',
  },
  portalTab: 'overview', // 'overview' | 'application' | 'uploads' | 'plan' | 'agent' | 'pdfs'
  selectedTier: 'tier2',
  voucherInput: '',
  busy: false,
  uploadingFiles: false,
  uploadStatusText: '',
  uploadProgressPct: 0,
  dropzoneCategory: 'auto',
  healthChecklistExpanded: false,
  inlineError: '',
  inlineNotice: '',
  testPaymentReady: false,
  googleRendered: false,
};

function updateAuthDraftField(field, val) {
  portalState.authDraft[field] = val;
}

function togglePortalPasswordVisibility(inputIds) {
  portalState.showPassword = !portalState.showPassword;
  (inputIds || []).forEach(id => {
    const el = document.getElementById(id);
    if (el) el.type = portalState.showPassword ? 'text' : 'password';
  });
  document.querySelectorAll('[data-pw-toggle-label]').forEach(el => {
    el.textContent = portalState.showPassword ? 'Hide' : 'Show';
  });
}

async function apiRequest(url, options = {}) {
  const opts = {
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  };
  const res = await fetch(url, opts);
  const data = await res.json().catch(() => ({ ok: false, error: 'Invalid server response.' }));
  if (!res.ok) {
    const err = new Error(data.error || `Request failed (${res.status})`);
    err.data = data;
    err.status = res.status;
    throw err;
  }
  return data;
}

async function initClientPortal() {
  // Google Identity Services rejects raw IP origins like http://127.0.0.1:8000.
  // Automatically switch loopback IPs to http://localhost:<port> before GIS mounts.
  if (window.location.hostname === '127.0.0.1' || window.location.hostname === '[::1]') {
    const portPart = window.location.port ? `:${window.location.port}` : '';
    const targetUrl = `${window.location.protocol}//localhost${portPart}${window.location.pathname}${window.location.search}${window.location.hash}`;
    window.location.replace(targetUrl);
    return;
  }

  try {
    const [cfg, me] = await Promise.all([
      apiRequest('/api/config/public'),
      apiRequest('/api/auth/me'),
    ]);
    portalState.publicConfig = cfg;
    portalState.authenticated = Boolean(me.authenticated && me.profile);
    portalState.profile = me.profile || null;
    if (portalState.profile && portalState.profile.case) {
      portalState.selectedTier = portalState.profile.case.plan_tier || portalState.profile.case.diagnostic?.recommended_tier || 'tier2';
      portalState.voucherInput = portalState.profile.case.voucher_code || '';
    }
    portalState.loaded = true;

    // Handle deep-links (?portal=application|plan|profile & ?yoco_status=success)
    const params = new URLSearchParams(window.location.search);
    const yocoStatus = params.get('yoco_status');
    const portalDeepLink = params.get('portal');

    if (yocoStatus === 'success' && portalState.authenticated) {
      const confirmCheckout = () =>
        apiRequest('/api/client/checkout/confirm', {
          method: 'POST',
          body: JSON.stringify({ fromYocoSuccess: true }),
        });
      try {
        let confirmed;
        try {
          confirmed = await confirmCheckout();
        } catch (firstErr) {
          if (firstErr.status === 402) {
            await new Promise(r => setTimeout(r, 2000));
            confirmed = await confirmCheckout();
          } else {
            throw firstErr;
          }
        }
        portalState.profile = confirmed.profile;
        portalState.portalTab = 'agent';
        showToast('Yoco payment confirmed! Your Faculty Specialist Agent is now connected.', 'emerald');
      } catch (e) {
        showToast(e.message, 'amber');
      }
      window.history.replaceState({}, '', window.location.pathname);
      switchMode('track');
      return;
    } else if (yocoStatus === 'cancelled' || yocoStatus === 'failed') {
      showToast('Yoco checkout was not completed. You can retry payment anytime.', 'amber');
      portalState.portalTab = 'plan';
      window.history.replaceState({}, '', window.location.pathname);
      switchMode('track');
      return;
    }

    if (portalDeepLink) {
      if (portalDeepLink === 'application') {
        portalState.portalTab = 'application';
        switchMode('student');
      } else if (portalDeepLink === 'uploads' || portalDeepLink === 'checklist') {
        portalState.portalTab = 'uploads';
        switchMode('track');
      } else if (portalDeepLink === 'plan') {
        portalState.portalTab = 'plan';
        switchMode('track');
      } else {
        portalState.portalTab = 'overview';
        switchMode('track');
      }
      window.history.replaceState({}, '', window.location.pathname);
    }

    updateHeaderAccountCta();
    if (state.mode === 'student' || state.mode === 'track') {
      renderPortalWorkspace();
    }
  } catch (err) {
    console.warn('Portal backend not reachable:', err);
    portalState.loaded = true;
    updateHeaderAccountCta();
  }
}

function updateHeaderAccountCta() {
  const mobTrackLabel = document.getElementById('mobTabTrackLabel');
  if (mobTrackLabel) {
    if (portalState.authenticated && portalState.profile) {
      const ord = portalState.profile.case?.stage_order || 1;
      mobTrackLabel.textContent = `Stage ${ord}/8`;
    } else {
      mobTrackLabel.textContent = 'Track';
    }
  }

  const btns = [
    document.getElementById('btnHeaderAccount'),
    document.getElementById('btnHeaderAccountMobile'),
  ].filter(Boolean);
  if (!btns.length) return;
  btns.forEach(btn => {
    const isMobile = btn.id === 'btnHeaderAccountMobile';
    if (portalState.authenticated && portalState.profile) {
      const first = (portalState.profile.user.full_name || 'Account').split(' ')[0];
      const ord = portalState.profile.case?.stage_order || 1;
      btn.innerHTML = `
        <span class="w-2 h-2 rounded-full bg-emerald-400 inline-block"></span>
        <span>${escapeHtml(first)} &middot; ${isMobile ? `${ord}/8` : `Stage ${ord}/8`}</span>
      `;
      btn.onclick = () => openClientPortalTab('overview');
    } else {
      btn.innerHTML = `
        <span>${isMobile ? 'Sign In' : 'Client Sign In / Start'} &rarr;</span>
      `;
      btn.onclick = () => {
        portalState.authTab = 'signup';
        switchMode('student');
      };
    }
  });
  refreshIcons();
}

function openClientPortalTab(tabKey) {
  portalState.portalTab = tabKey || 'overview';
  portalState.inlineError = '';
  portalState.inlineNotice = '';
  if (tabKey === 'application') {
    switchMode('student');
  } else {
    switchMode('track');
  }
}

function setPortalAuthTab(tab) {
  portalState.authTab = tab;
  portalState.inlineError = '';
  portalState.inlineNotice = '';
  portalState.googleRendered = false;
  renderPortalWorkspace();
}

function renderPortalWorkspace() {
  updateHeaderAccountCta();
  const targetId = state.mode === 'student' ? 'studentView' : 'trackView';
  const container = document.getElementById(targetId);
  if (!container) return;

  if (!portalState.authenticated || !portalState.profile) {
    container.innerHTML = buildClientAuthScreenHtml();
    refreshIcons();
    mountGoogleSignInButton();
    if (typeof initSiteInteractions === 'function') initSiteInteractions();
    return;
  }

  // Default smart tab based on mode & current stage
  if (state.mode === 'student' && portalState.portalTab === 'overview') {
    portalState.portalTab = 'application';
  }
  container.innerHTML = buildAuthenticatedClientDashboardHtml();
  refreshIcons();
  if (typeof initSiteInteractions === 'function') initSiteInteractions();
}

function mountGoogleSignInButton() {
  const host = document.getElementById('googleSignInMount');
  if (!host) return;
  const clientId = (portalState.publicConfig?.googleClientId || '').trim();
  if (!clientId || !clientId.endsWith('.apps.googleusercontent.com')) {
    host.innerHTML = '';
    return;
  }

  const hostname = window.location.hostname || '';
  if (hostname === '127.0.0.1' || hostname === '[::1]') {
    const portPart = window.location.port ? `:${window.location.port}` : '';
    window.location.replace(`${window.location.protocol}//localhost${portPart}${window.location.pathname}${window.location.search}${window.location.hash}`);
    return;
  }

  const isRawLanIp = /^\d{1,3}(\.\d{1,3}){3}$/.test(hostname);
  if (window.location.protocol === 'file:' || isRawLanIp) {
    const portPart = window.location.port ? `:${window.location.port}` : ':8000';
    host.innerHTML = `<p class="text-xs text-slate-500 text-center">Google Sign-In requires <a href="http://localhost${portPart}" class="font-semibold wits-navy-text underline">http://localhost${portPart}</a> or an HTTPS domain.</p>`;
    return;
  }

  let attempts = 0;
  const initGsi = () => {
    const liveHost = document.getElementById('googleSignInMount');
    if (!liveHost) return true;
    if (!window.google || !window.google.accounts || !window.google.accounts.id) return false;
    window.google.accounts.id.initialize({
      client_id: clientId,
      callback: handleGoogleCredentialResponse,
      ux_mode: 'popup',
      auto_select: false,
      itp_support: true,
      context: portalState.authTab === 'login' ? 'signin' : 'signup',
    });
    liveHost.innerHTML = '';
    const btnWidth = Math.min(340, Math.max(240, (liveHost.clientWidth || 300) - 8));
    window.google.accounts.id.renderButton(liveHost, {
      theme: 'outline',
      size: 'large',
      width: btnWidth,
      text: 'continue_with',
      shape: 'pill',
    });
    return true;
  };

  if (portalState._gsiRetryTimer) {
    clearInterval(portalState._gsiRetryTimer);
    portalState._gsiRetryTimer = null;
  }

  if (!initGsi()) {
    portalState._gsiRetryTimer = setInterval(() => {
      attempts += 1;
      if (initGsi() || attempts >= 15) {
        clearInterval(portalState._gsiRetryTimer);
        portalState._gsiRetryTimer = null;
      }
    }, 400);
  }
}

async function handleGoogleCredentialResponse(response) {
  if (!response || !response.credential) return;
  try {
    const facEl = document.getElementById('regFaculty');
    const faculty = facEl ? facEl.value : '';
    const data = await apiRequest('/api/auth/google', {
      method: 'POST',
      body: JSON.stringify({ credential: response.credential, faculty }),
    });
    portalState.authenticated = true;
    portalState.profile = data.profile;
    portalState.portalTab = data.isNewUser ? 'application' : 'overview';
    showToast(data.message || 'Signed in with Google.', 'emerald');
    renderPortalWorkspace();
  } catch (err) {
    portalState.inlineError = err.message;
    renderPortalWorkspace();
  }
}

function buildReadinessGaugeSvg(score) {
  const pct = Math.max(0, Math.min(100, Number(score) || 60));
  const r = 44;
  const circ = 2 * Math.PI * r;
  const offset = circ - (pct / 100) * circ;
  const strokeColor = pct >= 80 ? '#059669' : pct >= 60 ? '#0d4785' : '#d97706';
  const badgeLabel = pct >= 80 ? 'Looking Good' : pct >= 60 ? 'In Progress' : 'Needs Proof';
  return `
    <div class="flex items-center gap-4">
      <div class="relative w-24 h-24 shrink-0">
        <svg viewBox="0 0 108 108" class="w-full h-full -rotate-90">
          <circle cx="54" cy="54" r="${r}" fill="none" stroke="#e2ecf7" stroke-width="9" />
          <circle
            cx="54" cy="54" r="${r}"
            fill="none"
            stroke="${strokeColor}"
            stroke-width="9"
            stroke-linecap="round"
            stroke-dasharray="${circ.toFixed(1)}"
            stroke-dashoffset="${offset.toFixed(1)}"
            style="--gauge-circ: ${circ.toFixed(1)};"
            class="gauge-ring-animate"
          />
        </svg>
        <div class="absolute inset-0 flex flex-col items-center justify-center">
          <span class="text-xl font-bold wits-navy-text tabular-nums leading-none">${pct}%</span>
          <span class="text-[9.5px] font-semibold uppercase tracking-wider text-slate-500 mt-0.5">Ready</span>
        </div>
      </div>
      <div class="space-y-1 min-w-0">
        <span class="inline-block text-[11px] font-bold px-2.5 py-0.5 rounded-full ${pct >= 80 ? 'bg-emerald-100 text-emerald-900' : pct >= 60 ? 'bg-sky-100 text-[#0b4f8a]' : 'bg-amber-100 text-amber-900'}">${badgeLabel}</span>
        <div class="text-sm font-semibold wits-navy-text leading-snug">Appeal Readiness</div>
        <p class="text-xs text-slate-500 leading-snug">Based on your forms &amp; proof.</p>
      </div>
    </div>
  `;
}

function buildMiniPdfFolioSvg(_accentColor, codeLabel) {
  return `
    <svg viewBox="0 0 52 68" class="w-11 h-14 shrink-0" aria-hidden="true">
      <rect x="4" y="4" width="44" height="60" rx="2" fill="#f1f5f9" stroke="#cbd5e1" stroke-width="1" />
      <rect x="2" y="2" width="44" height="60" rx="2" fill="#ffffff" stroke="#94a3b8" stroke-width="1.2" />
      <rect x="2" y="2" width="4" height="60" fill="#002855" />
      <rect x="11" y="10" width="29" height="11" rx="1.5" fill="#f1f5f9" />
      <text x="25.5" y="18" text-anchor="middle" fill="#002855" font-size="7" font-weight="700" font-family="JetBrains Mono, monospace">${codeLabel}</text>
      <line x1="11" y1="28" x2="39" y2="28" stroke="#94a3b8" stroke-width="1.6" />
      <line x1="11" y1="35" x2="36" y2="35" stroke="#cbd5e1" stroke-width="1.6" />
      <line x1="11" y1="42" x2="38" y2="42" stroke="#cbd5e1" stroke-width="1.6" />
      <line x1="11" y1="49" x2="29" y2="49" stroke="#cbd5e1" stroke-width="1.6" />
    </svg>
  `;
}

function buildYocoTrustStripHtml() {
  return `
    <div class="flex flex-wrap items-center gap-2 pt-1" aria-label="Supported South African payment methods">
      <span class="inline-flex items-center px-2.5 py-1 rounded bg-[#002855] text-white font-corporate-mono text-[11px] font-bold tracking-wide">YOCO</span>
      <span class="inline-flex items-center px-2.5 py-1 rounded bg-[#faf8f4] border border-slate-300 text-[#1a1f71] font-bold text-[11px] tracking-wider">VISA</span>
      <span class="inline-flex items-center px-2.5 py-1 rounded bg-[#faf8f4] border border-slate-300 text-slate-800 font-semibold text-[11px]">Mastercard</span>
      <span class="inline-flex items-center px-2.5 py-1 rounded bg-emerald-50/90 border border-emerald-200 text-emerald-900 font-semibold text-[11px]">Instant EFT (ZA)</span>
      <span class="text-[11px] text-slate-600 ml-1">256-bit TLS Encrypted</span>
    </div>
  `;
}

function buildClientAuthScreenHtml() {
  const tab = portalState.authTab;
  const draft = portalState.authDraft || {};
  const activeFac = draft.faculty || '';
  const googleReady = Boolean(portalState.publicConfig?.googleConfigured && portalState.publicConfig?.googleClientId);
  const otpRequired = Boolean(portalState.publicConfig?.emailVerificationRequired);
  const pwType = portalState.showPassword ? 'text' : 'password';
  const pwToggleLabel = portalState.showPassword ? 'Hide' : 'Show';

  const alertHtml = `
    ${portalState.inlineError ? `<div class="p-3.5 rounded-md bg-rose-50/90 border border-rose-200 text-rose-900 text-sm font-medium">${escapeHtml(portalState.inlineError)}</div>` : ''}
    ${portalState.inlineNotice ? `<div class="p-3.5 rounded-md bg-sky-50/90 border border-sky-200 text-[#002855] text-sm font-medium">${escapeHtml(portalState.inlineNotice)}</div>` : ''}
  `;

  return `
    <div class="photo-bg-panel p-4 sm:p-8 view-animate-in" style="border-top: 3px solid #002855;">
      <img src="assets/images/great-hall-main.jpg" onerror="this.onerror=null;this.src='assets/images/library-lawns.jpg';" alt="" aria-hidden="true" class="photo-bg-media" />
      <div class="photo-bg-wash" aria-hidden="true"></div>

      <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-start">
        <!-- Left Documentary Photo Mosaic & Flowing 4-Step Storyboard Rail -->
        <div class="lg:col-span-5 space-y-3.5">
          <div class="space-y-2">
            <div class="photo-3d-frame overflow-hidden">
              <img src="assets/images/east-campus.jpg" alt="Student preparing appeal documents in the university library" class="w-full h-40 sm:h-44 object-cover object-center block transition-transform duration-500 hover:scale-[1.03]" />
            </div>
            <div class="grid grid-cols-2 gap-2">
              <div class="photo-3d-frame overflow-hidden">
                <img src="assets/images/jacarandas.jpg" alt="Students studying together with notebooks" class="w-full h-24 object-cover object-center block transition-transform duration-500 hover:scale-[1.04]" />
              </div>
              <div class="photo-3d-frame overflow-hidden">
                <img src="assets/images/library-lawns.jpg" alt="Students walking across campus lawns" class="w-full h-24 object-cover object-center block transition-transform duration-500 hover:scale-[1.04]" />
              </div>
            </div>
          </div>

          <h1 class="font-corporate-serif text-xl sm:text-2xl font-semibold wits-navy-text leading-tight">
            Start Your Appeal
          </h1>

          <div id="authFlowWrap" class="flow-list-wrap">
            <div class="flow-list-rail" data-flow-rail aria-hidden="true">
              <div class="flow-list-rail-fill" data-flow-fill></div>
              <div class="flow-list-runner" data-flow-runner></div>
            </div>

            <ul class="flow-list text-[13.5px] sm:text-sm text-slate-700">
              ${[
                ['Create Account', 'Sign up in seconds with your email or Google.'],
                ['Fill Appeal Form', 'Enter your Faculty, code & 2026 details.'],
                ['Upload & Verify', 'Attach proof and check off Wits rules.'],
                ['Choose Plan & PDF', 'Connect your Faculty advisor and download your pack.']
              ].map(([t, d], idx) => `
                <li
                  class="flow-list-item ${idx === 0 ? 'is-current is-passed' : ''}"
                  style="--flow-delay: ${idx * 100}ms;"
                  onmouseenter="if (typeof syncGenericFlowList === 'function') syncGenericFlowList('authFlowWrap', ${idx})"
                  onclick="if (typeof syncGenericFlowList === 'function') syncGenericFlowList('authFlowWrap', ${idx})"
                >
                  <span class="flow-list-dot" aria-hidden="true"></span>
                  <div class="flow-list-body">
                    <strong class="wits-navy-text">${t}:</strong> <span class="text-slate-700">${d}</span>
                  </div>
                </li>
              `).join('')}
            </ul>
          </div>

          <div class="editorial-accent-note text-xs text-slate-700 bg-[#faf8f4]/80">
            <span>POPIA compliant &middot; Confidential case records &middot; Diagnosis disclosure optional</span>
          </div>
        </div>

        <!-- Right Interactive Auth Card (Warm Translucent Editorial Paper, Zero Stark White) -->
        <div class="lg:col-span-7 corp-panel-top-navy p-4 sm:p-7 space-y-4 sm:space-y-5 view-animate-in">
          <div class="mobile-pill-scroll no-scrollbar border-b border-slate-300/70 pb-3.5">
            <button type="button" onclick="setPortalAuthTab('signup')" class="editorial-tab-btn shrink-0 whitespace-nowrap ${tab === 'signup' || tab === 'otp' ? 'is-selected' : 'is-unselected'}"><span>Create Account</span></button>
            <button type="button" onclick="setPortalAuthTab('login')" class="editorial-tab-btn shrink-0 whitespace-nowrap ${tab === 'login' ? 'is-selected' : 'is-unselected'}"><span>Sign In</span></button>
            <button type="button" onclick="setPortalAuthTab('forgot')" class="editorial-tab-btn shrink-0 whitespace-nowrap ${tab === 'forgot' || tab === 'reset' ? 'is-selected' : 'is-unselected'}"><span>Reset Password</span></button>
          </div>

          ${alertHtml}

          ${tab === 'signup' ? `
            <form onsubmit="handleClientRegister(event)" class="space-y-4">
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label class="block text-xs font-semibold text-slate-700 mb-1" for="regFullName">Full Name *</label>
                  <input id="regFullName" type="text" required autocomplete="name" value="${escapeHtml(draft.fullName || '')}" oninput="updateAuthDraftField('fullName', this.value)" placeholder="Enter your full name" class="corp-input w-full px-3.5 py-2.5 text-sm rounded-lg" />
                </div>
                <div>
                  <label class="block text-xs font-semibold text-slate-700 mb-1" for="regFaculty">Your Wits Faculty *</label>
                  <select id="regFaculty" required onchange="updateAuthDraftField('faculty', this.value)" class="corp-input w-full px-3.5 py-2.5 text-sm rounded-lg">
                    <option value="" disabled ${!activeFac ? 'selected' : ''}>Select your Faculty...</option>
                    <option value="Science" ${activeFac === 'Science' ? 'selected' : ''}>Faculty of Science</option>
                    <option value="CLM" ${activeFac === 'CLM' ? 'selected' : ''}>Commerce, Law &amp; Management (CLM)</option>
                    <option value="EBE" ${activeFac === 'EBE' ? 'selected' : ''}>Engineering &amp; Built Environment (EBE)</option>
                    <option value="Humanities" ${activeFac === 'Humanities' ? 'selected' : ''}>Humanities (incl. Education)</option>
                    <option value="HealthSciences" ${activeFac === 'HealthSciences' ? 'selected' : ''}>Health Sciences</option>
                  </select>
                </div>
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label class="block text-xs font-semibold text-slate-700 mb-1" for="regEmail">Email Address *</label>
                  <input id="regEmail" type="email" required autocomplete="email" value="${escapeHtml(draft.email || '')}" oninput="updateAuthDraftField('email', this.value)" placeholder="Enter your email address" class="corp-input w-full px-3.5 py-2.5 text-sm rounded-lg" />
                </div>
                <div>
                  <label class="block text-xs font-semibold text-slate-700 mb-1" for="regPhone">WhatsApp / Mobile Number</label>
                  <input id="regPhone" type="tel" autocomplete="tel" value="${escapeHtml(draft.phone || '')}" oninput="updateAuthDraftField('phone', this.value)" placeholder="Mobile number (optional)" class="corp-input w-full px-3.5 py-2.5 text-sm rounded-lg" />
                </div>
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <div class="flex items-center justify-between mb-1">
                    <label class="block text-xs font-semibold text-slate-700" for="regPassword">Create Password * (min 6 chars)</label>
                    <button type="button" onclick="togglePortalPasswordVisibility(['regPassword','regPasswordConfirm'])" data-pw-toggle-label class="text-xs font-semibold text-[#0d4785] hover:underline">${pwToggleLabel}</button>
                  </div>
                  <input id="regPassword" type="${pwType}" required minlength="6" autocomplete="new-password" placeholder="Choose a strong password" class="corp-input w-full px-3.5 py-2.5 text-sm rounded-lg" />
                </div>
                <div>
                  <label class="block text-xs font-semibold text-slate-700 mb-1" for="regPasswordConfirm">Confirm Password *</label>
                  <input id="regPasswordConfirm" type="${pwType}" required minlength="6" autocomplete="new-password" placeholder="Re-enter your password" class="corp-input w-full px-3.5 py-2.5 text-sm rounded-lg" />
                </div>
              </div>

              <button type="submit" ${portalState.busy ? 'disabled' : ''} class="w-full btn-corp-primary py-3 text-sm font-semibold tap-target">
                ${portalState.busy
                  ? (otpRequired ? 'Sending Verification Code...' : 'Creating Your Account...')
                  : (otpRequired ? 'Create Account & Verify Email &rarr;' : 'Create My Account & Start Appeal &rarr;')}
              </button>

              <p class="text-xs text-center text-slate-500">
                Already have an account?
                <button type="button" onclick="setPortalAuthTab('login')" class="font-semibold wits-navy-text hover:underline">Sign in here</button>
              </p>

              ${googleReady ? `
                <div class="relative py-1 flex items-center justify-center">
                  <div class="border-t border-slate-200 w-full"></div>
                  <span class="bg-white px-3 text-xs font-medium text-slate-400 uppercase whitespace-nowrap">or continue with Google</span>
                  <div class="border-t border-slate-200 w-full"></div>
                </div>
                <div id="googleSignInMount" class="flex flex-col items-center justify-center"></div>
              ` : ''}
            </form>
          ` : tab === 'otp' ? `
            <form onsubmit="handleVerifyOtp(event)" class="space-y-4">
              <div class="space-y-1">
                <h2 class="font-corporate-serif text-xl font-semibold wits-navy-text">Enter Your 6-Digit Verification Code</h2>
                <p class="text-sm text-slate-600">We emailed a 6-digit verification code to <strong>${escapeHtml(portalState.pendingEmail)}</strong>. Enter it below to activate your account.</p>
              </div>
              <div>
                <label class="block text-xs font-semibold text-slate-700 mb-1" for="otpEmail">Email Address</label>
                <input id="otpEmail" type="email" required value="${escapeHtml(portalState.pendingEmail)}" oninput="portalState.pendingEmail = this.value.trim()" class="corp-input w-full px-3.5 py-2.5 text-sm rounded-lg bg-slate-50" />
              </div>
              <div>
                <label class="block text-xs font-semibold text-slate-700 mb-1" for="otpCodeInput">6-Digit Verification Code *</label>
                <input id="otpCodeInput" type="text" required maxlength="6" pattern="[0-9]{6}" inputmode="numeric" autocomplete="one-time-code" oninput="this.value = this.value.replace(/\\D/g, '').slice(0, 6)" placeholder="000000" class="corp-input w-full px-4 py-3 text-center text-2xl font-corporate-mono tracking-[0.4em] rounded-lg" />
              </div>
              <div class="flex flex-wrap items-center gap-3">
                <button type="submit" ${portalState.busy ? 'disabled' : ''} class="flex-1 btn-corp-primary py-3 text-sm font-semibold tap-target">
                  ${portalState.busy ? 'Verifying...' : 'Verify Account & Continue &rarr;'}
                </button>
                <button type="button" onclick="handleResendOtp('signup')" class="btn-corp-neutral px-4 py-3 text-sm font-semibold tap-target">
                  Resend Code
                </button>
              </div>
            </form>
          ` : tab === 'login' ? `
            <form onsubmit="handleClientLogin(event)" class="space-y-4">
              <div>
                <label class="block text-xs font-semibold text-slate-700 mb-1" for="loginEmail">Email Address</label>
                <input id="loginEmail" type="email" required autocomplete="email" value="${escapeHtml(draft.loginEmail || '')}" oninput="updateAuthDraftField('loginEmail', this.value)" placeholder="Enter your email address" class="corp-input w-full px-3.5 py-2.5 text-sm rounded-lg" />
              </div>
              <div>
                <div class="flex items-center justify-between mb-1">
                  <label class="block text-xs font-semibold text-slate-700" for="loginPassword">Password</label>
                  <div class="flex items-center gap-3">
                    <button type="button" onclick="togglePortalPasswordVisibility(['loginPassword'])" data-pw-toggle-label class="text-xs font-semibold text-slate-500 hover:underline">${pwToggleLabel}</button>
                    <button type="button" onclick="setPortalAuthTab('forgot')" class="text-xs font-semibold text-[#0d4785] hover:underline">Forgot Password?</button>
                  </div>
                </div>
                <input id="loginPassword" type="${pwType}" required autocomplete="current-password" placeholder="Enter your password" class="corp-input w-full px-3.5 py-2.5 text-sm rounded-lg" />
              </div>
              <button type="submit" ${portalState.busy ? 'disabled' : ''} class="w-full btn-corp-primary py-3 text-sm font-semibold tap-target">
                ${portalState.busy ? 'Signing In...' : 'Sign In to My Profile &rarr;'}
              </button>

              <p class="text-xs text-center text-slate-500">
                New here?
                <button type="button" onclick="setPortalAuthTab('signup')" class="font-semibold wits-navy-text hover:underline">Create an account</button>
              </p>

              ${googleReady ? `
                <div class="relative py-1 flex items-center justify-center">
                  <div class="border-t border-slate-200 w-full"></div>
                  <span class="bg-white px-3 text-xs font-medium text-slate-400 uppercase whitespace-nowrap">or sign in with Google</span>
                  <div class="border-t border-slate-200 w-full"></div>
                </div>
                <div id="googleSignInMount" class="flex flex-col items-center justify-center"></div>
              ` : ''}
            </form>
          ` : tab === 'forgot' ? `
            <form onsubmit="handleForgotPassword(event)" class="space-y-4">
              <div class="space-y-1">
                <h2 class="font-corporate-serif text-xl font-semibold wits-navy-text">Reset Your Password</h2>
                <p class="text-sm text-slate-600">Enter your account email address and we will email you a 6-digit password reset code.</p>
              </div>
              <div>
                <label class="block text-xs font-semibold text-slate-700 mb-1" for="forgotEmail">Account Email Address *</label>
                <input id="forgotEmail" type="email" required autocomplete="email" value="${escapeHtml(portalState.pendingEmail || '')}" oninput="portalState.pendingEmail = this.value.trim()" placeholder="Enter your account email" class="corp-input w-full px-3.5 py-2.5 text-sm rounded-lg" />
              </div>
              <button type="submit" ${portalState.busy ? 'disabled' : ''} class="w-full btn-corp-primary py-3 text-sm font-semibold tap-target">
                ${portalState.busy ? 'Sending Reset Code...' : 'Send Password Reset Code &rarr;'}
              </button>
            </form>
          ` : `
            <form onsubmit="handleResetPassword(event)" class="space-y-4">
              <div class="space-y-1">
                <h2 class="font-corporate-serif text-xl font-semibold wits-navy-text">Enter Reset Code &amp; New Password</h2>
                <p class="text-sm text-slate-600">Enter the 6-digit code sent to <strong>${escapeHtml(portalState.pendingEmail)}</strong> and choose your new login password.</p>
              </div>
              <div>
                <label class="block text-xs font-semibold text-slate-700 mb-1" for="resetEmail">Email Address</label>
                <input id="resetEmail" type="email" required value="${escapeHtml(portalState.pendingEmail)}" oninput="portalState.pendingEmail = this.value.trim()" class="corp-input w-full px-3.5 py-2.5 text-sm rounded-lg bg-slate-50" />
              </div>
              <div>
                <label class="block text-xs font-semibold text-slate-700 mb-1" for="resetOtp">6-Digit Reset Code *</label>
                <input id="resetOtp" type="text" required maxlength="6" pattern="[0-9]{6}" inputmode="numeric" autocomplete="one-time-code" oninput="this.value = this.value.replace(/\\D/g, '').slice(0, 6)" placeholder="000000" class="corp-input w-full px-4 py-2.5 text-center text-xl font-corporate-mono tracking-[0.35em] rounded-lg" />
              </div>
              <div>
                <div class="flex items-center justify-between mb-1">
                  <label class="block text-xs font-semibold text-slate-700" for="resetNewPw">New Password * (min 6 characters)</label>
                  <button type="button" onclick="togglePortalPasswordVisibility(['resetNewPw'])" data-pw-toggle-label class="text-xs font-semibold text-[#0d4785] hover:underline">${pwToggleLabel}</button>
                </div>
                <input id="resetNewPw" type="${pwType}" required minlength="6" autocomplete="new-password" placeholder="Enter your new password" class="corp-input w-full px-3.5 py-2.5 text-sm rounded-lg" />
              </div>
              <button type="submit" ${portalState.busy ? 'disabled' : ''} class="w-full btn-corp-primary py-3 text-sm font-semibold tap-target">
                ${portalState.busy ? 'Updating Password...' : 'Save New Password &rarr;'}
              </button>
            </form>
          `}
        </div>
      </div>
    </div>
  `;
}

// =========================================================================
// AUTH HANDLERS
// =========================================================================
async function handleClientRegister(ev) {
  ev.preventDefault();
  portalState.inlineError = '';
  portalState.inlineNotice = '';

  const fullName = document.getElementById('regFullName').value.trim();
  const faculty = document.getElementById('regFaculty').value;
  const email = document.getElementById('regEmail').value.trim();
  const phone = document.getElementById('regPhone').value.trim();
  const password = document.getElementById('regPassword').value;
  const confirmEl = document.getElementById('regPasswordConfirm');
  const passwordConfirm = confirmEl ? confirmEl.value : password;
  const needsEl = document.getElementById('regNeedsHelp');
  const needsAppealHelp = needsEl ? needsEl.checked : true;

  portalState.authDraft = {
    ...portalState.authDraft,
    fullName,
    faculty,
    email,
    phone,
    needsAppealHelp,
    loginEmail: email,
  };

  if (password !== passwordConfirm) {
    portalState.inlineError = 'Passwords do not match. Please check both password fields.';
    renderPortalWorkspace();
    return;
  }

  portalState.busy = true;
  renderPortalWorkspace();
  try {
    const res = await apiRequest('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ fullName, faculty, email, phone, password, needsAppealHelp }),
    });
    if (res.requiresOtp === false && res.profile) {
      portalState.authenticated = true;
      portalState.profile = res.profile;
      portalState.portalTab = 'application';
      portalState.inlineNotice = res.message || 'Account created! Complete your appeal form below.';
      showToast('Account created! Complete your appeal form next.', 'emerald');
    } else {
      portalState.pendingEmail = res.email || email;
      portalState.inlineNotice = res.message;
      portalState.authTab = 'otp';
    }
  } catch (err) {
    portalState.inlineError = err.message;
  } finally {
    portalState.busy = false;
    renderPortalWorkspace();
  }
}

async function handleVerifyOtp(ev) {
  ev.preventDefault();
  portalState.busy = true;
  portalState.inlineError = '';
  const email = document.getElementById('otpEmail').value.trim();
  const otp = document.getElementById('otpCodeInput').value.replace(/\D/g, '').trim();
  portalState.pendingEmail = email;
  renderPortalWorkspace();
  try {
    const res = await apiRequest('/api/auth/verify-otp', { method: 'POST', body: JSON.stringify({ email, otp }) });
    portalState.authenticated = true;
    portalState.profile = res.profile;
    portalState.portalTab = 'application';
    portalState.inlineNotice = res.message;
    showToast('Account verified! Complete your appeal form next.', 'emerald');
  } catch (err) {
    portalState.inlineError = err.message;
  } finally {
    portalState.busy = false;
    renderPortalWorkspace();
  }
}

async function handleResendOtp(purpose) {
  try {
    const res = await apiRequest('/api/auth/resend-otp', {
      method: 'POST',
      body: JSON.stringify({ email: portalState.pendingEmail, purpose }),
    });
    portalState.inlineError = '';
    portalState.inlineNotice = res.message;
    renderPortalWorkspace();
  } catch (err) {
    portalState.inlineError = err.message;
    renderPortalWorkspace();
  }
}

async function handleClientLogin(ev) {
  ev.preventDefault();
  portalState.busy = true;
  portalState.inlineError = '';
  const email = document.getElementById('loginEmail').value.trim();
  const password = document.getElementById('loginPassword').value;
  portalState.authDraft.loginEmail = email;
  renderPortalWorkspace();
  try {
    const res = await apiRequest('/api/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) });
    portalState.authenticated = true;
    portalState.profile = res.profile;
    portalState.selectedTier = res.profile.case.plan_tier || res.profile.case.diagnostic?.recommended_tier || 'tier2';
    portalState.portalTab = res.profile.case.stage_order <= 1 ? 'application' : 'overview';
    showToast(`Welcome back, ${res.profile.user.full_name}!`, 'emerald');
  } catch (err) {
    if (err.data?.requiresOtp) {
      portalState.pendingEmail = err.data.email || email;
      portalState.authTab = 'otp';
    }
    portalState.inlineError = err.message;
  } finally {
    portalState.busy = false;
    renderPortalWorkspace();
  }
}

async function handleForgotPassword(ev) {
  ev.preventDefault();
  portalState.busy = true;
  portalState.inlineError = '';
  const email = document.getElementById('forgotEmail').value.trim();
  portalState.pendingEmail = email;
  renderPortalWorkspace();
  try {
    const res = await apiRequest('/api/auth/forgot-password', { method: 'POST', body: JSON.stringify({ email }) });
    portalState.pendingEmail = email;
    portalState.inlineNotice = res.message;
    portalState.authTab = 'reset';
  } catch (err) {
    portalState.inlineError = err.message;
  } finally {
    portalState.busy = false;
    renderPortalWorkspace();
  }
}

async function handleResetPassword(ev) {
  ev.preventDefault();
  portalState.busy = true;
  portalState.inlineError = '';
  const email = document.getElementById('resetEmail').value.trim();
  const otp = document.getElementById('resetOtp').value.replace(/\D/g, '').trim();
  const newPassword = document.getElementById('resetNewPw').value;
  portalState.pendingEmail = email;
  renderPortalWorkspace();
  try {
    const res = await apiRequest('/api/auth/reset-password', { method: 'POST', body: JSON.stringify({ email, otp, newPassword }) });
    portalState.inlineNotice = res.message;
    portalState.authTab = 'login';
    showToast('Password updated! Please sign in.', 'emerald');
  } catch (err) {
    portalState.inlineError = err.message;
  } finally {
    portalState.busy = false;
    renderPortalWorkspace();
  }
}

async function handleClientLogout() {
  try {
    await apiRequest('/api/auth/logout', { method: 'POST' });
  } catch (_) {}
  portalState.authenticated = false;
  portalState.profile = null;
  portalState.authTab = 'login';
  portalState.inlineNotice = 'Signed out cleanly.';
  updateHeaderAccountCta();
  renderPortalWorkspace();
}

async function refreshClientProfile() {
  try {
    const res = await apiRequest('/api/client/profile');
    portalState.profile = res.profile;
    showToast('Profile refreshed from server.', 'navy');
    renderPortalWorkspace();
  } catch (err) {
    showToast(err.message, 'amber');
  }
}

// =========================================================================
// AUTHENTICATED CLIENT DASHBOARD & 8-STAGE TRACKER
// =========================================================================
function setClientPortalTab(tab) {
  portalState.portalTab = tab;
  portalState.inlineError = '';
  portalState.inlineNotice = '';
  renderPortalWorkspace();
}

function buildAuthenticatedClientDashboardHtml() {
  const p = portalState.profile;
  const u = p.user;
  const c = p.case;
  const diag = c.diagnostic || {};
  const stages = p.stages || [];
  const activeTab = portalState.portalTab || 'overview';
  const facTheme = typeof getFacultyDeskTheme === 'function' ? getFacultyDeskTheme(diag.faculty_key || 'Science') : null;
  const cutoffIso = diag.cutoff_iso || facTheme?.cutoffIso || '2027-01-06T23:59:59+02:00';
  const cutoffText = diag.cutoff || '06 January 2027 (24:00)';
  const uploadedCount = (p.files || []).length;

  const tabs = [
    { id: 'overview', label: 'Overview' },
    { id: 'application', label: 'Appeal Form' },
    { id: 'uploads', label: `Uploads & Checklist${uploadedCount ? ` (${uploadedCount})` : ''}` },
    { id: 'plan', label: 'Plan & Pay' },
    { id: 'agent', label: 'Specialist Chat' },
    { id: 'pdfs', label: 'PDFs & Emails' },
  ];

  return `
    <div class="space-y-5 sm:space-y-6">
      <section class="photo-bg-panel overflow-hidden">
        <img src="assets/images/library-lawns.jpg" onerror="this.onerror=null;this.src='assets/images/east-campus.jpg';" alt="" aria-hidden="true" class="photo-bg-media" />
        <div class="photo-bg-wash" aria-hidden="true"></div>

        <div class="photo-banner-dark rounded-none border-0 px-4 sm:px-7 py-5 sm:py-6 flex flex-col sm:flex-row sm:flex-wrap items-start sm:items-center justify-between gap-4">
          <img src="assets/images/great-hall-main.jpg" alt="University campus columns" class="photo-banner-img" />
          <div class="photo-banner-scrim" aria-hidden="true"></div>
          <div class="min-w-0 space-y-1.5">
            <div class="flex flex-wrap items-center gap-1.5 text-[11px] sm:text-xs">
              <span class="font-corporate-mono font-bold px-2.5 py-0.5 rounded bg-white text-[#002855]">${escapeHtml(c.ticket_ref)}</span>
              <span class="font-semibold px-2.5 py-0.5 rounded ${c.is_paid ? 'bg-emerald-200 text-emerald-950' : 'bg-amber-200 text-amber-950'}">${escapeHtml(c.payment_status)}</span>
              <span class="font-semibold px-2.5 py-0.5 rounded bg-white/15 text-white border border-white/25">${escapeHtml(c.stage_label)}</span>
              ${typeof buildCountdownBadgeHtml === 'function' ? buildCountdownBadgeHtml(cutoffIso, 'full', true) : ''}
            </div>
            <h1 class="font-corporate-serif text-lg sm:text-2xl font-semibold text-white leading-snug">
              ${escapeHtml(u.full_name)} &middot; ${escapeHtml(diag.faculty_name || 'Wits Appeal')}
            </h1>
          </div>

          <div class="grid grid-cols-2 sm:flex items-center gap-2 w-full sm:w-auto shrink-0">
            <button type="button" onclick="refreshClientProfile()" class="hero-btn-ghost px-3.5 py-2 text-xs sm:text-sm font-semibold text-white tap-target inline-flex items-center justify-center">
              <span>Refresh</span>
            </button>
            <button type="button" onclick="handleClientLogout()" class="hero-btn-primary-gold px-3.5 py-2 text-xs sm:text-sm font-semibold tap-target inline-flex items-center justify-center">
              Sign Out
            </button>
          </div>
        </div>

        <div class="p-4 sm:p-6 space-y-4">
          <div class="space-y-2">
          <div class="h-1.5 w-full rounded-sm bg-slate-300/70 overflow-hidden">
            <div class="h-full bg-[#002855] transition-all duration-300" style="width: ${Math.max(12, Math.round(((c.stage_order || 1) / 8) * 100))}%;"></div>
          </div>

          <details class="sm:hidden rounded border border-slate-300/80 bg-[#faf8f4]/80 px-3 py-2">
            <summary class="cursor-pointer flex items-center justify-between gap-2 text-xs font-semibold wits-navy-text">
              <span class="truncate">${escapeHtml(c.stage_label)}</span>
              <span class="text-slate-600 shrink-0">Stages &darr;</span>
            </summary>
            <div class="grid grid-cols-2 gap-1.5 pt-2 mt-2 border-t border-slate-300/70">
              ${stages.map(st => {
                const done = c.stage_order > st.order;
                const cur = c.stage_order === st.order;
                return `
                  <div class="p-2 rounded border text-xs font-semibold ${cur ? 'bg-[#002855] text-white border-[#002855]' : done ? 'bg-emerald-50/90 text-emerald-950 border-emerald-200' : 'bg-[#faf8f4]/80 text-slate-600 border-slate-300/75'}">
                    ${done ? '&#10003; ' : ''}${escapeHtml(st.label)}
                  </div>
                `;
              }).join('')}
            </div>
          </details>

          <div class="hidden sm:grid sm:grid-cols-4 lg:grid-cols-8 gap-1.5 pt-1">
            ${stages.map(st => {
              const done = c.stage_order > st.order;
              const cur = c.stage_order === st.order;
              return `
                <div class="p-2 rounded border text-xs font-semibold ${cur ? 'bg-[#002855] text-white border-[#002855]' : done ? 'bg-emerald-50/90 text-emerald-950 border-emerald-200' : 'bg-[#faf8f4]/80 text-slate-600 border-slate-300/75'}">
                  ${done ? '&#10003; ' : ''}${escapeHtml(st.label)}
                </div>
              `;
            }).join('')}
          </div>
        </div>

        <!-- Swipeable Mobile / Wrapped Desktop Client Portal Section Tabs -->
        <div class="mobile-pill-scroll no-scrollbar -mx-1 px-1 pt-1">
          ${tabs.map(t => `
            <button type="button" onclick="setClientPortalTab('${t.id}')" class="editorial-tab-btn shrink-0 whitespace-nowrap ${activeTab === t.id ? 'is-selected' : 'is-unselected'}">
              <span>${escapeHtml(t.label)}</span>
            </button>
          `).join('')}
        </div>

        ${portalState.inlineError ? `<div class="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-900 text-sm">${escapeHtml(portalState.inlineError)}</div>` : ''}
        ${portalState.inlineNotice ? `<div class="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-950 text-sm">${escapeHtml(portalState.inlineNotice)}</div>` : ''}
        </div>
      </section>

      <!-- Active Tab Content -->
      <div class="view-animate-in">
        ${activeTab === 'overview' ? buildClientOverviewTabHtml(p)
          : activeTab === 'application' ? buildClientApplicationTabHtml(p)
          : activeTab === 'uploads' ? buildClientUploadsAndChecklistTabHtml(p)
          : activeTab === 'plan' ? buildClientPlanTabHtml(p)
          : activeTab === 'agent' ? buildClientAgentTabHtml(p)
          : buildClientPdfsAndEmailsTabHtml(p)}
      </div>
    </div>
  `;
}

function buildClientOverviewTabHtml(p) {
  const c = p.case;
  const diag = c.diagnostic || {};
  const cutoffIso = diag.cutoff_iso || '2027-01-06T23:59:59+02:00';
  let nextCta = `<button type="button" onclick="setClientPortalTab('application')" class="btn-corp-primary w-full sm:w-auto px-5 py-2.5 text-sm font-semibold tap-target inline-flex items-center justify-center">Fill Appeal Form &rarr;</button>`;
  if (c.stage_order === 2 || c.stage_order === 3) {
    nextCta = `
      <div class="flex flex-wrap items-center gap-2">
        <button type="button" onclick="setClientPortalTab('uploads')" class="btn-corp-secondary px-4 py-2 text-xs sm:text-sm font-semibold tap-target inline-flex items-center justify-center">Uploads &amp; Checklist</button>
        <button type="button" onclick="setClientPortalTab('plan')" class="btn-corp-primary px-5 py-2.5 text-xs sm:text-sm font-semibold tap-target inline-flex items-center justify-center">Choose Plan &amp; Pay &rarr;</button>
      </div>
    `;
  } else if (c.stage_order >= 4 && c.stage_order <= 6) {
    nextCta = `<button type="button" onclick="setClientPortalTab('uploads')" class="btn-corp-primary w-full sm:w-auto px-5 py-2.5 text-sm font-semibold tap-target inline-flex items-center justify-center">Upload Docs &amp; Verify Checklist &rarr;</button>`;
  } else if (c.stage_order >= 7) {
    nextCta = `<button type="button" onclick="setClientPortalTab('pdfs')" class="btn-corp-primary w-full sm:w-auto px-5 py-2.5 text-sm font-semibold tap-target inline-flex items-center justify-center">Download Final PDFs &rarr;</button>`;
  }

  return `
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6">
      <div class="lg:col-span-8 corp-panel p-4 sm:p-6 space-y-5">
        <div class="flex flex-col sm:flex-row sm:flex-wrap sm:items-center justify-between gap-3 border-b border-slate-300/70 pb-3.5">
          <h2 class="font-corporate-serif text-xl font-semibold wits-navy-text">Case Overview</h2>
          ${nextCta}
        </div>

        <!-- Wits Blue Photo Midnight Cutoff Banner Inside Overview -->
        <div class="photo-banner-dark p-4 space-y-2">
          <img src="assets/images/east-campus.jpg" alt="" aria-hidden="true" class="photo-banner-img" />
          <div class="photo-banner-scrim" aria-hidden="true"></div>
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div class="text-xs sm:text-sm">
              <strong class="text-white">Wits Self-Service Midnight Cutoff:</strong>
              <span class="font-corporate-mono font-bold text-[#dfc182] ml-1">${escapeHtml(diag.cutoff || '06 January 2027 (24:00)')}</span>
            </div>
            ${typeof buildCountdownBadgeHtml === 'function' ? buildCountdownBadgeHtml(cutoffIso, 'full', true) : ''}
          </div>
          ${typeof buildCountdownMeterHtml === 'function' ? buildCountdownMeterHtml(cutoffIso, true) : ''}
          <p class="text-xs text-slate-200">Portal closes at 24:00 sharp. Upload your single merged PDF under 5 MB at least 24 hours early.</p>
        </div>

        ${c.stage === 'final_ready' ? `
          <div class="p-4 rounded-md bg-emerald-50/90 border border-emerald-300 text-emerald-950 space-y-2">
            <div class="font-semibold text-base">Your Final Appeal PDFs Are Ready!</div>
            <p class="text-sm">Download below and upload on Wits Self-Service before <strong>${escapeHtml(diag.cutoff || 'your cutoff')}</strong>.</p>
            <div class="flex flex-wrap gap-2 pt-1">
              <a href="/api/client/pdf/compiled-pack" class="btn-corp-primary px-4 py-2 text-xs sm:text-sm font-semibold">Download Final Pack PDF &darr;</a>
              <a href="/api/client/pdf/appeal-letter" class="btn-corp-secondary px-4 py-2 text-xs sm:text-sm font-semibold">Download Letter PDF &darr;</a>
            </div>
          </div>
        ` : ''}

        <div class="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-slate-300/70 border border-slate-300/70 rounded-md bg-[#faf8f4]/75 text-sm">
          <div class="p-3.5 min-w-0">
            <div class="text-xs text-slate-600">Deadline</div>
            <div class="font-bold wits-navy-text tabular-nums truncate">${escapeHtml(diag.cutoff || '06 Jan 2027 (24:00)')}</div>
          </div>
          <div class="p-3.5 min-w-0">
            <div class="text-xs text-slate-600">Specialist</div>
            <div class="font-bold wits-navy-text truncate">${escapeHtml(c.assigned_agent_name || 'Pending Plan')}</div>
          </div>
          <div class="p-3.5 min-w-0">
            <div class="text-xs text-slate-600">Results Code</div>
            <div class="font-corporate-mono font-bold wits-navy-text">${escapeHtml(diag.code || 'MRNM')}</div>
          </div>
        </div>

        ${(Array.isArray(diag.findings) && diag.findings.length) || (Array.isArray(diag.gaps) && diag.gaps.length) ? `
          <div class="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div class="p-4 rounded-md bg-[#faf8f4]/80 border border-slate-300/75 border-t-2 border-t-[#166534] space-y-2">
              <div class="font-corporate-mono font-bold text-[#166534] text-[11px] uppercase tracking-wider">Key Checks</div>
              <ul class="space-y-1.5 text-xs sm:text-[13px] text-slate-700">
                ${(diag.findings || []).length ? diag.findings.map(f => `<li class="flex items-start gap-2"><span class="text-[#166534] font-bold">&bull;</span><span>${escapeHtml(f)}</span></li>`).join('') : '<li class="text-slate-600">Fill your appeal form to see marks checks.</li>'}
              </ul>
            </div>
            <div class="p-4 rounded-md bg-[#faf8f4]/80 border border-slate-300/75 border-t-2 border-t-[#991b1b] space-y-2">
              <div class="font-corporate-mono font-bold text-[#991b1b] text-[11px] uppercase tracking-wider">Items to Fix</div>
              <ul class="space-y-1.5 text-xs sm:text-[13px] text-slate-700">
                ${(diag.gaps || []).length ? diag.gaps.map(g => `<li class="flex items-start gap-2"><span class="text-[#991b1b] font-bold">&bull;</span><span>${escapeHtml(g)}</span></li>`).join('') : '<li class="text-emerald-800 font-medium">No major gaps flagged.</li>'}
              </ul>
            </div>
          </div>
        ` : ''}

        <details class="rounded-md bg-[#faf8f4]/75 border border-slate-300/75 p-3.5">
          <summary class="cursor-pointer text-xs font-semibold wits-navy-text flex items-center justify-between">
            <span>Full Case Summary</span>
            <span class="text-[#0d4785]">Show &darr;</span>
          </summary>
          <pre class="mt-3 whitespace-pre-wrap font-sans text-xs sm:text-sm text-slate-700 leading-relaxed pt-2 border-t border-slate-300/70">${escapeHtml(c.case_summary_text || diag.summary_text || '')}</pre>
        </details>
      </div>

      <div class="lg:col-span-4 space-y-5">
        <div class="corp-panel-top-gold p-5">
          ${buildReadinessGaugeSvg(diag.readiness_score || 60)}
        </div>

        <div class="corp-panel p-5 space-y-3">
          <div class="flex items-center justify-between gap-2">
            <h3 class="font-corporate-serif text-base font-semibold wits-navy-text">Case PDFs</h3>
            ${!c.is_paid ? `<span class="font-corporate-mono text-[10.5px] font-bold px-2 py-0.5 rounded bg-amber-100 text-amber-900">LOCKED</span>` : ''}
          </div>
          ${!c.is_paid ? `
            <p class="text-xs text-slate-600 leading-relaxed">Select your advisory plan and complete Yoco payment (or apply a waiver code) to unlock your compiled appeal PDFs.</p>
            <div class="space-y-1.5 text-xs text-slate-600">
              <div class="px-3 py-2 rounded bg-slate-100/90 border border-slate-200 flex items-center justify-between"><span>Final Compiled Pack PDF</span><span class="font-corporate-mono text-[10.5px] font-semibold text-slate-500">Pay to Unlock</span></div>
              <div class="px-3 py-2 rounded bg-slate-100/90 border border-slate-200 flex items-center justify-between"><span>Appeal Letter PDF</span><span class="font-corporate-mono text-[10.5px] font-semibold text-slate-500">Pay to Unlock</span></div>
              <div class="px-3 py-2 rounded bg-slate-100/90 border border-slate-200 flex items-center justify-between"><span>Case Summary PDF</span><span class="font-corporate-mono text-[10.5px] font-semibold text-slate-500">Pay to Unlock</span></div>
              <div class="px-3 py-2 rounded bg-slate-100/90 border border-slate-200 flex items-center justify-between"><span>Payment Receipt PDF</span><span class="font-corporate-mono text-[10.5px] font-semibold text-slate-500">Pay to Unlock</span></div>
            </div>
            <button type="button" onclick="setClientPortalTab('plan')" class="w-full btn-corp-primary px-3.5 py-2.5 text-xs sm:text-sm font-semibold tap-target inline-flex items-center justify-center">
              Unlock PDFs: Plan &amp; Pay &rarr;
            </button>
          ` : `
            <div class="space-y-2">
              ${(c.can_download_full_pack || c.plan_tier !== 'tier1' || c.stage === 'final_ready') ? `
                <a href="/api/client/pdf/compiled-pack" class="w-full btn-corp-primary px-3.5 py-2.5 text-xs sm:text-sm font-semibold flex items-center justify-between">
                  <span>Final Compiled Pack PDF</span><span>&darr;</span>
                </a>
                <a href="/api/client/pdf/appeal-letter" class="w-full btn-corp-neutral px-3.5 py-2.5 text-xs sm:text-sm font-semibold flex items-center justify-between">
                  <span>Appeal Letter PDF</span><span>&darr;</span>
                </a>
              ` : `
                <button type="button" onclick="portalState.selectedTier = 'tier2'; setClientPortalTab('plan');" class="w-full btn-corp-secondary px-3.5 py-2.5 text-xs font-semibold flex items-center justify-between">
                  <span>Full Letter &amp; Pack (Upgrade Tier 2)</span><span>&rarr;</span>
                </button>
              `}
              <a href="/api/client/pdf/case-summary" class="w-full btn-corp-neutral px-3.5 py-2.5 text-xs sm:text-sm font-semibold flex items-center justify-between">
                <span>Case Summary PDF</span><span>&darr;</span>
              </a>
              <a href="/api/client/pdf/receipt" class="w-full btn-corp-neutral px-3.5 py-2.5 text-xs sm:text-sm font-semibold flex items-center justify-between">
                <span>Payment Receipt PDF</span><span>&darr;</span>
              </a>
            </div>
          `}
        </div>

        <div class="corp-panel p-5 space-y-2.5">
          <h3 class="font-corporate-serif text-base font-semibold wits-navy-text">Recent Activity &amp; Updates</h3>
          <div class="space-y-2.5 max-h-64 overflow-y-auto pr-1">
            ${(p.messages || []).slice(-6).reverse().map(m => `
              <div class="text-xs p-2.5 rounded-lg bg-slate-50 border border-slate-200/70">
                <div class="font-semibold wits-navy-text">${escapeHtml(m.sender_name)}</div>
                <p class="text-slate-600 mt-0.5 leading-snug">${escapeHtml(m.body)}</p>
              </div>
            `).join('') || '<p class="text-xs text-slate-500">No messages yet.</p>'}
          </div>
        </div>
      </div>

      ${!c.is_paid ? `
        <div class="photo-bg-panel p-4 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4" style="border-top: 3px solid #002855;">
          <img src="assets/images/great-hall-main.jpg" alt="" aria-hidden="true" class="photo-bg-media" />
          <div class="photo-bg-wash" aria-hidden="true"></div>
          <div class="space-y-1.5">
            <h3 class="font-corporate-serif text-base sm:text-lg font-semibold wits-navy-text">Ready for Specialist Review &amp; Compiled Appeal PDF?</h3>
            <p class="text-xs sm:text-sm text-slate-700">Choose your fixed-fee ZAR plan and complete Yoco checkout (or apply a hardship waiver) to connect your Faculty Specialist and unlock your PDFs.</p>
            ${buildYocoTrustStripHtml()}
          </div>
          <button type="button" onclick="setClientPortalTab('plan')" class="btn-corp-primary px-5 py-3 text-xs sm:text-sm font-semibold shrink-0 tap-target">
            Proceed to Plan &amp; Yoco Payment &rarr;
          </button>
        </div>
      ` : ''}
    </div>
  `;
}

function buildClientApplicationTabHtml(p) {
  const c = p.case;
  const app = c.application || {};
  const units = Array.isArray(app.unitCodes) ? app.unitCodes : [];
  const support = Array.isArray(app.intraYearSupport) ? app.intraYearSupport : [];

  return `
    <form onsubmit="handleSubmitComprehensiveApp(event)" class="corp-panel p-4 sm:p-7 space-y-5">
      <div class="border-b border-slate-300/70 pb-3">
        <h2 class="font-corporate-serif text-xl font-semibold wits-navy-text">Appeal Form</h2>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1" for="appStudentNo">Wits Student Number *</label>
          <input id="appStudentNo" type="text" required value="${escapeHtml(app.studentNumber || '')}" placeholder="Enter student number" class="corp-input w-full px-3.5 py-2.5 text-sm rounded-lg" />
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1" for="appFaculty">Faculty *</label>
          <select id="appFaculty" required class="corp-input w-full px-3.5 py-2.5 text-sm rounded-lg">
            <option value="" disabled ${!app.faculty ? 'selected' : ''}>Select Faculty...</option>
            ${Object.entries(p.faculties || {}).map(([k, f]) => `<option value="${k}" ${app.faculty === k ? 'selected' : ''}>${escapeHtml(f.name)}</option>`).join('')}
          </select>
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1" for="appDegree">Degree / Qualification *</label>
          <input id="appDegree" type="text" required value="${escapeHtml(app.degreeName || '')}" placeholder="Enter degree or qualification" class="corp-input w-full px-3.5 py-2.5 text-sm rounded-lg" />
        </div>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1" for="appYearStudy">Year of Study *</label>
          <input id="appYearStudy" type="text" required value="${escapeHtml(app.yearOfStudy || '')}" placeholder="Year of study" class="corp-input w-full px-3.5 py-2.5 text-sm rounded-lg" />
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1" for="appYearsReg">Total Years Registered *</label>
          <input id="appYearsReg" type="number" required min="1" max="10" value="${app.yearsRegistered != null && app.yearsRegistered !== '' ? escapeHtml(String(app.yearsRegistered)) : ''}" placeholder="Years registered" class="corp-input w-full px-3.5 py-2.5 text-sm rounded-lg" />
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1" for="appMinN">Minimum Degree Duration (N) *</label>
          <input id="appMinN" type="number" required min="3" max="6" value="${app.minDurationN != null && app.minDurationN !== '' ? escapeHtml(String(app.minDurationN)) : ''}" placeholder="3, 4, or 6" class="corp-input w-full px-3.5 py-2.5 text-sm rounded-lg" />
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1" for="appExamCycle">Exam Cycle *</label>
          <select id="appExamCycle" required class="corp-input w-full px-3.5 py-2.5 text-sm rounded-lg">
            <option value="" disabled ${!app.examCycle ? 'selected' : ''}>Select exam cycle...</option>
            <option value="Normal" ${app.examCycle === 'Normal' ? 'selected' : ''}>Normal Examinations (Dec 2026)</option>
            <option value="Deferred" ${app.examCycle === 'Deferred' ? 'selected' : ''}>Supplementary / Deferred (Jan 2027)</option>
          </select>
        </div>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1" for="appSimsCode">Results Code *</label>
          <select id="appSimsCode" required class="corp-input w-full px-3.5 py-2.5 text-sm rounded-lg">
            <option value="" disabled ${!app.overallCode ? 'selected' : ''}>Select results code...</option>
            <option value="MRNM" ${app.overallCode === 'MRNM' ? 'selected' : ''}>MRNM: Excluded (Can Appeal Online)</option>
            <option value="MRNL" ${app.overallCode === 'MRNL' ? 'selected' : ''}>MRNL: Reached N+2 Max Years (WRC-2 Hearing)</option>
            <option value="M1E" ${app.overallCode === 'M1E' ? 'selected' : ''}>M1E: First Appeal Refused (WRC-2 Hearing)</option>
            <option value="MRNK" ${app.overallCode === 'MRNK' ? 'selected' : ''}>MRNK: Faculty Already Waived Exclusion</option>
            <option value="MRNX" ${app.overallCode === 'MRNX' ? 'selected' : ''}>MRNX: Final Exclusion (Switch Degree Option)</option>
            <option value="MEXL" ${app.overallCode === 'MEXL' ? 'selected' : ''}>MEXL: Missed Mid-Year Conditions</option>
          </select>
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1" for="appCircumstanceCat">Main Reason for Struggling *</label>
          <select id="appCircumstanceCat" required class="corp-input w-full px-3.5 py-2.5 text-sm rounded-lg">
            <option value="" disabled ${!app.circumstanceCategory ? 'selected' : ''}>Select main reason...</option>
            ${[
              'Medical / Mental Health Crisis',
              'Family Bereavement',
              'Acute Financial / Accommodation Hardship',
              'Domestic Trauma / Crime / Personal Emergency',
              'University Administrative / System Error',
              'Multiple Combined Circumstances'
            ].map(opt => `<option value="${opt}" ${app.circumstanceCategory === opt ? 'selected' : ''}>${opt}</option>`).join('')}
          </select>
        </div>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 rounded-xl bg-slate-50 border border-slate-200/80 text-sm">
        <div class="space-y-2">
          <div class="font-semibold wits-navy-text text-xs uppercase tracking-wide">Any Special Marks or Subject Codes?</div>
          <label class="flex items-center gap-2"><input type="checkbox" name="appUnitCode" value="FNQL" ${units.includes('FNQL') ? 'checked' : ''} /> <span>FNQL (Lost DP: could not write exam)</span></label>
          <label class="flex items-center gap-2"><input type="checkbox" name="appUnitCode" value="FDEF" ${units.includes('FDEF') ? 'checked' : ''} /> <span>FDEF (Deferred exam refused / missed)</span></label>
          <label class="flex items-center gap-2"><input type="checkbox" name="appUnitCode" value="FSUB" ${units.includes('FSUB') ? 'checked' : ''} /> <span>FSUB (Missed exam/practical sub-minimum)</span></label>
          <label class="flex items-center gap-2"><input id="appBorderline" type="checkbox" ${app.borderlineMark47to49 ? 'checked' : ''} /> <span>I have a 47–49% mark (check condoned pass)</span></label>
          <label class="flex items-center gap-2"><input id="appFinalist" type="checkbox" ${app.finalYearTwoCourses40 ? 'checked' : ''} /> <span>Final year with &le;2 modules left at &ge;40%</span></label>
        </div>
        <div class="space-y-2">
          <div class="font-semibold wits-navy-text text-xs uppercase tracking-wide">Help &amp; Proof You Already Have</div>
          <label class="flex items-center gap-2"><input type="checkbox" name="appSupport" value="CCDU Counselling" ${support.includes('CCDU Counselling') ? 'checked' : ''} /> <span>Visited CCDU Counselling</span></label>
          <label class="flex items-center gap-2"><input type="checkbox" name="appSupport" value="ADU Tutorials" ${support.includes('ADU Tutorials') ? 'checked' : ''} /> <span>Used ADU / Faculty Tutoring</span></label>
          <label class="flex items-center gap-2"><input type="checkbox" name="appSupport" value="Campus Health" ${support.includes('Campus Health') ? 'checked' : ''} /> <span>Saw Campus Health / Doctor</span></label>
          <label class="flex items-center gap-2"><input id="appHasHealth" type="checkbox" ${app.hasHealthForm ? 'checked' : ''} /> <span>I have the stamped official Wits Health Form</span></label>
          <label class="flex items-center gap-2"><input id="appHasFunding" type="checkbox" ${app.hasFunding2027 ? 'checked' : ''} /> <span>I have written 2027 Proof of Funding</span></label>
        </div>
      </div>

      <div>
        <label class="block text-xs font-semibold text-slate-700 mb-1" for="appNarrative">What Happened in 2026? (Dates &amp; Proof) *</label>
        <textarea id="appNarrative" rows="3" required placeholder="Briefly explain what happened, which months/exams were affected, and what proof you have..." class="corp-input w-full px-3.5 py-2.5 text-sm rounded-lg">${escapeHtml(app.circumstanceNarrative || '')}</textarea>
      </div>

      <div>
        <label class="block text-xs font-semibold text-slate-700 mb-1" for="appRemediation">Your 2027 Study Plan *</label>
        <textarea id="appRemediation" rows="3" required placeholder="Which modules will you repeat, what support (ADU/CCDU) will you use, and why are things stable now?" class="corp-input w-full px-3.5 py-2.5 text-sm rounded-lg">${escapeHtml(app.remediationPlan || '')}</textarea>
      </div>

      <div class="flex justify-end pt-2 border-t border-slate-200">
        <button type="submit" ${portalState.busy ? 'disabled' : ''} class="w-full sm:w-auto btn-corp-primary px-6 py-3 text-sm font-semibold tap-target inline-flex items-center justify-center">
          ${portalState.busy ? 'Saving...' : 'Save & Continue &rarr;'}
        </button>
      </div>
    </form>
  `;
}

async function handleSubmitComprehensiveApp(ev) {
  ev.preventDefault();
  portalState.busy = true;
  portalState.inlineError = '';
  const unitCodes = Array.from(document.querySelectorAll('input[name="appUnitCode"]:checked')).map(i => i.value);
  const intraYearSupport = Array.from(document.querySelectorAll('input[name="appSupport"]:checked')).map(i => i.value);
  const application = {
    studentNumber: document.getElementById('appStudentNo').value.trim(),
    faculty: document.getElementById('appFaculty').value,
    degreeName: document.getElementById('appDegree').value.trim(),
    yearOfStudy: document.getElementById('appYearStudy').value.trim(),
    yearsRegistered: Number(document.getElementById('appYearsReg').value || 2),
    minDurationN: Number(document.getElementById('appMinN').value || 3),
    examCycle: document.getElementById('appExamCycle').value,
    overallCode: document.getElementById('appSimsCode').value,
    circumstanceCategory: document.getElementById('appCircumstanceCat').value,
    unitCodes,
    intraYearSupport,
    borderlineMark47to49: document.getElementById('appBorderline').checked,
    finalYearTwoCourses40: document.getElementById('appFinalist').checked,
    hasHealthForm: document.getElementById('appHasHealth').checked,
    hasFunding2027: document.getElementById('appHasFunding').checked,
    circumstanceNarrative: document.getElementById('appNarrative').value.trim(),
    remediationPlan: document.getElementById('appRemediation').value.trim(),
  };
  renderPortalWorkspace();
  try {
    const res = await apiRequest('/api/client/application', { method: 'POST', body: JSON.stringify({ application }) });
    portalState.profile = res.profile;
    portalState.selectedTier = res.profile.case.diagnostic?.recommended_tier || 'tier2';
    portalState.portalTab = 'uploads';
    portalState.inlineNotice = 'Appeal form saved! Next, upload your proof and verify your Wits checklist below (or proceed to Plan & Pay).';
    showToast('Appeal form saved! Upload your documents & check Wits rules next.', 'emerald');
  } catch (err) {
    portalState.inlineError = err.message;
  } finally {
    portalState.busy = false;
    renderPortalWorkspace();
  }
}

function buildClientPlanTabHtml(p) {
  const c = p.case;
  const diag = c.diagnostic || {};
  const plans = p.plans || [];
  const chosenId = portalState.selectedTier || c.plan_tier || diag.recommended_tier || 'tier2';
  const chosenPlan = plans.find(pl => pl.id === chosenId) || plans[1] || plans[0];

  const vUpper = (portalState.voucherInput || '').trim().toUpperCase();
  const discPct = (vUpper === 'WITS-CARE-100' || vUpper === 'SRC-WAIVER') ? 100 : (vUpper === 'WITS-50' ? 50 : 0);
  const gross = chosenPlan ? chosenPlan.price_zar : 450;
  const net = Math.max(0, gross - Math.round(gross * discPct / 100));

  return `
    <div class="space-y-5">
      ${c.is_paid ? `
        <div class="corp-panel p-4 sm:p-6 bg-emerald-50/70 border-emerald-300 flex flex-col sm:flex-row sm:flex-wrap sm:items-center justify-between gap-4">
          <div>
            <div class="font-semibold text-emerald-950 text-base">Plan Already Settled (${escapeHtml(c.payment_status)} &middot; Ref: ${escapeHtml(c.payment_ref)})</div>
            <p class="text-sm text-emerald-900 mt-0.5">Your Faculty Specialist Agent (${escapeHtml(c.assigned_agent_name)}) is connected to your profile.</p>
          </div>
          <div class="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
            <a href="/api/client/pdf/receipt" class="btn-corp-secondary px-4 py-2.5 text-sm font-semibold tap-target inline-flex items-center justify-center">Download Receipt PDF &darr;</a>
            <button type="button" onclick="setClientPortalTab('agent')" class="btn-corp-primary px-4 py-2.5 text-sm font-semibold tap-target inline-flex items-center justify-center">Go to Agent Workspace &rarr;</button>
          </div>
        </div>
      ` : (c.payment_status === 'Pending Yoco' && c.yoco_checkout_id) ? `
        <div class="corp-panel p-4 sm:p-5 bg-amber-50/85 border-amber-300 space-y-3">
          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div class="space-y-0.5">
              <div class="font-semibold text-amber-950 text-sm sm:text-base">Yoco Payment Session Open (${escapeHtml(c.ticket_ref)})</div>
              <p class="text-xs sm:text-sm text-amber-900">
                ${c.yoco_checkout_id.startsWith('YOCOLINK-')
                  ? 'Completed payment on the Yoco Payment Page? Enter your Yoco receipt reference below so our billing desk can confirm immediately.'
                  : 'Already completed payment in your Yoco window? Click Verify My Payment below to confirm immediately and unlock your specialist & PDFs.'}
              </p>
            </div>
            ${!c.yoco_checkout_id.startsWith('YOCOLINK-') ? `
              <button type="button" onclick="handleVerifyPendingYocoPayment()" ${portalState.busy ? 'disabled' : ''} class="btn-corp-primary px-4 py-2.5 text-xs sm:text-sm font-semibold shrink-0">
                ${portalState.busy ? 'Checking Yoco...' : 'Verify My Payment Now &rarr;'}
              </button>
            ` : ''}
          </div>
          ${c.yoco_checkout_id.startsWith('YOCOLINK-') ? `
            <div class="flex flex-col sm:flex-row gap-2">
              <input id="inpYocoLinkRef" type="text" value="${escapeHtml(c.payment_ref || '')}" placeholder="Enter Yoco receipt / card reference..." class="corp-input px-3.5 py-2 text-xs sm:text-sm rounded flex-1" />
              <button type="button" onclick="handleVerifyPendingYocoPayment()" ${portalState.busy ? 'disabled' : ''} class="btn-corp-primary px-4 py-2 text-xs sm:text-sm font-semibold shrink-0">
                Submit Payment Reference &rarr;
              </button>
            </div>
          ` : ''}
        </div>
      ` : ''}

      <div class="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-5">
        ${plans.map((pl, pIdx) => {
          const isSel = chosenId === pl.id;
          const isRec = diag.recommended_tier === pl.id;
          return `
            <div onclick="selectPortalPlan('${pl.id}')" style="--cascade-delay: ${pIdx * 65}ms;" class="cascade-item interactive-card card-3d relative cursor-pointer rounded-md p-5 sm:p-6 transition flex flex-col justify-between ${isSel ? 'border-2 border-[#002855]' : ''} ${isRec ? 'border-t-[3px] border-t-[#8a6928]' : ''}">
              <div class="space-y-3">
                <div class="flex items-center justify-between gap-2">
                  <span class="font-corporate-mono text-[11px] font-semibold px-2 py-0.5 rounded bg-slate-200/75 text-slate-800">${escapeHtml(pl.sla)}</span>
                  ${isRec ? `<span class="font-corporate-mono text-[10.5px] font-bold uppercase text-[#8a6928]">Recommended</span>` : ''}
                </div>
                <h3 class="font-corporate-serif text-lg font-semibold wits-navy-text leading-snug">${escapeHtml(pl.name)}</h3>
                <div class="flex items-baseline gap-1.5">
                  <span class="text-3xl font-bold wits-navy-text tabular-nums">R ${pl.price_zar}</span>
                  <span class="text-xs font-medium text-slate-500">once-off ZAR</span>
                </div>
                <ul class="space-y-2 text-sm text-slate-600 pt-2 border-t border-slate-100">
                  ${(pl.features || []).map(f => `<li class="flex items-start gap-2"><span class="font-bold wits-navy-text">&bull;</span><span>${escapeHtml(f)}</span></li>`).join('')}
                </ul>
              </div>
              <div class="pt-5">
                <div class="w-full text-center py-2.5 rounded text-sm font-semibold transition ${isSel ? 'bg-[#002855] text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}">
                  ${isSel ? 'Selected Plan' : 'Choose Plan'}
                </div>
              </div>
            </div>
          `;
        }).join('')}
      </div>

      <!-- Voucher & Yoco Checkout Box -->
      <div class="photo-bg-panel p-4 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5" style="border-top: 3px solid #002855;">
        <img src="assets/images/jacarandas.jpg" alt="" aria-hidden="true" class="photo-bg-media" />
        <div class="photo-bg-wash" aria-hidden="true"></div>
        <div class="space-y-3 max-w-xl w-full">
          <h3 class="font-corporate-serif text-lg font-semibold wits-navy-text">Pay With Yoco or Waiver Code</h3>
          ${buildYocoTrustStripHtml()}
          <div class="flex flex-wrap items-center gap-2 pt-1">
            <input id="inpPortalVoucher" type="text" value="${escapeHtml(portalState.voucherInput)}" oninput="handlePortalVoucherInput(this.value)" placeholder="Voucher or waiver code (optional)" class="corp-input px-3.5 py-2.5 text-sm rounded w-full sm:w-72" />
            ${discPct > 0 ? `<span class="text-xs font-semibold px-2.5 py-1 rounded bg-emerald-100 text-emerald-900">${discPct}% Off</span>` : ''}
          </div>
        </div>

        <div class="flex flex-col sm:items-end gap-3 shrink-0 w-full sm:w-auto pt-3 lg:pt-0 border-t lg:border-t-0 border-slate-200/80">
          <div class="flex items-baseline justify-between sm:block sm:text-right">
            <div class="text-xs font-medium text-slate-500">Total Payable Today</div>
            <div class="text-2xl font-bold wits-navy-text tabular-nums">R ${net}.00</div>
          </div>
          <button type="button" onclick="handleStartYocoCheckout()" ${portalState.busy ? 'disabled' : ''} class="w-full sm:w-auto btn-corp-primary px-6 py-3 text-sm font-semibold tap-target inline-flex items-center justify-center">
            ${portalState.busy ? 'Initializing Checkout...' : net === 0 ? 'Apply 100% Waiver & Connect Agent &rarr;' : `Pay R ${net}.00 via Yoco &rarr;`}
          </button>
        </div>
      </div>
    </div>
  `;
}

function handlePortalVoucherInput(val) {
  portalState.voucherInput = val;
  renderPortalWorkspace();
  const inp = document.getElementById('inpPortalVoucher');
  if (inp) {
    inp.focus();
    inp.setSelectionRange(val.length, val.length);
  }
}

async function selectPortalPlan(tierId) {
  portalState.selectedTier = tierId;
  try {
    const res = await apiRequest('/api/client/plan', {
      method: 'POST',
      body: JSON.stringify({ tierId, voucherCode: portalState.voucherInput }),
    });
    portalState.profile = res.profile;
  } catch (_) {}
  renderPortalWorkspace();
}

async function handleStartYocoCheckout() {
  portalState.busy = true;
  portalState.inlineError = '';
  portalState.inlineNotice = '';
  renderPortalWorkspace();
  try {
    const res = await apiRequest('/api/client/checkout/yoco', {
      method: 'POST',
      body: JSON.stringify({ tierId: portalState.selectedTier, voucherCode: portalState.voucherInput }),
    });
    if (res.settledImmediately) {
      portalState.profile = res.profile;
      portalState.portalTab = 'agent';
      portalState.inlineNotice = res.message;
      showToast(res.message, 'emerald');
    } else if (res.redirectUrl) {
      window.location.href = res.redirectUrl;
      return;
    }
  } catch (err) {
    portalState.inlineError = err.message;
  } finally {
    portalState.busy = false;
    renderPortalWorkspace();
  }
}

async function handleVerifyPendingYocoPayment() {
  portalState.busy = true;
  portalState.inlineError = '';
  portalState.inlineNotice = '';
  const refEl = document.getElementById('inpYocoLinkRef');
  const paymentRef = refEl ? refEl.value.trim() : '';
  renderPortalWorkspace();
  try {
    const res = await apiRequest('/api/client/checkout/confirm', {
      method: 'POST',
      body: JSON.stringify({ fromYocoSuccess: true, paymentRef }),
    });
    portalState.profile = res.profile;
    if (res.pendingVerification) {
      portalState.inlineNotice = res.message;
      showToast(res.message, 'navy');
    } else {
      portalState.portalTab = 'agent';
      portalState.inlineNotice = res.message || 'Payment confirmed!';
      showToast('Yoco payment confirmed! Your Faculty Specialist Agent is now connected.', 'emerald');
    }
  } catch (err) {
    portalState.inlineError = err.message;
  } finally {
    portalState.busy = false;
    renderPortalWorkspace();
  }
}

function getWitsDocumentSlotsForCase(p) {
  const diag = p?.case?.diagnostic || {};
  const needsHealth = Boolean(diag.needs_health_form);
  const isNPlus2 = Boolean(diag.is_n_plus_2);

  return [
    {
      category: 'transcript',
      title: '2026 Unofficial Academic Transcript (Self-Service PDF)',
      required: true,
      badge: 'WRC Compulsory',
      icon: 'file-spreadsheet',
      tone: 'canva-amber',
      hint: 'Download directly from Wits Student Self-Service showing all 2026 marks, unit codes (FNQL, FABS, FDEF, FSUB), and SIMS progression code.',
    },
    {
      category: 'wits_health_form',
      title: 'Official 2026-2027 Wits University Health Form',
      required: needsHealth,
      badge: needsHealth ? 'Compulsory (Medical)' : 'If Health Related',
      icon: 'stethoscope',
      tone: 'canva-coral',
      hint: 'Must use the prescribed Wits Health Form (Q1-Q7 & Q9 filled) with HPCSA/SAPC/SANC reg number and official Page 2 practice or CCDU stamp. Normal GP sick notes are rejected.',
      templateAction: "openDocumentsCategory('forms_senate')",
      templateLabel: 'Blank Wits Health Form',
    },
    {
      category: 'funding_2027',
      title: 'Written 2027 Proof of Funding (WRC Sec 4.10.3(m))',
      required: isNPlus2,
      badge: isNPlus2 ? 'Compulsory (N+2 / MRNL)' : 'If N+2 / Financial',
      icon: 'wallet',
      tone: 'canva-teal',
      hint: 'Mandatory for all N+2 (MRNL) appeals: written 2027 NSFAS confirmation, bursary award letter, bank loan approval, or signed sponsor financial undertaking.',
    },
    {
      category: 'corroborating_proof',
      title: 'Independent Dated Supporting Proof',
      required: true,
      badge: 'WRC Compulsory',
      icon: 'shield-check',
      tone: 'canva-mint',
      hint: 'Certified death certificate + relationship affidavit, SAPS police case number, eviction/NSFAS letter, CCDU/ADU attendance record, or Ulwazi Term 1/2 marks.',
    },
    {
      category: 'wrc1_declaration',
      title: 'Draft Appeal Letter / Signed WRC-1 Declaration',
      required: false,
      badge: 'Optional Draft',
      icon: 'pen-tool',
      tone: 'canva-violet',
      hint: 'Optional if you already wrote a draft appeal letter or received a Faculty conditions sheet.',
    },
  ];
}

function getWitsVerificationItemsForCase(p) {
  const c = p?.case || {};
  const app = c.application || {};
  const diag = c.diagnostic || {};
  const files = p?.files || [];
  const uploadedCats = new Set(files.map(f => f.category || 'client_upload'));
  const saved = (app.witsChecklist && typeof app.witsChecklist === 'object') ? app.witsChecklist : {};

  const items = [
    {
      key: 'sims_code_appealable',
      title: 'Appealable SIMS Progression Code Verified',
      ruleTag: 'WRC Sec 2',
      compulsory: true,
      autoSatisfied: uploadedCats.has('transcript') && ['MRNM', 'MRNL', 'M1E'].includes(String(app.overallCode || '').toUpperCase()),
      desc: 'Confirmed 2026 transcript code is MRNM, MRNL, or M1E (not already waived under MRNK, MAR, or MBR).',
    },
    {
      key: 'borderline_ws3_checked',
      title: '47-49% Condonation & Finalist Special Supp Checked',
      ruleTag: 'Senate Rule G',
      compulsory: false,
      autoSatisfied: false,
      desc: 'Checked any 47-49% fail for Faculty condonation (PMP) and checked finalist WS3 eligibility (<=2 modules remaining at >=40%).',
    },
    {
      key: 'health_form_9fields',
      title: 'Prescribed 2026-2027 Wits Health Form (9 Fields + Page 2 Stamp)',
      ruleTag: diag.needs_health_form ? 'Compulsory · POPIA' : 'Medical / Mental Health',
      compulsory: Boolean(diag.needs_health_form),
      autoSatisfied: false,
      hasHealthSublist: true,
      desc: 'Official Wits Health Form completed by an independent registered practitioner or CCDU (not a relative), Q1-Q7 & Q9 2027 stability filled, and Page 2 practice stamp clear. Exact diagnosis is optional.',
    },
    {
      key: 'nplus2_funding_2027',
      title: 'Explicit Written 2027 Proof of Funding Attached',
      ruleTag: diag.is_n_plus_2 ? 'Compulsory · Sec 4.10.3(m)' : 'N+2 (MRNL) Rule',
      compulsory: Boolean(diag.is_n_plus_2),
      autoSatisfied: uploadedCats.has('funding_2027') && Boolean(app.hasFunding2027),
      desc: 'Written 2027 tuition/living funding confirmation (NSFAS, bursary, loan, or signed sponsor undertaking) required for all N+2 (MRNL) cases.',
    },
    {
      key: 'dated_independent_proof',
      title: 'Every Claim Matched to Independent Dated Proof',
      ruleTag: 'WRC Sec 3.4',
      compulsory: true,
      autoSatisfied: false,
      desc: 'Every date, missed test/exam, or unit code (FNQL, FABS, FDEF, FSUB) in your statement is backed by an attached certificate, SAPS number, letter, or affidavit.',
    },
    {
      key: 'remediation_plan_2027',
      title: 'Concrete 2027 Repeat Load & Support Plan',
      ruleTag: 'WRC Sec 3.5',
      compulsory: true,
      autoSatisfied: Boolean((app.remediationPlan || '').trim().length >= 35),
      desc: 'Specified exact 2027 repeat modules, manageable credit load, and structured support (ADU tutoring, CCDU, Faculty Advisor).',
    },
    {
      key: 'single_merged_pdf_2400',
      title: 'Single Merged PDF (< 5 MB) Before 24:00 Cutoff',
      ruleTag: 'Self-Service 24:00',
      compulsory: true,
      autoSatisfied: false,
      desc: 'All scans upright and legible, ready to merge into one single PDF under 5 MB and upload on Wits Student Self-Service before 24:00 midnight.',
    },
  ];

  if (diag.is_wrc2) {
    items.push({
      key: 'wrc2_hearing_rules',
      title: 'WRC-2 In-Person Hearing Rules & 3-Minute Speech',
      ruleTag: 'Compulsory · WRC-2',
      compulsory: true,
      autoSatisfied: false,
      desc: 'Checking @students.wits.ac.za email daily for 24h hearing notice, 3-minute speech prepared, and aware external lawyers/parents cannot enter (one fellow Wits student permitted).',
    });
  }

  return items.map(it => ({
    ...it,
    checked: it.key in saved ? Boolean(saved[it.key]) : Boolean(it.autoSatisfied),
  }));
}

function inferWitsUploadCategory(filename, selectedCat) {
  if (selectedCat && selectedCat !== 'auto') return selectedCat;
  const low = String(filename || '').toLowerCase();
  if (low.includes('transcript') || low.includes('sims') || low.includes('results') || low.includes('marks')) return 'transcript';
  if (low.includes('health') || low.includes('medical') || low.includes('doctor') || low.includes('ccdu') || low.includes('psych')) return 'wits_health_form';
  if (low.includes('fund') || low.includes('nsfas') || low.includes('bursar') || low.includes('sponsor') || low.includes('loan')) return 'funding_2027';
  if (low.includes('wrc') || low.includes('letter') || low.includes('declaration') || low.includes('draft')) return 'wrc1_declaration';
  return 'corroborating_proof';
}

function buildClientUploadsAndChecklistTabHtml(p) {
  const c = p.case;
  const app = c.application || {};
  const diag = c.diagnostic || {};
  const files = p.files || [];
  const cutoffIso = diag.cutoff_iso || '2027-01-06T23:59:59+02:00';

  const slots = getWitsDocumentSlotsForCase(p);
  const reqSlots = slots.filter(s => s.required);
  const filledReqSlots = reqSlots.filter(s => files.some(f => f.category === s.category)).length;
  const slotPct = reqSlots.length ? Math.round((filledReqSlots / reqSlots.length) * 100) : 100;

  const checkItems = getWitsVerificationItemsForCase(p);
  const verifiedCount = checkItems.filter(i => i.checked).length;
  const checkPct = checkItems.length ? Math.round((verifiedCount / checkItems.length) * 100) : 0;

  const totalBytes = files.reduce((acc, f) => acc + (Number(f.size_bytes) || 0), 0);
  const totalMb = (totalBytes / (1024 * 1024)).toFixed(2);
  const overLimit = totalBytes > 5 * 1024 * 1024;

  const healthSubChecks = (app.healthSubChecks && typeof app.healthSubChecks === 'object') ? app.healthSubChecks : {};
  const healthItems = typeof HEALTH_FORM_ITEMS !== 'undefined' ? HEALTH_FORM_ITEMS : [];
  const healthCheckedCount = healthItems.filter((_, idx) => Boolean(healthSubChecks[String(idx)])).length;

  const uncategorizedFiles = files.filter(f => !slots.some(s => s.category === f.category));

  return `
    <div class="space-y-5 sm:space-y-6">
      <!-- Top Visual Summary: Document Pack Progress, Wits Rules Progress & Cutoff Countdown -->
      <div class="corp-panel p-4 sm:p-6 space-y-4">
        <div class="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-300/70 pb-3.5">
          <div>
            <h2 class="font-corporate-serif text-xl font-semibold wits-navy-text">Document Uploads &amp; Wits Verification Checklist</h2>
            <p class="text-xs text-slate-700">Upload each document into its Wits slot below and verify every committee requirement before 24:00.</p>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            ${typeof buildCountdownBadgeHtml === 'function' ? buildCountdownBadgeHtml(cutoffIso, 'full') : ''}
            ${!c.is_paid
              ? `<button type="button" onclick="setClientPortalTab('plan')" class="btn-corp-primary px-4 py-2 text-xs sm:text-sm font-semibold">Next: Choose Plan &rarr;</button>`
              : `<button type="button" onclick="setClientPortalTab('agent')" class="btn-corp-primary px-4 py-2 text-xs sm:text-sm font-semibold">Specialist Chat &rarr;</button>`}
          </div>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-3 gap-3.5 text-xs sm:text-sm">
          <div class="p-3.5 rounded-lg bg-slate-50 border border-slate-200 space-y-2">
            <div class="flex items-center justify-between font-semibold">
              <span class="wits-navy-text">Required Wits Slots</span>
              <span class="font-corporate-mono tabular-nums ${filledReqSlots === reqSlots.length ? 'text-emerald-700' : 'text-amber-700'}">${filledReqSlots}/${reqSlots.length} Uploaded</span>
            </div>
            <div class="countdown-meter-track">
              <div class="countdown-meter-fill ${filledReqSlots === reqSlots.length ? 'countdown-meter-open' : 'countdown-meter-soon'}" style="width: ${Math.max(10, slotPct)}%;"></div>
            </div>
          </div>

          <div class="p-3.5 rounded-lg bg-slate-50 border border-slate-200 space-y-2">
            <div class="flex items-center justify-between font-semibold">
              <span class="wits-navy-text">Wits Checklist Verified</span>
              <span class="font-corporate-mono tabular-nums ${verifiedCount === checkItems.length ? 'text-emerald-700' : 'wits-navy-text'}">${verifiedCount}/${checkItems.length} Checked</span>
            </div>
            <div class="countdown-meter-track">
              <div class="countdown-meter-fill countdown-meter-open" style="width: ${Math.max(10, checkPct)}%;"></div>
            </div>
          </div>

          <div class="p-3.5 rounded-lg ${overLimit ? 'bg-rose-50 border-rose-200' : 'bg-slate-50 border-slate-200'} border space-y-1.5">
            <div class="flex items-center justify-between font-semibold">
              <span class="wits-navy-text">Pack Size (Self-Service Limit)</span>
              <span class="font-corporate-mono tabular-nums ${overLimit ? 'text-rose-700' : 'text-emerald-700'}">${totalMb} / 5.00 MB</span>
            </div>
            <p class="text-[11.5px] ${overLimit ? 'text-rose-800 font-medium' : 'text-slate-500'}">
              ${overLimit ? 'Over 5 MB: compress scans so your final merged PDF uploads cleanly.' : `${files.length} file${files.length === 1 ? '' : 's'} attached · Within Wits 5 MB portal target.`}
            </p>
          </div>
        </div>

        ${portalState.uploadingFiles ? `
          <div class="p-3.5 rounded-lg bg-sky-50 border border-sky-200 space-y-2">
            <div class="flex items-center justify-between text-xs font-semibold text-[#002855]">
              <span>${escapeHtml(portalState.uploadStatusText || 'Uploading documents...')}</span>
              <span class="font-corporate-mono tabular-nums">${portalState.uploadProgressPct}%</span>
            </div>
            <div class="countdown-meter-track">
              <div class="countdown-meter-fill countdown-meter-open" style="width: ${Math.max(12, portalState.uploadProgressPct)}%;"></div>
            </div>
          </div>
        ` : ''}
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 items-start">
        <!-- Left Column (7 cols): Streamlined Multi-File Dropzone + 1-Tap Wits Document Slots -->
        <div class="lg:col-span-7 space-y-4">
          <!-- Drag & Drop Multi-File Dropzone -->
          <div
            id="portalMultiDropzone"
            ondragover="handleUploadDragOver(event, this)"
            ondragleave="handleUploadDragLeave(event, this)"
            ondrop="handleUploadDrop(event, 'auto', this)"
            class="upload-dropzone p-4 sm:p-5 text-center space-y-3"
          >
            <div class="space-y-1">
              <div class="font-corporate-serif text-base font-semibold wits-navy-text">Drag &amp; drop PDFs or clear scans here</div>
              <p class="text-xs text-slate-700">Upload multiple files at once (PDF, JPG, PNG, DOCX up to 5 MB each). Auto-sorts into Wits slots or pick a slot below.</p>
            </div>

            <div class="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-2 pt-1">
              <select
                id="dropzoneCategorySelect"
                onchange="portalState.dropzoneCategory = this.value"
                aria-label="Document slot category"
                class="corp-input px-3 py-2 text-xs font-semibold rounded"
              >
                <option value="auto" ${portalState.dropzoneCategory === 'auto' ? 'selected' : ''}>Auto-detect Wits slot from filename</option>
                ${slots.map(s => `<option value="${s.category}" ${portalState.dropzoneCategory === s.category ? 'selected' : ''}>${escapeHtml(s.title)}</option>`).join('')}
              </select>

              <label class="btn-corp-primary px-4 py-2 text-xs sm:text-sm font-semibold cursor-pointer tap-target inline-flex items-center justify-center">
                <span>Browse Files</span>
                <input
                  type="file"
                  multiple
                  accept=".pdf,.png,.jpg,.jpeg,.doc,.docx"
                  onchange="handleCategorizedFilesInput(this, document.getElementById('dropzoneCategorySelect')?.value || 'auto')"
                  class="hidden"
                />
              </label>
            </div>
          </div>

          <!-- 1-Tap Categorized Wits Document Slots -->
          <div class="space-y-3">
            ${slots.map(slot => {
              const slotFiles = files.filter(f => f.category === slot.category);
              const isUploaded = slotFiles.length > 0;
              return `
                <div
                  ondragover="handleUploadDragOver(event, this)"
                  ondragleave="handleUploadDragLeave(event, this)"
                  ondrop="handleUploadDrop(event, '${slot.category}', this)"
                  class="doc-slot-card ${isUploaded ? 'is-uploaded' : slot.required ? 'is-required' : ''} p-4 space-y-2.5"
                >
                  <div class="flex flex-col sm:flex-row sm:items-start justify-between gap-2.5">
                    <div class="min-w-0 space-y-1">
                      <div class="flex flex-wrap items-center gap-1.5">
                        <h3 class="font-corporate-serif text-sm sm:text-base font-semibold wits-navy-text leading-snug">${escapeHtml(slot.title)}</h3>
                        <span class="text-[10.5px] font-corporate-mono font-bold px-2 py-0.5 rounded ${isUploaded ? 'bg-emerald-200/80 text-emerald-950' : slot.required ? 'bg-amber-100 text-amber-900' : 'bg-slate-200/75 text-slate-700'}">
                          ${isUploaded ? 'Uploaded &#10003;' : escapeHtml(slot.badge)}
                        </span>
                      </div>
                      <p class="text-xs text-slate-700 leading-relaxed">${escapeHtml(slot.hint)}</p>
                      ${slot.templateAction ? `
                        <button type="button" onclick="${slot.templateAction}" class="text-xs font-semibold text-[#0d4785] hover:underline inline-flex items-center gap-1 pt-0.5">
                          <span>${escapeHtml(slot.templateLabel)} &nearr;</span>
                        </button>
                      ` : ''}
                    </div>

                    <label class="${isUploaded ? 'btn-corp-neutral' : 'btn-corp-primary'} px-3.5 py-2 text-xs font-semibold cursor-pointer shrink-0 self-start inline-flex items-center">
                      <span>${isUploaded ? 'Add / Replace' : 'Upload'}</span>
                      <input
                        type="file"
                        multiple
                        accept=".pdf,.png,.jpg,.jpeg,.doc,.docx"
                        onchange="handleCategorizedFilesInput(this, '${slot.category}')"
                        class="hidden"
                      />
                    </label>
                  </div>

                  ${slotFiles.length ? `
                    <div class="pt-2 border-t border-emerald-200/70 space-y-1.5">
                      ${slotFiles.map(fl => `
                        <div class="flex items-center justify-between gap-2 px-3 py-1.5 rounded bg-white border border-slate-200 text-xs">
                          <div class="truncate min-w-0">
                            <strong class="font-semibold wits-navy-text">${escapeHtml(fl.filename)}</strong>
                            <span class="text-slate-500 ml-1.5">(${Math.max(1, Math.round((fl.size_bytes || 0) / 1024))} KB)</span>
                          </div>
                          <div class="flex items-center gap-2.5 shrink-0">
                            <a href="/api/client/files/${fl.id}?inline=1" target="_blank" rel="noopener noreferrer" class="text-[#0d4785] font-semibold hover:underline">Preview</a>
                            <a href="/api/client/files/${fl.id}" class="text-slate-600 font-semibold hover:underline">Save</a>
                            ${fl.uploaded_by_role === 'client' ? `
                              <button type="button" onclick="handleDeleteClientFile(${fl.id})" class="text-rose-700 font-bold hover:underline" title="Remove file">Remove</button>
                            ` : ''}
                          </div>
                        </div>
                      `).join('')}
                    </div>
                  ` : ''}
                </div>
              `;
            }).join('')}
          </div>

          ${uncategorizedFiles.length ? `
            <div class="corp-panel p-4 space-y-2">
              <div class="text-xs font-semibold uppercase tracking-wide text-slate-500">Other Uploaded Files</div>
              ${uncategorizedFiles.map(fl => `
                <div class="flex items-center justify-between gap-2 px-3 py-2 rounded bg-slate-50 border border-slate-200 text-xs">
                  <div class="truncate">
                    <strong class="font-semibold wits-navy-text">${escapeHtml(fl.filename)}</strong>
                    <span class="text-slate-500 ml-1.5">(${Math.max(1, Math.round((fl.size_bytes || 0) / 1024))} KB &middot; ${escapeHtml(fl.uploader_name)})</span>
                  </div>
                  <div class="flex items-center gap-2.5 shrink-0">
                    <a href="/api/client/files/${fl.id}?inline=1" target="_blank" rel="noopener noreferrer" class="text-[#0d4785] font-semibold hover:underline">Preview</a>
                    <a href="/api/client/files/${fl.id}" class="text-slate-600 font-semibold hover:underline">Save</a>
                    ${fl.uploaded_by_role === 'client' ? `
                      <button type="button" onclick="handleDeleteClientFile(${fl.id})" class="text-rose-700 font-bold hover:underline">Remove</button>
                    ` : ''}
                  </div>
                </div>
              `).join('')}
            </div>
          ` : ''}
        </div>

        <!-- Right Column (5 cols): Interactive Wits University Verification Checklist -->
        <div class="lg:col-span-5 corp-panel p-4 sm:p-6 space-y-4">
          <div class="flex items-center justify-between gap-2 border-b border-slate-300/70 pb-3">
            <div>
              <h3 class="font-corporate-serif text-lg font-semibold wits-navy-text">Wits Verification Checklist</h3>
              <p class="text-xs text-slate-600">Aligned with 2026-2027 WRC-1, WRC-2 &amp; Senate Rule G</p>
            </div>
            <span class="font-corporate-mono text-xs font-bold px-2.5 py-1 rounded ${verifiedCount === checkItems.length ? 'bg-emerald-100 text-emerald-900' : 'bg-slate-200/75 wits-navy-text'}">
              ${verifiedCount}/${checkItems.length}
            </span>
          </div>

          <div class="space-y-2.5">
            ${checkItems.map(item => `
              <div class="wits-check-item ${item.checked ? 'is-verified' : ''} ${item.compulsory ? 'is-compulsory' : ''} p-3 space-y-2">
                <label class="flex items-start gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    ${item.checked ? 'checked' : ''}
                    onchange="togglePortalWitsChecklistItem('${item.key}', this.checked)"
                    class="mt-1 w-4 h-4 accent-[#002855] rounded shrink-0"
                  />
                  <div class="min-w-0 flex-1 space-y-1">
                    <div class="flex flex-wrap items-center justify-between gap-1.5">
                      <span class="text-xs sm:text-sm font-semibold wits-navy-text leading-snug">${escapeHtml(item.title)}</span>
                      <span class="font-corporate-mono text-[10px] font-bold px-2 py-0.5 rounded ${item.compulsory && !item.checked ? 'bg-rose-100 text-rose-900' : 'bg-slate-100 text-slate-600'}">
                        ${escapeHtml(item.ruleTag)}
                      </span>
                    </div>
                    <p class="text-xs text-slate-600 leading-relaxed">${escapeHtml(item.desc)}</p>
                  </div>
                </label>

                ${item.hasHealthSublist && healthItems.length ? `
                  <div class="pl-7 pt-1">
                    <button
                      type="button"
                      onclick="portalState.healthChecklistExpanded = !portalState.healthChecklistExpanded; renderPortalWorkspace();"
                      class="text-xs font-semibold text-[#0d4785] hover:underline inline-flex items-center gap-1"
                    >
                      <span>${portalState.healthChecklistExpanded ? 'Hide' : 'Verify all'} 9 Official Wits Health Form Fields (${healthCheckedCount}/${healthItems.length})</span>
                      <span>${portalState.healthChecklistExpanded ? '&uarr;' : '&darr;'}</span>
                    </button>

                    ${portalState.healthChecklistExpanded ? `
                      <div class="mt-2 p-2.5 rounded bg-white border border-slate-200 space-y-1.5">
                        ${healthItems.map((hText, hIdx) => {
                          const hChecked = Boolean(healthSubChecks[String(hIdx)]);
                          return `
                            <label class="flex items-start gap-2 text-xs text-slate-700 cursor-pointer">
                              <input
                                type="checkbox"
                                ${hChecked ? 'checked' : ''}
                                onchange="togglePortalHealthSubCheck(${hIdx}, this.checked)"
                                class="mt-0.5 w-3.5 h-3.5 accent-[#059669] shrink-0"
                              />
                              <span class="${hChecked ? 'line-through text-slate-400' : ''}">${escapeHtml(hText)}</span>
                            </label>
                          `;
                        }).join('')}
                      </div>
                    ` : ''}
                  </div>
                ` : ''}
              </div>
            `).join('')}
          </div>
        </div>
      </div>

      ${!c.is_paid ? `
        <div class="photo-bg-panel p-4 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4" style="border-top: 3px solid #002855;">
          <img src="assets/images/great-hall-main.jpg" alt="" aria-hidden="true" class="photo-bg-media" />
          <div class="photo-bg-wash" aria-hidden="true"></div>
          <div class="space-y-1.5">
            <h3 class="font-corporate-serif text-base sm:text-lg font-semibold wits-navy-text">Ready for Specialist Review &amp; Compiled Appeal PDF?</h3>
            <p class="text-xs sm:text-sm text-slate-700">Choose your fixed-fee ZAR plan and complete Yoco checkout (or apply a hardship waiver) to connect your Faculty Specialist and unlock your PDFs.</p>
            ${buildYocoTrustStripHtml()}
          </div>
          <button type="button" onclick="setClientPortalTab('plan')" class="btn-corp-primary px-5 py-3 text-xs sm:text-sm font-semibold shrink-0 tap-target">
            Proceed to Plan &amp; Yoco Payment &rarr;
          </button>
        </div>
      ` : ''}
    </div>
  `;
}

function buildClientAgentTabHtml(p) {
  const c = p.case;
  const forms = c.agent_forms || [];
  const questions = c.agent_questions || [];
  const files = p.files || [];
  const messages = p.messages || [];

  if (!c.is_paid) {
    return `
      <div class="photo-bg-panel p-8 text-center space-y-4">
        <img src="assets/images/east-campus.jpg" alt="" aria-hidden="true" class="photo-bg-media" />
        <div class="photo-bg-wash" aria-hidden="true"></div>
        <h2 class="font-corporate-serif text-xl font-semibold wits-navy-text">Connect With Your Faculty Specialist Agent</h2>
        <p class="text-sm text-slate-600 max-w-xl mx-auto">You can already upload your documents and verify your Wits checklist now. Complete your plan selection or apply a hardship waiver to unlock 1-on-1 specialist chat and custom appeal drafting.</p>
        <div class="flex flex-wrap items-center justify-center gap-2.5">
          <button type="button" onclick="setClientPortalTab('uploads')" class="btn-corp-secondary px-5 py-2.5 text-sm font-semibold">Uploads &amp; Wits Checklist</button>
          <button type="button" onclick="setClientPortalTab('plan')" class="btn-corp-primary px-6 py-2.5 text-sm font-semibold">Go to Plan &amp; Yoco Payment &rarr;</button>
        </div>
      </div>
    `;
  }

  return `
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6">
      <!-- Left: Specialist Requests, Quick Link to Uploads & Follow-Up Questions -->
      <div class="lg:col-span-7 space-y-5 sm:space-y-6">
        <div class="corp-panel p-4 sm:p-6 space-y-4">
          <div class="flex flex-wrap items-center justify-between gap-2.5">
            <h2 class="font-corporate-serif text-lg font-semibold wits-navy-text">Uploaded Proof &amp; Specialist Requests (${files.length})</h2>
            <button type="button" onclick="setClientPortalTab('uploads')" class="btn-corp-primary px-3.5 py-2 text-xs font-semibold inline-flex items-center">
              <span>Manage Uploads &amp; Checklist &rarr;</span>
            </button>
          </div>
          ${forms.length ? `
            <ul class="space-y-2.5">
              ${forms.map((f) => `
                <li class="p-3 rounded bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                  <div class="text-sm">
                    <div class="font-semibold wits-navy-text">${escapeHtml(f.title)}</div>
                    ${f.note ? `<p class="text-xs text-slate-600 mt-0.5">${escapeHtml(f.note)}</p>` : ''}
                  </div>
                  ${f.url ? `<a href="${escapeHtml(f.url)}" target="_blank" rel="noopener noreferrer" class="btn-corp-secondary px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 self-start">Open &nearr;</a>` : ''}
                </li>
              `).join('')}
            </ul>
          ` : `<p class="text-xs sm:text-sm text-slate-600">Use <strong>Uploads &amp; Checklist</strong> to attach your 2026 transcript, stamped Wits Health Form, 2027 funding proof, and supporting documents.</p>`}
        </div>

        <!-- Follow-Up Questions Form -->
        <form onsubmit="handleSubmitClientQuestions(event)" class="corp-panel p-4 sm:p-6 space-y-4">
          <h2 class="font-corporate-serif text-lg font-semibold wits-navy-text">Follow-Up Questions</h2>
          <div class="space-y-3.5">
            ${questions.map((q) => `
              <div>
                <label class="block text-sm font-semibold wits-navy-text mb-1" for="qAns_${escapeHtml(q.id)}">${escapeHtml(q.question)}</label>
                <textarea id="qAns_${escapeHtml(q.id)}" data-qid="${escapeHtml(q.id)}" rows="3" placeholder="Your answer..." class="corp-input w-full px-3.5 py-2 text-sm rounded">${escapeHtml(q.answer || '')}</textarea>
              </div>
            `).join('') || '<p class="text-sm text-slate-500">No extra questions from your specialist right now. You can add an optional note below when your documents are uploaded.</p>'}
            <div>
              <label class="block text-xs font-semibold text-slate-700 mb-1" for="clientSubmitNote">Note for Your Specialist (Optional)</label>
              <input id="clientSubmitNote" type="text" placeholder="Optional note about your uploaded documents..." class="corp-input w-full px-3.5 py-2 text-sm rounded" />
            </div>
          </div>
          <button type="submit" ${portalState.busy ? 'disabled' : ''} class="w-full sm:w-auto btn-corp-primary px-5 py-2.5 text-sm font-semibold tap-target inline-flex items-center justify-center">
            ${portalState.busy ? 'Sending...' : 'Notify Specialist Docs Are Ready &rarr;'}
          </button>
        </form>
      </div>

      <!-- Right: Direct Agent Messaging Thread -->
      <div class="lg:col-span-5 corp-panel p-4 sm:p-6 flex flex-col justify-between space-y-4">
        <div class="space-y-4">
          <div class="border-b border-slate-300/70 pb-2.5">
            <h3 class="font-corporate-serif text-lg font-semibold wits-navy-text">${escapeHtml(c.assigned_agent_name)}</h3>
          </div>

          <div class="space-y-3 max-h-[360px] sm:max-h-[420px] overflow-y-auto pr-1">
            ${messages.map(m => {
              const isClient = m.sender_role === 'client';
              return `
                <div class="p-3 sm:p-3.5 rounded-xl text-sm ${isClient ? 'bg-[#002855] text-white ml-3 sm:ml-6' : 'bg-slate-50 border border-slate-200 text-slate-800 mr-2 sm:mr-4'}">
                  <div class="text-[11px] font-semibold ${isClient ? 'text-sky-200' : 'text-[#0d4785]'}">${escapeHtml(m.sender_name)}</div>
                  <p class="mt-1 whitespace-pre-wrap leading-relaxed">${escapeHtml(m.body)}</p>
                </div>
              `;
            }).join('')}
          </div>
        </div>

        <form onsubmit="handleSendClientMessage(event)" class="pt-3 border-t border-slate-200 flex gap-2">
          <input id="inpClientChatMsg" type="text" required placeholder="Message your assigned agent..." class="corp-input flex-1 min-w-0 px-3.5 py-2.5 text-sm rounded-lg" />
          <button type="submit" class="btn-corp-primary px-4 py-2.5 text-sm font-semibold tap-target shrink-0">Send</button>
        </form>
      </div>
    </div>
  `;
}

function handleUploadDragOver(ev, el) {
  ev.preventDefault();
  ev.stopPropagation();
  if (el) el.classList.add('is-dragover');
}

function handleUploadDragLeave(ev, el) {
  ev.preventDefault();
  ev.stopPropagation();
  if (el) el.classList.remove('is-dragover');
}

function handleUploadDrop(ev, category, el) {
  ev.preventDefault();
  ev.stopPropagation();
  if (el) el.classList.remove('is-dragover');
  const dtFiles = ev.dataTransfer && ev.dataTransfer.files;
  if (!dtFiles || !dtFiles.length) return;
  const chosenCat = category === 'auto' ? (portalState.dropzoneCategory || 'auto') : category;
  uploadClientFileBatch(Array.from(dtFiles), chosenCat);
}

function handleCategorizedFilesInput(inputEl, category) {
  const list = inputEl && inputEl.files ? Array.from(inputEl.files) : [];
  if (!list.length) return;
  uploadClientFileBatch(list, category || 'auto');
  inputEl.value = '';
}

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error(`Could not read ${file.name}.`));
    reader.readAsDataURL(file);
  });
}

async function uploadClientFileBatch(fileList, categoryMode = 'auto') {
  const validFiles = [];
  for (const f of fileList) {
    if (f.size > 5 * 1024 * 1024) {
      showToast(`${f.name} exceeds the 5 MB limit.`, 'amber');
    } else if (f.size === 0) {
      showToast(`${f.name} is empty.`, 'amber');
    } else {
      validFiles.push(f);
    }
  }
  if (!validFiles.length) return;

  portalState.uploadingFiles = true;
  portalState.uploadProgressPct = 10;
  portalState.inlineError = '';
  renderPortalWorkspace();

  let uploadedOk = 0;
  try {
    for (let i = 0; i < validFiles.length; i += 1) {
      const file = validFiles[i];
      const resolvedCat = inferWitsUploadCategory(file.name, categoryMode);
      portalState.uploadStatusText = `Uploading ${i + 1} of ${validFiles.length}: ${file.name}`;
      portalState.uploadProgressPct = Math.round(((i + 0.35) / validFiles.length) * 100);
      renderPortalWorkspace();

      const dataUrl = await readFileAsDataUrl(file);
      const res = await apiRequest('/api/client/files', {
        method: 'POST',
        body: JSON.stringify({
          filename: file.name,
          mimeType: file.type || 'application/pdf',
          category: resolvedCat,
          contentBase64: dataUrl,
        }),
      });
      portalState.profile = res.profile;
      uploadedOk += 1;
      portalState.uploadProgressPct = Math.round(((i + 1) / validFiles.length) * 100);
    }
    showToast(`Uploaded ${uploadedOk} document${uploadedOk === 1 ? '' : 's'} cleanly!`, 'emerald');
  } catch (err) {
    portalState.inlineError = err.message;
    showToast(err.message, 'amber');
  } finally {
    portalState.uploadingFiles = false;
    portalState.uploadStatusText = '';
    portalState.uploadProgressPct = 0;
    renderPortalWorkspace();
  }
}

async function handleClientFileUpload(inputEl) {
  handleCategorizedFilesInput(inputEl, 'auto');
}

async function handleDeleteClientFile(fileId) {
  try {
    const res = await apiRequest(`/api/client/files/${fileId}`, { method: 'DELETE' });
    portalState.profile = res.profile;
    showToast(res.message || 'File removed.', 'navy');
    renderPortalWorkspace();
  } catch (err) {
    showToast(err.message, 'amber');
  }
}

async function togglePortalWitsChecklistItem(key, isChecked) {
  const p = portalState.profile;
  if (!p || !p.case) return;
  const app = p.case.application || {};
  const current = {};
  getWitsVerificationItemsForCase(p).forEach(it => {
    current[it.key] = Boolean(it.checked);
  });
  current[key] = Boolean(isChecked);
  app.witsChecklist = current;
  renderPortalWorkspace();

  try {
    const res = await apiRequest('/api/client/checklist', {
      method: 'POST',
      body: JSON.stringify({
        witsChecklist: current,
        healthSubChecks: app.healthSubChecks || {},
      }),
    });
    portalState.profile = res.profile;
    renderPortalWorkspace();
  } catch (err) {
    showToast(err.message, 'amber');
  }
}

async function togglePortalHealthSubCheck(idx, isChecked) {
  const p = portalState.profile;
  if (!p || !p.case) return;
  const app = p.case.application || {};
  const sub = (app.healthSubChecks && typeof app.healthSubChecks === 'object') ? { ...app.healthSubChecks } : {};
  sub[String(idx)] = Boolean(isChecked);
  app.healthSubChecks = sub;

  const totalHealth = typeof HEALTH_FORM_ITEMS !== 'undefined' ? HEALTH_FORM_ITEMS.length : 9;
  const allNineDone = totalHealth > 0 && Array.from({ length: totalHealth }, (_, i) => Boolean(sub[String(i)])).every(Boolean);

  const current = {};
  getWitsVerificationItemsForCase(p).forEach(it => {
    current[it.key] = Boolean(it.checked);
  });
  if (allNineDone) {
    current.health_form_9fields = true;
  }
  app.witsChecklist = current;
  renderPortalWorkspace();

  try {
    const res = await apiRequest('/api/client/checklist', {
      method: 'POST',
      body: JSON.stringify({
        witsChecklist: current,
        healthSubChecks: sub,
      }),
    });
    portalState.profile = res.profile;
    renderPortalWorkspace();
  } catch (err) {
    showToast(err.message, 'amber');
  }
}

async function handleSubmitClientQuestions(ev) {
  ev.preventDefault();
  portalState.busy = true;
  const answers = {};
  document.querySelectorAll('textarea[data-qid]').forEach(el => {
    answers[el.getAttribute('data-qid')] = el.value.trim();
  });
  const note = (document.getElementById('clientSubmitNote')?.value || '').trim();
  renderPortalWorkspace();
  try {
    const res = await apiRequest('/api/client/questions', {
      method: 'POST',
      body: JSON.stringify({ answers, note }),
    });
    portalState.profile = res.profile;
    portalState.inlineNotice = res.message;
    showToast('Answers & documents submitted to your agent!', 'emerald');
  } catch (err) {
    portalState.inlineError = err.message;
  } finally {
    portalState.busy = false;
    renderPortalWorkspace();
  }
}

async function handleSendClientMessage(ev) {
  ev.preventDefault();
  const inp = document.getElementById('inpClientChatMsg');
  const body = (inp?.value || '').trim();
  if (!body) return;
  try {
    const res = await apiRequest('/api/client/messages', {
      method: 'POST',
      body: JSON.stringify({ body }),
    });
    portalState.profile = res.profile;
    renderPortalWorkspace();
  } catch (err) {
    showToast(err.message, 'amber');
  }
}

function escapeSrcdocHtml(rawHtml) {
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

function buildClientPdfsAndEmailsTabHtml(p) {
  const c = p.case;
  const emails = p.emails || [];
  const fullPackUnlocked = Boolean(c.can_download_full_pack || (c.is_paid && (c.plan_tier !== 'tier1' || c.stage === 'final_ready')));
  const pdfCards = [
    {
      key: 'compiled-pack',
      title: 'Final Compiled Appeal Pack (PDF)',
      desc: 'Your complete Appeal Letter, annexure list, Q&A answers, and Self-Service upload steps.',
      primary: true,
      requiresFullPack: true,
    },
    {
      key: 'appeal-letter',
      title: 'Motivational Appeal Letter (PDF)',
      desc: 'Your ready-to-upload Wits readmission appeal letter.',
      primary: false,
      requiresFullPack: true,
    },
    {
      key: 'case-summary',
      title: 'Case Check & Checklist (PDF)',
      desc: 'Summary of your codes, deadline, required forms, and 2027 plan.',
      primary: false,
      requiresFullPack: false,
    },
    {
      key: 'receipt',
      title: 'Payment Receipt (PDF)',
      desc: 'Official ZAR payment or hardship waiver receipt.',
      primary: false,
      requiresFullPack: false,
    },
  ];

  return `
    <div class="space-y-5 sm:space-y-6">
      <div class="corp-panel p-4 sm:p-6 space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <h2 class="font-corporate-serif text-xl font-semibold wits-navy-text">Appeal PDFs</h2>
          ${!c.is_paid ? `<span class="font-corporate-mono text-xs font-bold px-2.5 py-1 rounded bg-amber-100 text-amber-900">LOCKED UNTIL PLAN PAYMENT</span>` : ''}
        </div>

        ${!c.is_paid ? `
          <div class="p-4 sm:p-5 rounded-lg bg-[#faf8f4] border border-slate-300 flex flex-col md:flex-row md:items-center justify-between gap-4" style="border-left: 4px solid #002855;">
            <div class="space-y-1.5">
              <div class="font-semibold wits-navy-text text-sm sm:text-base">Complete Your Plan Payment to Unlock &amp; Download Case PDFs</div>
              <p class="text-xs sm:text-sm text-slate-700">Pay securely once-off in ZAR via Yoco (Visa, Mastercard, or Instant EFT) or apply an eligible hardship waiver code.</p>
              ${buildYocoTrustStripHtml()}
            </div>
            <button type="button" onclick="setClientPortalTab('plan')" class="btn-corp-primary px-5 py-2.5 text-xs sm:text-sm font-semibold shrink-0 tap-target">
              Choose Plan &amp; Pay via Yoco &rarr;
            </button>
          </div>
        ` : ''}

        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          ${pdfCards.map((doc, dIdx) => {
            const accent = doc.key === 'compiled-pack' ? '#002855' : doc.key === 'appeal-letter' ? '#0d4785' : doc.key === 'case-summary' ? '#0f766e' : '#059669';
            const badge = doc.key === 'compiled-pack' ? 'PACK' : doc.key === 'appeal-letter' ? 'WRC-1' : doc.key === 'case-summary' ? 'AUDIT' : 'ZAR';
            const unlocked = c.is_paid && (!doc.requiresFullPack || fullPackUnlocked);
            const needsTierUpgrade = c.is_paid && doc.requiresFullPack && !fullPackUnlocked;
            return `
            <div style="--cascade-delay: ${dIdx * 60}ms;" class="cascade-item interactive-card card-3d p-4 sm:p-5 ${doc.primary ? 'border-[#002855]' : ''} ${!unlocked ? 'opacity-90' : ''} flex flex-col justify-between gap-4">
              <div class="flex items-start gap-3.5 sm:gap-4">
                ${buildMiniPdfFolioSvg(accent, badge)}
                <div class="space-y-1.5 min-w-0">
                  <div class="flex flex-wrap items-center gap-2">
                    <h3 class="font-corporate-serif text-base font-semibold wits-navy-text leading-snug">${escapeHtml(doc.title)}</h3>
                    ${!unlocked ? `<span class="font-corporate-mono text-[10px] font-bold px-2 py-0.5 rounded bg-slate-200 text-slate-700">${needsTierUpgrade ? 'TIER 2+' : 'LOCKED'}</span>` : ''}
                  </div>
                  <p class="text-xs sm:text-sm text-slate-700 leading-relaxed">${escapeHtml(doc.desc)}</p>
                </div>
              </div>
              <div class="flex flex-wrap gap-2 pl-0 sm:pl-14">
                ${unlocked ? `
                  <a href="/api/client/pdf/${doc.key}" class="${doc.primary ? 'btn-corp-primary' : 'btn-corp-secondary'} flex-1 sm:flex-initial justify-center px-4 py-2 text-xs sm:text-sm font-semibold tap-target inline-flex items-center">
                    <span>Download PDF &darr;</span>
                  </a>
                  <a href="/api/client/pdf/${doc.key}?inline=1" target="_blank" rel="noopener noreferrer" class="btn-corp-neutral px-3.5 py-2 text-xs sm:text-sm font-semibold tap-target inline-flex items-center justify-center">
                    <span>Preview &nearr;</span>
                  </a>
                ` : needsTierUpgrade ? `
                  <button type="button" onclick="portalState.selectedTier = 'tier2'; setClientPortalTab('plan');" class="btn-corp-primary flex-1 sm:flex-initial justify-center px-4 py-2 text-xs sm:text-sm font-semibold tap-target inline-flex items-center">
                    <span>Upgrade to Full Pack (R 450) &rarr;</span>
                  </button>
                ` : `
                  <button type="button" onclick="setClientPortalTab('plan')" class="${doc.primary ? 'btn-corp-primary' : 'btn-corp-secondary'} flex-1 sm:flex-initial justify-center px-4 py-2 text-xs sm:text-sm font-semibold tap-target inline-flex items-center">
                    <span>Unlock via Plan &amp; Pay &rarr;</span>
                  </button>
                `}
              </div>
            </div>
          `;}).join('')}
        </div>

        ${c.compiled_instructions_text ? `
          <div class="pt-4 border-t border-slate-300/70 space-y-2">
            <h3 class="font-corporate-serif text-base font-semibold wits-navy-text">Submission Instructions: How to Send Your Documents</h3>
            <pre class="whitespace-pre-wrap font-sans text-xs sm:text-sm text-slate-700 leading-relaxed bg-[#faf8f4]/80 border border-slate-300/80 rounded-md p-3.5 sm:p-4">${escapeHtml(c.compiled_instructions_text)}</pre>
          </div>
        ` : ''}
      </div>

      <div class="corp-panel p-4 sm:p-6 space-y-3">
        <h2 class="font-corporate-serif text-xl font-semibold wits-navy-text">Emails (${emails.length})</h2>
        <div class="divide-y divide-slate-200">
          ${emails.map(em => {
            const sentOk = ['sent_gmail', 'sent_smtp', 'sent_resend'].includes(em.delivery_status);
            const statusText = sentOk ? 'Sent to Inbox' : em.delivery_status === 'failed' ? 'Delivery Failed' : 'Saved to Profile';
            const hasRichHtml = Boolean(em.body_html && (em.body_html.includes('<table') || em.body_html.includes('<!DOCTYPE')));
            return `
            <details class="py-3 group">
              <summary class="cursor-pointer flex flex-wrap items-center justify-between gap-2 text-sm">
                <span class="font-semibold wits-navy-text">${escapeHtml(em.subject)}</span>
                <div class="flex items-center gap-2 text-xs">
                  ${em.attachment_name ? `<span class="px-2 py-0.5 rounded-full bg-sky-100 text-[#0b4f8a] font-semibold">PDF: ${escapeHtml(em.attachment_name)}</span>` : ''}
                  <span class="px-2 py-0.5 rounded-full ${sentOk ? 'bg-emerald-100 text-emerald-900' : em.delivery_status === 'failed' ? 'bg-rose-100 text-rose-900' : 'bg-slate-100 text-slate-700'} font-semibold">${statusText}</span>
                </div>
              </summary>
              ${hasRichHtml ? `
                <div class="mt-3 rounded-lg overflow-hidden border border-slate-300 bg-[#eae6df] shadow-sm">
                  <iframe
                    sandbox="allow-same-origin allow-popups"
                    loading="lazy"
                    title="${escapeHtml(em.subject)}"
                    class="w-full block border-0 bg-[#eae6df]"
                    style="height: 560px;"
                    srcdoc="${escapeSrcdocHtml(em.body_html)}"
                  ></iframe>
                </div>
              ` : `
                <pre class="mt-3 whitespace-pre-wrap font-sans text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-lg p-3.5 leading-relaxed">${escapeHtml(em.body_text)}</pre>
              `}
            </details>
          `;}).join('') || '<p class="text-sm text-slate-500">No notifications recorded yet.</p>'}
        </div>
      </div>
    </div>
  `;
}
