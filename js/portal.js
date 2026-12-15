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
  devOtpPreview: '',
  portalTab: 'overview', // 'overview' | 'application' | 'plan' | 'agent' | 'pdfs'
  selectedTier: 'tier2',
  voucherInput: '',
  busy: false,
  inlineError: '',
  inlineNotice: '',
  testPaymentReady: false,
  googleRendered: false,
};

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
      try {
        const confirmed = await apiRequest('/api/client/checkout/confirm', {
          method: 'POST',
          body: JSON.stringify({ fromYocoSuccess: true }),
        });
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
  const btn = document.getElementById('btnHeaderAccount');
  if (!btn) return;
  if (portalState.authenticated && portalState.profile) {
    const first = (portalState.profile.user.full_name || 'Account').split(' ')[0];
    const ord = portalState.profile.case?.stage_order || 1;
    btn.innerHTML = `
      <span class="w-2 h-2 rounded-full bg-emerald-400 inline-block"></span>
      <span>${escapeHtml(first)} &middot; Stage ${ord}/8</span>
    `;
    btn.onclick = () => openClientPortalTab('overview');
  } else {
    btn.innerHTML = `
      <span>Client Sign In / Start</span>
      <i data-lucide="arrow-right" class="w-4 h-4"></i>
    `;
    btn.onclick = () => {
      portalState.authTab = 'signup';
      switchMode('student');
    };
  }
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
    return;
  }

  // Default smart tab based on mode & current stage
  if (state.mode === 'student' && portalState.portalTab === 'overview') {
    portalState.portalTab = 'application';
  }
  container.innerHTML = buildAuthenticatedClientDashboardHtml();
  refreshIcons();
}

function mountGoogleSignInButton() {
  const host = document.getElementById('googleSignInMount');
  if (!host) return;
  const clientId = portalState.publicConfig?.googleClientId || '';
  if (!clientId) {
    host.innerHTML = `
      <button type="button" onclick="showGoogleConfigHint()" class="w-full py-2.5 px-4 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-sm flex items-center justify-center gap-2.5 transition">
        <svg class="w-5 h-5" viewBox="0 0 24 24" aria-hidden="true">
          <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
          <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58l3.7 2.87c2.16-1.99 3.72-4.92 3.72-8.69z"/>
          <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"/>
          <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.7-2.87c-.98.66-2.23 1.06-3.58 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
        </svg>
        <span>Continue with Google Mail</span>
      </button>
      <p class="text-[11.5px] text-slate-500 text-center mt-1.5">Set <code class="font-corporate-mono">GOOGLE_CLIENT_ID</code> in <code class="font-corporate-mono">.env</code> to enable one-click Google sign-in.</p>
    `;
    return;
  }

  const initGsi = () => {
    if (!window.google || !window.google.accounts || !window.google.accounts.id) return false;
    window.google.accounts.id.initialize({
      client_id: clientId,
      callback: handleGoogleCredentialResponse,
    });
    host.innerHTML = '';
    window.google.accounts.id.renderButton(host, {
      theme: 'outline',
      size: 'large',
      width: 340,
      text: 'continue_with',
      shape: 'pill',
    });
    return true;
  };

  if (!initGsi()) {
    setTimeout(initGsi, 600);
  }
}

function showGoogleConfigHint() {
  portalState.inlineNotice = 'To activate real Google Mail sign-in, paste your Google OAuth 2.0 Web Client ID into GOOGLE_CLIENT_ID inside your .env file (and add http://127.0.0.1:8000 to Authorized JavaScript Origins in Google Cloud Console), then restart the server.';
  renderPortalWorkspace();
}

async function handleGoogleCredentialResponse(response) {
  if (!response || !response.credential) return;
  try {
    const facEl = document.getElementById('regFaculty');
    const faculty = facEl ? facEl.value : 'Science';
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

function buildClientAuthScreenHtml() {
  const tab = portalState.authTab;
  const charSvg = typeof getIllustratedCharacterSvg === 'function' ? getIllustratedCharacterSvg('deskGuide') : '';
  const alertHtml = `
    ${portalState.inlineError ? `<div class="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-900 text-sm">${escapeHtml(portalState.inlineError)}</div>` : ''}
    ${portalState.inlineNotice ? `<div class="p-3.5 rounded-xl bg-sky-50 border border-sky-200 text-[#002855] text-sm">${escapeHtml(portalState.inlineNotice)}</div>` : ''}
    ${portalState.devOtpPreview ? `
      <div class="p-3.5 rounded-xl bg-amber-50 border border-amber-300 text-amber-950 text-sm flex items-center justify-between gap-3">
        <div>
          <strong class="font-semibold">Local Email Preview (Gmail SMTP not set in .env yet):</strong>
          Your 6-digit OTP code is <span class="font-corporate-mono font-bold text-base px-2 py-0.5 bg-white border border-amber-300 rounded">${escapeHtml(portalState.devOtpPreview)}</span>
        </div>
      </div>
    ` : ''}
  `;

  return `
    <div class="editorial-gradient-surface p-6 sm:p-10">
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
        <!-- Left Friendly Guide Column -->
        <div class="lg:col-span-5 space-y-6">
          <div class="flex items-center gap-4">
            <div class="character-medallion character-medallion-lg char-delay-1">${charSvg}</div>
            <div>
              <div class="text-xs font-semibold text-[#0d4785]">Independent Wits Readmissions Support</div>
              <h1 class="font-corporate-serif text-2xl sm:text-3xl font-semibold wits-navy-text leading-tight mt-0.5">
                Start Your Guided Appeal Profile
              </h1>
            </div>
          </div>

          <p class="text-[15px] text-slate-600 leading-relaxed">
            Create your free client account so we can review your case, email your personalized diagnostic, connect you with a matched Faculty specialist agent, and generate your final compiled PDF submission pack.
          </p>

          <ol class="space-y-3.5 text-sm text-slate-700">
            <li class="flex items-start gap-3">
              <span class="w-6 h-6 rounded-full bg-[#002855] text-white text-xs font-bold inline-flex items-center justify-center shrink-0 mt-0.5">1</span>
              <span><strong>Create &amp; Verify Account:</strong> Sign up with Email + 6-digit OTP or Google Mail and receive your Welcome Email.</span>
            </li>
            <li class="flex items-start gap-3">
              <span class="w-6 h-6 rounded-full bg-[#0d4785] text-white text-xs font-bold inline-flex items-center justify-center shrink-0 mt-0.5">2</span>
              <span><strong>Comprehensive Application:</strong> Submit your Faculty, SIMS code &amp; circumstances to receive a tailored case-review email.</span>
            </li>
            <li class="flex items-start gap-3">
              <span class="w-6 h-6 rounded-full bg-sky-600 text-white text-xs font-bold inline-flex items-center justify-center shrink-0 mt-0.5">3</span>
              <span><strong>Select Plan &amp; Pay via Yoco:</strong> Choose your fixed-fee tier (or hardship waiver) and connect immediately with your specialist agent.</span>
            </li>
            <li class="flex items-start gap-3">
              <span class="w-6 h-6 rounded-full bg-emerald-600 text-white text-xs font-bold inline-flex items-center justify-center shrink-0 mt-0.5">4</span>
              <span><strong>Agent Guidance &amp; Final PDFs:</strong> Upload forms, answer follow-up questions, and download your final Appeal Letter &amp; Compiled Submission Pack PDFs.</span>
            </li>
          </ol>

          <div class="editorial-accent-note text-xs text-slate-600">
            <strong class="wits-navy-text">Demo Student Login (to explore right away):</strong><br/>
            Email: <code class="font-corporate-mono">lerato.mokoena@students.wits.ac.za</code> &middot; Password: <code class="font-corporate-mono">Student2026!</code><br/>
            <span class="text-slate-500">Or create a brand-new account on the right to test the full OTP + email workflow.</span>
          </div>
        </div>

        <!-- Right Interactive Auth Card -->
        <div class="lg:col-span-7 bg-white/95 rounded-2xl border border-slate-200/90 shadow-[0_14px_34px_-12px_rgba(0,40,85,0.12)] p-6 sm:p-8 space-y-5">
          <div class="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-4">
            <button type="button" onclick="setPortalAuthTab('signup')" class="editorial-tab-btn ${tab === 'signup' || tab === 'otp' ? 'is-selected' : 'is-unselected'}">Create Account</button>
            <button type="button" onclick="setPortalAuthTab('login')" class="editorial-tab-btn ${tab === 'login' ? 'is-selected' : 'is-unselected'}">Sign In</button>
            <button type="button" onclick="setPortalAuthTab('forgot')" class="editorial-tab-btn ${tab === 'forgot' || tab === 'reset' ? 'is-selected' : 'is-unselected'}">Reset Password</button>
          </div>

          ${alertHtml}

          ${tab === 'signup' ? `
            <form onsubmit="handleClientRegister(event)" class="space-y-4">
              <label class="flex items-start gap-2.5 p-3 rounded-xl bg-sky-50/70 border border-sky-200/80 text-sm text-[#002855] cursor-pointer">
                <input id="regNeedsHelp" type="checkbox" checked class="mt-0.5 w-4 h-4 accent-[#002855]" />
                <span><strong>I need assistance with my academic exclusion / readmission appeal</strong> and want step-by-step Faculty specialist guidance.</span>
              </label>

              <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label class="block text-xs font-semibold text-slate-700 mb-1" for="regFullName">Full Name *</label>
                  <input id="regFullName" type="text" required placeholder="e.g. Nomsa Dlamini" class="corp-input w-full px-3.5 py-2.5 text-sm rounded-lg" />
                </div>
                <div>
                  <label class="block text-xs font-semibold text-slate-700 mb-1" for="regFaculty">Your Wits Faculty *</label>
                  <select id="regFaculty" class="corp-input w-full px-3.5 py-2.5 text-sm rounded-lg">
                    <option value="Science">Faculty of Science</option>
                    <option value="CLM">Commerce, Law &amp; Management (CLM)</option>
                    <option value="EBE">Engineering &amp; Built Environment (EBE)</option>
                    <option value="Humanities">Humanities (incl. Education)</option>
                    <option value="HealthSciences">Health Sciences</option>
                  </select>
                </div>
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label class="block text-xs font-semibold text-slate-700 mb-1" for="regEmail">Email Address *</label>
                  <input id="regEmail" type="email" required placeholder="you@gmail.com or student@students.wits.ac.za" class="corp-input w-full px-3.5 py-2.5 text-sm rounded-lg" />
                </div>
                <div>
                  <label class="block text-xs font-semibold text-slate-700 mb-1" for="regPhone">WhatsApp / Mobile Number</label>
                  <input id="regPhone" type="tel" placeholder="072 123 4567" class="corp-input w-full px-3.5 py-2.5 text-sm rounded-lg" />
                </div>
              </div>

              <div>
                <label class="block text-xs font-semibold text-slate-700 mb-1" for="regPassword">Create Login Password * (min 6 characters)</label>
                <input id="regPassword" type="password" required minlength="6" placeholder="Choose a strong login password" class="corp-input w-full px-3.5 py-2.5 text-sm rounded-lg" />
              </div>

              <button type="submit" ${portalState.busy ? 'disabled' : ''} class="w-full btn-corp-primary py-3 text-sm font-semibold tap-target">
                ${portalState.busy ? 'Sending Verification OTP...' : 'Create Account & Send Email OTP &rarr;'}
              </button>

              <div class="relative py-2 flex items-center justify-center">
                <div class="border-t border-slate-200 w-full"></div>
                <span class="bg-white px-3 text-xs font-medium text-slate-400 uppercase whitespace-nowrap">or sign up with Google Mail</span>
                <div class="border-t border-slate-200 w-full"></div>
              </div>

              <div id="googleSignInMount" class="flex flex-col items-center justify-center"></div>
            </form>
          ` : tab === 'otp' ? `
            <form onsubmit="handleVerifyOtp(event)" class="space-y-4">
              <div class="space-y-1">
                <h2 class="font-corporate-serif text-xl font-semibold wits-navy-text">Enter Your 6-Digit Email OTP</h2>
                <p class="text-sm text-slate-600">We sent a one-time verification code to <strong>${escapeHtml(portalState.pendingEmail)}</strong>. Enter it below to verify your account and receive your Welcome Email.</p>
              </div>
              <div>
                <label class="block text-xs font-semibold text-slate-700 mb-1" for="otpEmail">Email Address</label>
                <input id="otpEmail" type="email" required value="${escapeHtml(portalState.pendingEmail)}" class="corp-input w-full px-3.5 py-2.5 text-sm rounded-lg bg-slate-50" />
              </div>
              <div>
                <label class="block text-xs font-semibold text-slate-700 mb-1" for="otpCodeInput">6-Digit OTP Code *</label>
                <input id="otpCodeInput" type="text" required maxlength="6" pattern="[0-9]{6}" inputmode="numeric" placeholder="000000" class="corp-input w-full px-4 py-3 text-center text-2xl font-corporate-mono tracking-[0.4em] rounded-lg" />
              </div>
              <div class="flex flex-wrap items-center gap-3">
                <button type="submit" ${portalState.busy ? 'disabled' : ''} class="flex-1 btn-corp-primary py-3 text-sm font-semibold tap-target">
                  ${portalState.busy ? 'Verifying...' : 'Verify Account & Continue &rarr;'}
                </button>
                <button type="button" onclick="handleResendOtp('signup')" class="btn-corp-neutral px-4 py-3 text-sm font-semibold tap-target">
                  Resend OTP
                </button>
              </div>
            </form>
          ` : tab === 'login' ? `
            <form onsubmit="handleClientLogin(event)" class="space-y-4">
              <div>
                <label class="block text-xs font-semibold text-slate-700 mb-1" for="loginEmail">Email Address</label>
                <input id="loginEmail" type="email" required placeholder="you@gmail.com" class="corp-input w-full px-3.5 py-2.5 text-sm rounded-lg" />
              </div>
              <div>
                <div class="flex items-center justify-between mb-1">
                  <label class="block text-xs font-semibold text-slate-700" for="loginPassword">Password</label>
                  <button type="button" onclick="setPortalAuthTab('forgot')" class="text-xs font-semibold text-[#0d4785] hover:underline">Forgot / Reset Password?</button>
                </div>
                <input id="loginPassword" type="password" required placeholder="Enter your password" class="corp-input w-full px-3.5 py-2.5 text-sm rounded-lg" />
              </div>
              <button type="submit" ${portalState.busy ? 'disabled' : ''} class="w-full btn-corp-primary py-3 text-sm font-semibold tap-target">
                ${portalState.busy ? 'Signing In...' : 'Sign In to My Profile &rarr;'}
              </button>

              <div class="relative py-2 flex items-center justify-center">
                <div class="border-t border-slate-200 w-full"></div>
                <span class="bg-white px-3 text-xs font-medium text-slate-400 uppercase whitespace-nowrap">or sign in with Google Mail</span>
                <div class="border-t border-slate-200 w-full"></div>
              </div>

              <div id="googleSignInMount" class="flex flex-col items-center justify-center"></div>
            </form>
          ` : tab === 'forgot' ? `
            <form onsubmit="handleForgotPassword(event)" class="space-y-4">
              <div class="space-y-1">
                <h2 class="font-corporate-serif text-xl font-semibold wits-navy-text">Reset Your Password</h2>
                <p class="text-sm text-slate-600">Enter your account email address and we will email you a 6-digit password reset OTP.</p>
              </div>
              <div>
                <label class="block text-xs font-semibold text-slate-700 mb-1" for="forgotEmail">Account Email Address *</label>
                <input id="forgotEmail" type="email" required value="${escapeHtml(portalState.pendingEmail)}" placeholder="you@gmail.com" class="corp-input w-full px-3.5 py-2.5 text-sm rounded-lg" />
              </div>
              <button type="submit" ${portalState.busy ? 'disabled' : ''} class="w-full btn-corp-primary py-3 text-sm font-semibold tap-target">
                ${portalState.busy ? 'Sending Reset OTP...' : 'Send Password Reset OTP &rarr;'}
              </button>
            </form>
          ` : `
            <form onsubmit="handleResetPassword(event)" class="space-y-4">
              <div class="space-y-1">
                <h2 class="font-corporate-serif text-xl font-semibold wits-navy-text">Enter Reset OTP &amp; New Password</h2>
                <p class="text-sm text-slate-600">Enter the 6-digit code sent to <strong>${escapeHtml(portalState.pendingEmail)}</strong> and choose your new login password.</p>
              </div>
              <div>
                <label class="block text-xs font-semibold text-slate-700 mb-1" for="resetEmail">Email Address</label>
                <input id="resetEmail" type="email" required value="${escapeHtml(portalState.pendingEmail)}" class="corp-input w-full px-3.5 py-2.5 text-sm rounded-lg bg-slate-50" />
              </div>
              <div>
                <label class="block text-xs font-semibold text-slate-700 mb-1" for="resetOtp">6-Digit Reset OTP *</label>
                <input id="resetOtp" type="text" required maxlength="6" pattern="[0-9]{6}" inputmode="numeric" placeholder="000000" class="corp-input w-full px-4 py-2.5 text-center text-xl font-corporate-mono tracking-[0.35em] rounded-lg" />
              </div>
              <div>
                <label class="block text-xs font-semibold text-slate-700 mb-1" for="resetNewPw">New Password * (min 6 characters)</label>
                <input id="resetNewPw" type="password" required minlength="6" placeholder="Enter your new password" class="corp-input w-full px-3.5 py-2.5 text-sm rounded-lg" />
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
  portalState.busy = true;
  portalState.inlineError = '';
  portalState.inlineNotice = '';
  portalState.devOtpPreview = '';
  const payload = {
    fullName: document.getElementById('regFullName').value.trim(),
    faculty: document.getElementById('regFaculty').value,
    email: document.getElementById('regEmail').value.trim(),
    phone: document.getElementById('regPhone').value.trim(),
    password: document.getElementById('regPassword').value,
    needsAppealHelp: document.getElementById('regNeedsHelp').checked,
  };
  renderPortalWorkspace();
  try {
    const res = await apiRequest('/api/auth/register', { method: 'POST', body: JSON.stringify(payload) });
    portalState.pendingEmail = res.email;
    portalState.devOtpPreview = res.devOtpPreview || '';
    portalState.inlineNotice = res.message;
    portalState.authTab = 'otp';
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
  const otp = document.getElementById('otpCodeInput').value.trim();
  renderPortalWorkspace();
  try {
    const res = await apiRequest('/api/auth/verify-otp', { method: 'POST', body: JSON.stringify({ email, otp }) });
    portalState.authenticated = true;
    portalState.profile = res.profile;
    portalState.devOtpPreview = '';
    portalState.portalTab = 'application';
    portalState.inlineNotice = res.message;
    showToast('Account verified! Welcome Email sent — complete your appeal application next.', 'emerald');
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
    portalState.devOtpPreview = res.devOtpPreview || '';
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
  renderPortalWorkspace();
  try {
    const res = await apiRequest('/api/auth/forgot-password', { method: 'POST', body: JSON.stringify({ email }) });
    portalState.pendingEmail = email;
    portalState.devOtpPreview = res.devOtpPreview || '';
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
  const otp = document.getElementById('resetOtp').value.trim();
  const newPassword = document.getElementById('resetNewPw').value;
  renderPortalWorkspace();
  try {
    const res = await apiRequest('/api/auth/reset-password', { method: 'POST', body: JSON.stringify({ email, otp, newPassword }) });
    portalState.devOtpPreview = '';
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

  const tabs = [
    { id: 'overview', label: 'Profile Tracker' },
    { id: 'application', label: '1. Comprehensive Application' },
    { id: 'plan', label: '2. Plan & Yoco Payment' },
    { id: 'agent', label: `3. Agent, Forms & Q&A (${(c.agent_questions || []).length})` },
    { id: 'pdfs', label: `4. Case PDFs & Emails (${(p.emails || []).length})` },
  ];

  return `
    <div class="space-y-6">
      <!-- Top Client Profile & 8-Stage Live Status Tracker -->
      <section class="editorial-gradient-surface p-6 sm:p-8 space-y-6">
        <div class="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200/80 pb-5">
          <div class="flex items-start sm:items-center gap-4">
            <div class="character-medallion char-delay-2 shrink-0">
              ${facTheme ? facTheme.faceSvg : ''}
            </div>
            <div>
              <div class="flex flex-wrap items-center gap-2 text-xs">
                <span class="font-corporate-mono font-bold px-2.5 py-0.5 rounded-full bg-[#002855] text-white">${escapeHtml(c.ticket_ref)}</span>
                <span class="font-semibold px-2.5 py-0.5 rounded-full ${c.is_paid ? 'bg-emerald-100 text-emerald-900' : 'bg-amber-100 text-amber-900'}">${escapeHtml(c.payment_status)}</span>
                <span class="font-semibold px-2.5 py-0.5 rounded-full bg-sky-100 text-[#0b4f8a]">Stage ${c.stage_order} of 8: ${escapeHtml(c.stage_label)}</span>
              </div>
              <h1 class="font-corporate-serif text-xl sm:text-2xl font-semibold wits-navy-text mt-1.5">
                ${escapeHtml(u.full_name)} &mdash; ${escapeHtml(diag.faculty_name || 'Wits Readmissions Profile')}
              </h1>
              <p class="text-sm text-slate-600 mt-0.5">${escapeHtml(c.status_note || c.stage_desc)}</p>
            </div>
          </div>

          <div class="flex flex-wrap items-center gap-2 shrink-0">
            <button type="button" onclick="refreshClientProfile()" class="btn-corp-neutral px-3.5 py-2 text-xs sm:text-sm font-semibold tap-target inline-flex items-center gap-1.5">
              <i data-lucide="refresh-cw" class="w-4 h-4"></i>
              <span>Refresh Status</span>
            </button>
            <button type="button" onclick="handleClientLogout()" class="btn-corp-neutral px-3.5 py-2 text-xs sm:text-sm font-semibold tap-target">
              Sign Out
            </button>
          </div>
        </div>

        <!-- 8-Stage Interactive Progress Bar -->
        <div class="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2">
          ${stages.map(st => {
            const done = c.stage_order > st.order;
            const cur = c.stage_order === st.order;
            return `
              <div class="p-2.5 rounded-xl border text-left transition ${cur ? 'bg-[#002855] text-white border-[#002855] shadow-md' : done ? 'bg-emerald-50/90 text-emerald-950 border-emerald-200' : 'bg-white/75 text-slate-500 border-slate-200/80'}">
                <div class="flex items-center justify-between text-[11px] font-bold">
                  <span>0${st.order}</span>
                  <span>${done ? '&#10003;' : cur ? '&bull;' : ''}</span>
                </div>
                <div class="text-xs font-semibold leading-snug mt-1">${escapeHtml(st.label)}</div>
              </div>
            `;
          }).join('')}
        </div>

        <!-- Client Portal Section Tabs -->
        <div class="flex flex-wrap items-center gap-2 pt-1">
          ${tabs.map(t => `
            <button type="button" onclick="setClientPortalTab('${t.id}')" class="editorial-tab-btn ${activeTab === t.id ? 'is-selected' : 'is-unselected'}">
              ${escapeHtml(t.label)}
            </button>
          `).join('')}
        </div>

        ${portalState.inlineError ? `<div class="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-900 text-sm">${escapeHtml(portalState.inlineError)}</div>` : ''}
        ${portalState.inlineNotice ? `<div class="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-950 text-sm">${escapeHtml(portalState.inlineNotice)}</div>` : ''}
      </section>

      <!-- Active Tab Content -->
      ${activeTab === 'overview' ? buildClientOverviewTabHtml(p)
        : activeTab === 'application' ? buildClientApplicationTabHtml(p)
        : activeTab === 'plan' ? buildClientPlanTabHtml(p)
        : activeTab === 'agent' ? buildClientAgentTabHtml(p)
        : buildClientPdfsAndEmailsTabHtml(p)}
    </div>
  `;
}

function buildClientOverviewTabHtml(p) {
  const c = p.case;
  const diag = c.diagnostic || {};
  let nextCta = `<button type="button" onclick="setClientPortalTab('application')" class="btn-corp-primary px-5 py-2.5 text-sm font-semibold">Complete Comprehensive Application &rarr;</button>`;
  if (c.stage_order === 2 || c.stage_order === 3) {
    nextCta = `<button type="button" onclick="setClientPortalTab('plan')" class="btn-corp-primary px-5 py-2.5 text-sm font-semibold">Proceed to Plan Selection &amp; Yoco Payment &rarr;</button>`;
  } else if (c.stage_order >= 4 && c.stage_order <= 6) {
    nextCta = `<button type="button" onclick="setClientPortalTab('agent')" class="btn-corp-primary px-5 py-2.5 text-sm font-semibold">Open Agent Forms, Uploads &amp; Questions &rarr;</button>`;
  } else if (c.stage_order >= 7) {
    nextCta = `<button type="button" onclick="setClientPortalTab('pdfs')" class="btn-corp-primary px-5 py-2.5 text-sm font-semibold">Download Final Case PDFs &amp; Instructions &rarr;</button>`;
  }

  return `
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <div class="lg:col-span-8 corp-panel p-6 sm:p-7 space-y-5">
        <div class="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
          <div>
            <h2 class="font-corporate-serif text-xl font-semibold wits-navy-text">Your Live Case Summary &amp; Next Action</h2>
            <p class="text-sm text-slate-600 mt-0.5">Updated live whenever you submit information or an administrator / specialist updates your status.</p>
          </div>
          ${nextCta}
        </div>

        ${c.stage === 'final_ready' ? `
          <div class="p-4 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-950 space-y-2">
            <div class="font-semibold text-base">Final Appeal Letter &amp; Compiled Submission Pack Ready!</div>
            <p class="text-sm leading-relaxed">Your specialist has produced your final documents. Download your Compiled Application Pack PDF below and submit on Wits Student Self-Service before <strong>${escapeHtml(diag.cutoff || 'your Faculty cutoff')}</strong>.</p>
            <div class="flex flex-wrap gap-2 pt-1">
              <a href="/api/client/pdf/compiled-pack" class="btn-corp-primary px-4 py-2 text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5">Download Final Compiled Pack PDF &darr;</a>
              <a href="/api/client/pdf/appeal-letter" class="btn-corp-secondary px-4 py-2 text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5">Download Appeal Letter PDF &darr;</a>
            </div>
          </div>
        ` : ''}

        <pre class="whitespace-pre-wrap font-sans text-sm text-slate-700 leading-relaxed bg-slate-50/80 border border-slate-200/80 rounded-xl p-4">${escapeHtml(c.case_summary_text || diag.summary_text || '')}</pre>

        <div class="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
          <div class="p-4 rounded-xl bg-sky-50/60 border border-sky-200/70">
            <div class="text-xs text-slate-500">Strict Faculty Cutoff</div>
            <div class="font-bold wits-navy-text tabular-nums mt-1">${escapeHtml(diag.cutoff || '06 Jan 2027 (24:00)')}</div>
          </div>
          <div class="p-4 rounded-xl bg-indigo-50/60 border border-indigo-200/70">
            <div class="text-xs text-slate-500">Assigned Specialist Agent</div>
            <div class="font-bold wits-navy-text mt-1">${escapeHtml(c.assigned_agent_name || 'Pending Plan')}</div>
          </div>
          <div class="p-4 rounded-xl bg-emerald-50/60 border border-emerald-200/70">
            <div class="text-xs text-slate-500">Evidentiary Readiness</div>
            <div class="font-bold text-emerald-900 tabular-nums mt-1">${diag.readiness_score || 60}%</div>
          </div>
        </div>
      </div>

      <div class="lg:col-span-4 space-y-5">
        <div class="corp-panel p-5 space-y-3">
          <h3 class="font-corporate-serif text-base font-semibold wits-navy-text">Instant Case PDF Documents</h3>
          <p class="text-xs text-slate-600">Real A4 PDFs generated directly from your live case record.</p>
          <div class="space-y-2">
            <a href="/api/client/pdf/case-summary" class="w-full btn-corp-neutral px-3.5 py-2.5 text-xs sm:text-sm font-semibold flex items-center justify-between">
              <span>Case Summary PDF</span><span>&darr;</span>
            </a>
            <a href="/api/client/pdf/appeal-letter" class="w-full btn-corp-neutral px-3.5 py-2.5 text-xs sm:text-sm font-semibold flex items-center justify-between">
              <span>Appeal Letter PDF</span><span>&darr;</span>
            </a>
            <a href="/api/client/pdf/compiled-pack" class="w-full btn-corp-primary px-3.5 py-2.5 text-xs sm:text-sm font-semibold flex items-center justify-between">
              <span>Final Compiled Pack PDF</span><span>&darr;</span>
            </a>
            <a href="/api/client/pdf/receipt" class="w-full btn-corp-neutral px-3.5 py-2.5 text-xs sm:text-sm font-semibold flex items-center justify-between">
              <span>Payment Receipt PDF</span><span>&darr;</span>
            </a>
          </div>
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
    </div>
  `;
}

function buildClientApplicationTabHtml(p) {
  const c = p.case;
  const app = c.application || {};
  const units = Array.isArray(app.unitCodes) ? app.unitCodes : [];
  const support = Array.isArray(app.intraYearSupport) ? app.intraYearSupport : [];

  return `
    <form onsubmit="handleSubmitComprehensiveApp(event)" class="corp-panel p-6 sm:p-8 space-y-6">
      <div class="border-b border-slate-200 pb-4">
        <h2 class="font-corporate-serif text-xl sm:text-2xl font-semibold wits-navy-text">Comprehensive Academic Exclusion Appeal Application</h2>
        <p class="text-sm text-slate-600 mt-1">Tell us the exact details of your 2026 record and circumstances. Upon submission, we will email you a tailored analysis of your case and guide you to choose your advisory plan.</p>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1" for="appStudentNo">Wits Student Number *</label>
          <input id="appStudentNo" type="text" required value="${escapeHtml(app.studentNumber || '')}" placeholder="e.g. 2489104" class="corp-input w-full px-3.5 py-2.5 text-sm rounded-lg" />
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1" for="appFaculty">Faculty *</label>
          <select id="appFaculty" class="corp-input w-full px-3.5 py-2.5 text-sm rounded-lg">
            ${Object.entries(p.faculties || {}).map(([k, f]) => `<option value="${k}" ${(app.faculty || p.user.preferred_faculty) === k ? 'selected' : ''}>${escapeHtml(f.name)}</option>`).join('')}
          </select>
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1" for="appDegree">Degree / Qualification *</label>
          <input id="appDegree" type="text" required value="${escapeHtml(app.degreeName || '')}" placeholder="e.g. BSc Computer Science / BCom Law" class="corp-input w-full px-3.5 py-2.5 text-sm rounded-lg" />
        </div>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1" for="appYearStudy">Year of Study</label>
          <input id="appYearStudy" type="text" value="${escapeHtml(app.yearOfStudy || '2nd Year')}" placeholder="e.g. 2nd Year" class="corp-input w-full px-3.5 py-2.5 text-sm rounded-lg" />
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1" for="appYearsReg">Total Years Registered</label>
          <input id="appYearsReg" type="number" min="1" max="10" value="${escapeHtml(String(app.yearsRegistered || 2))}" class="corp-input w-full px-3.5 py-2.5 text-sm rounded-lg" />
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1" for="appMinN">Minimum Degree Duration (N)</label>
          <input id="appMinN" type="number" min="3" max="6" value="${escapeHtml(String(app.minDurationN || 3))}" class="corp-input w-full px-3.5 py-2.5 text-sm rounded-lg" />
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1" for="appExamCycle">Exam Cycle</label>
          <select id="appExamCycle" class="corp-input w-full px-3.5 py-2.5 text-sm rounded-lg">
            <option value="Normal" ${(app.examCycle || 'Normal') === 'Normal' ? 'selected' : ''}>Normal Examinations (Dec 2026)</option>
            <option value="Deferred" ${app.examCycle === 'Deferred' ? 'selected' : ''}>Supplementary / Deferred (Jan 2027)</option>
          </select>
        </div>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1" for="appSimsCode">SIMS Progression Outcome Code *</label>
          <select id="appSimsCode" class="corp-input w-full px-3.5 py-2.5 text-sm rounded-lg">
            <option value="MRNM" ${(app.overallCode || 'MRNM') === 'MRNM' ? 'selected' : ''}>MRNM — Minimum Requirements Not Met (WRC-1 Eligible)</option>
            <option value="MRNL" ${app.overallCode === 'MRNL' ? 'selected' : ''}>MRNL — Maximum Duration N+2 Reached (Automatic WRC-2)</option>
            <option value="M1E" ${app.overallCode === 'M1E' ? 'selected' : ''}>M1E — WRC-1 Refused (Escalate to WRC-2 Oral Hearing)</option>
            <option value="MRNK" ${app.overallCode === 'MRNK' ? 'selected' : ''}>MRNK — Board of Examiners Waived Exclusion</option>
            <option value="MRNX" ${app.overallCode === 'MRNX' ? 'selected' : ''}>MRNX — Final Exclusion (Rule G4.14 Options)</option>
            <option value="MEXL" ${app.overallCode === 'MEXL' ? 'selected' : ''}>MEXL — Mid-Year Condition Breached</option>
          </select>
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1" for="appCircumstanceCat">Primary Extenuating Circumstance *</label>
          <select id="appCircumstanceCat" class="corp-input w-full px-3.5 py-2.5 text-sm rounded-lg">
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
          <div class="font-semibold wits-navy-text text-xs uppercase tracking-wide">SIMS Unit Codes &amp; BoE Condonation Screening</div>
          <label class="flex items-center gap-2"><input type="checkbox" name="appUnitCode" value="FNQL" ${units.includes('FNQL') ? 'checked' : ''} /> <span>FNQL (Did not qualify / DP refusal)</span></label>
          <label class="flex items-center gap-2"><input type="checkbox" name="appUnitCode" value="FDEF" ${units.includes('FDEF') ? 'checked' : ''} /> <span>FDEF (Deferred exam refused / missed)</span></label>
          <label class="flex items-center gap-2"><input type="checkbox" name="appUnitCode" value="FSUB" ${units.includes('FSUB') ? 'checked' : ''} /> <span>FSUB (Failed sub-minimum requirement)</span></label>
          <label class="flex items-center gap-2"><input id="appBorderline" type="checkbox" ${app.borderlineMark47to49 ? 'checked' : ''} /> <span>I have a 47–49% borderline fail (check BoE PMP condonation)</span></label>
          <label class="flex items-center gap-2"><input id="appFinalist" type="checkbox" ${app.finalYearTwoCourses40 ? 'checked' : ''} /> <span>Finalist with &le;2 courses remaining at &ge;40% (check WS3)</span></label>
        </div>
        <div class="space-y-2">
          <div class="font-semibold wits-navy-text text-xs uppercase tracking-wide">Documents &amp; Intra-Year Support Already Engaged</div>
          <label class="flex items-center gap-2"><input type="checkbox" name="appSupport" value="CCDU Counselling" ${support.includes('CCDU Counselling') ? 'checked' : ''} /> <span>CCDU Counselling / Wellness</span></label>
          <label class="flex items-center gap-2"><input type="checkbox" name="appSupport" value="ADU Tutorials" ${support.includes('ADU Tutorials') ? 'checked' : ''} /> <span>ADU / Faculty Academic Mentoring</span></label>
          <label class="flex items-center gap-2"><input type="checkbox" name="appSupport" value="Campus Health" ${support.includes('Campus Health') ? 'checked' : ''} /> <span>Campus Health / Private Doctor</span></label>
          <label class="flex items-center gap-2"><input id="appHasHealth" type="checkbox" ${app.hasHealthForm ? 'checked' : ''} /> <span>I already have the stamped 2026–2027 Wits University Health Form</span></label>
          <label class="flex items-center gap-2"><input id="appHasFunding" type="checkbox" ${app.hasFunding2027 ? 'checked' : ''} /> <span>I have written 2027 Proof of Funding (NSFAS / Bursary / Sponsor)</span></label>
        </div>
      </div>

      <div>
        <label class="block text-xs font-semibold text-slate-700 mb-1" for="appNarrative">Explain What Happened in 2026 (Timeline &amp; Impact) *</label>
        <textarea id="appNarrative" rows="4" required placeholder="Describe the specific 2026 events, dates/months affected, how they disrupted your studies/exams, and what documentary evidence you have..." class="corp-input w-full px-3.5 py-2.5 text-sm rounded-lg">${escapeHtml(app.circumstanceNarrative || '')}</textarea>
      </div>

      <div>
        <label class="block text-xs font-semibold text-slate-700 mb-1" for="appRemediation">Your Proposed 2027 Academic Recovery Plan *</label>
        <textarea id="appRemediation" rows="3" required placeholder="Which modules will you repeat, what support structures (ADU, CCDU, study schedule) will you use, and why are your circumstances now stable?" class="corp-input w-full px-3.5 py-2.5 text-sm rounded-lg">${escapeHtml(app.remediationPlan || '')}</textarea>
      </div>

      <div class="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-200">
        <span class="text-xs text-slate-500">Submitting sends your personalized Case-Understanding Email and unlocks Plan Selection.</span>
        <button type="submit" ${portalState.busy ? 'disabled' : ''} class="btn-corp-primary px-6 py-3 text-sm font-semibold tap-target">
          ${portalState.busy ? 'Analyzing Case & Sending Email...' : 'Submit Comprehensive Application &rarr;'}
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
    portalState.portalTab = 'plan';
    portalState.inlineNotice = res.message;
    showToast('Application submitted! Case-understanding email sent — choose your plan next.', 'emerald');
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
    <div class="space-y-6">
      <!-- Case Understanding Recap Banner -->
      <div class="corp-panel p-6 bg-sky-50/50 border-sky-200/80 space-y-2">
        <div class="text-xs font-semibold text-[#0d4785]">Personalized Case Review Ready</div>
        <h2 class="font-corporate-serif text-xl font-semibold wits-navy-text">
          Select Your Advisory Plan to Connect With ${escapeHtml(diag.lead_agent || 'Your Faculty Specialist')}
        </h2>
        <p class="text-sm text-slate-600 leading-relaxed">
          Based on your <strong>${escapeHtml(diag.faculty_name || '')} (${escapeHtml(diag.code || 'MRNM')})</strong> profile and <strong>${escapeHtml(diag.cutoff || '')}</strong> cutoff, choose a fixed-fee plan below. Once settled via Yoco (or Hardship Waiver), your agent is immediately connected to send your required forms, document checklist, and follow-up questions.
        </p>
      </div>

      ${c.is_paid ? `
        <div class="corp-panel p-6 bg-emerald-50/70 border-emerald-300 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div class="font-semibold text-emerald-950 text-base">Plan Already Settled (${escapeHtml(c.payment_status)} &mdash; Ref: ${escapeHtml(c.payment_ref)})</div>
            <p class="text-sm text-emerald-900 mt-0.5">Your Faculty Specialist Agent (${escapeHtml(c.assigned_agent_name)}) is connected to your profile.</p>
          </div>
          <div class="flex gap-2">
            <a href="/api/client/pdf/receipt" class="btn-corp-secondary px-4 py-2 text-sm font-semibold">Download Receipt PDF &darr;</a>
            <button type="button" onclick="setClientPortalTab('agent')" class="btn-corp-primary px-4 py-2 text-sm font-semibold">Go to Agent Workspace &rarr;</button>
          </div>
        </div>
      ` : ''}

      <div class="grid grid-cols-1 lg:grid-cols-3 gap-5">
        ${plans.map(pl => {
          const isSel = chosenId === pl.id;
          const isRec = diag.recommended_tier === pl.id;
          return `
            <div onclick="selectPortalPlan('${pl.id}')" class="cursor-pointer rounded-2xl p-6 border-2 transition flex flex-col justify-between bg-white ${isSel ? 'border-[#002855] shadow-lg ring-4 ring-sky-100' : 'border-slate-200 hover:border-sky-300'}">
              <div class="space-y-3">
                <div class="flex items-center justify-between gap-2">
                  <span class="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-sky-100 text-[#0b4f8a]">${escapeHtml(pl.sla)}</span>
                  ${isRec ? `<span class="text-xs font-bold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-900">Recommended for Your Case</span>` : ''}
                </div>
                <h3 class="font-corporate-serif text-lg font-semibold wits-navy-text leading-snug">${escapeHtml(pl.name)}</h3>
                <div class="text-3xl font-bold wits-navy-text tabular-nums">R ${pl.price_zar}<span class="text-sm font-normal text-slate-500"> once-off</span></div>
                <ul class="space-y-2 text-sm text-slate-600 pt-2">
                  ${(pl.features || []).map(f => `<li class="flex items-start gap-2"><span class="text-emerald-600 font-bold">&#10003;</span><span>${escapeHtml(f)}</span></li>`).join('')}
                </ul>
              </div>
              <div class="pt-5">
                <div class="w-full text-center py-2.5 rounded-lg text-sm font-semibold ${isSel ? 'bg-[#002855] text-white' : 'bg-slate-100 text-slate-700'}">
                  ${isSel ? 'Selected Plan' : 'Choose Plan'}
                </div>
              </div>
            </div>
          `;
        }).join('')}
      </div>

      <!-- Voucher & Yoco Checkout Box -->
      <div class="corp-panel p-6 sm:p-7 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div class="space-y-3 max-w-xl">
          <h3 class="font-corporate-serif text-lg font-semibold wits-navy-text">Pay Securely With Yoco (Card / Instant EFT) or Hardship Waiver</h3>
          <div class="flex flex-wrap items-center gap-2">
            <input id="inpPortalVoucher" type="text" value="${escapeHtml(portalState.voucherInput)}" oninput="portalState.voucherInput = this.value; renderPortalWorkspace();" placeholder="Hardship voucher (e.g. WITS-CARE-100 or WITS-50)" class="corp-input px-3.5 py-2 text-sm rounded-lg w-72" />
            ${discPct > 0 ? `<span class="text-xs font-semibold px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-900">${discPct}% Discount Applied</span>` : ''}
          </div>
          <p class="text-xs text-slate-500">South African Rand (ZAR) checkout powered by Yoco Checkout API. Hardship waiver code <code class="font-corporate-mono">WITS-CARE-100</code> clears the fee to R0.00 for qualifying students.</p>
        </div>

        <div class="flex flex-col sm:items-end gap-3 shrink-0">
          <div class="text-right">
            <div class="text-xs text-slate-500">Total Payable Today</div>
            <div class="text-2xl font-bold wits-navy-text tabular-nums">R ${net}.00</div>
          </div>
          <button type="button" onclick="handleStartYocoCheckout()" ${portalState.busy ? 'disabled' : ''} class="btn-corp-primary px-6 py-3 text-sm font-semibold tap-target">
            ${portalState.busy ? 'Initializing Checkout...' : net === 0 ? 'Apply 100% Waiver & Connect Agent &rarr;' : `Pay R ${net}.00 via Yoco &rarr;`}
          </button>
          ${portalState.testPaymentReady ? `
            <button type="button" onclick="handleConfirmTestYocoPayment()" class="btn-corp-secondary px-5 py-2.5 text-xs sm:text-sm font-semibold tap-target">
              Confirm Local Test Payment &amp; Connect Agent &rarr;
            </button>
          ` : ''}
        </div>
      </div>
    </div>
  `;
}

async function selectPortalPlan(tierId) {
  portalState.selectedTier = tierId;
  portalState.testPaymentReady = false;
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
    } else if (res.testCheckoutAvailable) {
      portalState.testPaymentReady = true;
      portalState.inlineNotice = res.message;
    }
  } catch (err) {
    portalState.inlineError = err.message;
  } finally {
    portalState.busy = false;
    renderPortalWorkspace();
  }
}

async function handleConfirmTestYocoPayment() {
  portalState.busy = true;
  portalState.inlineError = '';
  renderPortalWorkspace();
  try {
    const res = await apiRequest('/api/client/checkout/confirm', {
      method: 'POST',
      body: JSON.stringify({ fromYocoSuccess: false }),
    });
    portalState.profile = res.profile;
    portalState.testPaymentReady = false;
    portalState.portalTab = 'agent';
    portalState.inlineNotice = res.message;
    showToast('Payment confirmed & Faculty Specialist Agent connected!', 'emerald');
  } catch (err) {
    portalState.inlineError = err.message;
  } finally {
    portalState.busy = false;
    renderPortalWorkspace();
  }
}

function buildClientAgentTabHtml(p) {
  const c = p.case;
  const forms = c.agent_forms || [];
  const questions = c.agent_questions || [];
  const files = p.files || [];
  const messages = p.messages || [];

  if (!c.is_paid) {
    return `
      <div class="corp-panel p-8 text-center space-y-4">
        <h2 class="font-corporate-serif text-xl font-semibold wits-navy-text">Connect With Your Faculty Specialist Agent</h2>
        <p class="text-sm text-slate-600 max-w-xl mx-auto">Complete your plan selection and payment (or apply a hardship waiver) to unlock direct agent guidance, tailored forms, follow-up questions, and document uploads.</p>
        <button type="button" onclick="setClientPortalTab('plan')" class="btn-corp-primary px-6 py-2.5 text-sm font-semibold">Go to Plan &amp; Yoco Payment &rarr;</button>
      </div>
    `;
  }

  return `
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <!-- Left: Forms to Fill, Document Uploads & Follow-Up Questions -->
      <div class="lg:col-span-7 space-y-6">
        <!-- Required Forms & Document Gathering List -->
        <div class="corp-panel p-6 space-y-4">
          <div>
            <h2 class="font-corporate-serif text-lg sm:text-xl font-semibold wits-navy-text">Forms to Fill &amp; Documents to Gather</h2>
            <p class="text-sm text-slate-600 mt-0.5">Prepared specifically for your case by <strong>${escapeHtml(c.assigned_agent_name)}</strong>.</p>
          </div>
          <ul class="space-y-3">
            ${forms.map((f, idx) => `
              <li class="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 flex items-start justify-between gap-3">
                <div class="space-y-0.5 text-sm">
                  <div class="font-semibold wits-navy-text">${idx + 1}. ${escapeHtml(f.title)}</div>
                  <p class="text-xs text-slate-600 leading-relaxed">${escapeHtml(f.note || '')}</p>
                </div>
                ${f.url ? `<a href="${escapeHtml(f.url)}" target="_blank" rel="noopener noreferrer" class="btn-corp-secondary px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0">Open Form &nearr;</a>` : ''}
              </li>
            `).join('') || '<li class="text-sm text-slate-500">Your specialist agent is preparing your custom forms checklist.</li>'}
          </ul>

          <!-- Real File Uploader -->
          <div class="pt-3 border-t border-slate-200 space-y-3">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div class="font-semibold text-sm wits-navy-text">Upload Your Completed Forms &amp; Supporting Documents (PDF, JPG, PNG — max 5MB)</div>
              <label class="btn-corp-primary px-4 py-2 text-xs sm:text-sm font-semibold cursor-pointer inline-flex items-center gap-1.5">
                <i data-lucide="upload" class="w-4 h-4"></i>
                <span>Upload File</span>
                <input type="file" accept=".pdf,.png,.jpg,.jpeg,.doc,.docx" onchange="handleClientFileUpload(this)" class="hidden" />
              </label>
            </div>
            <div class="space-y-2">
              ${files.map(fl => `
                <div class="flex items-center justify-between gap-2 px-3.5 py-2 rounded-lg bg-white border border-slate-200 text-xs sm:text-sm">
                  <div class="truncate">
                    <span class="font-semibold wits-navy-text">${escapeHtml(fl.filename)}</span>
                    <span class="text-slate-500 ml-2">(${Math.max(1, Math.round((fl.size_bytes || 0) / 1024))} KB &middot; ${escapeHtml(fl.uploader_name)})</span>
                  </div>
                  <a href="/api/client/files/${fl.id}" class="text-[#0d4785] font-semibold hover:underline shrink-0">Download &darr;</a>
                </div>
              `).join('') || '<p class="text-xs text-slate-500">No files uploaded yet. Upload your transcript, stamped Health Form, or affidavits above.</p>'}
            </div>
          </div>
        </div>

        <!-- Follow-Up Questions Form -->
        <form onsubmit="handleSubmitClientQuestions(event)" class="corp-panel p-6 space-y-4">
          <div>
            <h2 class="font-corporate-serif text-lg sm:text-xl font-semibold wits-navy-text">Agent Follow-Up Questions</h2>
            <p class="text-sm text-slate-600 mt-0.5">Answer these questions carefully so your agent can craft your strongest tailored Appeal Letter and Compiled Application.</p>
          </div>
          <div class="space-y-4">
            ${questions.map((q, idx) => `
              <div>
                <label class="block text-sm font-semibold wits-navy-text mb-1" for="qAns_${escapeHtml(q.id)}">${idx + 1}. ${escapeHtml(q.question)}</label>
                <textarea id="qAns_${escapeHtml(q.id)}" data-qid="${escapeHtml(q.id)}" rows="3" placeholder="Type your detailed answer here..." class="corp-input w-full px-3.5 py-2.5 text-sm rounded-lg">${escapeHtml(q.answer || '')}</textarea>
              </div>
            `).join('') || '<p class="text-sm text-slate-500">No follow-up questions yet.</p>'}
            <div>
              <label class="block text-xs font-semibold text-slate-700 mb-1" for="clientSubmitNote">Optional Note to Your Agent</label>
              <input id="clientSubmitNote" type="text" placeholder="Any extra detail or document timing to share..." class="corp-input w-full px-3.5 py-2 text-sm rounded-lg" />
            </div>
          </div>
          <button type="submit" ${portalState.busy ? 'disabled' : ''} class="btn-corp-primary px-5 py-2.5 text-sm font-semibold tap-target">
            ${portalState.busy ? 'Submitting to Agent...' : 'Submit Answers & Documents to Agent &rarr;'}
          </button>
        </form>
      </div>

      <!-- Right: Direct Agent Messaging Thread -->
      <div class="lg:col-span-5 corp-panel p-6 flex flex-col justify-between space-y-4">
        <div class="space-y-4">
          <div class="border-b border-slate-200 pb-3">
            <div class="text-xs font-semibold text-[#0d4785]">Direct Specialist Desk Thread</div>
            <h3 class="font-corporate-serif text-lg font-semibold wits-navy-text">${escapeHtml(c.assigned_agent_name)}</h3>
            <div class="text-xs text-slate-500">${escapeHtml(c.assigned_desk)}</div>
          </div>

          <div class="space-y-3 max-h-[420px] overflow-y-auto pr-1">
            ${messages.map(m => {
              const isClient = m.sender_role === 'client';
              return `
                <div class="p-3.5 rounded-xl text-sm ${isClient ? 'bg-[#002855] text-white ml-6' : 'bg-slate-50 border border-slate-200 text-slate-800 mr-4'}">
                  <div class="text-[11px] font-semibold ${isClient ? 'text-sky-200' : 'text-[#0d4785]'}">${escapeHtml(m.sender_name)}</div>
                  <p class="mt-1 whitespace-pre-wrap leading-relaxed">${escapeHtml(m.body)}</p>
                </div>
              `;
            }).join('')}
          </div>
        </div>

        <form onsubmit="handleSendClientMessage(event)" class="pt-3 border-t border-slate-200 flex gap-2">
          <input id="inpClientChatMsg" type="text" required placeholder="Message your assigned agent..." class="corp-input flex-1 px-3.5 py-2.5 text-sm rounded-lg" />
          <button type="submit" class="btn-corp-primary px-4 py-2.5 text-sm font-semibold">Send</button>
        </form>
      </div>
    </div>
  `;
}

async function handleClientFileUpload(inputEl) {
  const file = inputEl.files && inputEl.files[0];
  if (!file) return;
  if (file.size > 5 * 1024 * 1024) {
    showToast('File exceeds 5 MB limit.', 'amber');
    return;
  }
  const reader = new FileReader();
  reader.onload = async () => {
    try {
      const res = await apiRequest('/api/client/files', {
        method: 'POST',
        body: JSON.stringify({
          filename: file.name,
          mimeType: file.type || 'application/pdf',
          contentBase64: reader.result,
        }),
      });
      portalState.profile = res.profile;
      showToast(`Uploaded ${file.name} cleanly!`, 'emerald');
      renderPortalWorkspace();
    } catch (err) {
      showToast(err.message, 'amber');
    }
  };
  reader.readAsDataURL(file);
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

function buildClientPdfsAndEmailsTabHtml(p) {
  const c = p.case;
  const emails = p.emails || [];
  const pdfCards = [
    {
      key: 'compiled-pack',
      title: 'Final Compiled Application Pack & Submission Instructions (PDF)',
      desc: 'Complete step-by-step instructions telling you how to merge and submit your documents on Wits Student Self-Service, indexed annexures, your tailored Appeal Letter, and Q&A record.',
      primary: true,
    },
    {
      key: 'appeal-letter',
      title: 'Tailored WRC Motivational Appeal Letter (PDF)',
      desc: 'Formal agent-reviewed motivational representation ready to include as the lead document in your Wits Self-Service PDF upload.',
      primary: false,
    },
    {
      key: 'case-summary',
      title: 'Executive Case Diagnostic & Profile Summary (PDF)',
      desc: 'Full regulatory audit of your Faculty rules, SIMS code, BoE condonation screening, gaps, and remediation plan.',
      primary: false,
    },
    {
      key: 'receipt',
      title: 'Advisory Plan Statement & Payment Receipt (PDF)',
      desc: 'Official ZAR fee breakdown, Yoco or hardship waiver reference, and included deliverables.',
      primary: false,
    },
  ];

  return `
    <div class="space-y-6">
      <div class="corp-panel p-6 sm:p-7 space-y-5">
        <div>
          <h2 class="font-corporate-serif text-xl font-semibold wits-navy-text">Your Tailored Case PDF Documents</h2>
          <p class="text-sm text-slate-600 mt-0.5">Every PDF below is dynamically generated from your live case data, agent review, and finalized Appeal Letter.</p>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          ${pdfCards.map(doc => `
            <div class="p-5 rounded-xl border ${doc.primary ? 'bg-sky-50/60 border-[#002855]' : 'bg-white border-slate-200'} flex flex-col justify-between gap-4">
              <div class="space-y-1.5">
                <h3 class="font-corporate-serif text-base font-semibold wits-navy-text">${escapeHtml(doc.title)}</h3>
                <p class="text-xs sm:text-sm text-slate-600 leading-relaxed">${escapeHtml(doc.desc)}</p>
              </div>
              <div class="flex flex-wrap gap-2">
                <a href="/api/client/pdf/${doc.key}" class="${doc.primary ? 'btn-corp-primary' : 'btn-corp-secondary'} px-4 py-2 text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5">
                  <span>Download PDF &darr;</span>
                </a>
                <a href="/api/client/pdf/${doc.key}?inline=1" target="_blank" rel="noopener noreferrer" class="btn-corp-neutral px-3.5 py-2 text-xs sm:text-sm font-semibold">
                  Preview &nearr;
                </a>
              </div>
            </div>
          `).join('')}
        </div>

        ${c.compiled_instructions_text ? `
          <div class="pt-4 border-t border-slate-200 space-y-2">
            <h3 class="font-corporate-serif text-base font-semibold wits-navy-text">Submission Instructions — How to Send Your Documents</h3>
            <pre class="whitespace-pre-wrap font-sans text-xs sm:text-sm text-slate-700 leading-relaxed bg-amber-50/50 border border-amber-200 rounded-xl p-4">${escapeHtml(c.compiled_instructions_text)}</pre>
          </div>
        ` : ''}
      </div>

      <!-- Transactional Email History -->
      <div class="corp-panel p-6 sm:p-7 space-y-4">
        <div>
          <h2 class="font-corporate-serif text-xl font-semibold wits-navy-text">Emails Sent to Your Account (${emails.length})</h2>
          <p class="text-sm text-slate-600 mt-0.5">Complete log of your OTP, Welcome Email, Case-Understanding Email, Payment Confirmation, Agent Notices, and Final PDF Delivery emails.</p>
        </div>
        <div class="divide-y divide-slate-200">
          ${emails.map(em => `
            <details class="py-3 group">
              <summary class="cursor-pointer flex flex-wrap items-center justify-between gap-2 text-sm">
                <span class="font-semibold wits-navy-text">${escapeHtml(em.subject)}</span>
                <div class="flex items-center gap-2 text-xs">
                  ${em.attachment_name ? `<span class="px-2 py-0.5 rounded-full bg-sky-100 text-[#0b4f8a] font-semibold">PDF: ${escapeHtml(em.attachment_name)}</span>` : ''}
                  <span class="px-2 py-0.5 rounded-full ${em.delivery_status === 'sent_gmail' ? 'bg-emerald-100 text-emerald-900' : 'bg-amber-100 text-amber-900'} font-semibold">${em.delivery_status === 'sent_gmail' ? 'Sent via Gmail' : 'Logged (Set Gmail in .env)'}</span>
                </div>
              </summary>
              <pre class="mt-3 whitespace-pre-wrap font-sans text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-lg p-3.5 leading-relaxed">${escapeHtml(em.body_text)}</pre>
            </details>
          `).join('') || '<p class="text-sm text-slate-500">No emails dispatched yet.</p>'}
        </div>
      </div>
    </div>
  `;
}
