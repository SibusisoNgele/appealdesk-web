# Academic Appeal Desk — Full-Stack Client & Dedicated Admin Platform

Vercel-ready full-stack web application for independent Wits academic exclusion readmissions advisory, featuring:
- **Client Website (`/`)**: Editorial Home page, official 2026/2027 Wits Faculty rules & 16 real cover documents, live Key Dates matrices, **Client Account Registration (Email + 6-digit OTP or Google Mail)**, **Password Reset**, **Comprehensive Appeal Application**, **Plan Selection & Yoco Checkout**, **Connected Agent Workspace (forms, document uploads, follow-up Q&A, chat)**, **8-Stage Live Profile Tracker**, and **Server-Generated Case PDFs**.
- **Dedicated Admin Website (`/admin`)**: Separate administrator login (`aad_admin_session`), live KPI dashboard, searchable all-clients table, click-through **Client Profile & Executive Case Summary**, live 8-stage status updater, agent forms/documents/follow-up questions dispatcher, client upload inspector, and **Final Appeal Letter & Compiled Submission Pack PDF Publisher** (with automatic PDF email attachment).

## Quick Start (Local Development on Windows)

Run `start-dev.ps1` (or double-click `start-dev.bat`), or start directly with Python:

```powershell
python dev-server.py --port 8000
```

- **Client Portal**: `http://localhost:8000/`
- **Dedicated Admin Portal**: `http://localhost:8000/admin`
- **Default Local Admin Login** *(change in `.env`)*: `admin@academicappealdesk.co.za` / `AdminAppeal2026!`
- **Seeded Demo Client Login**: `lerato.mokoena@students.wits.ac.za` / `Student2026!`

## Connecting Real Gmail SMTP, Google OAuth & Yoco Keys (`.env`)

Open the git-ignored `.env` file (created from `.env.example`) and fill in your credentials, then restart the server:

1. **Gmail SMTP (OTP, Welcome, Case-Summary, Agent & Final PDF Emails)**:
   - Set `GMAIL_USER=youraddress@gmail.com`
   - Generate a 16-character Google App Password at `https://myaccount.google.com/apppasswords` and set `GMAIL_APP_PASSWORD=...`
2. **Google Mail Sign-In (Google Identity Services)**:
   - In Google Cloud Console → **APIs & Services → Credentials → Create Credentials → OAuth client ID**, choose **Web application** (not Desktop app).
   - Add `http://localhost`, `http://localhost:8000`, `https://appealdesk.co.za`, `https://www.appealdesk.co.za` (and your `https://<project>.vercel.app` URL if testing on Vercel) to **Authorized JavaScript origins** (no trailing slashes; do not use `http://127.0.0.1:8000`).
   - Under **Google Auth Platform / OAuth consent screen → Audience**, set User Type to **External** and click **Publish App** (or add test emails under **Test users** while in Testing mode).
   - Paste the `.apps.googleusercontent.com` Client ID into `GOOGLE_CLIENT_ID=...`
3. **Yoco Payment Gateway (South Africa — Checkout API & Webhooks)**:
   - Paste your `sk_test_...` or `sk_live_...` key into `YOCO_SECRET_KEY=...`
   - Paste your `pk_test_...` or `pk_live_...` key into `YOCO_PUBLIC_KEY=...`
   - Register webhook endpoint `https://your-domain.vercel.app/api/webhooks/yoco` in Yoco and paste the `whsec_...` secret into `YOCO_WEBHOOK_SECRET=...`

## Deploying to Vercel with a Live PostgreSQL Database

1. Push the repository to GitHub (`.env` and `data/` are excluded by `.gitignore`).
2. Import the project in **Vercel** (`vercel.json` automatically routes `/api/(.*)` to `api/index.py` and `/admin` to `admin.html`, and installs `psycopg2-binary` from `requirements.txt`).
3. Create a PostgreSQL database (Neon, Vercel Postgres, or Supabase Postgres) and add its connection string as `DATABASE_URL` in **Vercel → Project Settings → Environment Variables**, alongside `APP_SECRET`, `APP_BASE_URL`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `GMAIL_USER`, `GMAIL_APP_PASSWORD`, `GOOGLE_CLIENT_ID`, `YOCO_SECRET_KEY`, `YOCO_PUBLIC_KEY`, and `YOCO_WEBHOOK_SECRET`.
4. Tables and the initial Admin account initialize automatically on the first request.
