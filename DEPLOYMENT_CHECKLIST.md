# Launch Guide: Deploying `appealdesk.co.za` to Git, Vercel, Postgres, Yoco, Google OAuth & Email

This checklist walks you step-by-step from local development to your live production launch at **`https://appealdesk.co.za`** and **`https://appealdesk.co.za/admin`**.

---

## Step 1: Push Your Project to GitHub

1. Install **Git** (if not installed yet: `https://git-scm.com/download/win`) or **GitHub Desktop**.
2. Create a new **Private** GitHub repository (e.g. `appealdesk-web`).
3. Confirm `.gitignore` is intact (it automatically excludes `.env`, `data/` local SQLite DB, and `__pycache__/`).
4. Run inside `c:\Users\USER\Downloads\Academic Assistance`:
   ```powershell
   git init
   git add .
   git commit -m "Initial full-stack release for appealdesk.co.za"
   git branch -M main
   git remote add origin https://github.com/<your-username>/appealdesk-web.git
   git push -u origin main
   ```

---

## Step 2: Deploy to Vercel & Provision Live PostgreSQL

1. Go to **Vercel** (`https://vercel.com/new`) and import your `appealdesk-web` GitHub repo.
   - Framework Preset: **Other** (keep build command blank; `vercel.json` handles static files, `/admin` -> `admin.html`, `/api/*` -> `api/index.py`, and blocks `/backend/*`).
2. Add a **Live PostgreSQL Database** (required for persistent customer accounts on Vercel):
   - In Vercel -> **Storage** -> create a **Neon Postgres** (or **Supabase Postgres**) database and connect it to the project.
   - Vercel automatically injects `POSTGRES_URL` (which our backend now detects automatically alongside `DATABASE_URL`).
3. Add **Environment Variables** in Vercel -> **Settings -> Environment Variables**:

| Key | Production Value |
|---|---|
| `APP_ENV` | `production` |
| `APP_SECRET` | Generate a random 64-character secret string |
| `APP_BASE_URL` | `https://appealdesk.co.za` |
| `DATABASE_URL` | Your Neon / Supabase `postgresql://...` URI *(optional if Vercel Storage already set `POSTGRES_URL`)* |
| `SEED_DEMO_CLIENTS` | `false` |
| `REQUIRE_EMAIL_OTP` | `auto` *(uses 6-digit Email OTP when Resend or SMTP is set; allows instant 1-step signup before email is set)* |
| `ADMIN_EMAIL` | `admin@appealdesk.co.za` (or your preferred admin email) |
| `ADMIN_PASSWORD` | Strong unique password for `/admin` |
| `RESEND_API_KEY` | *(Recommended on Vercel)* Your Resend API key (`re_...`), OR configure SMTP below |
| `SMTP_HOST` | `smtp.gmail.com` *(or `mail.appealdesk.co.za` for registrar email)* |
| `SMTP_PORT` | `465` *(or `587` for STARTTLS)* |
| `GMAIL_USER` | Your Gmail / Google Workspace / domain mailbox login |
| `GMAIL_APP_PASSWORD` | 16-char Google App Password *(or domain mailbox password)* |
| `MAIL_FROM_NAME` | `Academic Appeal Desk` |
| `MAIL_FROM_EMAIL` | Same as `GMAIL_USER` (e.g. `support@appealdesk.co.za` or your Gmail) |
| `GOOGLE_CLIENT_ID` | From Step 4 below |
| `YOCO_SECRET_KEY` | From Step 5 below (`sk_live_...` or `sk_test_...`) |
| `YOCO_PUBLIC_KEY` | From Step 5 below (`pk_live_...` or `pk_test_...`) |
| `YOCO_WEBHOOK_SECRET` | From Step 5 below (`whsec_...`) |

4. Click **Deploy**. On the first request to `/api/health`, your PostgreSQL tables and initial Admin account are created automatically!

---

## Step 3: Connect `appealdesk.co.za` Domain to Vercel

1. In Vercel → Project → **Settings → Domains** → click **Add Domain** and add:
   - `appealdesk.co.za`
   - `www.appealdesk.co.za` (recommended: redirect `www.appealdesk.co.za` → `appealdesk.co.za`)
2. Log into your South African `.co.za` domain registrar (e.g. Domains.co.za, Afrihost, Xneelo, HostAfrica) → **DNS Management** for `appealdesk.co.za`:
   - Add **A Record**: Host `@` → Value `76.76.21.21` *(or the exact A IP shown in Vercel Domains)*
   - Add **CNAME Record**: Host `www` → Value `cname.vercel-dns.com` *(or the exact CNAME shown in Vercel Domains)*
3. Wait 5–30 minutes for DNS propagation; Vercel automatically provisions free HTTPS/SSL certificates for `https://appealdesk.co.za`.

---

## Step 4: Connect Google Mail Sign-In (Google OAuth)

1. Open **Google Cloud Console** (`https://console.cloud.google.com/`) → create/select project **Appeal Desk**.
2. Go to **APIs & Services → OAuth consent screen**:
   - User Type: **External**
   - App name: `Academic Appeal Desk`
   - Authorized domain: `appealdesk.co.za`
   - Support email & Developer contact: your email
   - Publish the app (move from *Testing* to *In Production* so any student can sign in!).
3. Go to **APIs & Services → Credentials → Create Credentials → OAuth Client ID (Web application)**:
   - **Authorized JavaScript origins**:
     - `https://appealdesk.co.za`
     - `https://www.appealdesk.co.za`
     - `http://127.0.0.1:8000` *(for local development)*
4. Copy the generated **Client ID** (`....apps.googleusercontent.com`) into `GOOGLE_CLIENT_ID` in both `.env` (local) and Vercel Environment Variables.

---

## Step 5: Connect Yoco Checkout & Live Webhook

1. Log into your **Yoco Business Portal** → **Selling Online → Payment Gateway** (start with **Test Keys** first, then switch to **Live Keys** when ready!).
2. Copy:
   - Secret Key (`sk_test_...` / `sk_live_...`) → `YOCO_SECRET_KEY`
   - Public Key (`pk_test_...` / `pk_live_...`) → `YOCO_PUBLIC_KEY`
3. Register your **Yoco Webhook** pointing to `https://appealdesk.co.za/api/webhooks/yoco` (using Yoco's API `POST https://payments.yoco.com/api/webhooks` with your secret key):
   ```powershell
   curl -X POST https://payments.yoco.com/api/webhooks `
     -H "Authorization: Bearer sk_live_YOUR_SECRET_KEY" `
     -H "Content-Type: application/json" `
     -d '{"name":"appealdesk-prod","url":"https://appealdesk.co.za/api/webhooks/yoco"}'
   ```
4. Copy the returned `secret` (`whsec_...`) into `YOCO_WEBHOOK_SECRET` in Vercel Environment Variables and redeploy.
   - Our backend (`/api/webhooks/yoco`) verifies Yoco's Standard Webhooks HMAC-SHA256 signature (`webhook-id`, `webhook-timestamp`, `webhook-signature`) and automatically unlocks the client's assigned Faculty Agent and sends their confirmation email even if they close the browser before returning!

---

## Step 6: Connect Mail (Resend API, Gmail SMTP, or `@appealdesk.co.za` Mailbox)

- **Option A - Resend HTTPS API (Recommended on Vercel Serverless)**:
  1. Create a free account at `https://resend.com`, verify your domain `appealdesk.co.za`, and generate an API key (`re_...`).
  2. Set `RESEND_API_KEY=re_...` and `MAIL_FROM_EMAIL=support@appealdesk.co.za` in Vercel Environment Variables.
- **Option B - Gmail / Google Workspace SMTP (`smtp.gmail.com`, port `465`)**:
  1. Enable **2-Step Verification** on your Google account.
  2. Visit `https://myaccount.google.com/apppasswords`, create an App Password named `AppealDesk`, and copy the 16 characters into `GMAIL_APP_PASSWORD`.
  3. Set `GMAIL_USER` = your Gmail or Google Workspace address (e.g. `support@appealdesk.co.za`), `SMTP_HOST=smtp.gmail.com`, `SMTP_PORT=465`.
- **Option C - Registrar Custom Domain Mail (e.g. `support@appealdesk.co.za` on cPanel/Domains.co.za)**:
  1. Create mailbox `support@appealdesk.co.za` in your registrar panel.
  2. Set `SMTP_HOST=mail.appealdesk.co.za`, `SMTP_PORT=465` (or `587`), `GMAIL_USER=support@appealdesk.co.za`, `GMAIL_APP_PASSWORD=<mailbox password>`.
  3. Confirm your DNS zone for `appealdesk.co.za` has **MX**, **SPF (`v=spf1 ...`)**, and **DKIM** records so OTP and Final PDF emails land directly in student inboxes (not spam!).

---

## Step 7: Final Live Smoke Test on `https://appealdesk.co.za`

1. Visit `https://appealdesk.co.za/api/health` → confirm `databaseMode: "postgres"`, `gmailConfigured: true`, `googleConfigured: true`, `yocoConfigured: true`.
2. Visit `https://appealdesk.co.za/backend/config.py` → confirm it returns **403 Forbidden** (backend code cannot be downloaded publicly).
3. Test creating a real client account → verify OTP arrives in your inbox → receive Welcome Email → submit Comprehensive Application → receive Case-Understanding Email → test Yoco checkout → log into `https://appealdesk.co.za/admin` → send forms/questions → publish Final PDF Pack → confirm the PDF arrives attached in the client's inbox!
