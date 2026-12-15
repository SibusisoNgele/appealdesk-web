// =========================================================================
// 4. CORPORATE VIEWS, 2D/3D SCROLL TRACKS, FACULTY DESKS & REAL COVER DOCS
// =========================================================================

function buildHeroAcademicBackdropSvg() {
  return `
    <div class="hero-academic-icons" aria-hidden="true">
      <!-- Top-right floating open book -->
      <svg class="absolute top-6 right-8 w-24 h-24 text-sky-200/20 hidden sm:block" viewBox="0 0 80 80" fill="none" stroke="currentColor" stroke-width="1.6">
        <path d="M12 22c10-4 20-2 28 5 8-7 18-9 28-5v38c-10-4-20-2-28 5-8-7-18-9-28-5V22z"/>
        <path d="M40 27v38M20 33h12M20 41h12M20 49h10M48 33h12M48 41h12M48 49h10"/>
      </svg>
      <!-- Mid-left floating stacked books -->
      <svg class="absolute bottom-24 left-6 w-20 h-20 text-sky-100/15 hidden md:block" viewBox="0 0 80 80" fill="none" stroke="currentColor" stroke-width="1.5">
        <rect x="14" y="18" width="46" height="12" rx="2"/>
        <rect x="20" y="34" width="46" height="12" rx="2"/>
        <rect x="12" y="50" width="50" height="12" rx="2"/>
        <path d="M22 18v12M28 34v12M20 50v12"/>
      </svg>
      <!-- Center-top graduation mortarboard -->
      <svg class="absolute top-5 left-[44%] w-20 h-20 text-white/15 hidden lg:block" viewBox="0 0 80 80" fill="none" stroke="currentColor" stroke-width="1.5">
        <path d="M40 16L10 30l30 14 30-14-30-14z"/>
        <path d="M22 36v15c0 5 8 10 18 10s18-5 18-10V36"/>
        <path d="M66 32v18"/>
        <circle cx="66" cy="52" r="2.5" fill="currentColor"/>
      </svg>
      <!-- Bottom-right scales of justice & scroll -->
      <svg class="absolute bottom-6 right-10 w-24 h-24 text-sky-200/15 hidden lg:block" viewBox="0 0 80 80" fill="none" stroke="currentColor" stroke-width="1.5">
        <path d="M40 16v46M24 62h32M18 26h44"/>
        <path d="M20 26l-8 18h16l-8-18zM60 26l-8 18h16l-8-18z"/>
        <circle cx="40" cy="14" r="3"/>
      </svg>
    </div>
  `;
}

function getIllustratedCharacterSvg(key) {
  const chars = {
    transcript: `
      <svg viewBox="0 0 80 80" class="w-full h-full" aria-hidden="true">
        <rect width="80" height="80" fill="#dff0fe"/>
        <circle cx="62" cy="18" r="10" fill="#bae0fd" opacity="0.7"/>
        <path d="M16 80c3-16 11-22 24-22s21 6 24 22" fill="#0d4785"/>
        <path d="M32 58l8 11 8-11" fill="#ffffff"/>
        <rect x="34" y="48" width="12" height="12" rx="5" fill="#7d4b31"/>
        <ellipse cx="40" cy="35" rx="14.5" ry="16.5" fill="#91583a"/>
        <path d="M25 32c0-11 6.5-18 15-18s15 7 15 18c-3-6-8-8-15-8s-12 2-15 8z" fill="#1e1916"/>
        <circle cx="33.5" cy="35.5" r="4.6" fill="none" stroke="#1e293b" stroke-width="1.6"/>
        <circle cx="46.5" cy="35.5" r="4.6" fill="none" stroke="#1e293b" stroke-width="1.6"/>
        <path d="M38.1 35.5h3.8" stroke="#1e293b" stroke-width="1.6"/>
        <g class="svg-eye"><circle cx="33.5" cy="35.5" r="1.5" fill="#1e1916"/><circle cx="46.5" cy="35.5" r="1.5" fill="#1e1916"/></g>
        <path d="M35 43.5c2.8 2.4 7.2 2.4 10 0" fill="none" stroke="#3c1d11" stroke-width="1.8" stroke-linecap="round"/>
        <circle cx="61" cy="61" r="9.5" fill="#10b981" stroke="#ffffff" stroke-width="2"/>
        <path d="M57.2 61.2l2.4 2.5 5-5.2" fill="none" stroke="#ffffff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>`,
    health: `
      <svg viewBox="0 0 80 80" class="w-full h-full" aria-hidden="true">
        <rect width="80" height="80" fill="#dcf6f1"/>
        <circle cx="17" cy="18" r="9" fill="#b4ebe0" opacity="0.7"/>
        <path d="M15 80c3-16 12-23 25-23s22 7 25 23" fill="#ffffff"/>
        <path d="M32 57l8 14 8-14" fill="#0f766e"/>
        <path d="M29 61c0 8 4 12 11 12s11-4 11-12" fill="none" stroke="#1e293b" stroke-width="1.8" stroke-linecap="round"/>
        <circle cx="40" cy="73" r="2.6" fill="#0f766e"/>
        <path d="M22 35c0-13 7.5-21 18-21s18 8 18 21v12c0 4-3 7-7 7H29c-4 0-7-3-7-7V35z" fill="#1f1916"/>
        <rect x="34" y="48" width="12" height="12" rx="5" fill="#a87250"/>
        <ellipse cx="40" cy="36" rx="14" ry="16" fill="#bc8460"/>
        <path d="M26 33c3-7 8-10 14-10s11 3 14 10c-4-4-9-5-14-5s-10 1-14 5z" fill="#1f1916"/>
        <g class="svg-eye"><circle cx="34" cy="36" r="1.5" fill="#1f1916"/><circle cx="46" cy="36" r="1.5" fill="#1f1916"/></g>
        <path d="M35 44c2.8 2.3 7.2 2.3 10 0" fill="none" stroke="#4d2817" stroke-width="1.8" stroke-linecap="round"/>
        <circle cx="62" cy="19" r="8.5" fill="#0f766e" stroke="#ffffff" stroke-width="2"/>
        <path d="M62 15.2v7.6M58.2 19h7.6" stroke="#ffffff" stroke-width="2" stroke-linecap="round"/>
      </svg>`,
    planner: `
      <svg viewBox="0 0 80 80" class="w-full h-full" aria-hidden="true">
        <rect width="80" height="80" fill="#e6edfe"/>
        <circle cx="64" cy="20" r="10" fill="#c7d8fd" opacity="0.75"/>
        <path d="M16 80c3-16 11-22 24-22s21 6 24 22" fill="#2563eb"/>
        <path d="M33 58c3 4 11 4 14 0" fill="none" stroke="#dbeafe" stroke-width="2.6" stroke-linecap="round"/>
        <circle cx="40" cy="23" r="16" fill="#1c1614"/>
        <circle cx="24" cy="31" r="7.5" fill="#1c1614"/>
        <circle cx="56" cy="31" r="7.5" fill="#1c1614"/>
        <rect x="34" y="48" width="12" height="12" rx="5" fill="#6f3f26"/>
        <ellipse cx="40" cy="36" rx="14" ry="15.8" fill="#824c2f"/>
        <g class="svg-eye"><circle cx="34" cy="36" r="1.6" fill="#1c1614"/><circle cx="46" cy="36" r="1.6" fill="#1c1614"/></g>
        <circle cx="30" cy="40.5" r="2.2" fill="#f4978e" opacity="0.32"/>
        <circle cx="50" cy="40.5" r="2.2" fill="#f4978e" opacity="0.32"/>
        <path d="M35 44c2.8 2.4 7.2 2.4 10 0" fill="none" stroke="#3b1b0e" stroke-width="1.8" stroke-linecap="round"/>
        <rect x="51" y="53" width="18" height="20" rx="3" fill="#ffffff" stroke="#1d4ed8" stroke-width="1.8"/>
        <path d="M55 59h10M55 63.5h8M55 68h6" stroke="#3b82f6" stroke-width="1.7" stroke-linecap="round"/>
      </svg>`,
    speaker: `
      <svg viewBox="0 0 80 80" class="w-full h-full" aria-hidden="true">
        <rect width="80" height="80" fill="#feecdc"/>
        <circle cx="17" cy="20" r="10" fill="#fbd5b5" opacity="0.7"/>
        <path d="M16 80c2-15 11-22 24-22s22 7 24 22" fill="#b45309"/>
        <path d="M31 58l9 13 9-13" fill="#ffffff"/>
        <rect x="34" y="48" width="12" height="12" rx="5" fill="#8c5434"/>
        <ellipse cx="40" cy="35" rx="14.5" ry="16.5" fill="#9f623e"/>
        <path d="M25.5 31c0-10.5 6.5-17 14.5-17s14.5 6.5 14.5 17c-3.5-5.5-8.5-7.5-14.5-7.5S29 25.5 25.5 31z" fill="#231a15"/>
        <g class="svg-eye"><circle cx="34" cy="35.5" r="1.6" fill="#1f1713"/><circle cx="46" cy="35.5" r="1.6" fill="#1f1713"/></g>
        <path d="M35 43.5c2.8 2.5 7.2 2.5 10 0" fill="none" stroke="#421f0e" stroke-width="1.8" stroke-linecap="round"/>
        <rect x="54" y="13" width="18" height="13" rx="6" fill="#002855"/>
        <path d="M58 26l-2 4 5-3" fill="#002855"/>
        <circle cx="59.5" cy="19.5" r="1.3" fill="#ffffff"/>
        <circle cx="63.5" cy="19.5" r="1.3" fill="#ffffff"/>
        <circle cx="67.5" cy="19.5" r="1.3" fill="#ffffff"/>
      </svg>`,
    grounds: `
      <svg viewBox="0 0 80 80" class="w-full h-full" aria-hidden="true">
        <rect width="80" height="80" fill="#efe9fe"/>
        <circle cx="63" cy="18" r="9.5" fill="#ddd0fd" opacity="0.75"/>
        <path d="M15 80c3-16 12-23 25-23s22 7 25 23" fill="#5b21b6"/>
        <path d="M33 58l7 10 7-10" fill="#ede9fe"/>
        <path d="M22 34c0-13 8-21 18-21s18 8 18 21v15c0 4-3 7-7 7H29c-4 0-7-3-7-7V34z" fill="#1e1714"/>
        <rect x="34" y="48" width="12" height="12" rx="5" fill="#b47d59"/>
        <ellipse cx="40" cy="36" rx="14" ry="16" fill="#c7906c"/>
        <path d="M26 32c4-7 9-10 15-10s10 3 13 10c-4-4-9-5-14-5s-10 1-14 5z" fill="#1e1714"/>
        <rect x="28.5" y="33" width="9.5" height="6.2" rx="2.5" fill="none" stroke="#4c1d95" stroke-width="1.6"/>
        <rect x="42" y="33" width="9.5" height="6.2" rx="2.5" fill="none" stroke="#4c1d95" stroke-width="1.6"/>
        <path d="M38 36h4" stroke="#4c1d95" stroke-width="1.6"/>
        <g class="svg-eye"><circle cx="33.2" cy="36" r="1.4" fill="#1e1714"/><circle cx="46.8" cy="36" r="1.4" fill="#1e1714"/></g>
        <path d="M35 44c2.8 2.3 7.2 2.3 10 0" fill="none" stroke="#532d1c" stroke-width="1.8" stroke-linecap="round"/>
      </svg>`,
    pack: `
      <svg viewBox="0 0 80 80" class="w-full h-full" aria-hidden="true">
        <rect width="80" height="80" fill="#def7ec"/>
        <circle cx="18" cy="18" r="9.5" fill="#b7edd5" opacity="0.75"/>
        <path d="M16 80c3-16 11-22 24-22s21 6 24 22" fill="#047857"/>
        <path d="M33 58c3.5 4.5 10.5 4.5 14 0" fill="none" stroke="#d1fae5" stroke-width="2.6" stroke-linecap="round"/>
        <circle cx="26" cy="24" r="9" fill="#1b1512"/>
        <circle cx="54" cy="24" r="9" fill="#1b1512"/>
        <rect x="34" y="48" width="12" height="12" rx="5" fill="#6f3f26"/>
        <ellipse cx="40" cy="36" rx="14" ry="16" fill="#814a2d"/>
        <path d="M26 32c2-9 7-14 14-14s12 5 14 14c-4-4-9-6-14-6s-10 2-14 6z" fill="#1b1512"/>
        <g class="svg-eye"><circle cx="34" cy="36" r="1.6" fill="#1b1512"/><circle cx="46" cy="36" r="1.6" fill="#1b1512"/></g>
        <path d="M35 44c2.8 2.5 7.2 2.5 10 0" fill="none" stroke="#38180b" stroke-width="1.8" stroke-linecap="round"/>
        <circle cx="62" cy="60" r="9.5" fill="#059669" stroke="#ffffff" stroke-width="2"/>
        <path d="M58 60.2l2.5 2.5 5-5.2" fill="none" stroke="#ffffff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>`,
    journey: `
      <svg viewBox="0 0 80 80" class="w-full h-full" aria-hidden="true">
        <rect width="80" height="80" fill="#e0f2fe"/>
        <circle cx="64" cy="18" r="10" fill="#bae6fd" opacity="0.8"/>
        <path d="M16 80c3-16 11-22 24-22s21 6 24 22" fill="#0369a1"/>
        <path d="M33 58l7 10 7-10" fill="#e0f2fe"/>
        <rect x="34" y="48" width="12" height="12" rx="5" fill="#9a6443"/>
        <ellipse cx="40" cy="35" rx="14.5" ry="16.5" fill="#ad734e"/>
        <path d="M25 32c0-11 6.5-18 15-18s15 7 15 18c-4-6-9-8-15-8s-11 2-15 8z" fill="#231b17"/>
        <g class="svg-eye"><circle cx="34" cy="35.5" r="1.6" fill="#1e1714"/><circle cx="46" cy="35.5" r="1.6" fill="#1e1714"/></g>
        <path d="M35 43.5c2.8 2.4 7.2 2.4 10 0" fill="none" stroke="#472716" stroke-width="1.8" stroke-linecap="round"/>
        <circle cx="62" cy="60" r="9.5" fill="#0284c7" stroke="#ffffff" stroke-width="2"/>
        <path d="M58 60h8M63 56.5L66.5 60 63 63.5" fill="none" stroke="#ffffff" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>`,
    calendar: `
      <svg viewBox="0 0 80 80" class="w-full h-full" aria-hidden="true">
        <rect width="80" height="80" fill="#fef3c7"/>
        <circle cx="17" cy="18" r="9.5" fill="#fde68a" opacity="0.75"/>
        <path d="M16 80c3-16 11-22 24-22s21 6 24 22" fill="#002855"/>
        <path d="M32 58l8 12 8-12" fill="#ffffff"/>
        <path d="M23 35c0-13 7.5-21 17-21s17 8 17 21v12c0 4-3 7-7 7H30c-4 0-7-3-7-7V35z" fill="#291d16"/>
        <rect x="34" y="48" width="12" height="12" rx="5" fill="#7d4a2f"/>
        <ellipse cx="40" cy="36" rx="14" ry="16" fill="#915738"/>
        <path d="M26 32c3-7 8-10 14-10s11 3 14 10c-4-4-9-5-14-5s-10 1-14 5z" fill="#291d16"/>
        <g class="svg-eye"><circle cx="34" cy="36" r="1.5" fill="#1e1714"/><circle cx="46" cy="36" r="1.5" fill="#1e1714"/></g>
        <path d="M35 44c2.8 2.3 7.2 2.3 10 0" fill="none" stroke="#3d1d10" stroke-width="1.8" stroke-linecap="round"/>
        <rect x="52" y="52" width="19" height="19" rx="4" fill="#ffffff" stroke="#b45309" stroke-width="1.8"/>
        <path d="M52 58h19" stroke="#b45309" stroke-width="1.8"/>
        <circle cx="58" cy="64" r="1.5" fill="#b45309"/>
        <circle cx="65" cy="64" r="1.5" fill="#002855"/>
      </svg>`,
    decoder: `
      <svg viewBox="0 0 80 80" class="w-full h-full" aria-hidden="true">
        <rect width="80" height="80" fill="#e0f4f5"/>
        <circle cx="64" cy="18" r="9.5" fill="#b8e7ea" opacity="0.75"/>
        <path d="M16 80c3-16 11-22 24-22s21 6 24 22" fill="#0f5c6e"/>
        <path d="M33 58l7 10 7-10" fill="#ffffff"/>
        <rect x="34" y="48" width="12" height="12" rx="5" fill="#a8704c"/>
        <ellipse cx="40" cy="35" rx="15" ry="17" fill="#ba805a"/>
        <path d="M25 32c0-11 7-18 15-18s15 7 15 18c-3-7-8-9-15-9s-12 2-15 9z" fill="#291f1a"/>
        <path d="M28 42c2 7 7 10 12 10s10-3 12-10c-3 4-7 5-12 5s-9-1-12-5z" fill="#291f1a" opacity="0.78"/>
        <g class="svg-eye"><circle cx="34" cy="35.5" r="1.6" fill="#1e1b18"/><circle cx="46" cy="35.5" r="1.6" fill="#1e1b18"/></g>
        <path d="M35.5 43.5c2.6 2.1 6.4 2.1 9 0" fill="none" stroke="#47281a" stroke-width="1.7" stroke-linecap="round"/>
      </svg>`,
    deskGuide: `
      <svg viewBox="0 0 80 80" class="w-full h-full" aria-hidden="true">
        <rect width="80" height="80" fill="#e5effd"/>
        <circle cx="17" cy="19" r="9" fill="#c7dffc" opacity="0.8"/>
        <path d="M15 80c3-16 12-23 25-23s22 7 25 23" fill="#002855"/>
        <path d="M32 58l8 12 8-12" fill="#ffffff"/>
        <circle cx="40" cy="24" r="16" fill="#1c1614"/>
        <rect x="34" y="48" width="12" height="12" rx="5" fill="#7c472e"/>
        <ellipse cx="40" cy="36" rx="14" ry="16" fill="#8f5539"/>
        <path d="M26 32c3-7 8-10 14-10s11 3 14 10c-4-4-9-5-14-5s-10 1-14 5z" fill="#1c1614"/>
        <g class="svg-eye"><circle cx="34" cy="36" r="1.6" fill="#1c1614"/><circle cx="46" cy="36" r="1.6" fill="#1c1614"/></g>
        <path d="M35 44c2.8 2.5 7.2 2.5 10 0" fill="none" stroke="#3c1d12" stroke-width="1.8" stroke-linecap="round"/>
        <circle cx="25.5" cy="41" r="1.8" fill="#fef3c7"/>
        <circle cx="54.5" cy="41" r="1.8" fill="#fef3c7"/>
      </svg>`
  };
  return chars[key] || chars.deskGuide;
}

function getFacultyDeskTheme(facKey) {
  const themes = {
    Science: {
      bg: '#0b4f8a',
      bgDark: '#073763',
      soft: '#eaf3fc',
      text: '#0b4f8a',
      borderBottom: '#083a68',
      delayClass: 'char-delay-1',
      leadRole: 'BSc & Science Progression Advisor',
      faceSvg: `
        <svg viewBox="0 0 80 80" class="w-full h-full" aria-hidden="true">
          <rect width="80" height="80" fill="#dcebfb"/>
          <path d="M16 80c2-15 11-22 24-22s22 7 24 22" fill="#0b4f8a"/>
          <path d="M32 58l8 12 8-12" fill="#ffffff"/>
          <rect x="34" y="48" width="12" height="12" rx="5" fill="#7c4b32"/>
          <ellipse cx="40" cy="35" rx="15" ry="17" fill="#8d5538"/>
          <path d="M25 32c0-11 6-18 15-18s15 7 15 18c-3-6-8-8-15-8s-12 2-15 8z" fill="#1e1b18"/>
          <rect x="28" y="32" width="10" height="7" rx="2.5" fill="none" stroke="#1e293b" stroke-width="1.8"/>
          <rect x="42" y="32" width="10" height="7" rx="2.5" fill="none" stroke="#1e293b" stroke-width="1.8"/>
          <path d="M38 35h4" stroke="#1e293b" stroke-width="1.8"/>
          <g class="svg-eye"><circle cx="33" cy="35.5" r="1.5" fill="#1e1b18"/><circle cx="47" cy="35.5" r="1.5" fill="#1e1b18"/></g>
          <path d="M35 44c2.8 2.2 7.2 2.2 10 0" fill="none" stroke="#3b1f14" stroke-width="1.8" stroke-linecap="round"/>
        </svg>`
    },
    CLM: {
      bg: '#146c43',
      bgDark: '#0d4c2f',
      soft: '#e8f6ef',
      text: '#146c43',
      borderBottom: '#0e5233',
      delayClass: 'char-delay-2',
      leadRole: 'Commerce, Law & Management Advisor',
      faceSvg: `
        <svg viewBox="0 0 80 80" class="w-full h-full" aria-hidden="true">
          <rect width="80" height="80" fill="#dff3e8"/>
          <path d="M15 80c3-16 12-23 25-23s22 7 25 23" fill="#146c43"/>
          <path d="M33 58l7 10 7-10" fill="#ffffff"/>
          <path d="M21 34c0-13 8-22 19-22s19 9 19 22v16c0 4-3 7-7 7H28c-4 0-7-3-7-7V34z" fill="#1b1512"/>
          <rect x="34" y="48" width="12" height="12" rx="5" fill="#6f3f26"/>
          <ellipse cx="40" cy="36" rx="14" ry="16" fill="#7d492d"/>
          <path d="M26 32c3-7 8-10 14-10s11 3 14 10c-4-4-9-5-14-5s-10 1-14 5z" fill="#1b1512"/>
          <g class="svg-eye"><circle cx="34" cy="36" r="1.6" fill="#1b1512"/><circle cx="46" cy="36" r="1.6" fill="#1b1512"/></g>
          <path d="M35 44c2.8 2.4 7.2 2.4 10 0" fill="none" stroke="#3d1d10" stroke-width="1.8" stroke-linecap="round"/>
          <circle cx="25.5" cy="41" r="2" fill="#f8fafc"/>
          <circle cx="54.5" cy="41" r="2" fill="#f8fafc"/>
        </svg>`
    },
    EBE: {
      bg: '#9a3412',
      bgDark: '#72240b',
      soft: '#fdf0ea',
      text: '#9a3412',
      borderBottom: '#78260c',
      delayClass: 'char-delay-3',
      leadRole: 'Engineering & Built Environment Advisor',
      faceSvg: `
        <svg viewBox="0 0 80 80" class="w-full h-full" aria-hidden="true">
          <rect width="80" height="80" fill="#fbe8df"/>
          <path d="M16 80c2-15 11-22 24-22s22 7 24 22" fill="#334155"/>
          <path d="M31 58l9 13 9-13" fill="#ffffff"/>
          <path d="M38 61l2 12 2-12" fill="#9a3412"/>
          <rect x="34" y="48" width="12" height="12" rx="5" fill="#a8704c"/>
          <ellipse cx="40" cy="35" rx="15" ry="17" fill="#ba805a"/>
          <path d="M25 32c0-11 7-18 15-18s15 7 15 18c-3-7-8-9-15-9s-12 2-15 9z" fill="#291f1a"/>
          <path d="M28 42c2 7 7 10 12 10s10-3 12-10c-3 4-7 5-12 5s-9-1-12-5z" fill="#291f1a" opacity="0.82"/>
          <g class="svg-eye"><circle cx="34" cy="35.5" r="1.6" fill="#1e1b18"/><circle cx="46" cy="35.5" r="1.6" fill="#1e1b18"/></g>
          <path d="M35.5 43.5c2.6 2 6.4 2 9 0" fill="none" stroke="#47281a" stroke-width="1.7" stroke-linecap="round"/>
        </svg>`
    },
    Humanities: {
      bg: '#6d2859',
      bgDark: '#4f1b40',
      soft: '#f8edf5',
      text: '#6d2859',
      borderBottom: '#511b42',
      delayClass: 'char-delay-4',
      leadRole: 'Humanities & Education Specialist',
      faceSvg: `
        <svg viewBox="0 0 80 80" class="w-full h-full" aria-hidden="true">
          <rect width="80" height="80" fill="#f3e1ee"/>
          <circle cx="40" cy="24" r="17" fill="#1f1815"/>
          <circle cx="24" cy="32" r="8" fill="#1f1815"/>
          <circle cx="56" cy="32" r="8" fill="#1f1815"/>
          <path d="M16 80c3-16 12-23 24-23s21 7 24 23" fill="#6d2859"/>
          <path d="M34 58c3 4 9 4 12 0" fill="none" stroke="#fce7f3" stroke-width="2.5"/>
          <rect x="34" y="48" width="12" height="12" rx="5" fill="#7c472e"/>
          <ellipse cx="40" cy="36" rx="14" ry="16" fill="#8f5539"/>
          <rect x="28.5" y="33" width="9.5" height="6.5" rx="2" fill="none" stroke="#4f1b40" stroke-width="1.7"/>
          <rect x="42" y="33" width="9.5" height="6.5" rx="2" fill="none" stroke="#4f1b40" stroke-width="1.7"/>
          <path d="M38 36h4" stroke="#4f1b40" stroke-width="1.7"/>
          <g class="svg-eye"><circle cx="33.5" cy="36.2" r="1.4" fill="#1e1b18"/><circle cx="46.5" cy="36.2" r="1.4" fill="#1e1b18"/></g>
          <path d="M35 44.5c2.8 2.2 7.2 2.2 10 0" fill="none" stroke="#3c1d12" stroke-width="1.8" stroke-linecap="round"/>
        </svg>`
    },
    HealthSciences: {
      bg: '#0f6b75',
      bgDark: '#0a4e56',
      soft: '#e8f6f8',
      text: '#0f6b75',
      borderBottom: '#0a5058',
      delayClass: 'char-delay-5',
      leadRole: 'Health Sciences & Clinical Advisor',
      faceSvg: `
        <svg viewBox="0 0 80 80" class="w-full h-full" aria-hidden="true">
          <rect width="80" height="80" fill="#dbf1f4"/>
          <path d="M15 80c3-16 12-23 25-23s22 7 25 23" fill="#ffffff"/>
          <path d="M32 57l8 15 8-15" fill="#0f6b75"/>
          <path d="M24 34c0-13 7-21 16-21s16 8 16 21v10H24V34z" fill="#231c18"/>
          <rect x="34" y="48" width="12" height="12" rx="5" fill="#b78260"/>
          <ellipse cx="40" cy="36" rx="14" ry="16" fill="#c99370"/>
          <path d="M26 33c3-8 9-11 16-11 6 0 11 3 12 11-5-4-10-6-15-5-5 1-9 2-13 5z" fill="#231c18"/>
          <g class="svg-eye"><circle cx="34" cy="36" r="1.5" fill="#1e1b18"/><circle cx="46" cy="36" r="1.5" fill="#1e1b18"/></g>
          <path d="M35 44c2.8 2.3 7.2 2.3 10 0" fill="none" stroke="#5c3523" stroke-width="1.8" stroke-linecap="round"/>
        </svg>`
    }
  };
  return themes[facKey] || themes.Science;
}

function renderHomeView() {
  const governanceSteps = [
    {
      num: '01',
      title: 'Pre-WRC BoE Entitlement Check',
      tag: 'Transcript Condonation Audit',
      desc: 'Screens every 2026 transcript for missed 47–49% non-exit condonations (PMP) and graduating finalist Special Supplementary (WS3) eligibility before filing an unnecessary WRC appeal.',
      charKey: 'transcript',
      delay: 'char-delay-1'
    },
    {
      num: '02',
      title: 'Prescribed Wits Health Form Audit',
      tag: 'WRC Sections 3.5 & 5.4 Compliance',
      desc: 'Ordinary GP sick notes are automatically rejected. Our specialists verify all 9 compulsory practitioner fields, active HPCSA/SAPC/SANC registration numbers, and official practice stamps while safeguarding POPIA diagnosis privacy.',
      charKey: 'health',
      delay: 'char-delay-2'
    },
    {
      num: '03',
      title: 'Granular SIMS Unit-Code Analysis',
      tag: 'Rule G6.5, G7.10 & N+2 Funding Proof',
      desc: 'Directly addresses FNQL (DP refusal), FDEF (refused deferred exam), FSUB (sub-minimum fail), and mandatory 2027 Proof of Funding for MRNL (N+2) applicants so no panel question goes unanswered.',
      charKey: 'planner',
      delay: 'char-delay-3'
    },
    {
      num: '04',
      title: 'Section 4.4.2 WRC-2 Oral Hearing Preparation',
      tag: '6-Member Dean-Chaired Panel Simulation',
      desc: 'Prepares M1E and MRNL applicants for in-person oral presentations with timed 3-minute scripts, rebuttal drills, and strict guidance on eligible fellow-student peer accompaniment.',
      charKey: 'speaker',
      delay: 'char-delay-4'
    }
  ];

  const progressionEntries = Object.entries(PROGRESSION_CODES).map(([code, meta]) => {
    let nodeStyle = 'background:#002855;color:#ffffff;border-color:#001a3a;';
    let pillStyle = 'bg-blue-50 text-[#002855] border-blue-200';
    if (meta.waived) {
      nodeStyle = 'background:#146c43;color:#ffffff;border-color:#0d4c2f;';
      pillStyle = 'bg-emerald-50 text-emerald-900 border-emerald-200';
    } else if (code === 'MRNL' || code === 'M1E') {
      nodeStyle = 'background:#0d4785;color:#ffffff;border-color:#082f5c;';
      pillStyle = 'bg-sky-50 text-[#002855] border-sky-200';
    } else if (!meta.appealable) {
      nodeStyle = 'background:#991b1b;color:#ffffff;border-color:#6b1111;';
      pillStyle = 'bg-rose-50 text-rose-900 border-rose-200';
    }
    return { code, meta, nodeStyle, pillStyle };
  });

  const heroMount = document.getElementById('homeHeroFullBleed');
  if (heroMount) {
    heroMount.innerHTML = `
      <!-- 1. FULL-BLEED CINEMATIC PHOTO HERO MATCHING EDITORIAL REFERENCE -->
      <section class="hero-immersive" aria-label="Academic Exclusion Advisory Hero">
        <img
          src="${REAL_WITS_PHOTOS.greatHallMain}"
          onerror="this.onerror=null;this.src='${REAL_WITS_PHOTOS.greatHallFallback}';"
          alt="South African university students discussing lecture notes on sandstone campus steps"
          class="hero-bg-photo"
        />
        <div class="hero-bg-scrim"></div>

        <div class="relative z-10 max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12 pt-12 sm:pt-16 pb-12 sm:pb-16">
          <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
            <!-- Left Hero Copy & CTAs -->
            <div class="lg:col-span-7 space-y-5">
              <div class="hero-eyebrow-pill inline-flex items-center gap-2 px-3.5 py-1.5 text-xs font-medium text-slate-100">
                <i data-lucide="book-open" class="w-3.5 h-3.5 text-sky-200"></i>
                <span>2026 / 2027 Wits Readmissions &amp; Exclusion Advisory</span>
              </div>

              <h1 class="font-corporate-serif text-3xl sm:text-[44px] lg:text-[48px] font-semibold text-white leading-[1.12] tracking-[-0.015em] drop-shadow-sm">
                Structured Academic Exclusion Appeals Matched to Faculty Specialists.
              </h1>

              <p class="text-[15.5px] sm:text-[16.5px] text-slate-100/95 leading-relaxed max-w-xl">
                An independent student advisory help-desk grounded in Senate General Rules (Rule G), the 2026 Faculty Rules &amp; Syllabuses handbooks, Board of Examiners condonation policies, and the 2026–2027 WRC-1 &amp; WRC-2 procedures.
              </p>

              <div class="flex flex-wrap items-center gap-3 pt-2">
                <button type="button" onclick="switchMode('student')" class="px-5 py-3 text-sm font-semibold rounded-[6px] bg-white text-[#0f223d] hover:bg-slate-100 shadow-lg transition tap-target inline-flex items-center gap-2">
                  <span>Start Appeal &amp; Consult Specialist</span>
                  <i data-lucide="arrow-right" class="w-4 h-4"></i>
                </button>
                <button type="button" onclick="switchMode('track')" class="hero-btn-track px-5 py-3 text-sm font-semibold text-white transition tap-target">
                  Track Application &amp; Billing
                </button>
                <div class="w-full sm:w-auto">
                  <button type="button" onclick="switchMode('deadlines')" class="hero-btn-ghost px-5 py-3 text-sm font-semibold text-white transition tap-target">
                    2026/27 Deadlines
                  </button>
                </div>
              </div>
            </div>

            <!-- Right Smoky Frosted-Glass Consultation Insight Card -->
            <div class="lg:col-span-5">
              <div class="hero-glass-callout p-6 sm:p-7 text-white space-y-5">
                <div class="flex items-start gap-3.5">
                  <div class="w-11 h-11 rounded-[10px] bg-[#2a5482]/85 border border-sky-200/35 flex items-center justify-center shrink-0 shadow-sm">
                    <i data-lucide="message-square-warning" class="w-5 h-5 text-sky-100"></i>
                  </div>
                  <div>
                    <div class="text-[11px] font-semibold uppercase tracking-[0.08em] text-sky-200/90">Why Most Appeals Fail</div>
                    <h2 class="font-corporate-serif text-xl sm:text-[22px] font-semibold text-white leading-snug mt-1">
                      Most students get excluded because they do not consult before appealing.
                    </h2>
                  </div>
                </div>

                <p class="text-[14.5px] text-slate-100/90 leading-relaxed">
                  Capable students routinely lose readmission not from a lack of academic ability, but because they submit unguided applications—attaching rejected GP sick notes instead of the Prescribed University Health Form, omitting N+2 funding proof, or missing BoE condonation remedies.
                </p>

                <div class="grid grid-cols-2 gap-3 pt-1 text-xs">
                  <div class="hero-glass-subcard p-3">
                    <div class="font-semibold text-white text-[13px]">Pre-Submission Audit</div>
                    <div class="text-slate-200/85 mt-1 leading-snug">9-point Health Form &amp; BoE check</div>
                  </div>
                  <div class="hero-glass-subcard p-3">
                    <div class="font-semibold text-white text-[13px]">8–12 Hour Turnaround</div>
                    <div class="text-slate-200/85 mt-1 leading-snug">Matched to your exact Faculty</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- FULL-BLEED MIDNIGHT-NAVY KEY CYCLE FIGURES BAR -->
        <div class="hero-blue-stats-strip relative z-10">
          <div class="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12 grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-white/15">
            <div class="hero-blue-stat-cell px-5 sm:px-6 py-4 sm:py-5">
              <div class="text-xs font-medium text-slate-300">Normal Results Release</div>
              <div class="text-lg sm:text-xl font-semibold text-white tabular-nums mt-1">17–21 Dec 2026</div>
              <div class="text-xs text-slate-300/80 mt-0.5">Via Student Self-Service</div>
            </div>
            <div class="hero-blue-stat-cell px-5 sm:px-6 py-4 sm:py-5">
              <div class="text-xs font-medium text-slate-300">WRC-1 Submission Cutoff</div>
              <div class="text-lg sm:text-xl font-semibold text-[#f3c373] tabular-nums mt-1">02–06 Jan 2027</div>
              <div class="text-xs text-slate-300/80 mt-0.5">Strict 24:00 Faculty deadline</div>
            </div>
            <div class="hero-blue-stat-cell px-5 sm:px-6 py-4 sm:py-5">
              <div class="text-xs font-medium text-slate-300">Faculty Advisory Desks</div>
              <div class="text-lg sm:text-xl font-semibold text-white tabular-nums mt-1">5 Faculties</div>
              <div class="text-xs text-slate-300/80 mt-0.5">Science, CLM, EBE, Hum &amp; Health</div>
            </div>
            <div class="hero-blue-stat-cell px-5 sm:px-6 py-4 sm:py-5">
              <div class="text-xs font-medium text-slate-300">Advisory Fee Schedule</div>
              <div class="text-lg sm:text-xl font-semibold text-white tabular-nums mt-1">R 250 – R 650</div>
              <div class="text-xs text-slate-300/80 mt-0.5">Fixed ZAR tiers + hardship waivers</div>
            </div>
          </div>
        </div>
      </section>
    `;
  }

  document.getElementById('homeView').innerHTML = `
    <!-- 2. GOVERNANCE & EVIDENTIARY STANDARDS — BLURRED PHOTO BACKDROP, SLIGHTLY BENT SCROLL LINE & OPEN TEXT -->
    <section class="gov-blurred-section px-6 sm:px-10 lg:px-14 py-9 sm:py-12" aria-label="Governance and Evidentiary Standards">
      <img
        src="${REAL_WITS_PHOTOS.jacarandas}"
        onerror="this.onerror=null;this.src='${REAL_WITS_PHOTOS.eastCampus}';"
        alt=""
        aria-hidden="true"
        class="gov-bg-photo"
      />
      <div class="gov-bg-veil" aria-hidden="true"></div>

      <div class="relative z-10 space-y-9 max-w-4xl">
        <div class="space-y-2.5">
          <h2 class="font-corporate-serif text-2xl sm:text-[30px] font-semibold wits-navy-text leading-snug">
            Governance &amp; Evidentiary Standards: How Consultation Fixes Common Appeal Failures
          </h2>
          <p class="text-[15px] sm:text-base text-slate-700 leading-relaxed max-w-3xl">
            Under Section 5.3 of the Wits Readmissions Committee Procedures, neither WRC-1 nor WRC-2 is obliged to consider any extenuating circumstance lacking independent documentary substantiation. Follow our four-step institutional audit before you upload:
          </p>
        </div>

        <!-- Slightly Bent Scroll-Following SVG Path with Borderless Open Text & Animated 2D Human Icons -->
        <div class="bent-rail-container space-y-9 sm:space-y-11 pt-2 pb-2" data-bent-rail>
          <svg class="bent-rail-svg" data-bent-svg aria-hidden="true">
            <defs>
              <linearGradient id="govBentGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stop-color="#002855" />
                <stop offset="55%" stop-color="#1d64b8" />
                <stop offset="100%" stop-color="#38bdf8" />
              </linearGradient>
            </defs>
            <path class="bent-rail-track" data-bent-track d="" />
            <path class="bent-rail-progress" data-bent-progress stroke="url(#govBentGrad)" d="" />
            <circle class="bent-rail-orb-halo" data-bent-orb-halo cx="42" cy="36" r="12" />
            <circle class="bent-rail-orb" data-bent-orb cx="42" cy="36" r="6" />
          </svg>

          ${governanceSteps.map((step, idx) => `
            <div class="bent-step-row bent-wave-${idx % 4} ${idx === 0 ? 'is-active' : ''}" data-bent-step>
              <div class="bent-step-anchor tabular-nums" data-bent-anchor>${step.num}</div>

              <div class="flex flex-col sm:flex-row items-start gap-4 sm:gap-5 flex-1 min-w-0">
                <div class="character-medallion ${step.delay} shrink-0" aria-hidden="true">
                  ${getIllustratedCharacterSvg(step.charKey)}
                </div>
                <div class="bent-open-copy space-y-1.5 flex-1 min-w-0 pt-0.5">
                  <div class="text-xs sm:text-[13px] font-semibold text-[#0d4785] tracking-wide">${escapeHtml(step.tag)}</div>
                  <h3 class="font-corporate-serif text-lg sm:text-[21px] font-semibold wits-navy-text leading-snug">${escapeHtml(step.title)}</h3>
                  <p class="text-[14.5px] sm:text-[15.5px] text-slate-700 leading-relaxed max-w-2xl">${escapeHtml(step.desc)}</p>
                </div>
              </div>
            </div>
          `).join('')}
        </div>
      </div>
    </section>

    <!-- 3. INTEGRATED APPEAL HANDBOOK (OPEN GRADIENT-WHITE EDITORIAL FLOW) -->
    ${buildHomeVisualGuidesSectionHtml()}

    <!-- 4. SIMS PROGRESSION OUTCOME CODES — GENTLY BENT SCROLL PATH ON GRADIENT-WHITE CANVAS -->
    <section class="editorial-gradient-surface px-6 sm:px-10 lg:px-12 py-8 sm:py-10 space-y-7" aria-label="SIMS Progression Outcome Code Reference">
      <div class="relative z-10 flex flex-wrap items-center justify-between gap-4 border-b border-slate-200/80 pb-5">
        <div class="flex items-center gap-4 max-w-3xl">
          <div class="character-medallion char-delay-2 hidden sm:inline-flex" aria-hidden="true">
            ${getIllustratedCharacterSvg('decoder')}
          </div>
          <div>
            <h2 class="font-corporate-serif text-xl sm:text-2xl font-semibold wits-navy-text">SIMS Progression Outcome Codes</h2>
            <p class="text-sm sm:text-[15px] text-slate-600 mt-1">Scroll down to locate the exact progression status reflected on your Wits Student Self-Service record and see your statutory committee routing and next step.</p>
          </div>
        </div>
        <button type="button" onclick="switchMode('process')" class="btn-corp-secondary px-4 py-2 text-xs sm:text-sm font-semibold tap-target whitespace-nowrap">
          Full 5-Stage Procedural Guide &rarr;
        </button>
      </div>

      <div class="relative z-10 bent-rail-container space-y-6 pt-1 pb-2" data-bent-rail>
        <svg class="bent-rail-svg" data-bent-svg aria-hidden="true">
          <defs>
            <linearGradient id="simsBentGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#002855" />
              <stop offset="50%" stop-color="#0d6eaa" />
              <stop offset="100%" stop-color="#10b981" />
            </linearGradient>
          </defs>
          <path class="bent-rail-track" data-bent-track d="" />
          <path class="bent-rail-progress" data-bent-progress stroke="url(#simsBentGrad)" d="" />
          <circle class="bent-rail-orb-halo" data-bent-orb-halo cx="40" cy="26" r="11" />
          <circle class="bent-rail-orb" data-bent-orb cx="40" cy="26" r="5.5" />
        </svg>

        ${progressionEntries.map((entry, idx) => `
          <div class="bent-step-row bent-wave-${idx % 4} ${idx === 0 ? 'is-active' : ''} pb-5 border-b border-slate-200/65 last:border-b-0 last:pb-0" data-bent-step>
            <div class="bent-prog-anchor" data-bent-anchor style="${entry.nodeStyle}">${escapeHtml(entry.code)}</div>
            <div class="bent-open-copy flex-1 min-w-0 space-y-2">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <h3 class="font-corporate-serif text-base sm:text-[17.5px] font-semibold wits-navy-text leading-snug">
                  <span class="font-corporate-mono text-sm font-bold mr-1">${escapeHtml(entry.code)}</span> &mdash; ${escapeHtml(entry.meta.title)}
                </h3>
                <span class="text-xs font-semibold px-2.5 py-0.5 border rounded-full ${entry.pillStyle}">
                  ${escapeHtml(entry.meta.committee)}
                </span>
              </div>
              <p class="text-sm sm:text-[14.5px] text-slate-600 leading-relaxed max-w-3xl">${escapeHtml(entry.meta.action)}</p>
              <div class="pt-0.5 flex flex-wrap items-center gap-2">
                <button type="button" onclick="startIntakeWithCode('${entry.code}')" class="${entry.meta.appealable ? 'btn-corp-primary' : 'btn-corp-secondary'} px-3.5 py-1.5 text-xs sm:text-sm font-semibold tap-target">
                  ${entry.meta.appealable ? `Start Guided Appeal for ${escapeHtml(entry.code)} &rarr;` : `Review Advisory Options for ${escapeHtml(entry.code)} &rarr;`}
                </button>
              </div>
            </div>
          </div>
        `).join('')}
      </div>
    </section>

    <!-- 5. OFFICIAL 2026/2027 WRC KEY DATES MATRIX PREVIEW -->
    <section class="space-y-3">
      <div class="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
        <div class="flex items-center gap-3.5">
          <div class="character-medallion character-medallion-sm char-delay-4 hidden sm:inline-flex" aria-hidden="true">
            ${getIllustratedCharacterSvg('calendar')}
          </div>
          <div>
            <h2 class="font-corporate-serif text-xl sm:text-2xl font-semibold wits-navy-text">Faculty Exam Publication &amp; WRC-1 / WRC-2 Schedules</h2>
            <p class="text-sm text-slate-600 mt-0.5">Official 2026/2027 key dates across all five Faculties.</p>
          </div>
        </div>
        <div class="flex flex-wrap items-center gap-2">
          <button type="button" onclick="setHomeScheduleTab('normal')" class="px-3.5 py-1.5 text-xs sm:text-sm font-semibold rounded-full transition ${state.homeScheduleTab === 'normal' ? 'bg-[#002855] text-white shadow-sm' : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'}">
            Normal Examinations
          </button>
          <button type="button" onclick="setHomeScheduleTab('deferred')" class="px-3.5 py-1.5 text-xs sm:text-sm font-semibold rounded-full transition ${state.homeScheduleTab === 'deferred' ? 'bg-[#002855] text-white shadow-sm' : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'}">
            Supplementary / Deferred
          </button>
          <button type="button" onclick="openDocumentsCategory('all')" class="btn-corp-secondary px-3.5 py-1.5 text-xs sm:text-sm font-semibold">
            All Documents (16) &rarr;
          </button>
        </div>
      </div>
      ${buildSingleWrcMatrixHtml(state.homeScheduleTab || 'normal', state.highlightedMatrixFaculty)}
    </section>

    <!-- 6. FIVE WITS FACULTY SPECIALIST DESKS — ALIVE 2D COLOURFUL CARDS WITH ANIMATED ADVISOR FACES -->
    <section class="space-y-5" aria-label="Faculty-Specific Advisory Desks">
      <div class="border-b border-slate-200 pb-3 flex items-center gap-3.5">
        <div class="character-medallion character-medallion-sm char-delay-1 hidden sm:inline-flex" aria-hidden="true">
          ${getIllustratedCharacterSvg('deskGuide')}
        </div>
        <div>
          <h2 class="font-corporate-serif text-xl sm:text-2xl font-semibold wits-navy-text">Faculty-Specific Advisory Desks</h2>
          <p class="text-sm text-slate-600 mt-0.5">Every submitted appeal is matched to a real specialist desk versed in the standing rules, credit thresholds, and progression remedies of that specific Wits Faculty.</p>
        </div>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        ${Object.entries(FACULTIES).map(([facKey, fac]) => {
          const theme = getFacultyDeskTheme(facKey);
          return `
            <article class="faculty-desk-card flex flex-col justify-between" style="border-bottom-color: ${theme.borderBottom};">
              <div>
                <div class="faculty-desk-banner" style="background: linear-gradient(135deg, ${theme.bg} 0%, ${theme.bgDark} 100%);">
                  <div class="relative z-10 flex items-center gap-3.5">
                    <div class="advisor-face-ring ${theme.delayClass}">${theme.faceSvg}</div>
                    <div class="min-w-0 text-white">
                      <div class="flex items-center gap-2 text-[11px] font-semibold text-white/90">
                        <span class="px-2 py-0.5 rounded-full bg-white/15 border border-white/25">${escapeHtml(fac.shortCode)} DESK</span>
                        <span>${escapeHtml(fac.slaTurnaround)}</span>
                      </div>
                      <h3 class="font-corporate-serif text-base sm:text-lg font-semibold leading-snug mt-1 text-white">${escapeHtml(fac.expertName)}</h3>
                      <div class="text-xs text-white/80 mt-0.5">${escapeHtml(theme.leadRole)}</div>
                    </div>
                  </div>
                </div>

                <div class="p-5 space-y-3">
                  <div class="flex items-start gap-2 text-xs font-medium px-3 py-2 rounded-lg" style="background-color: ${theme.soft}; color: ${theme.text};">
                    <i data-lucide="map-pin" class="w-3.5 h-3.5 shrink-0 mt-0.5"></i>
                    <span>${escapeHtml(fac.campusLocation)}</span>
                  </div>
                  <p class="text-sm text-slate-600 leading-relaxed">${escapeHtml(fac.expertFocus)}</p>
                </div>
              </div>

              <div class="px-5 py-3.5 bg-slate-50/80 border-t border-slate-200 flex items-center justify-between gap-2">
                <a href="${escapeHtml(fac.handbookUrl)}" target="_blank" rel="noopener noreferrer" class="text-xs sm:text-sm font-semibold hover:underline" style="color: ${theme.text};">
                  2026 Rules PDF &nearr;
                </a>
                <button type="button" onclick="startIntakeForFaculty('${facKey}')" class="px-4 py-2 text-xs sm:text-sm font-semibold text-white rounded-lg transition hover:opacity-95 hover:-translate-y-0.5 tap-target" style="background-color: ${theme.bg};">
                  Consult Desk &rarr;
                </button>
              </div>
            </article>
          `;
        }).join('')}
      </div>
    </section>
  `;
  refreshIcons();
  if (typeof initScrollRails === 'function') initScrollRails();
}

function buildSingleWrcMatrixHtml(scheduleKey, highlightFac) {
  const mat = OFFICIAL_WRC_MATRICES[scheduleKey];
  const cols = [
    { key: 'CLM', label: 'Commerce, Law & Management' },
    { key: 'EBE', label: 'Engineering & Built Env.' },
    { key: 'HealthSciences', label: 'Health Sciences' },
    { key: 'Humanities', label: 'Humanities' },
    { key: 'Science', label: 'Science' }
  ];
  return `
    <div class="corp-panel p-5 sm:p-6 bg-white space-y-4 print-box">
      <div class="space-y-1.5">
        <div class="text-xs font-semibold tracking-wide text-slate-500">${escapeHtml(mat.topLabel)}</div>
        <h3 class="font-corporate-serif text-base sm:text-lg font-semibold leading-snug wits-navy-text">
          ${escapeHtml(mat.titlePrefix)}<span class="text-[#b91c1c]">${escapeHtml(mat.titleRed)}</span>${escapeHtml(mat.titleSuffix)}
        </h3>
        <p class="text-sm text-slate-600 leading-relaxed pt-0.5">${escapeHtml(mat.note)}</p>
      </div>

      <div class="wrc-table-scroll">
        <table class="wrc-matrix-table">
          <thead>
            <tr>
              <th>Faculty / Milestone</th>
              ${cols.map(col => `
                <th class="${highlightFac === col.key ? 'ring-2 ring-inset ring-sky-300 bg-[#001f42]' : ''}">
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
                  <td class="${r.isDeadline ? 'text-[#991b1b] font-bold' : ''} ${highlightFac === col.key ? 'wrc-matrix-col-highlight' : ''}">
                    ${escapeHtml(r[col.key])}
                  </td>
                `).join('')}
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>

      <div class="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs text-slate-500">
        <span>Source: ${escapeHtml(mat.sourcePage)}</span>
        <span class="font-semibold wits-navy-text">Strict 24:00 cutoff (Section 3.1.2: zero late representations accepted)</span>
      </div>
    </div>
  `;
}

function renderDeadlinesView() {
  const hl = state.highlightedMatrixFaculty;
  const facPills = [
    { key: '', label: 'All 5 Faculties' },
    { key: 'CLM', label: 'CLM' },
    { key: 'EBE', label: 'EBE' },
    { key: 'HealthSciences', label: 'Health Sciences' },
    { key: 'Humanities', label: 'Humanities' },
    { key: 'Science', label: 'Science' }
  ];

  document.getElementById('deadlinesView').innerHTML = `
    <div class="editorial-gradient-surface p-6 sm:p-8 space-y-5">
      <div class="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200/80 pb-4">
        <div class="flex items-start sm:items-center gap-4">
          <div class="character-medallion char-delay-1 hidden sm:inline-flex" aria-hidden="true">
            ${getIllustratedCharacterSvg('calendar')}
          </div>
          <div class="space-y-1">
            <h1 class="font-corporate-serif text-xl sm:text-2xl font-semibold wits-navy-text">2026/2027 Key Dates for Exam Results &amp; WRC-1 / WRC-2 Meetings</h1>
            <p class="text-sm text-slate-600 max-w-3xl">Exact Faculty-by-Faculty schedules from the 2026/2027 WRC Booklet (Pages 4 &amp; 5) for Normal and Supplementary/Deferred Examinations. Highlight your Faculty column below or print for your appeal file.</p>
          </div>
        </div>
        <div class="flex flex-wrap items-center gap-2 shrink-0 no-print">
          <button type="button" onclick="window.print()" class="btn-corp-neutral px-3.5 py-2 text-xs sm:text-sm font-semibold tap-target inline-flex items-center gap-1.5 whitespace-nowrap">
            <i data-lucide="printer" class="w-4 h-4"></i>
            <span>Print Schedules</span>
          </button>
          <button type="button" onclick="openDocumentsCategory('wrc_booklets')" class="btn-corp-secondary px-3.5 py-2 text-xs sm:text-sm font-semibold tap-target whitespace-nowrap">
            Download Official PDFs &rarr;
          </button>
        </div>
      </div>

      <!-- Interactive Controls: Cycle Switcher & Faculty Column Highlighter -->
      <div class="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-3 bg-white/75 rounded-xl p-3.5 border border-slate-200/75 no-print">
        <div class="flex flex-wrap items-center gap-1.5">
          <span class="text-xs font-semibold text-slate-600 mr-1">Highlight Faculty:</span>
          ${facPills.map(fp => `
            <button type="button" onclick="setHighlightedMatrixFaculty('${fp.key}')" class="px-2.5 py-1.5 text-xs font-semibold border transition ${hl === fp.key ? 'bg-[#002855] text-white border-[#002855]' : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'}" style="border-radius: 3px;">
              ${escapeHtml(fp.label)}
            </button>
          `).join('')}
        </div>

        <div class="flex flex-wrap items-center gap-1.5">
          <span class="text-xs font-semibold text-slate-600 mr-1">View:</span>
          ${[
            { k: 'both', l: 'Both Schedules' },
            { k: 'normal', l: 'Normal Exams' },
            { k: 'deferred', l: 'Supp / Deferred' }
          ].map(tab => `
            <button type="button" onclick="setDeadlinesCycleFilter('${tab.k}')" class="px-2.5 py-1.5 text-xs font-semibold border transition ${state.deadlinesCycleFilter === tab.k ? 'bg-[#002855] text-white border-[#002855]' : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'}" style="border-radius: 3px;">
              ${escapeHtml(tab.l)}
            </button>
          `).join('')}
        </div>
      </div>
    </div>

    ${(state.deadlinesCycleFilter === 'both' || state.deadlinesCycleFilter === 'normal') ? buildSingleWrcMatrixHtml('normal', hl) : ''}
    ${(state.deadlinesCycleFilter === 'both' || state.deadlinesCycleFilter === 'deferred') ? buildSingleWrcMatrixHtml('deferred', hl) : ''}

    <div class="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
      <div class="card-3d p-5">
        <div class="font-semibold wits-navy-text">3-Day Deferred Exam Rule</div>
        <p class="text-[13.5px] text-slate-600 mt-1.5 leading-relaxed">Missed assessments require an online deferred application via Student Self-Service within 3 days supported by independent documentary proof.</p>
      </div>
      <div class="card-3d p-5">
        <div class="font-semibold wits-navy-text">Rule G5.9 Deregistration Cutoffs</div>
        <p class="text-[13.5px] text-slate-600 mt-1.5 leading-relaxed">Final statutory course cancellation dates are 30 April (Semester 1) and 30 September (Semester 2 / full-year courses).</p>
      </div>
      <div class="card-3d p-5">
        <div class="font-semibold wits-navy-text">Strict 24:00 Portal Submission</div>
        <p class="text-[13.5px] text-slate-600 mt-1.5 leading-relaxed">Under WRC Section 3.1.2, Student Self-Service closes strictly at 24:00 on your Faculty deadline date. Upload early to avoid portal congestion.</p>
      </div>
    </div>
  `;
  refreshIcons();
}

function renderAboutView() {
  const sec = state.aboutSection || 'overview';
  const tabs = [
    { id: 'overview', label: 'Who We Are, Vision & Values' },
    { id: 'desks', label: 'Faculty Specialist Desks (5)' },
    { id: 'governance', label: 'Governance, Ethics & POPIA' }
  ];

  document.getElementById('aboutView').innerHTML = `
    <div class="editorial-gradient-surface p-6 sm:p-8 space-y-6">
      <div class="relative z-10 flex flex-wrap items-center justify-between gap-4 border-b border-slate-200/80 pb-4">
        <div class="flex items-start sm:items-center gap-4">
          <div class="character-medallion char-delay-2 hidden sm:inline-flex" aria-hidden="true">
            ${getIllustratedCharacterSvg('deskGuide')}
          </div>
          <div>
            <h1 class="font-corporate-serif text-xl sm:text-2xl font-semibold wits-navy-text">Independent Student Readmissions &amp; Exclusion Advisory</h1>
            <p class="text-sm sm:text-[15px] text-slate-600 mt-1 max-w-3xl">Structured policy diagnostics, documentary verification, and Faculty-matched specialist consultations helping excluded university students submit rigorous, compliant readmission representations.</p>
          </div>
        </div>
        <button type="button" onclick="switchMode('student')" class="btn-corp-primary px-4 py-2.5 text-sm font-semibold tap-target">
          Start Guided Appeal &rarr;
        </button>
      </div>

      <div class="relative z-10 flex flex-wrap gap-2 border-b border-slate-200/75 pb-3">
        ${tabs.map(t => `
          <button type="button" onclick="openAboutSection('${t.id}')" class="px-3.5 py-2 text-xs sm:text-sm font-semibold border transition tap-target ${sec === t.id ? 'bg-[#002855] text-white border-[#002855]' : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'}" style="border-radius: 3px;">
            ${escapeHtml(t.label)}
          </button>
        `).join('')}
        <button type="button" onclick="switchMode('process')" class="px-3.5 py-2 text-xs sm:text-sm font-semibold border bg-white text-[#002855] border-[#002855] hover:bg-slate-50 transition tap-target" style="border-radius: 3px;">
          5-Stage WRC Appeal Process &rarr;
        </button>
      </div>

      ${sec === 'overview' ? `
        <div class="space-y-6">
          <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div class="card-3d p-5 space-y-2">
              <div class="text-xs font-semibold text-[#0d4785]">Our Vision</div>
              <h2 class="font-corporate-serif text-lg font-semibold wits-navy-text leading-snug">Zero Preventable Academic Exclusions Due to Procedural or Evidentiary Gaps</h2>
              <p class="text-sm text-slate-600 leading-relaxed">Capable students frequently lose WRC-1 and WRC-2 appeals not because they lack academic potential, but because they submit unverified GP notes instead of the prescribed University Health Form, omit N+2 funding proof, or miss pre-WRC Board of Examiners condonation remedies.</p>
            </div>
            <div class="card-3d p-5 space-y-2">
              <div class="text-xs font-semibold text-[#0d4785]">Our Mission</div>
              <h2 class="font-corporate-serif text-lg font-semibold wits-navy-text leading-snug">Evidence-Based Advocacy, Rule Precision &amp; Structured 2027 Remediation</h2>
              <p class="text-sm text-slate-600 leading-relaxed">We translate Senate General Rules, Faculty Rules and Syllabuses, and WRC procedures into a guided step-by-step diagnostic—matching every student with an advisor versed in their specific Faculty's progression rules.</p>
            </div>
          </div>

          <div class="space-y-3">
            <h2 class="font-corporate-serif text-lg font-semibold wits-navy-text">Our Core Values</h2>
            <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-sm">
              <div class="card-3d p-4 space-y-1.5">
                <div class="font-semibold wits-navy-text">1. Respect &amp; Dignity</div>
                <p class="text-[13.5px] text-slate-600 leading-relaxed">Trauma-informed, non-judgemental probing across medical, financial, accommodation, and family hardships.</p>
              </div>
              <div class="card-3d p-4 space-y-1.5">
                <div class="font-semibold wits-navy-text">2. Evidentiary Integrity</div>
                <p class="text-[13.5px] text-slate-600 leading-relaxed">Strict adherence to WRC Section 3.6.3 &amp; 4.10.1: zero fabricated claims and 100% independently verifiable annexures.</p>
              </div>
              <div class="card-3d p-4 space-y-1.5">
                <div class="font-semibold wits-navy-text">3. Timeous Responsiveness</div>
                <p class="text-[13.5px] text-slate-600 leading-relaxed">8-to-12-hour specialist SLAs engineered around the non-negotiable 24:00 January and February WRC cutoffs.</p>
              </div>
              <div class="card-3d p-4 space-y-1.5">
                <div class="font-semibold wits-navy-text">4. Regulatory Professionalism</div>
                <p class="text-[13.5px] text-slate-600 leading-relaxed">Every dossier is audited against current 2026 Faculty standing rules and 2026–2027 WRC procedures before upload.</p>
              </div>
            </div>
          </div>
        </div>
      ` : sec === 'desks' ? `
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          ${Object.entries(FACULTIES).map(([facKey, fac]) => {
            const theme = getFacultyDeskTheme(facKey);
            return `
              <article class="faculty-desk-card flex flex-col justify-between" style="border-bottom-color: ${theme.borderBottom};">
                <div>
                  <div class="faculty-desk-banner" style="background: linear-gradient(135deg, ${theme.bg} 0%, ${theme.bgDark} 100%);">
                    <div class="relative z-10 flex items-center gap-3.5">
                      <div class="advisor-face-ring ${theme.delayClass}">${theme.faceSvg}</div>
                      <div class="min-w-0 text-white">
                        <div class="text-[11px] font-semibold text-white/90">${escapeHtml(fac.shortCode)} DESK &middot; ${escapeHtml(fac.slaTurnaround)}</div>
                        <h2 class="font-corporate-serif text-base font-semibold leading-snug mt-0.5 text-white">${escapeHtml(fac.expertName)}</h2>
                      </div>
                    </div>
                  </div>
                  <div class="p-5 space-y-2.5">
                    <p class="text-sm text-slate-600 leading-relaxed">${escapeHtml(fac.expertFocus)}</p>
                    <p class="text-xs text-slate-500 border-t border-slate-100 pt-2">${escapeHtml(fac.normalWindowNote)}</p>
                  </div>
                </div>
                <div class="px-5 py-3.5 bg-slate-50/80 border-t border-slate-200 flex items-center justify-between">
                  <a href="${escapeHtml(fac.handbookUrl)}" target="_blank" rel="noopener noreferrer" class="text-xs sm:text-sm font-semibold hover:underline" style="color: ${theme.text};">2026 Rules PDF &nearr;</a>
                  <button type="button" onclick="startIntakeForFaculty('${facKey}')" class="px-3.5 py-1.5 text-xs sm:text-sm font-semibold text-white rounded-[4px]" style="background-color: ${theme.bg};">Consult Desk &rarr;</button>
                </div>
              </article>
            `;
          }).join('')}
        </div>
      ` : `
        <div class="grid grid-cols-1 md:grid-cols-3 gap-5 text-sm">
          <div class="card-3d p-5 space-y-2">
            <div class="font-semibold wits-navy-text">Independent Advisory Status</div>
            <p class="text-[13.5px] text-slate-600 leading-relaxed">Academic Appeal Desk operates as an independent student consultation and document-preparation practice. In compliance with WRC Section 4.4.2, external consultants do not attend closed WRC-2 hearings; only a currently registered fellow Wits student in good standing (not on WRC-1) may accompany an applicant in person.</p>
          </div>
          <div class="card-3d p-5 space-y-2">
            <div class="font-semibold wits-navy-text">POPIA &amp; Medical Diagnosis Privacy</div>
            <p class="text-[13.5px] text-slate-600 leading-relaxed">Processed under POPIA Act 4 of 2013. Under WRC Sections 3.5 and 5.4, students are not obliged to disclose a confidential medical diagnosis—only the stamped Prescribed University Health Form confirming functional academic impact is required.</p>
          </div>
          <div class="card-3d p-5 space-y-2">
            <div class="font-semibold wits-navy-text">Student Crisis &amp; Counselling Access</div>
            <p class="text-[13.5px] text-slate-600 leading-relaxed">Students experiencing acute emotional distress are immediately connected to the 24-hour toll-free Student Crisis Line (<strong class="font-semibold text-slate-800 tabular-nums">0800 111 331</strong>) and CCDU (<strong class="font-semibold text-slate-800 tabular-nums">011 717 9140</strong>).</p>
          </div>
        </div>
      `}
    </div>
  `;
  refreshIcons();
}

function buildDocumentA4CoverHtml(doc) {
  const isLandscape = doc.orientation === 'landscape';
  const coverSrc = doc.coverImage || '';
  return `
    <div class="a4-sheet ${isLandscape ? 'a4-sheet-landscape' : ''} shrink-0">
      <img
        src="${escapeHtml(coverSrc)}"
        alt="Actual Page 1 cover of ${escapeHtml(doc.title)}"
        loading="lazy"
        class="${isLandscape ? 'a4-sheet-img-landscape' : 'a4-sheet-img-portrait'}"
      />
    </div>
  `;
}

function renderDocumentsView() {
  const groups = [
    {
      id: 'wrc_booklets',
      title: 'WRC Procedures & Key Dates (2026/2027)',
      subtitle: 'Official Wits Readmissions Committee Master Booklet and approved Normal & Deferred Examination schedules.'
    },
    {
      id: 'faculty_rules',
      title: 'Faculty Rules & Syllabuses (2026)',
      subtitle: 'Official 2026 Faculty Rules eBooks and returning undergraduate guides across all five Wits Faculties.'
    },
    {
      id: 'forms_senate',
      title: 'Mandatory Forms & Senate General Rules',
      subtitle: 'Prescribed 2026–2027 University Health Form and University Senate General Rules (Rule G).'
    },
    {
      id: 'templates',
      title: 'Help-Desk Appeal Templates & Checklists',
      subtitle: 'Downloadable A4 PDF templates, audit checklists, and WRC-2 oral hearing preparation packs.'
    }
  ];

  document.getElementById('documentsView').innerHTML = `
    <div class="space-y-8">
      <div class="editorial-gradient-surface p-6 sm:p-8 flex flex-wrap items-center justify-between gap-4">
        <div class="relative z-10 flex items-start sm:items-center gap-4">
          <div class="character-medallion char-delay-3 hidden sm:inline-flex" aria-hidden="true">
            ${getIllustratedCharacterSvg('pack')}
          </div>
          <div>
            <h1 class="font-corporate-serif text-2xl sm:text-[28px] font-semibold wits-navy-text">Official Rules, WRC Booklets, Forms &amp; Appeal Templates</h1>
            <p class="text-sm sm:text-[15px] text-slate-600 mt-1 max-w-3xl">All 16 official 2026 Faculty handbooks, 2026–2027 WRC procedure schedules, compulsory forms, and downloadable Help-Desk PDFs organised directly under their section titles with real document cover pages.</p>
          </div>
        </div>
        <button type="button" onclick="switchMode('deadlines')" class="relative z-10 btn-corp-secondary px-4 py-2.5 text-xs sm:text-sm font-semibold tap-target whitespace-nowrap">
          View Key Dates Matrix &rarr;
        </button>
      </div>

      ${groups.map(group => {
        const docsInGroup = ORGANISED_DOCUMENTS.filter(d => d.category === group.id);
        return `
          <section id="doc-cat-${group.id}" class="space-y-4">
            <div class="border-b-2 border-[#002855] pb-2.5 flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <h2 class="font-corporate-serif text-xl sm:text-2xl font-semibold wits-navy-text">${escapeHtml(group.title)}</h2>
                <p class="text-sm text-slate-600 mt-0.5">${escapeHtml(group.subtitle)}</p>
              </div>
              <span class="text-xs font-semibold px-2.5 py-1 rounded bg-[#eef4fb] wits-navy-text tabular-nums">${docsInGroup.length} Documents</span>
            </div>

            <div class="grid grid-cols-1 lg:grid-cols-2 gap-5">
              ${docsInGroup.map(doc => {
                const facLabel = doc.faculty === 'HealthSciences' ? 'Health Sciences' : doc.faculty;
                const a4Sheet = buildDocumentA4CoverHtml(doc);
                const targetHref = doc.url || doc.localPdf;
                return `
                  <article class="a4-doc-card card-3d p-4 sm:p-5 flex flex-col sm:flex-row gap-4 sm:gap-5 items-start">
                    <a href="${escapeHtml(targetHref)}" target="_blank" rel="noopener noreferrer" aria-label="Open ${escapeHtml(doc.title)}" class="shrink-0 mx-auto sm:mx-0">
                      ${a4Sheet}
                    </a>

                    <div class="flex-1 min-w-0 flex flex-col justify-between self-stretch space-y-3">
                      <div class="space-y-1.5">
                        <div class="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
                          <span class="font-semibold wits-navy-text">${escapeHtml(doc.format)}</span>
                          <span aria-hidden="true">&middot;</span>
                          <span>${escapeHtml(doc.cycle)}</span>
                          <span aria-hidden="true">&middot;</span>
                          <span class="font-medium text-[#0d4785]">${escapeHtml(facLabel)}</span>
                        </div>
                        <h3 class="font-corporate-serif text-base font-semibold wits-navy-text leading-snug">${escapeHtml(doc.title)}</h3>
                        <p class="text-[13.5px] text-slate-600 leading-relaxed">${escapeHtml(doc.summary)}</p>
                      </div>

                      <div class="pt-2 border-t border-slate-100 flex flex-wrap items-center gap-2">
                        ${doc.url ? `
                          <a href="${escapeHtml(doc.url)}" target="_blank" rel="noopener noreferrer" class="btn-corp-primary px-3.5 py-2 text-xs sm:text-sm font-semibold tap-target inline-flex items-center gap-1.5">
                            <span>Open Official Document</span>
                            <i data-lucide="external-link" class="w-3.5 h-3.5"></i>
                          </a>
                        ` : `
                          <a href="${escapeHtml(doc.localPdf)}" target="_blank" rel="noopener noreferrer" class="btn-corp-primary px-3.5 py-2 text-xs sm:text-sm font-semibold tap-target inline-flex items-center gap-1.5">
                            <span>Open A4 PDF</span>
                            <i data-lucide="external-link" class="w-3.5 h-3.5"></i>
                          </a>
                          <button type="button" onclick="downloadHelpDeskTemplate('${doc.templateKey}')" class="btn-corp-secondary px-3.5 py-2 text-xs sm:text-sm font-semibold tap-target inline-flex items-center gap-1.5">
                            <i data-lucide="download" class="w-3.5 h-3.5"></i>
                            <span>Download PDF</span>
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
}

function renderProcessView() {
  const stages = [
    {
      num: 1,
      title: 'Stage 1: Verify Self-Service Results & Pre-WRC Board of Examiners (BoE) Remedies',
      summary: 'Confirm your exact SIMS progression and unit codes upon result publication (17–21 December 2026).',
      points: [
        'Check whether the Board of Examiners already waived exclusion at Faculty level (MRNK, MAR, or MBR). If waived, do not file a WRC appeal; comply directly with your Faculty conditions.',
        'Audit pre-WRC BoE remedies: in CLM, non-exit 47–49% fails (excluding FSUB) may qualify for condonation (PMP) where annual average is >=50% with <=2 fails, and graduating finalists with <=2 courses remaining at >=40% may qualify for a Special Supplementary Exam (WS3/WSP3).',
        'Confirm committee routing: MRNM applies to WRC-1; MRNL (reached N+2) submits online for automatic WRC-2 referral; MRNX, MEXL, and MFXL carry no WRC appeal right and pivot to Rule G4.14 degree conversion or Occasional Studies.'
      ]
    },
    {
      num: 2,
      title: 'Stage 2: Substantiate Time-Specific Extenuating Circumstances',
      summary: 'Under WRC Section 5.3, unsubstantiated claims need not be considered by WRC-1 or WRC-2.',
      points: [
        'Mandatory University Health Form (WRC Section 3.5 & 5.4): Ordinary GP sick notes or hospital discharge slips are rejected. An independent registered practitioner must complete and stamp the official 2026–2027 Wits University Health Form (diagnosis disclosure is optional).',
        'Explicit N+2 Proof of Funding (WRC Section 4.10.3(m)): Compulsory for all students who have reached N+2 (MRNL).',
        'Corroborating Annexures: Compile Ulwazi mid-year coursework records proving intra-year effort, ADU/CCDU attendance confirmations, certified bereavement/SAPS affidavits, or lease/NSFAS documentation. Submitting falsified records results in immediate cancellation (Section 3.6.3).'
      ]
    },
    {
      num: 3,
      title: 'Stage 3: Faculty Specialist Audit & Student Self-Service Submission',
      summary: 'Complete guided intake for Faculty Desk review ahead of the strict 24:00 cutoff.',
      points: [
        'Complete our 4-step low-data guided form to compile your motivational representation, 2027 remediation plan, and indexed annexure schedule.',
        'Your ticket is matched to a specialist from your exact Wits Faculty Desk (Science, CLM, EBE, Humanities/Education, or Health Sciences) to verify Health Form compliance and SIMS unit explanations (FNQL, FDEF, FSUB).',
        'Submit your final representation and merged supporting PDF on Wits Student Self-Service (Self Service >> Application for WRC) strictly before 24:00.'
      ]
    },
    {
      num: 4,
      title: 'Stage 4: WRC-2 Six-Member Oral Hearing & Peer Accompaniment (M1E & MRNL)',
      summary: 'Mandatory in-person oral appearance before the Dean-chaired WRC-2 panel (13–22 January 2027).',
      points: [
        'Monitor your Wits student email daily; hearing schedules are emailed at least 24 hours prior to the sitting.',
        'Mandatory Personal Attendance (Section 4.9.1): If the student does not appear at the scheduled time, the appeal is not heard and WRC-1 stands. External legal practitioners or consultants may not enter the hearing.',
        'Fellow-Student Accompaniment (Section 4.4.2 & 4.9.4): You may be accompanied by a currently registered Wits student in good academic standing (who did not serve on WRC-1). Either the student or the peer representative delivers the brief oral presentation, never both.'
      ]
    },
    {
      num: 5,
      title: 'Stage 5: Conditional Readmission Compliance (M1C / M2C) or Rule G4.14 Pathways',
      summary: 'Execute post-outcome registration conditions or immediate academic conversion options.',
      points: [
        'Conditional Readmission (M1C, M2C, MAR): Register online the day following WRC outcome publication, sign the Faculty conditions letter, and meet mid-year progress gates (breach triggers automatic MEXL/MFXL exclusion without returning to WRC).',
        'Procedural Flaw Review (Section 4.13.2): WRC-2 merit decisions are final; only documented procedural flaws may be referred via the Faculty Registrar to the Senior DVC (Academic).',
        'Alternative Pathways (Section 4.15 & Rule G4.14): Apply for special permission of a receiving Dean to convert to an alternative qualification in 2027 (Special Cases Committee in Health Sciences), or enrol in Occasional Studies.'
      ]
    }
  ];

  document.getElementById('processView').innerHTML = `
    <div class="editorial-gradient-surface p-6 sm:p-8 space-y-5">
      <div class="relative z-10 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 pb-4">
        <div class="flex items-start sm:items-center gap-4">
          <div class="character-medallion char-delay-4 hidden sm:inline-flex" aria-hidden="true">
            ${getIllustratedCharacterSvg('journey')}
          </div>
          <div>
            <h1 class="font-corporate-serif text-xl sm:text-2xl font-semibold wits-navy-text">End-to-End Wits Exclusion &amp; WRC Readmission Process</h1>
            <p class="text-sm text-slate-600 mt-0.5">Complete 5-stage procedural roadmap from result publication to registration.</p>
          </div>
        </div>
        <button type="button" onclick="switchMode('student')" class="btn-corp-primary px-4 py-2.5 text-xs sm:text-sm font-semibold tap-target">
          Begin Guided Appeal Intake &rarr;
        </button>
      </div>

      <div class="space-y-3">
        ${stages.map(st => {
          const open = state.selectedProcessStage === st.num;
          return `
            <div class="corp-panel bg-white ${open ? 'border-[#002855]' : ''}">
              <button type="button" onclick="selectProcessStage(${st.num})" class="w-full text-left p-4 sm:p-5 flex items-center justify-between gap-3 tap-target">
                <div class="flex items-start gap-4">
                  <span class="text-xs font-semibold tabular-nums px-2.5 py-1 border ${open ? 'bg-[#002855] text-white border-[#002855]' : 'bg-slate-50 wits-navy-text border-slate-300'}">0${st.num}</span>
                  <div>
                    <div class="text-sm sm:text-base font-semibold wits-navy-text">${escapeHtml(st.title)}</div>
                    <div class="text-xs sm:text-sm text-slate-600 mt-0.5">${escapeHtml(st.summary)}</div>
                  </div>
                </div>
                <span class="text-xs sm:text-sm font-semibold wits-navy-text shrink-0">${open ? 'Collapse' : 'View Rules'}</span>
              </button>
              ${open ? `
                <div class="px-5 pb-5 pt-3 border-t border-slate-200 bg-slate-50/50">
                  <ul class="list-disc pl-6 space-y-2 text-sm text-slate-700 leading-relaxed">
                    ${st.points.map(p => `<li>${escapeHtml(p)}</li>`).join('')}
                  </ul>
                </div>
              ` : ''}
            </div>
          `;
        }).join('')}
      </div>
    </div>
  `;
  refreshIcons();
}

function renderTrackAndBillingView() {
  const c = getActiveCase();
  const fac = FACULTIES[c.faculty] || FACULTIES.Science;
  const hd = c.helpDesk;
  const bill = calculateBilling(c);
  const readiness = computeReadinessMetrics(c);
  const isSettled = hd.paymentStatus === 'Paid' || hd.paymentStatus === 'Waiver Applied';

  const filteredCases = state.cases.filter(item => {
    const q = state.ticketSearchQuery.trim().toLowerCase();
    if (!q) return true;
    return (item.ticketRef || '').toLowerCase().includes(q) ||
           (item.studentNumber || '').toLowerCase().includes(q) ||
           (item.name || '').toLowerCase().includes(q);
  });

  document.getElementById('trackView').innerHTML = `
    <div class="editorial-gradient-surface p-6 sm:p-7 space-y-4">
      <div class="relative z-10 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div class="flex items-start sm:items-center gap-4">
          <div class="character-medallion char-delay-5 hidden sm:inline-flex" aria-hidden="true">
            ${getIllustratedCharacterSvg('planner')}
          </div>
          <div>
            <h1 class="font-corporate-serif text-xl sm:text-2xl font-semibold wits-navy-text">Application Status Tracker &amp; Student Billing</h1>
            <p class="text-sm text-slate-600 mt-0.5">Search by Help-Desk Reference Number or Wits Student Number to inspect milestones, specialist messages, and ZAR invoices.</p>
          </div>
        </div>
        <div class="flex flex-wrap items-center gap-2 shrink-0">
          <input type="text" value="${escapeHtml(state.ticketSearchQuery)}" oninput="updateTicketSearch(this.value)" placeholder="Filter by Reference or Student No..." aria-label="Search Ticket ID or Student Number" class="corp-input w-full sm:w-64 px-3 py-2 text-sm tap-target" />
          <button type="button" onclick="createNewBlankCase()" class="btn-corp-neutral px-3.5 py-2 text-xs sm:text-sm font-semibold tap-target whitespace-nowrap">
            + Start New Appeal
          </button>
        </div>
      </div>

      <div class="flex flex-wrap gap-2">
        ${filteredCases.length === 0 ? `<span class="text-sm text-slate-500">No matching application found.</span>` : filteredCases.map(item => `
          <button type="button" onclick="selectCase('${escapeHtml(item.id)}')" class="px-3.5 py-2 border text-left text-xs sm:text-sm transition tap-target ${item.id === c.id ? 'bg-[#002855] text-white border-[#002855]' : 'bg-white text-slate-800 border-slate-300 hover:bg-slate-50'}" style="border-radius: 2px;">
            <div class="font-semibold"><span class="font-corporate-mono text-xs">${escapeHtml(item.ticketRef)}</span> &bull; ${escapeHtml(item.name || 'Unnamed')}</div>
            <div class="text-xs ${item.id === c.id ? 'text-amber-200' : 'text-slate-500'}">Stage ${item.helpDesk.stage}/6 &bull; ${escapeHtml(item.helpDesk.paymentStatus)}</div>
          </button>
        `).join('')}
      </div>
    </div>

    <div class="corp-panel p-5 sm:p-6 space-y-6 bg-white">
      <div class="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
        <div>
          <div class="flex flex-wrap items-center gap-2">
            <span class="font-corporate-mono text-xs font-semibold px-2.5 py-1 bg-[#002855] text-white">${escapeHtml(c.ticketRef)}</span>
            <span class="text-xs font-semibold px-2.5 py-1 border ${isSettled ? 'bg-emerald-50 text-emerald-900 border-emerald-300' : 'bg-amber-50 text-amber-900 border-amber-300'}">Invoice Status: ${escapeHtml(hd.paymentStatus)}</span>
          </div>
          <h2 class="font-corporate-serif text-lg sm:text-xl font-semibold wits-navy-text mt-2">${escapeHtml(c.name || 'Student Applicant')} (${escapeHtml(c.studentNumber || 'No ID')}) — ${escapeHtml(c.degreeName || fac.name)}</h2>
        </div>
        <div class="border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs sm:text-sm">
          <div class="text-xs font-medium text-slate-500">Assigned Specialist Desk</div>
          <div class="wits-navy-text font-semibold mt-0.5">${escapeHtml(hd.assignedDesk || fac.expertName)}</div>
          <div class="text-xs text-emerald-800 font-medium">${escapeHtml(fac.slaTurnaround)}</div>
        </div>
      </div>

      <!-- 6-Stage Progress Matrix -->
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5">
        ${TICKET_STAGES.map(st => {
          const done = hd.stage > st.stage;
          const current = hd.stage === st.stage;
          const cls = current
            ? 'bg-white text-[#002855] border-2 border-[#002855] border-t-4 border-t-[#b8913b]'
            : done
              ? 'bg-slate-50 text-emerald-950 border border-emerald-300'
              : 'bg-white text-slate-400 border border-slate-200';
          return `
            <div class="p-3 ${cls}" style="border-radius: 2px;">
              <div class="flex items-center justify-between text-xs font-semibold tabular-nums">
                <span>0${st.stage}</span>
                <span>${done ? 'Complete' : current ? 'Current' : 'Pending'}</span>
              </div>
              <div class="text-xs font-semibold mt-1.5">${escapeHtml(st.title)}</div>
              <p class="text-[11px] mt-1 opacity-85 leading-snug">${escapeHtml(st.detail)}</p>
            </div>
          `;
        }).join('')}
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-2">
        <!-- Left: ZAR Fee Schedule & Billing Settlement -->
        <div class="lg:col-span-6 corp-panel p-5 space-y-4 bg-white">
          <div class="flex items-center justify-between border-b border-slate-200 pb-2.5">
            <h3 class="font-corporate-serif text-base font-semibold wits-navy-text">Advisory Fee Schedule &amp; Invoice (ZAR)</h3>
            <span class="text-xs font-semibold px-2 py-0.5 border ${isSettled ? 'bg-emerald-50 text-emerald-900 border-emerald-300' : 'bg-rose-50 text-rose-900 border-rose-200'}">${escapeHtml(hd.paymentStatus)}</span>
          </div>

          <div class="space-y-2.5">
            ${Object.values(SERVICE_TIERS).map(t => `
              <label class="flex items-start gap-3 p-3.5 border cursor-pointer transition bg-white ${hd.serviceTier === t.id ? 'border-2 border-[#002855]' : 'border-slate-200 hover:bg-slate-50'}" style="border-radius: 2px;">
                <input type="radio" name="serviceTierRadio" ${hd.serviceTier === t.id ? 'checked' : ''} onchange="changeServiceTier('${t.id}')" class="mt-1" />
                <div class="flex-1 text-sm">
                  <div class="flex items-center justify-between font-semibold wits-navy-text">
                    <span>${escapeHtml(t.name)}</span>
                    <span class="tabular-nums shrink-0 ml-2">R ${t.priceZar}.00</span>
                  </div>
                  <p class="text-xs text-slate-600 mt-1 leading-relaxed">${escapeHtml(t.desc)}</p>
                </div>
              </label>
            `).join('')}
          </div>

          <div class="bg-slate-50 border border-slate-200 p-3.5 space-y-2">
            <label class="block text-xs font-semibold text-slate-700" for="inpVoucherCode">Hardship / Sponsorship Fee-Waiver Code (Optional)</label>
            <div class="flex gap-2">
              <input id="inpVoucherCode" type="text" value="${escapeHtml(hd.voucherCode || '')}" oninput="updateVoucherInput(this.value)" placeholder="Enter WITS-CARE-100 or WITS-50" class="corp-input font-corporate-mono flex-1 px-3 py-1.5 text-xs uppercase" />
              <button type="button" onclick="applyVoucherCode()" class="btn-corp-secondary px-3.5 py-1.5 text-xs font-semibold tap-target">
                Apply Code
              </button>
            </div>
            <p class="text-xs text-slate-500">Approved hardship codes ensure financially distressed NSFAS or unfunded students receive full specialist review.</p>
          </div>

          <div class="border border-slate-200 p-3.5 text-sm space-y-1.5 bg-white">
            <div class="flex justify-between text-slate-600">
              <span>Advisory Package (${escapeHtml(bill.tier.name.split(':')[0])})</span>
              <span class="tabular-nums font-medium">R ${bill.gross}.00</span>
            </div>
            ${bill.discPct > 0 ? `
              <div class="flex justify-between text-emerald-800 font-semibold">
                <span>Hardship Subsidy (${bill.discPct}% — ${escapeHtml(hd.voucherCode)})</span>
                <span class="tabular-nums">-R ${bill.discountZar}.00</span>
              </div>
            ` : ''}
            <div class="flex justify-between text-base font-bold wits-navy-text pt-2 border-t border-slate-200">
              <span>Total Payable</span>
              <span class="tabular-nums">R ${bill.net}.00</span>
            </div>
            ${hd.paymentRef ? `<div class="font-corporate-mono text-xs text-emerald-800 pt-1">Ref: ${escapeHtml(hd.paymentRef)} (${escapeHtml(hd.paymentMethod)})</div>` : ''}
          </div>

          <div class="space-y-2.5">
            <div>
              <label class="block text-xs font-semibold text-slate-700 mb-1" for="inpPayMethod">Payment Channel</label>
              <select id="inpPayMethod" onchange="updatePaymentMethod(this.value)" class="corp-input w-full px-3 py-2 text-sm tap-target">
                <option value="Instant EFT (Ozow)" ${hd.paymentMethod === 'Instant EFT (Ozow)' ? 'selected' : ''}>Instant EFT (Ozow — South African Banks)</option>
                <option value="Card (Paystack)" ${hd.paymentMethod === 'Card (Paystack)' ? 'selected' : ''}>Debit / Credit Card (Paystack ZAR)</option>
                <option value="PayShap Instant" ${hd.paymentMethod === 'PayShap Instant' ? 'selected' : ''}>PayShap Instant Clearing</option>
                <option value="Manual Bank EFT" ${hd.paymentMethod === 'Manual Bank EFT' ? 'selected' : ''}>Manual Bank EFT Reference Verification</option>
              </select>
            </div>

            <div class="flex flex-wrap gap-2">
              ${!isSettled ? `
                <button type="button" onclick="processStudentPayment()" class="btn-corp-primary flex-1 px-4 py-2.5 text-sm font-semibold tap-target">
                  ${bill.net === 0 ? 'Confirm R0 Hardship Waiver & Unlock Audit' : `Settle R ${bill.net}.00 & Advance Matter`}
                </button>
              ` : `
                <button type="button" onclick="downloadInvoiceReceiptTxt()" class="btn-corp-primary flex-1 px-4 py-2.5 text-sm font-semibold tap-target">
                  Download Official Tax Receipt (.TXT)
                </button>
              `}
              <button type="button" onclick="goToDossierFromTracker()" class="btn-corp-neutral px-3.5 py-2.5 text-sm font-semibold tap-target">
                View Appeal Letter
              </button>
            </div>
          </div>
        </div>

        <!-- Right: Correspondence & Activity Log -->
        <div class="lg:col-span-6 corp-panel p-5 flex flex-col justify-between space-y-4 bg-white">
          <div class="space-y-3">
            <div class="flex items-center justify-between border-b border-slate-200 pb-2.5">
              <h3 class="font-corporate-serif text-base font-semibold wits-navy-text">Specialist Correspondence Log</h3>
              <span class="text-xs font-semibold px-2.5 py-0.5 bg-slate-100 wits-navy-text tabular-nums">Readiness: ${readiness.score}%</span>
            </div>

            <div class="space-y-2.5 max-h-80 overflow-y-auto pr-1">
              ${(hd.messages || []).map(m => `
                <div class="p-3.5 border text-sm ${m.sender === 'Student' ? 'bg-slate-50 border-slate-300 ml-4' : 'bg-white border-slate-200'}" style="border-radius: 2px;">
                  <div class="flex items-center justify-between font-semibold wits-navy-text text-xs">
                    <span>${escapeHtml(m.sender)}</span>
                    <span class="font-normal text-slate-400 tabular-nums">${escapeHtml(m.time)}</span>
                  </div>
                  <p class="text-slate-700 mt-1 leading-relaxed">${escapeHtml(m.text)}</p>
                </div>
              `).join('')}
            </div>
          </div>

          <div class="space-y-2 pt-3 border-t border-slate-200">
            <label class="block text-xs font-semibold text-slate-700" for="inpTrackMsg">Message Assigned ${escapeHtml(c.faculty)} Specialist</label>
            <div class="flex gap-2">
              <input id="inpTrackMsg" type="text" value="${escapeHtml(state.newChatMessage)}" oninput="state.newChatMessage = this.value" placeholder="Enter update (e.g. Health Form stamped at Campus Health)..." class="corp-input flex-1 px-3 py-2 text-sm tap-target" />
              <button type="button" onclick="sendStudentMessage()" class="btn-corp-primary px-4 py-2 text-sm font-semibold tap-target">
                Send
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  `;
  refreshIcons();
}

