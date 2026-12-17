import json
import sqlite3
import threading
from datetime import datetime, timezone
from typing import Any, Optional

from backend.config import get_admin_seed_credentials, get_database_url, get_sqlite_path, should_seed_demo_clients

_INIT_LOCK = threading.Lock()
_SCHEMA_INITIALIZED = False


def utc_now_iso() -> str:
    return datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def is_postgres() -> bool:
    return bool(get_database_url())


class DBConnection:
    """Thin dual-engine wrapper supporting both SQLite (local) and PostgreSQL (Vercel/DATABASE_URL)."""

    def __init__(self) -> None:
        self.pg = is_postgres()
        if self.pg:
            import psycopg2
            import psycopg2.extras

            self.conn = psycopg2.connect(get_database_url(), connect_timeout=10)
            self._dict_cursor_cls = psycopg2.extras.RealDictCursor
        else:
            path = get_sqlite_path()
            self.conn = sqlite3.connect(str(path), timeout=20.0, check_same_thread=False)
            self.conn.row_factory = sqlite3.Row
            self.conn.execute("PRAGMA foreign_keys = ON")
            self.conn.execute("PRAGMA journal_mode = WAL")

    def _adapt(self, sql: str) -> str:
        if self.pg:
            return sql.replace("?", "%s")
        return sql

    def fetchone(self, sql: str, params: tuple = ()) -> Optional[dict]:
        q = self._adapt(sql)
        if self.pg:
            with self.conn.cursor(cursor_factory=self._dict_cursor_cls) as cur:
                cur.execute(q, params)
                row = cur.fetchone()
                return dict(row) if row is not None else None
        cur = self.conn.execute(q, params)
        row = cur.fetchone()
        return dict(row) if row is not None else None

    def fetchall(self, sql: str, params: tuple = ()) -> list[dict]:
        q = self._adapt(sql)
        if self.pg:
            with self.conn.cursor(cursor_factory=self._dict_cursor_cls) as cur:
                cur.execute(q, params)
                return [dict(r) for r in cur.fetchall()]
        cur = self.conn.execute(q, params)
        return [dict(r) for r in cur.fetchall()]

    def execute(self, sql: str, params: tuple = ()) -> int:
        q = self._adapt(sql)
        if self.pg:
            with self.conn.cursor() as cur:
                cur.execute(q, params)
                return cur.rowcount
        cur = self.conn.execute(q, params)
        return cur.rowcount

    def insert_returning_id(self, sql: str, params: tuple = ()) -> int:
        if self.pg:
            q = self._adapt(sql)
            if "RETURNING" not in q.upper():
                q = q.rstrip().rstrip(";") + " RETURNING id"
            with self.conn.cursor() as cur:
                cur.execute(q, params)
                row = cur.fetchone()
                return int(row[0])
        cur = self.conn.execute(sql, params)
        return int(cur.lastrowid)

    def commit(self) -> None:
        self.conn.commit()

    def rollback(self) -> None:
        self.conn.rollback()

    def close(self) -> None:
        try:
            self.conn.close()
        except Exception:
            pass

    def __enter__(self) -> "DBConnection":
        return self

    def __exit__(self, exc_type, exc_val, exc_tb) -> None:
        if exc_type is not None:
            self.rollback()
        else:
            self.commit()
        self.close()


def _ddl_statements(pg: bool) -> list[str]:
    pk = "SERIAL PRIMARY KEY" if pg else "INTEGER PRIMARY KEY AUTOINCREMENT"
    blob = "BYTEA" if pg else "BLOB"
    bool_int = "INTEGER"
    return [
        f"""
        CREATE TABLE IF NOT EXISTS users (
            id {pk},
            email TEXT NOT NULL UNIQUE,
            full_name TEXT NOT NULL,
            password_hash TEXT NOT NULL DEFAULT '',
            role TEXT NOT NULL DEFAULT 'client',
            auth_provider TEXT NOT NULL DEFAULT 'email',
            google_sub TEXT DEFAULT '',
            email_verified {bool_int} NOT NULL DEFAULT 0,
            needs_appeal_help {bool_int} NOT NULL DEFAULT 1,
            preferred_faculty TEXT DEFAULT 'Science',
            phone TEXT DEFAULT '',
            created_at TEXT NOT NULL,
            updated_at TEXT NOT NULL
        )
        """,
        f"""
        CREATE TABLE IF NOT EXISTS otp_codes (
            id {pk},
            email TEXT NOT NULL,
            purpose TEXT NOT NULL,
            code_hash TEXT NOT NULL,
            expires_at TEXT NOT NULL,
            used {bool_int} NOT NULL DEFAULT 0,
            attempts {bool_int} NOT NULL DEFAULT 0,
            created_at TEXT NOT NULL
        )
        """,
        f"""
        CREATE TABLE IF NOT EXISTS cases (
            id {pk},
            user_id INTEGER NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
            ticket_ref TEXT NOT NULL UNIQUE,
            stage TEXT NOT NULL DEFAULT 'account_created',
            status_note TEXT DEFAULT '',
            assigned_agent_name TEXT DEFAULT 'Pending Assignment',
            assigned_agent_email TEXT DEFAULT '',
            assigned_desk TEXT DEFAULT '',
            application_json TEXT NOT NULL DEFAULT '{{}}',
            case_summary_text TEXT DEFAULT '',
            plan_tier TEXT DEFAULT '',
            plan_amount_zar INTEGER NOT NULL DEFAULT 0,
            discount_pct INTEGER NOT NULL DEFAULT 0,
            voucher_code TEXT DEFAULT '',
            net_amount_zar INTEGER NOT NULL DEFAULT 0,
            payment_status TEXT NOT NULL DEFAULT 'Unpaid',
            yoco_checkout_id TEXT DEFAULT '',
            payment_ref TEXT DEFAULT '',
            paid_at TEXT DEFAULT '',
            agent_forms_json TEXT NOT NULL DEFAULT '[]',
            agent_questions_json TEXT NOT NULL DEFAULT '[]',
            appeal_letter_text TEXT DEFAULT '',
            compiled_instructions_text TEXT DEFAULT '',
            final_ready_at TEXT DEFAULT '',
            created_at TEXT NOT NULL,
            updated_at TEXT NOT NULL
        )
        """,
        f"""
        CREATE TABLE IF NOT EXISTS case_messages (
            id {pk},
            case_id INTEGER NOT NULL REFERENCES cases(id) ON DELETE CASCADE,
            sender_role TEXT NOT NULL,
            sender_name TEXT NOT NULL,
            body TEXT NOT NULL,
            created_at TEXT NOT NULL
        )
        """,
        f"""
        CREATE TABLE IF NOT EXISTS case_files (
            id {pk},
            case_id INTEGER NOT NULL REFERENCES cases(id) ON DELETE CASCADE,
            uploaded_by_role TEXT NOT NULL,
            uploader_name TEXT NOT NULL,
            category TEXT NOT NULL DEFAULT 'client_upload',
            filename TEXT NOT NULL,
            mime_type TEXT NOT NULL DEFAULT 'application/octet-stream',
            size_bytes INTEGER NOT NULL DEFAULT 0,
            file_data {blob} NOT NULL,
            created_at TEXT NOT NULL
        )
        """,
        f"""
        CREATE TABLE IF NOT EXISTS email_logs (
            id {pk},
            user_id INTEGER,
            case_id INTEGER,
            to_email TEXT NOT NULL,
            subject TEXT NOT NULL,
            template_key TEXT NOT NULL,
            body_html TEXT NOT NULL,
            body_text TEXT NOT NULL,
            attachment_name TEXT DEFAULT '',
            delivery_status TEXT NOT NULL DEFAULT 'local_preview',
            error_message TEXT DEFAULT '',
            created_at TEXT NOT NULL
        )
        """,
        """
        CREATE TABLE IF NOT EXISTS site_settings (
            key TEXT PRIMARY KEY,
            value TEXT NOT NULL DEFAULT '',
            updated_at TEXT NOT NULL
        )
        """,
    ]


def ensure_initialized() -> None:
    global _SCHEMA_INITIALIZED
    if _SCHEMA_INITIALIZED:
        return
    with _INIT_LOCK:
        if _SCHEMA_INITIALIZED:
            return
        from backend.auth import hash_password
        from backend.case_engine import (
            DEFAULT_FACULTIES,
            build_case_diagnostic,
            draft_appeal_letter,
            default_submission_instructions,
        )

        now = utc_now_iso()
        with DBConnection() as db:
            for ddl in _ddl_statements(db.pg):
                db.execute(ddl)

            # Safe migration for existing databases created before `attempts` was added to `otp_codes`
            try:
                if db.pg:
                    db.execute("ALTER TABLE otp_codes ADD COLUMN IF NOT EXISTS attempts INTEGER NOT NULL DEFAULT 0")
                else:
                    cols = [r.get("name") for r in db.fetchall("PRAGMA table_info(otp_codes)")]
                    if "attempts" not in cols:
                        db.execute("ALTER TABLE otp_codes ADD COLUMN attempts INTEGER NOT NULL DEFAULT 0")
            except Exception:
                pass

            # Create helpful lookup indexes for production performance
            try:
                db.execute("CREATE INDEX IF NOT EXISTS idx_otp_email_purpose ON otp_codes (email, purpose)")
                db.execute("CREATE INDEX IF NOT EXISTS idx_cases_updated_at ON cases (updated_at)")
            except Exception:
                pass

            # Seed default Admin account if absent
            admin_email, admin_pw = get_admin_seed_credentials()
            existing_admin = db.fetchone("SELECT id FROM users WHERE email = ?", (admin_email,))
            if not existing_admin:
                db.insert_returning_id(
                    """
                    INSERT INTO users (email, full_name, password_hash, role, auth_provider, email_verified, needs_appeal_help, preferred_faculty, created_at, updated_at)
                    VALUES (?, ?, ?, 'admin', 'email', 1, 0, 'Science', ?, ?)
                    """,
                    (admin_email, "Lead Readmissions Administrator", hash_password(admin_pw), now, now),
                )

            # Remove any legacy seeded demo student accounts so only real customers exist
            if not should_seed_demo_clients():
                demo_emails = ("lerato.mokoena@students.wits.ac.za", "thabo.nkosi@students.wits.ac.za")
                db.execute("DELETE FROM email_logs WHERE to_email IN (?, ?)", demo_emails)
                db.execute("DELETE FROM otp_codes WHERE email IN (?, ?)", demo_emails)
                db.execute("DELETE FROM users WHERE email IN (?, ?) AND role = 'client'", demo_emails)
            else:
                client_count_row = db.fetchone("SELECT COUNT(*) AS cnt FROM users WHERE role = 'client'")
                if int((client_count_row or {}).get("cnt", 0)) == 0:
                    _seed_demo_clients(db, now, hash_password, DEFAULT_FACULTIES, build_case_diagnostic, draft_appeal_letter, default_submission_instructions)

            # Strip any legacy em dashes from persisted local SQLite demo records
            if not db.pg:
                em = "\u2014"
                db.execute(
                    "UPDATE cases SET case_summary_text = REPLACE(case_summary_text, ?, ' - '), appeal_letter_text = REPLACE(appeal_letter_text, ?, ' - '), compiled_instructions_text = REPLACE(compiled_instructions_text, ?, ': ') WHERE case_summary_text LIKE ? OR appeal_letter_text LIKE ? OR compiled_instructions_text LIKE ?",
                    (em, em, em, f"%{em}%", f"%{em}%", f"%{em}%"),
                )
                db.execute(
                    "UPDATE email_logs SET subject = REPLACE(subject, ?, ': '), body_text = REPLACE(body_text, ?, '-'), body_html = REPLACE(REPLACE(body_html, ?, ': '), '&mdash;', ': ') WHERE subject LIKE ? OR body_text LIKE ? OR body_html LIKE ? OR body_html LIKE '%&mdash;%'",
                    (em, em, em, f"%{em}%", f"%{em}%", f"%{em}%"),
                )

        _SCHEMA_INITIALIZED = True


def ensure_site_settings_table(db: DBConnection) -> None:
    db.execute(
        """
        CREATE TABLE IF NOT EXISTS site_settings (
            key TEXT PRIMARY KEY,
            value TEXT NOT NULL DEFAULT '',
            updated_at TEXT NOT NULL
        )
        """
    )


def get_site_settings(db: DBConnection, keys: Optional[list[str]] = None) -> dict[str, str]:
    ensure_site_settings_table(db)
    if keys:
        placeholders = ", ".join("?" for _ in keys)
        rows = db.fetchall(f"SELECT key, value FROM site_settings WHERE key IN ({placeholders})", tuple(keys))
    else:
        rows = db.fetchall("SELECT key, value FROM site_settings")
    return {str(r["key"]): str(r.get("value") or "") for r in rows}


def set_site_settings(db: DBConnection, updates: dict[str, str]) -> None:
    ensure_site_settings_table(db)
    now = utc_now_iso()
    for k, v in updates.items():
        clean_val = (v or "").strip()
        existing = db.fetchone("SELECT key FROM site_settings WHERE key = ?", (k,))
        if existing:
            db.execute("UPDATE site_settings SET value = ?, updated_at = ? WHERE key = ?", (clean_val, now, k))
        else:
            db.execute("INSERT INTO site_settings (key, value, updated_at) VALUES (?, ?, ?)", (k, clean_val, now))


def _seed_demo_clients(
    db: DBConnection,
    now: str,
    hash_password,
    faculties: dict,
    build_case_diagnostic,
    draft_appeal_letter,
    default_submission_instructions,
) -> None:
    demo_users = [
        {
            "email": "lerato.mokoena@students.wits.ac.za",
            "full_name": "Lerato Mokoena",
            "phone": "072 418 9021",
            "faculty": "Science",
            "ticket_ref": "AAD-2026-SCI-1042",
            "stage": "agent_gathering",
            "status_note": "Agent Dr. Sipho Dlamini reviewed your medical documentation gaps and sent required forms & follow-up questions.",
            "plan_tier": "tier2",
            "plan_amount_zar": 450,
            "discount_pct": 0,
            "net_amount_zar": 450,
            "payment_status": "Paid",
            "payment_ref": "YOCO-DEMO-884120",
            "paid_at": now,
            "app": {
                "studentNumber": "2489104",
                "faculty": "Science",
                "degreeName": "BSc Computer Science & Applied Mathematics",
                "yearOfStudy": "2nd Year",
                "yearsRegistered": 3,
                "minDurationN": 3,
                "overallCode": "MRNM",
                "unitCodes": ["FSUB", "FDEF"],
                "examCycle": "Normal",
                "borderlineMark47to49": True,
                "finalYearTwoCourses40": False,
                "circumstanceCategory": "Medical / Mental Health Crisis",
                "circumstanceNarrative": "Hospitalised in August 2026 for acute respiratory infection and subsequent severe anxiety; attended 4 CCDU sessions in September and October.",
                "intraYearSupport": ["CCDU Counselling", "ADU Tutorials"],
                "hasHealthForm": False,
                "hasFunding2027": True,
                "remediationPlan": "Repeat MATH2007 and COMS2014 in Semester 1 2027 with weekly ADU mentoring and bi-weekly CCDU check-ins.",
            },
            "forms": [
                {"id": "f1", "title": "Prescribed 2026–2027 Wits University Health Form", "required": True, "url": "https://www.wits.ac.za/media/wits-university/students/academic-matters/documents/wrc/University-Health-Form.pdf", "note": "Have your treating doctor or CCDU complete all 9 fields and stamp it."},
                {"id": "f2", "title": "Unofficial 2026 Academic Transcript (Self-Service PDF)", "required": True, "url": "", "note": "Download from Student Self-Service showing your exact marks and MRNM code."},
                {"id": "f3", "title": "CCDU Attendance Confirmation Letter", "required": True, "url": "", "note": "Confirms your 4 September/October 2026 sessions."},
            ],
            "questions": [
                {"id": "q1", "question": "Which exact August 2026 tests or exams were missed during your hospitalisation?", "answer": ""},
                {"id": "q2", "question": "Have you booked your doctor/CCDU appointment to stamp the official Wits University Health Form before 04 January 2027?", "answer": ""},
                {"id": "q3", "question": "Confirm the exact 2027 course codes you plan to repeat and whether you will cap your credit load.", "answer": ""},
            ],
        },
        {
            "email": "thabo.nkosi@students.wits.ac.za",
            "full_name": "Thabo Nkosi",
            "phone": "083 512 4409",
            "faculty": "CLM",
            "ticket_ref": "AAD-2026-CLM-1088",
            "stage": "final_ready",
            "status_note": "Your tailored Appeal Letter and Final Compiled Submission Pack PDF are ready. Follow the upload instructions before 06 January 2027 (24:00).",
            "plan_tier": "tier3",
            "plan_amount_zar": 650,
            "discount_pct": 0,
            "net_amount_zar": 650,
            "payment_status": "Paid",
            "payment_ref": "YOCO-DEMO-912744",
            "paid_at": now,
            "app": {
                "studentNumber": "2310472",
                "faculty": "CLM",
                "degreeName": "BCom Accounting Science",
                "yearOfStudy": "3rd Year (N+2)",
                "yearsRegistered": 5,
                "minDurationN": 3,
                "overallCode": "MRNL",
                "unitCodes": ["FAIL"],
                "examCycle": "Normal",
                "borderlineMark47to49": True,
                "finalYearTwoCourses40": True,
                "circumstanceCategory": "Family Bereavement & Financial Hardship",
                "circumstanceNarrative": "Unexpected bereavement of primary breadwinner in July 2026 coupled with temporary bursary suspension; scored 48% in ACCN3004 and passed 3 other exit modules.",
                "intraYearSupport": ["Faculty Student Advisor", "Financial Aid Office"],
                "hasHealthForm": False,
                "hasFunding2027": True,
                "remediationPlan": "Only 1 module remaining to graduate in 2027; sponsor undertaking and fee clearance confirmed in writing.",
            },
            "forms": [
                {"id": "f1", "title": "Certified Death Certificate & SAPS Relationship Affidavit", "required": True, "url": "", "note": "Verified & indexed as Annexure A."},
                {"id": "f2", "title": "Explicit 2027 Proof of Funding / Sponsor Undertaking (WRC Sec 4.10.3(m))", "required": True, "url": "", "note": "Verified & indexed as Annexure B."},
            ],
            "questions": [
                {"id": "q1", "question": "Confirm your 2027 sponsor/bursary amount and whether historical debt is cleared.", "answer": "My employer study bursary covers 100% of the remaining 2027 module fees (R18,400) and zero historical debt remains on my Wits fee statement."},
                {"id": "q2", "question": "Will a registered fellow Wits student accompany you to the WRC-2 oral hearing?", "answer": "Yes, a 4th-year BAccSci peer in good standing will accompany me as observer while I deliver the 3-minute oral statement."},
            ],
        },
    ]

    for item in demo_users:
        uid = db.insert_returning_id(
            """
            INSERT INTO users (email, full_name, password_hash, role, auth_provider, email_verified, needs_appeal_help, preferred_faculty, phone, created_at, updated_at)
            VALUES (?, ?, ?, 'client', 'email', 1, 1, ?, ?, ?, ?)
            """,
            (item["email"], item["full_name"], hash_password("Student2026!"), item["faculty"], item["phone"], now, now),
        )
        fac = faculties.get(item["faculty"], faculties["Science"])
        diag = build_case_diagnostic(item["full_name"], item["app"])
        letter = draft_appeal_letter(item["full_name"], item["email"], item["ticket_ref"], item["app"], item["questions"])
        instructions = default_submission_instructions(item["full_name"], item["ticket_ref"], item["app"])
        cid = db.insert_returning_id(
            """
            INSERT INTO cases (
                user_id, ticket_ref, stage, status_note, assigned_agent_name, assigned_agent_email, assigned_desk,
                application_json, case_summary_text, plan_tier, plan_amount_zar, discount_pct, voucher_code,
                net_amount_zar, payment_status, payment_ref, paid_at, agent_forms_json, agent_questions_json,
                appeal_letter_text, compiled_instructions_text, final_ready_at, created_at, updated_at
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                uid,
                item["ticket_ref"],
                item["stage"],
                item["status_note"],
                fac["lead_agent"],
                fac["agent_email"],
                fac["desk_name"],
                json.dumps(item["app"]),
                diag["summary_text"],
                item["plan_tier"],
                item["plan_amount_zar"],
                item["discount_pct"],
                item["net_amount_zar"],
                item["payment_status"],
                item["payment_ref"],
                item["paid_at"],
                json.dumps(item["forms"]),
                json.dumps(item["questions"]),
                letter,
                instructions,
                now if item["stage"] == "final_ready" else "",
                now,
                now,
            ),
        )
        db.execute(
            """
            INSERT INTO case_messages (case_id, sender_role, sender_name, body, created_at)
            VALUES (?, 'agent', ?, ?, ?)
            """,
            (cid, fac["lead_agent"], item["status_note"], now),
        )
