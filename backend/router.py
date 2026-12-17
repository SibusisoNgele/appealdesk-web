import base64
import json
import mimetypes
import re
from typing import Any, Optional
from urllib.parse import parse_qs, unquote, urlparse

from backend.auth import (
    ADMIN_COOKIE_NAME,
    CLIENT_COOKIE_NAME,
    create_session_token,
    generate_otp,
    hash_otp,
    hash_password,
    is_otp_expired,
    make_set_cookie_header,
    normalize_otp_input,
    parse_cookies,
    verify_google_id_token,
    verify_password,
    verify_session_token,
)
from backend.case_engine import (
    DEFAULT_FACULTIES,
    PLANS,
    STAGE_BY_KEY,
    STAGES,
    build_case_diagnostic,
    calculate_plan_pricing,
    default_agent_forms,
    default_agent_questions,
    default_submission_instructions,
    draft_appeal_letter,
    generate_ticket_ref,
)
from backend.config import (
    ROOT_DIR,
    get_admin_diagnostics,
    get_mail_config,
    get_public_config,
    get_require_email_otp,
    get_yoco_config,
    invalidate_db_settings_cache,
    is_production,
    sync_local_dotenv,
)
from backend.db import DBConnection, ensure_initialized, is_postgres, set_site_settings, utc_now_iso
from backend.mailer import (
    send_admin_test_email,
    send_agent_contact_email,
    send_case_understanding_email,
    send_email,
    send_final_package_email,
    send_otp_email,
    send_payment_confirmed_email,
    send_welcome_email,
)
from backend.payments import (
    create_yoco_checkout,
    fetch_yoco_checkout_status,
    register_yoco_webhook,
    verify_yoco_secret_key,
    verify_yoco_webhook_signature,
)
from backend.pdf_generator import generate_case_pdf

MAX_UPLOAD_BYTES = 5 * 1024 * 1024  # 5 MB per uploaded document
MAX_OTP_ATTEMPTS = 5
_EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]{2,}$")


def _safe_json(text: Optional[str], fallback: Any) -> Any:
    if not text:
        return fallback
    try:
        return json.loads(text)
    except Exception:
        return fallback


def _get_origin(headers) -> str:
    raw_proto = headers.get("X-Forwarded-Proto") or "http"
    proto = raw_proto.split(",")[0].strip().lower() or "http"
    raw_host = headers.get("X-Forwarded-Host") or headers.get("Host") or "localhost:8000"
    host = raw_host.split(",")[0].strip() or "localhost:8000"
    if host.startswith("127.0.0.1:"):
        host = "localhost:" + host.split(":", 1)[1]
    elif host == "127.0.0.1":
        host = "localhost"
    return f"{proto}://{host}"


def _is_https(headers) -> bool:
    raw_proto = headers.get("X-Forwarded-Proto") or ""
    proto = raw_proto.split(",")[0].strip().lower()
    if proto == "https":
        return True
    return False


def _is_email_otp_enforced() -> bool:
    mode = get_require_email_otp()
    if mode == "true":
        return True
    if mode == "false":
        return False
    return bool(get_mail_config().get("configured"))


def _send_json(handler, status: int, data: dict, cookies: Optional[list[str]] = None) -> None:
    body = json.dumps(data, default=str).encode("utf-8")
    handler.send_response(status)
    handler.send_header("Content-Type", "application/json; charset=utf-8")
    handler.send_header("Cache-Control", "no-store")
    handler.send_header("Content-Length", str(len(body)))
    for c in (cookies or []):
        handler.send_header("Set-Cookie", c)
    handler.end_headers()
    handler.wfile.write(body)


def _send_bytes(handler, status: int, data: bytes, content_type: str, filename: str = "", inline: bool = False) -> None:
    handler.send_response(status)
    handler.send_header("Content-Type", content_type)
    handler.send_header("Cache-Control", "no-store")
    if filename:
        safe_name = re.sub(r'[^A-Za-z0-9._-]', "_", filename)
        disp = "inline" if inline else "attachment"
        handler.send_header("Content-Disposition", f'{disp}; filename="{safe_name}"')
    handler.send_header("Content-Length", str(len(data)))
    handler.end_headers()
    handler.wfile.write(data)


def _read_body_bytes(handler) -> bytes:
    length = int(handler.headers.get("Content-Length", 0) or 0)
    if length <= 0:
        return b""
    if length > 12 * 1024 * 1024:
        raise ValueError("Request payload too large (max 12MB).")
    return handler.rfile.read(length)


def _read_json_body(handler) -> dict:
    raw = _read_body_bytes(handler)
    if not raw:
        return {}
    try:
        return json.loads(raw.decode("utf-8"))
    except Exception as exc:
        raise ValueError("Invalid JSON request body.") from exc


def _get_session_user(handler, db: DBConnection, role: str) -> Optional[dict]:
    cookies = parse_cookies(handler.headers.get("Cookie", ""))
    cookie_name = ADMIN_COOKIE_NAME if role == "admin" else CLIENT_COOKIE_NAME
    token = cookies.get(cookie_name, "")
    if not token:
        auth_hdr = handler.headers.get("Authorization", "")
        if auth_hdr.startswith("Bearer "):
            token = auth_hdr[7:].strip()
    payload = verify_session_token(token, required_role=role)
    if not payload:
        return None
    user = db.fetchone(
        "SELECT id, email, full_name, role, auth_provider, email_verified, needs_appeal_help, preferred_faculty, phone, created_at FROM users WHERE id = ? AND role = ?",
        (int(payload["uid"]), role),
    )
    return user


def _ensure_case_for_client(db: DBConnection, user: dict) -> dict:
    case_row = db.fetchone("SELECT * FROM cases WHERE user_id = ?", (user["id"],))
    if case_row:
        return case_row
    fac_key = user.get("preferred_faculty") or "Science"
    fac = DEFAULT_FACULTIES.get(fac_key, DEFAULT_FACULTIES["Science"])
    ticket_ref = generate_ticket_ref(fac_key)
    now = utc_now_iso()
    initial_app = {"faculty": user["preferred_faculty"]} if user.get("preferred_faculty") else {}
    cid = db.insert_returning_id(
        """
        INSERT INTO cases (
            user_id, ticket_ref, stage, status_note, assigned_agent_name, assigned_agent_email, assigned_desk,
            application_json, case_summary_text, created_at, updated_at
        )
        VALUES (?, ?, 'account_created', ?, 'Pending Plan Selection', ?, ?, ?, '', ?, ?)
        """,
        (
            user["id"],
            ticket_ref,
            "Account ready. Complete your appeal application to receive your personalized case review.",
            fac["agent_email"],
            fac["desk_name"],
            json.dumps(initial_app),
            now,
            now,
        ),
    )
    db.execute(
        "INSERT INTO case_messages (case_id, sender_role, sender_name, body, created_at) VALUES (?, 'system', 'Academic Appeal Desk', ?, ?)",
        (cid, f"Case profile {ticket_ref} created. Complete your comprehensive appeal application to begin.", now),
    )
    return db.fetchone("SELECT * FROM cases WHERE id = ?", (cid,))


def _serialize_case_bundle(db: DBConnection, user: dict, case_row: dict, include_admin_emails: bool = False) -> dict:
    app = _safe_json(case_row.get("application_json"), {})
    forms = _safe_json(case_row.get("agent_forms_json"), [])
    questions = _safe_json(case_row.get("agent_questions_json"), [])
    stage_meta = STAGE_BY_KEY.get(case_row.get("stage"), STAGES[0])

    messages = db.fetchall(
        "SELECT id, sender_role, sender_name, body, created_at FROM case_messages WHERE case_id = ? ORDER BY id ASC",
        (case_row["id"],),
    )
    files = db.fetchall(
        "SELECT id, uploaded_by_role, uploader_name, category, filename, mime_type, size_bytes, created_at FROM case_files WHERE case_id = ? ORDER BY id DESC",
        (case_row["id"],),
    )
    uploaded_cats = {str(f.get("category") or "client_upload") for f in files}
    diag = build_case_diagnostic(user.get("full_name") or "Student", app, uploaded_categories=uploaded_cats)
    emails = db.fetchall(
        "SELECT id, to_email, subject, template_key, body_html, body_text, attachment_name, delivery_status, error_message, created_at FROM email_logs WHERE user_id = ? OR case_id = ? ORDER BY id DESC LIMIT 25",
        (user["id"], case_row["id"]),
    )

    is_paid = case_row.get("payment_status") in ("Paid", "Waiver Applied")
    can_download_full_pack = bool(is_paid and (case_row.get("plan_tier") != "tier1" or case_row.get("stage") == "final_ready"))
    expose_drafts = bool(include_admin_emails or can_download_full_pack)
    return {
        "user": {
            "id": user["id"],
            "email": user["email"],
            "full_name": user["full_name"],
            "role": user["role"],
            "auth_provider": user.get("auth_provider", "email"),
            "email_verified": bool(user.get("email_verified")),
            "needs_appeal_help": bool(user.get("needs_appeal_help", 1)),
            "preferred_faculty": user.get("preferred_faculty") or "Science",
            "phone": user.get("phone") or "",
            "created_at": user.get("created_at", ""),
        },
        "case": {
            "id": case_row["id"],
            "ticket_ref": case_row["ticket_ref"],
            "stage": case_row["stage"],
            "stage_order": stage_meta["order"],
            "stage_label": stage_meta["label"],
            "stage_desc": stage_meta["desc"],
            "status_note": case_row.get("status_note") or "",
            "assigned_agent_name": case_row.get("assigned_agent_name") or diag["lead_agent"],
            "assigned_agent_email": case_row.get("assigned_agent_email") or diag["agent_email"],
            "assigned_desk": case_row.get("assigned_desk") or diag["desk_name"],
            "application": app,
            "diagnostic": diag,
            "case_summary_text": case_row.get("case_summary_text") or diag["summary_text"],
            "plan_tier": case_row.get("plan_tier") or "",
            "plan_amount_zar": int(case_row.get("plan_amount_zar") or 0),
            "discount_pct": int(case_row.get("discount_pct") or 0),
            "voucher_code": case_row.get("voucher_code") or "",
            "net_amount_zar": int(case_row.get("net_amount_zar") or 0),
            "payment_status": case_row.get("payment_status") or "Unpaid",
            "is_paid": is_paid,
            "can_download_full_pack": can_download_full_pack,
            "yoco_checkout_id": case_row.get("yoco_checkout_id") or "",
            "payment_ref": case_row.get("payment_ref") or "",
            "paid_at": case_row.get("paid_at") or "",
            "agent_forms": forms,
            "agent_questions": questions,
            "appeal_letter_text": (case_row.get("appeal_letter_text") or "") if expose_drafts else "",
            "compiled_instructions_text": (case_row.get("compiled_instructions_text") or "") if expose_drafts else "",
            "final_ready_at": case_row.get("final_ready_at") or "",
            "created_at": case_row.get("created_at") or "",
            "updated_at": case_row.get("updated_at") or "",
        },
        "stages": STAGES,
        "plans": list(PLANS.values()),
        "faculties": DEFAULT_FACULTIES,
        "messages": messages,
        "files": files,
        "emails": emails,
    }


def _complete_payment_and_connect_agent(
    db: DBConnection,
    user: dict,
    case_row: dict,
    payment_ref: str,
    payment_status: str,
    base_url: str,
) -> dict:
    app = _safe_json(case_row.get("application_json"), {})
    fac_key = app.get("faculty") or user.get("preferred_faculty") or "Science"
    fac = DEFAULT_FACULTIES.get(fac_key, DEFAULT_FACULTIES["Science"])
    plan = PLANS.get(case_row.get("plan_tier") or "tier2", PLANS["tier2"])
    now = utc_now_iso()

    existing_forms = _safe_json(case_row.get("agent_forms_json"), [])
    existing_qs = _safe_json(case_row.get("agent_questions_json"), [])
    forms_to_save = existing_forms if isinstance(existing_forms, list) else []
    qs_to_save = existing_qs if isinstance(existing_qs, list) else []

    status_note = f"Payment cleared ({payment_ref}). Connected with {fac['lead_agent']} ({fac['desk_name']}), who will review your case and guide your appeal."
    next_stage = case_row.get("stage")
    if STAGE_BY_KEY.get(next_stage, STAGES[0])["order"] < 4:
        next_stage = "payment_confirmed"

    db.execute(
        """
        UPDATE cases
        SET payment_status = ?, payment_ref = ?, paid_at = ?, stage = ?, status_note = ?,
            assigned_agent_name = ?, assigned_agent_email = ?, assigned_desk = ?,
            agent_forms_json = ?, agent_questions_json = ?, updated_at = ?
        WHERE id = ?
        """,
        (
            payment_status,
            payment_ref,
            now,
            next_stage,
            status_note,
            fac["lead_agent"],
            fac["agent_email"],
            fac["desk_name"],
            json.dumps(forms_to_save),
            json.dumps(qs_to_save),
            now,
            case_row["id"],
        ),
    )
    db.execute(
        "INSERT INTO case_messages (case_id, sender_role, sender_name, body, created_at) VALUES (?, 'system', 'Billing & Desk Dispatch', ?, ?)",
        (case_row["id"], status_note, now),
    )

    email_info = send_payment_confirmed_email(
        db=db,
        to_email=user["email"],
        full_name=user["full_name"],
        ticket_ref=case_row["ticket_ref"],
        plan_name=plan["name"],
        net_zar=int(case_row.get("net_amount_zar") or 0),
        payment_ref=payment_ref,
        agent_name=fac["lead_agent"],
        desk_name=fac["desk_name"],
        user_id=user["id"],
        case_id=case_row["id"],
        base_url=base_url,
    )
    return email_info


_PUBLIC_STATIC_FILES = {"index.html", "admin.html", "manifest.webmanifest", "robots.txt", "sitemap.xml"}
_PUBLIC_STATIC_DIRS = ("css/", "js/", "assets/")


def _try_serve_static_on_vercel(handler, path: str) -> bool:
    """Safely serve public frontend files if Vercel routes root/static paths into api/index.py."""
    rel = unquote(path.lstrip("/"))
    if rel == "":
        rel = "index.html"
    elif rel == "admin":
        rel = "admin.html"

    allowed = (rel in _PUBLIC_STATIC_FILES) or any(rel.startswith(p) for p in _PUBLIC_STATIC_DIRS)
    if not allowed or ".." in rel:
        return False

    target = (ROOT_DIR / rel).resolve()
    root_resolved = ROOT_DIR.resolve()
    if not target.is_file():
        return False
    try:
        target.relative_to(root_resolved)
    except ValueError:
        return False

    ctype, _ = mimetypes.guess_type(str(target))
    if not ctype:
        ctype = "application/octet-stream"
    if ctype.startswith("text/") or ctype in ("application/javascript", "application/json", "image/svg+xml"):
        ctype = f"{ctype}; charset=utf-8"

    data = target.read_bytes()
    handler.send_response(200)
    handler.send_header("Content-Type", ctype)
    handler.send_header("Referrer-Policy", "no-referrer-when-downgrade")
    handler.send_header("Cross-Origin-Opener-Policy", "same-origin-allow-popups")
    handler.send_header("Cache-Control", "public, max-age=60" if rel.startswith("assets/") else "no-cache")
    handler.send_header("Content-Length", str(len(data)))
    handler.end_headers()
    handler.wfile.write(data)
    return True


def handle_api_request(handler, method: str) -> None:
    """Unified HTTP API router shared by local dev-server.py and Vercel api/index.py."""
    ensure_initialized()
    parsed = urlparse(handler.path)
    query = parse_qs(parsed.query)
    raw_path = (query.get("__path") or [parsed.path])[0]
    path = raw_path.rstrip("/") or "/"
    origin = _get_origin(handler.headers)
    is_https = _is_https(handler.headers)

    try:
        # Block any direct /backend/* requests on Vercel
        if path.startswith("/backend"):
            return _send_json(handler, 403, {"ok": False, "error": "Forbidden"})

        # Serve public frontend pages/assets safely if routed into api/index.py on Vercel
        if method == "GET" and not path.startswith("/api"):
            if _try_serve_static_on_vercel(handler, path):
                return

        # ------------------------------------------------------------------
        # PUBLIC HEALTH & CONFIG
        # ------------------------------------------------------------------
        if method == "GET" and path == "/api/health":
            return _send_json(handler, 200, {"ok": True, "config": get_public_config()})

        if method == "GET" and path == "/api/config/public":
            return _send_json(handler, 200, {"ok": True, **get_public_config(), "plans": list(PLANS.values()), "stages": STAGES})

        # ------------------------------------------------------------------
        # YOCO WEBHOOK (RAW BODY SIGNATURE + API VERIFICATION)
        # ------------------------------------------------------------------
        if method == "POST" and path == "/api/webhooks/yoco":
            raw_body = _read_body_bytes(handler)
            yoco_cfg = get_yoco_config()
            if not yoco_cfg["configured"]:
                return _send_json(handler, 400, {"ok": False, "error": "Yoco gateway is not configured."})

            wh_id = handler.headers.get("webhook-id", "")
            wh_ts = handler.headers.get("webhook-timestamp", "")
            wh_sig = handler.headers.get("webhook-signature", "")
            sig_verified = False
            if yoco_cfg["webhook_configured"]:
                if not verify_yoco_webhook_signature(raw_body, wh_id, wh_ts, wh_sig):
                    return _send_json(handler, 400, {"ok": False, "error": "Invalid Yoco webhook signature."})
                sig_verified = True

            event = json.loads(raw_body.decode("utf-8"))
            if event.get("type") == "payment.succeeded":
                payload = event.get("payload") or {}
                meta = payload.get("metadata") or {}
                checkout_id = meta.get("checkoutId") or payload.get("checkoutId") or ""
                case_id_str = str(meta.get("caseId") or "")
                with DBConnection() as db:
                    case_row = None
                    if case_id_str.isdigit() and int(case_id_str) > 0:
                        case_row = db.fetchone("SELECT * FROM cases WHERE id = ?", (int(case_id_str),))
                    if not case_row and checkout_id:
                        case_row = db.fetchone("SELECT * FROM cases WHERE yoco_checkout_id = ?", (checkout_id,))
                    if case_row and case_row.get("payment_status") != "Paid":
                        stored_chk_id = (case_row.get("yoco_checkout_id") or checkout_id or "").strip()
                        ref = payload.get("id") or stored_chk_id or f"YOCO-{case_row['id']}"
                        if not sig_verified:
                            if not stored_chk_id:
                                return _send_json(handler, 400, {"ok": False, "error": "Cannot verify unsigned webhook without checkout ID."})
                            chk = fetch_yoco_checkout_status(stored_chk_id)
                            if not chk.get("completed"):
                                return _send_json(handler, 400, {"ok": False, "error": "Checkout status not completed on Yoco."})
                            ref = chk.get("payment_id") or ref
                        user = db.fetchone("SELECT * FROM users WHERE id = ?", (case_row["user_id"],))
                        if user:
                            _complete_payment_and_connect_agent(db, user, case_row, ref, "Paid", origin)
            return _send_json(handler, 200, {"received": True})

        # ------------------------------------------------------------------
        # CLIENT AUTH: REGISTER, OTP VERIFY, RESEND, GOOGLE, LOGIN, RESET
        # ------------------------------------------------------------------
        if method == "POST" and path == "/api/auth/register":
            if is_production() and bool(re.search(r"vercel", origin, re.I) or True) and (not is_postgres()) and bool(__import__("os").environ.get("VERCEL")):
                return _send_json(
                    handler,
                    503,
                    {
                        "ok": False,
                        "error": "Database connection is not configured yet. Connect PostgreSQL (DATABASE_URL or POSTGRES_URL) in Vercel Settings to enable live customer accounts.",
                    },
                )

            body = _read_json_body(handler)
            full_name = (body.get("fullName") or body.get("full_name") or "").strip()
            email = (body.get("email") or "").strip().lower()
            password = body.get("password") or ""
            faculty = (body.get("faculty") or "Science").strip()
            phone = (body.get("phone") or "").strip()
            needs_help = 1 if body.get("needsAppealHelp", True) else 0

            if not full_name or len(full_name) < 2 or len(full_name) > 120:
                return _send_json(handler, 400, {"ok": False, "error": "Please enter your full name (at least 2 characters)."})
            if not email or len(email) > 180 or not _EMAIL_RE.match(email):
                return _send_json(handler, 400, {"ok": False, "error": "Please enter a valid email address."})
            if len(password) < 6:
                return _send_json(handler, 400, {"ok": False, "error": "Password must be at least 6 characters long."})
            if len(password) > 128:
                return _send_json(handler, 400, {"ok": False, "error": "Password is too long (maximum 128 characters)."})
            if faculty not in DEFAULT_FACULTIES:
                faculty = "Science"

            use_otp = _is_email_otp_enforced()
            otp_mode = get_require_email_otp()
            now = utc_now_iso()

            with DBConnection() as db:
                existing = db.fetchone("SELECT id, email_verified, role FROM users WHERE email = ?", (email,))
                if existing and existing.get("role") == "admin":
                    return _send_json(handler, 409, {"ok": False, "error": "This email is reserved. Please register with your personal or student email address."})
                if existing and existing.get("email_verified"):
                    return _send_json(handler, 409, {"ok": False, "error": "An account with this email already exists. Please sign in or reset your password."})

                pw_hash = hash_password(password)
                verified_flag = 0 if use_otp else 1

                if existing:
                    uid = existing["id"]
                    db.execute(
                        "UPDATE users SET full_name = ?, password_hash = ?, email_verified = ?, preferred_faculty = ?, phone = ?, needs_appeal_help = ?, updated_at = ? WHERE id = ?",
                        (full_name, pw_hash, verified_flag, faculty, phone, needs_help, now, uid),
                    )
                else:
                    uid = db.insert_returning_id(
                        """
                        INSERT INTO users (email, full_name, password_hash, role, auth_provider, email_verified, needs_appeal_help, preferred_faculty, phone, created_at, updated_at)
                        VALUES (?, ?, ?, 'client', 'email', ?, ?, ?, ?, ?, ?)
                        """,
                        (email, full_name, pw_hash, verified_flag, needs_help, faculty, phone, now, now),
                    )

                # Mode A: Email OTP verification is active
                if use_otp:
                    db.execute("UPDATE otp_codes SET used = 1 WHERE email = ? AND purpose = 'signup'", (email,))
                    otp_code, otp_hash, expires_at = generate_otp()
                    db.execute(
                        "INSERT INTO otp_codes (email, purpose, code_hash, expires_at, used, attempts, created_at) VALUES (?, 'signup', ?, ?, 0, 0, ?)",
                        (email, otp_hash, expires_at, now),
                    )
                    email_res = send_otp_email(db, email, full_name, otp_code, purpose="signup", user_id=uid)
                    if not email_res.get("sent_ok"):
                        if otp_mode == "true":
                            return _send_json(
                                handler,
                                503,
                                {
                                    "ok": False,
                                    "error": "We could not deliver a verification code to your email right now. Please check your email address or try again in a moment.",
                                },
                            )
                        # In 'auto' mode, if outbound SMTP temporarily fails, activate the account directly so the customer is never locked out
                        db.execute("UPDATE users SET email_verified = 1, updated_at = ? WHERE id = ?", (now, uid))
                        use_otp = False
                    else:
                        return _send_json(
                            handler,
                            200,
                            {
                                "ok": True,
                                "email": email,
                                "requiresOtp": True,
                                "emailDelivery": email_res["delivery_status"],
                                "message": f"We sent a 6-digit verification code to {email}. Enter it below to activate your account.",
                            },
                        )

                # Mode B: Instant verified account creation (no OTP wall)
                user = db.fetchone("SELECT * FROM users WHERE id = ?", (uid,))
                case_row = _ensure_case_for_client(db, user)
                welcome_res = send_welcome_email(db, user["email"], user["full_name"], case_row["ticket_ref"], user["id"], case_row["id"], origin)
                bundle = _serialize_case_bundle(db, user, case_row)

            token = create_session_token(user["id"], user["email"], "client")
            cookie = make_set_cookie_header(CLIENT_COOKIE_NAME, token, secure=is_https)
            return _send_json(
                handler,
                200,
                {
                    "ok": True,
                    "email": email,
                    "requiresOtp": False,
                    "authenticated": True,
                    "welcomeEmailDelivery": welcome_res["delivery_status"],
                    "message": "Account created! Complete your appeal form below to get your case review.",
                    "profile": bundle,
                },
                cookies=[cookie],
            )

        if method == "POST" and path == "/api/auth/resend-otp":
            body = _read_json_body(handler)
            email = (body.get("email") or "").strip().lower()
            purpose = "reset" if body.get("purpose") == "reset" else "signup"
            if not email or not _EMAIL_RE.match(email):
                return _send_json(handler, 400, {"ok": False, "error": "Please enter a valid email address."})
            now = utc_now_iso()
            with DBConnection() as db:
                user = db.fetchone("SELECT id, full_name, email FROM users WHERE email = ? AND role = 'client'", (email,))
                if not user:
                    return _send_json(handler, 404, {"ok": False, "error": "No account found for that email address."})
                db.execute("UPDATE otp_codes SET used = 1 WHERE email = ? AND purpose = ?", (email, purpose))
                otp_code, otp_hash, expires_at = generate_otp()
                db.execute(
                    "INSERT INTO otp_codes (email, purpose, code_hash, expires_at, used, attempts, created_at) VALUES (?, ?, ?, ?, 0, 0, ?)",
                    (email, purpose, otp_hash, expires_at, now),
                )
                email_res = send_otp_email(db, email, user["full_name"], otp_code, purpose=purpose, user_id=user["id"])
            if not email_res.get("sent_ok"):
                return _send_json(
                    handler,
                    503,
                    {"ok": False, "error": "Could not send verification email right now. Please try again shortly."},
                )
            return _send_json(
                handler,
                200,
                {
                    "ok": True,
                    "emailDelivery": email_res["delivery_status"],
                    "message": f"A new 6-digit verification code has been sent to {email}.",
                },
            )

        if method == "POST" and path == "/api/auth/verify-otp":
            body = _read_json_body(handler)
            email = (body.get("email") or "").strip().lower()
            otp = normalize_otp_input(body.get("otp") or "")
            if not email or len(otp) != 6 or not otp.isdigit():
                return _send_json(handler, 400, {"ok": False, "error": "Please enter your email and 6-digit verification code."})

            now = utc_now_iso()
            with DBConnection() as db:
                otp_row = db.fetchone(
                    "SELECT * FROM otp_codes WHERE email = ? AND purpose = 'signup' AND used = 0 ORDER BY id DESC LIMIT 1",
                    (email,),
                )
                if not otp_row or is_otp_expired(otp_row["expires_at"]):
                    return _send_json(handler, 400, {"ok": False, "error": "This verification code has expired. Click Resend Code to get a new 6-digit code."})
                attempts = int(otp_row.get("attempts") or 0)
                if attempts >= MAX_OTP_ATTEMPTS:
                    db.execute("UPDATE otp_codes SET used = 1 WHERE id = ?", (otp_row["id"],))
                    return _send_json(handler, 429, {"ok": False, "error": "Too many incorrect attempts. Click Resend Code to request a fresh 6-digit code."})
                if otp_row["code_hash"] != hash_otp(otp):
                    new_attempts = attempts + 1
                    db.execute(
                        "UPDATE otp_codes SET attempts = ?, used = ? WHERE id = ?",
                        (new_attempts, 1 if new_attempts >= MAX_OTP_ATTEMPTS else 0, otp_row["id"]),
                    )
                    return _send_json(handler, 400, {"ok": False, "error": "Incorrect 6-digit verification code. Please check your email and try again."})

                db.execute("UPDATE otp_codes SET used = 1 WHERE id = ?", (otp_row["id"],))
                db.execute("UPDATE users SET email_verified = 1, updated_at = ? WHERE email = ?", (now, email))
                user = db.fetchone("SELECT * FROM users WHERE email = ? AND role = 'client'", (email,))
                if not user:
                    return _send_json(handler, 404, {"ok": False, "error": "Account not found. Please create your account again."})
                case_row = _ensure_case_for_client(db, user)
                welcome_res = send_welcome_email(db, user["email"], user["full_name"], case_row["ticket_ref"], user["id"], case_row["id"], origin)
                bundle = _serialize_case_bundle(db, user, case_row)

            token = create_session_token(user["id"], user["email"], "client")
            cookie = make_set_cookie_header(CLIENT_COOKIE_NAME, token, secure=is_https)
            return _send_json(
                handler,
                200,
                {
                    "ok": True,
                    "message": "Account verified! Complete your appeal form below to get started.",
                    "welcomeEmailDelivery": welcome_res["delivery_status"],
                    "profile": bundle,
                },
                cookies=[cookie],
            )

        if method == "POST" and path == "/api/auth/google":
            body = _read_json_body(handler)
            credential = (body.get("credential") or "").strip()
            raw_faculty = (body.get("faculty") or "").strip()
            faculty = raw_faculty if raw_faculty in DEFAULT_FACULTIES else ""
            try:
                g_info = verify_google_id_token(credential)
            except ValueError as exc:
                return _send_json(handler, 400, {"ok": False, "error": str(exc)})

            email = g_info["email"]
            full_name = g_info["full_name"]
            google_sub = g_info["google_sub"]
            now = utc_now_iso()
            is_new_user = False

            with DBConnection() as db:
                user = db.fetchone("SELECT * FROM users WHERE email = ?", (email,))
                if user and user.get("role") == "admin":
                    return _send_json(handler, 403, {"ok": False, "error": "Please sign into the dedicated Admin Portal at /admin."})
                if not user:
                    is_new_user = True
                    uid = db.insert_returning_id(
                        """
                        INSERT INTO users (email, full_name, password_hash, role, auth_provider, google_sub, email_verified, needs_appeal_help, preferred_faculty, created_at, updated_at)
                        VALUES (?, ?, '', 'client', 'google', ?, 1, 1, ?, ?, ?)
                        """,
                        (email, full_name, google_sub, faculty, now, now),
                    )
                    user = db.fetchone("SELECT * FROM users WHERE id = ?", (uid,))
                else:
                    db.execute(
                        "UPDATE users SET email_verified = 1, google_sub = ?, updated_at = ? WHERE id = ?",
                        (google_sub, now, user["id"]),
                    )
                    user = db.fetchone("SELECT * FROM users WHERE id = ?", (user["id"],))

                case_row = _ensure_case_for_client(db, user)
                if is_new_user:
                    send_welcome_email(db, user["email"], user["full_name"], case_row["ticket_ref"], user["id"], case_row["id"], origin)
                bundle = _serialize_case_bundle(db, user, case_row)

            token = create_session_token(user["id"], user["email"], "client")
            cookie = make_set_cookie_header(CLIENT_COOKIE_NAME, token, secure=is_https)
            return _send_json(
                handler,
                200,
                {
                    "ok": True,
                    "isNewUser": is_new_user,
                    "message": "Welcome! Your Google account is connected and your Welcome Email has been sent." if is_new_user else "Signed in with Google.",
                    "profile": bundle,
                },
                cookies=[cookie],
            )

        if method == "POST" and path == "/api/auth/login":
            body = _read_json_body(handler)
            email = (body.get("email") or "").strip().lower()
            password = body.get("password") or ""
            now = utc_now_iso()
            with DBConnection() as db:
                user = db.fetchone("SELECT * FROM users WHERE email = ? AND role = 'client'", (email,))
                if not user or not verify_password(password, user.get("password_hash") or ""):
                    if user and user.get("auth_provider") == "google" and not user.get("password_hash"):
                        return _send_json(handler, 401, {"ok": False, "error": "This account was created with Google Sign-In. Please sign in with Google or reset your password."})
                    return _send_json(handler, 401, {"ok": False, "error": "Incorrect email or password."})
                if not user.get("email_verified"):
                    if _is_email_otp_enforced():
                        db.execute("UPDATE otp_codes SET used = 1 WHERE email = ? AND purpose = 'signup'", (email,))
                        otp_code, otp_hash, expires_at = generate_otp()
                        db.execute(
                            "INSERT INTO otp_codes (email, purpose, code_hash, expires_at, used, attempts, created_at) VALUES (?, 'signup', ?, ?, 0, 0, ?)",
                            (email, otp_hash, expires_at, now),
                        )
                        email_res = send_otp_email(db, email, user["full_name"], otp_code, purpose="signup", user_id=user["id"])
                        if email_res.get("sent_ok"):
                            return _send_json(
                                handler,
                                403,
                                {
                                    "ok": False,
                                    "requiresOtp": True,
                                    "email": email,
                                    "error": f"Please verify your email. We just sent a fresh 6-digit verification code to {email}.",
                                },
                            )
                    # When OTP email is not enforced, activate on valid password login
                    db.execute("UPDATE users SET email_verified = 1, updated_at = ? WHERE id = ?", (now, user["id"]))
                    user["email_verified"] = 1
                case_row = _ensure_case_for_client(db, user)
                if case_row.get("payment_status") == "Pending Yoco" and case_row.get("yoco_checkout_id"):
                    chk = fetch_yoco_checkout_status(case_row["yoco_checkout_id"])
                    if chk.get("completed"):
                        _complete_payment_and_connect_agent(db, user, case_row, chk["payment_id"], "Paid", origin)
                        case_row = db.fetchone("SELECT * FROM cases WHERE id = ?", (case_row["id"],))
                bundle = _serialize_case_bundle(db, user, case_row)

            token = create_session_token(user["id"], user["email"], "client")
            cookie = make_set_cookie_header(CLIENT_COOKIE_NAME, token, secure=is_https)
            return _send_json(handler, 200, {"ok": True, "profile": bundle}, cookies=[cookie])

        if method == "POST" and path == "/api/auth/logout":
            cookie = make_set_cookie_header(CLIENT_COOKIE_NAME, "", max_age=0, secure=is_https)
            return _send_json(handler, 200, {"ok": True}, cookies=[cookie])

        if method == "GET" and path == "/api/auth/me":
            with DBConnection() as db:
                user = _get_session_user(handler, db, "client")
                if not user:
                    return _send_json(handler, 200, {"ok": True, "authenticated": False, "profile": None})
                case_row = _ensure_case_for_client(db, user)
                if case_row.get("payment_status") == "Pending Yoco" and case_row.get("yoco_checkout_id"):
                    chk = fetch_yoco_checkout_status(case_row["yoco_checkout_id"])
                    if chk.get("completed"):
                        _complete_payment_and_connect_agent(db, user, case_row, chk["payment_id"], "Paid", origin)
                        case_row = db.fetchone("SELECT * FROM cases WHERE id = ?", (case_row["id"],))
                bundle = _serialize_case_bundle(db, user, case_row)
            return _send_json(handler, 200, {"ok": True, "authenticated": True, "profile": bundle})

        if method == "POST" and path == "/api/auth/forgot-password":
            body = _read_json_body(handler)
            email = (body.get("email") or "").strip().lower()
            if not email or not _EMAIL_RE.match(email):
                return _send_json(handler, 400, {"ok": False, "error": "Please enter a valid account email address."})

            mail_cfg = get_mail_config()
            if not mail_cfg["configured"]:
                return _send_json(
                    handler,
                    503,
                    {
                        "ok": False,
                        "error": "Password reset email service is not active yet. Please contact support@appealdesk.co.za for immediate password assistance.",
                    },
                )

            now = utc_now_iso()
            delivery = "not_sent"
            with DBConnection() as db:
                user = db.fetchone("SELECT id, full_name, email FROM users WHERE email = ? AND role = 'client'", (email,))
                if user:
                    db.execute("UPDATE otp_codes SET used = 1 WHERE email = ? AND purpose = 'reset'", (email,))
                    otp_code, otp_hash, expires_at = generate_otp()
                    db.execute(
                        "INSERT INTO otp_codes (email, purpose, code_hash, expires_at, used, attempts, created_at) VALUES (?, 'reset', ?, ?, 0, 0, ?)",
                        (email, otp_hash, expires_at, now),
                    )
                    res = send_otp_email(db, email, user["full_name"], otp_code, purpose="reset", user_id=user["id"])
                    delivery = res["delivery_status"]
                    if not res.get("sent_ok"):
                        return _send_json(
                            handler,
                            503,
                            {"ok": False, "error": "We could not send the password reset email right now. Please try again shortly."},
                        )
            return _send_json(
                handler,
                200,
                {
                    "ok": True,
                    "emailDelivery": delivery,
                    "message": f"If an account exists for {email}, a 6-digit password reset code has been sent to your inbox.",
                },
            )

        if method == "POST" and path == "/api/auth/reset-password":
            body = _read_json_body(handler)
            email = (body.get("email") or "").strip().lower()
            otp = normalize_otp_input(body.get("otp") or "")
            new_pw = body.get("newPassword") or body.get("password") or ""
            if not email or len(otp) != 6 or not otp.isdigit():
                return _send_json(handler, 400, {"ok": False, "error": "Please enter your email and 6-digit reset code."})
            if len(new_pw) < 6:
                return _send_json(handler, 400, {"ok": False, "error": "New password must be at least 6 characters long."})
            if len(new_pw) > 128:
                return _send_json(handler, 400, {"ok": False, "error": "Password is too long (maximum 128 characters)."})
            now = utc_now_iso()
            with DBConnection() as db:
                otp_row = db.fetchone(
                    "SELECT * FROM otp_codes WHERE email = ? AND purpose = 'reset' AND used = 0 ORDER BY id DESC LIMIT 1",
                    (email,),
                )
                if not otp_row or is_otp_expired(otp_row["expires_at"]):
                    return _send_json(handler, 400, {"ok": False, "error": "This reset code has expired. Please request a new reset code."})
                attempts = int(otp_row.get("attempts") or 0)
                if attempts >= MAX_OTP_ATTEMPTS:
                    db.execute("UPDATE otp_codes SET used = 1 WHERE id = ?", (otp_row["id"],))
                    return _send_json(handler, 429, {"ok": False, "error": "Too many incorrect attempts. Please request a new reset code."})
                if otp_row["code_hash"] != hash_otp(otp):
                    new_attempts = attempts + 1
                    db.execute(
                        "UPDATE otp_codes SET attempts = ?, used = ? WHERE id = ?",
                        (new_attempts, 1 if new_attempts >= MAX_OTP_ATTEMPTS else 0, otp_row["id"]),
                    )
                    return _send_json(handler, 400, {"ok": False, "error": "Incorrect 6-digit reset code. Please check your email and try again."})
                db.execute("UPDATE otp_codes SET used = 1 WHERE id = ?", (otp_row["id"],))
                db.execute(
                    "UPDATE users SET password_hash = ?, email_verified = 1, updated_at = ? WHERE email = ? AND role = 'client'",
                    (hash_password(new_pw), now, email),
                )
            return _send_json(handler, 200, {"ok": True, "message": "Password reset successfully! You can now sign in with your new password."})

        # ------------------------------------------------------------------
        # CLIENT WORKFLOW ENDPOINTS (AUTH REQUIRED)
        # ------------------------------------------------------------------
        if path.startswith("/api/client/"):
            with DBConnection() as db:
                user = _get_session_user(handler, db, "client")
                if not user:
                    return _send_json(handler, 401, {"ok": False, "error": "Please sign in to access your client profile."})
                case_row = _ensure_case_for_client(db, user)

                if method == "GET" and path == "/api/client/profile":
                    if case_row.get("payment_status") == "Pending Yoco" and case_row.get("yoco_checkout_id"):
                        chk = fetch_yoco_checkout_status(case_row["yoco_checkout_id"])
                        if chk.get("completed"):
                            _complete_payment_and_connect_agent(db, user, case_row, chk["payment_id"], "Paid", origin)
                            case_row = db.fetchone("SELECT * FROM cases WHERE id = ?", (case_row["id"],))
                    return _send_json(handler, 200, {"ok": True, "profile": _serialize_case_bundle(db, user, case_row)})

                if method == "POST" and path == "/api/client/application":
                    body = _read_json_body(handler)
                    app = body.get("application") or body
                    existing_app = _safe_json(case_row.get("application_json"), {})
                    if "witsChecklist" not in app and isinstance(existing_app.get("witsChecklist"), dict):
                        app["witsChecklist"] = existing_app["witsChecklist"]
                    if "healthSubChecks" not in app and isinstance(existing_app.get("healthSubChecks"), dict):
                        app["healthSubChecks"] = existing_app["healthSubChecks"]
                    fac_key = app.get("faculty") or user.get("preferred_faculty") or "Science"
                    if fac_key not in DEFAULT_FACULTIES:
                        fac_key = "Science"
                    app["faculty"] = fac_key
                    fac = DEFAULT_FACULTIES[fac_key]
                    existing_files = db.fetchall("SELECT category FROM case_files WHERE case_id = ?", (case_row["id"],))
                    uploaded_cats = {str(f.get("category") or "client_upload") for f in existing_files}
                    diag = build_case_diagnostic(user["full_name"], app, uploaded_categories=uploaded_cats)
                    now = utc_now_iso()

                    current_order = STAGE_BY_KEY.get(case_row.get("stage"), STAGES[0])["order"]
                    next_stage = "application_submitted" if current_order < 2 else case_row["stage"]
                    status_note = (
                        f"Comprehensive application reviewed for {fac['name']} ({diag['code']}). "
                        f"Proceed to select your advisory plan to connect with {fac['lead_agent']}."
                    )
                    existing_letter = (case_row.get("appeal_letter_text") or "").strip()
                    letter_text = existing_letter or draft_appeal_letter(user["full_name"], user["email"], case_row["ticket_ref"], app, [])
                    instructions = (case_row.get("compiled_instructions_text") or "").strip() or default_submission_instructions(user["full_name"], case_row["ticket_ref"], app)

                    db.execute("UPDATE users SET preferred_faculty = ?, phone = ?, updated_at = ? WHERE id = ?", (fac_key, (app.get("phone") or user.get("phone") or ""), now, user["id"]))
                    db.execute(
                        """
                        UPDATE cases
                        SET application_json = ?, case_summary_text = ?, stage = ?, status_note = ?,
                            assigned_desk = ?, assigned_agent_email = ?,
                            appeal_letter_text = ?, compiled_instructions_text = ?, updated_at = ?
                        WHERE id = ?
                        """,
                        (
                            json.dumps(app),
                            diag["summary_text"],
                            next_stage,
                            status_note,
                            fac["desk_name"],
                            fac["agent_email"],
                            letter_text,
                            instructions,
                            now,
                            case_row["id"],
                        ),
                    )
                    db.execute(
                        "INSERT INTO case_messages (case_id, sender_role, sender_name, body, created_at) VALUES (?, 'system', 'Case Diagnostic Engine', ?, ?)",
                        (case_row["id"], status_note, now),
                    )
                    email_res = send_case_understanding_email(
                        db, user["email"], user["full_name"], case_row["ticket_ref"], diag, user["id"], case_row["id"], origin
                    )
                    user = db.fetchone("SELECT * FROM users WHERE id = ?", (user["id"],))
                    case_row = db.fetchone("SELECT * FROM cases WHERE id = ?", (case_row["id"],))
                    return _send_json(
                        handler,
                        200,
                        {
                            "ok": True,
                            "message": "Application submitted! We sent a personalized email summarizing your case. Please select your advisory plan next.",
                            "emailDelivery": email_res["delivery_status"],
                            "profile": _serialize_case_bundle(db, user, case_row),
                        },
                    )

                if method == "POST" and path == "/api/client/plan":
                    body = _read_json_body(handler)
                    tier_id = body.get("tierId") or "tier2"
                    voucher_code = (body.get("voucherCode") or "").strip()
                    pricing = calculate_plan_pricing(tier_id, voucher_code)
                    now = utc_now_iso()
                    current_order = STAGE_BY_KEY.get(case_row.get("stage"), STAGES[0])["order"]
                    next_stage = "plan_selected" if current_order < 3 else case_row["stage"]
                    note = f"Selected {pricing['tier']['name']} (Net payable: R {pricing['net_zar']}.00). Complete payment to connect with your assigned agent."

                    db.execute(
                        """
                        UPDATE cases
                        SET plan_tier = ?, plan_amount_zar = ?, discount_pct = ?, voucher_code = ?, net_amount_zar = ?,
                            stage = ?, status_note = ?, updated_at = ?
                        WHERE id = ?
                        """,
                        (
                            pricing["tier"]["id"],
                            pricing["gross_zar"],
                            pricing["discount_pct"],
                            pricing["voucher_code"],
                            pricing["net_zar"],
                            next_stage,
                            note,
                            now,
                            case_row["id"],
                        ),
                    )
                    case_row = db.fetchone("SELECT * FROM cases WHERE id = ?", (case_row["id"],))
                    return _send_json(handler, 200, {"ok": True, "pricing": pricing, "profile": _serialize_case_bundle(db, user, case_row)})

                if method == "POST" and path == "/api/client/checkout/yoco":
                    body = _read_json_body(handler)
                    tier_id = body.get("tierId") or case_row.get("plan_tier") or "tier2"
                    voucher_code = (body.get("voucherCode") if "voucherCode" in body else case_row.get("voucher_code")) or ""
                    pricing = calculate_plan_pricing(tier_id, voucher_code)
                    now = utc_now_iso()

                    db.execute(
                        "UPDATE cases SET plan_tier = ?, plan_amount_zar = ?, discount_pct = ?, voucher_code = ?, net_amount_zar = ?, updated_at = ? WHERE id = ?",
                        (pricing["tier"]["id"], pricing["gross_zar"], pricing["discount_pct"], pricing["voucher_code"], pricing["net_zar"], now, case_row["id"]),
                    )
                    case_row = db.fetchone("SELECT * FROM cases WHERE id = ?", (case_row["id"],))

                    # 100% Hardship Waiver settles immediately
                    if pricing["net_zar"] == 0:
                        ref = f"WAIVER-{pricing['voucher_code'] or 'CARE'}"
                        _complete_payment_and_connect_agent(db, user, case_row, ref, "Waiver Applied", origin)
                        case_row = db.fetchone("SELECT * FROM cases WHERE id = ?", (case_row["id"],))
                        return _send_json(
                            handler,
                            200,
                            {
                                "ok": True,
                                "settledImmediately": True,
                                "message": "100% Hardship Fee Waiver applied! Your Faculty Specialist Agent is now connected.",
                                "profile": _serialize_case_bundle(db, user, case_row),
                            },
                        )

                    yoco_cfg = get_yoco_config()
                    if not yoco_cfg["configured"]:
                        return _send_json(
                            handler,
                            503,
                            {
                                "ok": False,
                                "error": "Online card checkout is being finalized. If eligible, apply your waiver code above or contact support@appealdesk.co.za.",
                            },
                        )

                    try:
                        checkout = create_yoco_checkout(
                            amount_zar=pricing["net_zar"],
                            case_id=case_row["id"],
                            ticket_ref=case_row["ticket_ref"],
                            user_id=user["id"],
                            tier_id=pricing["tier"]["id"],
                            plan_name=pricing["tier"]["name"],
                            base_url=origin,
                        )
                    except RuntimeError as exc:
                        return _send_json(handler, 502, {"ok": False, "error": str(exc)})

                    db.execute(
                        "UPDATE cases SET payment_status = 'Pending Yoco', yoco_checkout_id = ?, updated_at = ? WHERE id = ?",
                        (checkout["checkout_id"], now, case_row["id"]),
                    )
                    return _send_json(
                        handler,
                        200,
                        {
                            "ok": True,
                            "yocoConfigured": True,
                            "checkoutId": checkout["checkout_id"],
                            "redirectUrl": checkout["redirect_url"],
                        },
                    )

                if method == "POST" and path == "/api/client/checkout/confirm":
                    body = _read_json_body(handler)
                    checkout_id = (case_row.get("yoco_checkout_id") or "").strip()
                    manual_ref = (body.get("paymentRef") or "").strip()

                    if case_row.get("payment_status") in ("Paid", "Waiver Applied"):
                        return _send_json(
                            handler,
                            200,
                            {
                                "ok": True,
                                "message": "Your payment is confirmed and your Faculty Specialist Agent is connected.",
                                "profile": _serialize_case_bundle(db, user, case_row),
                            },
                        )

                    if not checkout_id:
                        return _send_json(
                            handler,
                            400,
                            {"ok": False, "error": "No Yoco checkout session found yet. Click Pay via Yoco to open checkout."},
                        )

                    if checkout_id.startswith("YOCOLINK-"):
                        if manual_ref:
                            now = utc_now_iso()
                            db.execute(
                                "UPDATE cases SET payment_ref = ?, status_note = ?, updated_at = ? WHERE id = ?",
                                (manual_ref, f"Submitted Yoco Payment Link reference ({manual_ref}). Specialist desk verifying settlement.", now, case_row["id"]),
                            )
                            db.execute(
                                "INSERT INTO case_messages (case_id, sender_role, sender_name, body, created_at) VALUES (?, 'client', ?, ?, ?)",
                                (case_row["id"], user["full_name"], f"Completed Yoco Payment Page payment. Reference: {manual_ref}", now),
                            )
                            case_row = db.fetchone("SELECT * FROM cases WHERE id = ?", (case_row["id"],))
                            return _send_json(
                                handler,
                                200,
                                {
                                    "ok": True,
                                    "pendingVerification": True,
                                    "message": f"Payment reference ({manual_ref}) logged! Our billing desk will confirm and unlock your specialist workspace shortly.",
                                    "profile": _serialize_case_bundle(db, user, case_row),
                                },
                            )
                        return _send_json(
                            handler,
                            402,
                            {
                                "ok": False,
                                "isPaymentLink": True,
                                "error": "Enter your Yoco receipt reference (or upload your Yoco proof of payment) so our desk can confirm settlement.",
                            },
                        )

                    chk = fetch_yoco_checkout_status(checkout_id)
                    if not chk.get("completed"):
                        return _send_json(
                            handler,
                            402,
                            {
                                "ok": False,
                                "error": "Yoco has not marked this checkout completed yet. Please finish payment on Yoco and click 'Verify My Payment' again.",
                            },
                        )
                    _complete_payment_and_connect_agent(db, user, case_row, chk["payment_id"], "Paid", origin)
                    case_row = db.fetchone("SELECT * FROM cases WHERE id = ?", (case_row["id"],))
                    return _send_json(
                        handler,
                        200,
                        {
                            "ok": True,
                            "message": "Payment confirmed! Your Faculty Specialist Agent is now connected.",
                            "profile": _serialize_case_bundle(db, user, case_row),
                        },
                    )

                if method == "POST" and path == "/api/client/questions":
                    body = _read_json_body(handler)
                    answers_map = body.get("answers") or {}
                    note = (body.get("note") or "").strip()
                    qs = _safe_json(case_row.get("agent_questions_json"), [])
                    for q in qs:
                        qid = str(q.get("id", ""))
                        if qid in answers_map:
                            q["answer"] = str(answers_map[qid]).strip()
                    now = utc_now_iso()
                    app = _safe_json(case_row.get("application_json"), {})
                    updated_letter = draft_appeal_letter(user["full_name"], user["email"], case_row["ticket_ref"], app, qs)

                    current_order = STAGE_BY_KEY.get(case_row.get("stage"), STAGES[0])["order"]
                    next_stage = "client_submitted_docs" if current_order < 6 else case_row["stage"]
                    status_note = "Client submitted follow-up answers and supporting documents. Ready for specialist agent review & final appeal letter drafting."

                    db.execute(
                        "UPDATE cases SET agent_questions_json = ?, appeal_letter_text = ?, stage = ?, status_note = ?, updated_at = ? WHERE id = ?",
                        (json.dumps(qs), updated_letter, next_stage, status_note, now, case_row["id"]),
                    )
                    msg_text = "Submitted answers to follow-up questions and supporting documents for agent review."
                    if note:
                        msg_text += f"\n\nClient note: {note}"
                    db.execute(
                        "INSERT INTO case_messages (case_id, sender_role, sender_name, body, created_at) VALUES (?, 'client', ?, ?, ?)",
                        (case_row["id"], user["full_name"], msg_text, now),
                    )
                    case_row = db.fetchone("SELECT * FROM cases WHERE id = ?", (case_row["id"],))
                    return _send_json(
                        handler,
                        200,
                        {
                            "ok": True,
                            "message": "Your answers and documents have been submitted to your agent! They will now compile your final Appeal Letter and PDF pack.",
                            "profile": _serialize_case_bundle(db, user, case_row),
                        },
                    )

                if method == "POST" and path == "/api/client/messages":
                    body = _read_json_body(handler)
                    text = (body.get("body") or body.get("message") or "").strip()
                    if not text:
                        return _send_json(handler, 400, {"ok": False, "error": "Message cannot be empty."})
                    now = utc_now_iso()
                    db.execute(
                        "INSERT INTO case_messages (case_id, sender_role, sender_name, body, created_at) VALUES (?, 'client', ?, ?, ?)",
                        (case_row["id"], user["full_name"], text, now),
                    )
                    db.execute("UPDATE cases SET updated_at = ? WHERE id = ?", (now, case_row["id"]))
                    return _send_json(handler, 200, {"ok": True, "profile": _serialize_case_bundle(db, user, case_row)})

                if method == "POST" and path == "/api/client/checklist":
                    body = _read_json_body(handler)
                    app = _safe_json(case_row.get("application_json"), {})
                    checklist = app.get("witsChecklist") if isinstance(app.get("witsChecklist"), dict) else {}
                    subchecks = app.get("healthSubChecks") if isinstance(app.get("healthSubChecks"), dict) else {}
                    if isinstance(body.get("witsChecklist"), dict):
                        checklist = {str(k): bool(v) for k, v in body["witsChecklist"].items()}
                    if isinstance(body.get("healthSubChecks"), dict):
                        subchecks = {str(k): bool(v) for k, v in body["healthSubChecks"].items()}
                    app["witsChecklist"] = checklist
                    app["healthSubChecks"] = subchecks
                    if "health_form_9fields" in checklist:
                        app["hasHealthForm"] = bool(checklist["health_form_9fields"])
                    if "nplus2_funding_2027" in checklist:
                        app["hasFunding2027"] = bool(checklist["nplus2_funding_2027"])
                    now = utc_now_iso()
                    existing_files = db.fetchall("SELECT category FROM case_files WHERE case_id = ?", (case_row["id"],))
                    uploaded_cats = {str(f.get("category") or "client_upload") for f in existing_files}
                    diag = build_case_diagnostic(user["full_name"], app, uploaded_categories=uploaded_cats)
                    db.execute(
                        "UPDATE cases SET application_json = ?, case_summary_text = ?, updated_at = ? WHERE id = ?",
                        (json.dumps(app), diag["summary_text"], now, case_row["id"]),
                    )
                    case_row = db.fetchone("SELECT * FROM cases WHERE id = ?", (case_row["id"],))
                    return _send_json(handler, 200, {"ok": True, "profile": _serialize_case_bundle(db, user, case_row)})

                if method == "POST" and path == "/api/client/files":
                    body = _read_json_body(handler)
                    filename = (body.get("filename") or "document.pdf").strip()
                    mime_type = (body.get("mimeType") or "application/pdf").strip()
                    raw_category = (body.get("category") or "client_upload").strip().lower()
                    allowed_categories = {
                        "transcript",
                        "wits_health_form",
                        "funding_2027",
                        "corroborating_proof",
                        "wrc1_declaration",
                        "client_upload",
                    }
                    category = raw_category if raw_category in allowed_categories else "client_upload"
                    b64_data = (body.get("contentBase64") or "").strip()
                    if "," in b64_data and b64_data.startswith("data:"):
                        b64_data = b64_data.split(",", 1)[1]
                    try:
                        raw_bytes = base64.b64decode(b64_data)
                    except Exception:
                        return _send_json(handler, 400, {"ok": False, "error": "Invalid base64 file content."})
                    if not raw_bytes or len(raw_bytes) > MAX_UPLOAD_BYTES:
                        return _send_json(handler, 400, {"ok": False, "error": "File must be between 1 byte and 5 MB."})
                    now = utc_now_iso()
                    db.execute(
                        """
                        INSERT INTO case_files (case_id, uploaded_by_role, uploader_name, category, filename, mime_type, size_bytes, file_data, created_at)
                        VALUES (?, 'client', ?, ?, ?, ?, ?, ?, ?)
                        """,
                        (case_row["id"], user["full_name"], category, filename, mime_type, len(raw_bytes), raw_bytes, now),
                    )
                    db.execute("UPDATE cases SET updated_at = ? WHERE id = ?", (now, case_row["id"]))
                    case_row = db.fetchone("SELECT * FROM cases WHERE id = ?", (case_row["id"],))
                    return _send_json(handler, 200, {"ok": True, "message": f"Uploaded {filename}.", "profile": _serialize_case_bundle(db, user, case_row)})

                m_file = re.match(r"^/api/client/files/(\d+)$", path)
                if method == "GET" and m_file:
                    fid = int(m_file.group(1))
                    row = db.fetchone("SELECT * FROM case_files WHERE id = ? AND case_id = ?", (fid, case_row["id"]))
                    if not row:
                        return _send_json(handler, 404, {"ok": False, "error": "File not found."})
                    inline = (query.get("inline", ["0"])[0] == "1")
                    return _send_bytes(handler, 200, bytes(row["file_data"]), row["mime_type"], row["filename"], inline=inline)

                if method == "DELETE" and m_file:
                    fid = int(m_file.group(1))
                    row = db.fetchone("SELECT id, filename, uploaded_by_role FROM case_files WHERE id = ? AND case_id = ?", (fid, case_row["id"]))
                    if not row:
                        return _send_json(handler, 404, {"ok": False, "error": "File not found."})
                    if row.get("uploaded_by_role") != "client":
                        return _send_json(handler, 403, {"ok": False, "error": "Specialist-uploaded files cannot be deleted here."})
                    db.execute("DELETE FROM case_files WHERE id = ? AND case_id = ?", (fid, case_row["id"]))
                    db.execute("UPDATE cases SET updated_at = ? WHERE id = ?", (utc_now_iso(), case_row["id"]))
                    case_row = db.fetchone("SELECT * FROM cases WHERE id = ?", (case_row["id"],))
                    return _send_json(
                        handler,
                        200,
                        {
                            "ok": True,
                            "message": f"Removed {row['filename']}.",
                            "profile": _serialize_case_bundle(db, user, case_row),
                        },
                    )

                m_pdf = re.match(r"^/api/client/pdf/([a-z-]+)$", path)
                if method == "GET" and m_pdf:
                    doc_type = m_pdf.group(1)
                    if doc_type not in ("case-summary", "appeal-letter", "compiled-pack", "receipt"):
                        return _send_json(handler, 404, {"ok": False, "error": "Unknown PDF document type."})

                    # Auto-sync pending Yoco checkout before evaluating paygate
                    if case_row.get("payment_status") == "Pending Yoco" and case_row.get("yoco_checkout_id"):
                        chk = fetch_yoco_checkout_status(case_row["yoco_checkout_id"])
                        if chk.get("completed"):
                            _complete_payment_and_connect_agent(db, user, case_row, chk["payment_id"], "Paid", origin)
                            case_row = db.fetchone("SELECT * FROM cases WHERE id = ?", (case_row["id"],))

                    is_paid = case_row.get("payment_status") in ("Paid", "Waiver Applied")
                    if not is_paid:
                        return _send_json(
                            handler,
                            402,
                            {
                                "ok": False,
                                "requiresPayment": True,
                                "error": "Payment required: Please choose your advisory plan and complete Yoco payment (or apply an eligible hardship waiver) to unlock your Case PDFs.",
                            },
                        )

                    if doc_type in ("appeal-letter", "compiled-pack") and case_row.get("plan_tier") == "tier1" and case_row.get("stage") != "final_ready":
                        return _send_json(
                            handler,
                            402,
                            {
                                "ok": False,
                                "requiresUpgrade": True,
                                "error": "The tailored Appeal Letter & Final Compiled Pack PDFs require the Full Appeal Letter & PDF Pack (R 450) or Priority Plan (R 650).",
                            },
                        )

                    app = _safe_json(case_row.get("application_json"), {})
                    forms = _safe_json(case_row.get("agent_forms_json"), [])
                    questions = _safe_json(case_row.get("agent_questions_json"), [])
                    files = db.fetchall("SELECT filename, category, size_bytes FROM case_files WHERE case_id = ? ORDER BY id DESC", (case_row["id"],))
                    fname, pdf_bytes = generate_case_pdf(doc_type, user, case_row, app, forms, questions, files)
                    inline = (query.get("inline", ["0"])[0] == "1")
                    return _send_bytes(handler, 200, pdf_bytes, "application/pdf", fname, inline=inline)

        # ------------------------------------------------------------------
        # DEDICATED ADMIN PORTAL ENDPOINTS (/api/admin/*)
        # ------------------------------------------------------------------
        if method == "POST" and path == "/api/admin/login":
            body = _read_json_body(handler)
            email = (body.get("email") or "").strip().lower()
            password = body.get("password") or ""
            with DBConnection() as db:
                admin = db.fetchone("SELECT * FROM users WHERE email = ? AND role = 'admin'", (email,))
                if not admin or not verify_password(password, admin.get("password_hash") or ""):
                    return _send_json(handler, 401, {"ok": False, "error": "Invalid administrator email or password."})
            token = create_session_token(admin["id"], admin["email"], "admin")
            cookie = make_set_cookie_header(ADMIN_COOKIE_NAME, token, secure=is_https)
            return _send_json(
                handler,
                200,
                {"ok": True, "admin": {"id": admin["id"], "email": admin["email"], "full_name": admin["full_name"]}},
                cookies=[cookie],
            )

        if method == "POST" and path == "/api/admin/logout":
            cookie = make_set_cookie_header(ADMIN_COOKIE_NAME, "", max_age=0, secure=is_https)
            return _send_json(handler, 200, {"ok": True}, cookies=[cookie])

        if method == "GET" and path == "/api/admin/me":
            with DBConnection() as db:
                admin = _get_session_user(handler, db, "admin")
                if not admin:
                    return _send_json(handler, 200, {"ok": True, "authenticated": False, "admin": None, "config": get_public_config(), "stages": STAGES})
                return _send_json(handler, 200, {"ok": True, "authenticated": True, "admin": admin, "config": get_admin_diagnostics(), "stages": STAGES})

        if path.startswith("/api/admin/"):
            with DBConnection() as db:
                admin = _get_session_user(handler, db, "admin")
                if not admin:
                    return _send_json(handler, 401, {"ok": False, "error": "Administrator login required."})

                if method == "POST" and path == "/api/admin/settings/yoco":
                    body = _read_json_body(handler)
                    if body.get("clearKeys"):
                        set_site_settings(
                            db,
                            {
                                "yoco_secret_key": "",
                                "yoco_public_key": "",
                                "yoco_webhook_secret": "",
                                "yoco_payment_link": "",
                            },
                        )
                        db.commit()
                        sync_local_dotenv({"YOCO_SECRET_KEY": "", "YOCO_PUBLIC_KEY": "", "YOCO_WEBHOOK_SECRET": "", "YOCO_PAYMENT_LINK": ""})
                        invalidate_db_settings_cache()
                        return _send_json(
                            handler,
                            200,
                            {
                                "ok": True,
                                "message": "Cleared saved Yoco gateway keys.",
                                "config": get_admin_diagnostics(),
                            },
                        )

                    current_yoco = get_yoco_config()
                    raw_secret = (body.get("secretKey") or "").strip()
                    raw_public = (body.get("publicKey") if "publicKey" in body else current_yoco["public_key"]) or ""
                    raw_wh = (body.get("webhookSecret") or "").strip()
                    raw_link = (body.get("paymentLink") if "paymentLink" in body else current_yoco["payment_link"]) or ""

                    secret_to_save = raw_secret or current_yoco["secret_key"]
                    public_to_save = raw_public.strip()
                    wh_to_save = raw_wh or current_yoco["webhook_secret"]
                    link_to_save = raw_link.strip()
                    if link_to_save and not link_to_save.startswith(("http://", "https://")):
                        link_to_save = "https://" + link_to_save.lstrip("/")
                    link_to_save = link_to_save.split("?", 1)[0].rstrip("/")

                    if not secret_to_save and not link_to_save:
                        return _send_json(
                            handler,
                            400,
                            {
                                "ok": False,
                                "error": "Enter your Yoco Secret Key (yoco_live_... / sk_live_...) or your Yoco Payment Page Link (https://pay.yoco.com/...).",
                            },
                        )
                    if link_to_save and not link_to_save.startswith("https://"):
                        return _send_json(
                            handler,
                            400,
                            {"ok": False, "error": "Yoco Payment Link must be an https:// URL (e.g. https://pay.yoco.com/your-business)."},
                        )
                    if public_to_save and not public_to_save.startswith(("pk_live_", "pk_test_", "yoco_pub_")):
                        return _send_json(
                            handler,
                            400,
                            {"ok": False, "error": "Yoco Public Key must start with 'pk_live_' or 'pk_test_' (or leave it blank)."},
                        )
                    if raw_wh and not raw_wh.startswith("whsec_"):
                        return _send_json(
                            handler,
                            400,
                            {"ok": False, "error": "Yoco Webhook Secret must start with 'whsec_' (or leave blank to auto-register on HTTPS)."},
                        )

                    verify_res = {"mode": "live"}
                    if secret_to_save:
                        try:
                            verify_res = verify_yoco_secret_key(secret_to_save)
                        except ValueError as exc:
                            return _send_json(handler, 400, {"ok": False, "error": str(exc)})
                        except RuntimeError as exc:
                            return _send_json(handler, 502, {"ok": False, "error": str(exc)})

                    # If secret key mode changed (e.g. test -> live) and no explicit webhookSecret was entered, re-register webhook cleanly
                    new_is_live = secret_to_save.startswith(("yoco_live_", "sk_live_", "sklive_")) if secret_to_save else True
                    mode_changed = bool(raw_secret and current_yoco["secret_key"] and (new_is_live != current_yoco["is_live_mode"]))
                    if mode_changed and not raw_wh:
                        wh_to_save = ""

                    webhook_note = ""
                    if secret_to_save and origin.startswith("https://") and not wh_to_save and bool(body.get("autoRegisterWebhook", True)):
                        wh_reg = register_yoco_webhook(secret_to_save, f"{origin}/api/webhooks/yoco")
                        if wh_reg.get("ok") and wh_reg.get("secret"):
                            wh_to_save = wh_reg["secret"]
                            webhook_note = " Webhook auto-registered with Yoco."

                    set_site_settings(
                        db,
                        {
                            "yoco_secret_key": secret_to_save,
                            "yoco_public_key": public_to_save,
                            "yoco_webhook_secret": wh_to_save,
                            "yoco_payment_link": link_to_save,
                        },
                    )
                    db.commit()
                    sync_local_dotenv(
                        {
                            "YOCO_SECRET_KEY": secret_to_save,
                            "YOCO_PUBLIC_KEY": public_to_save,
                            "YOCO_WEBHOOK_SECRET": wh_to_save,
                            "YOCO_PAYMENT_LINK": link_to_save,
                        }
                    )
                    invalidate_db_settings_cache()
                    mode_label = "LIVE" if verify_res.get("mode") == "live" else "TEST / SANDBOX"
                    msg = (
                        f"Yoco {mode_label} Checkout activated!{webhook_note}"
                        if secret_to_save
                        else f"Yoco Payment Page Link ({link_to_save}) activated for online checkout!"
                    )
                    return _send_json(
                        handler,
                        200,
                        {
                            "ok": True,
                            "mode": verify_res.get("mode"),
                            "message": msg,
                            "config": get_admin_diagnostics(),
                        },
                    )

                if method == "POST" and path == "/api/admin/settings/yoco/register-webhook":
                    body = _read_json_body(handler)
                    current_yoco = get_yoco_config()
                    if not current_yoco["configured"]:
                        return _send_json(handler, 400, {"ok": False, "error": "Save your Yoco Secret Key first before registering a webhook."})
                    target_url = (body.get("webhookUrl") or f"{origin}/api/webhooks/yoco").strip()
                    if not target_url.startswith("https://"):
                        return _send_json(
                            handler,
                            400,
                            {
                                "ok": False,
                                "error": "Yoco webhooks require a live HTTPS URL (e.g. https://appealdesk.co.za/api/webhooks/yoco). Open /admin on your live domain to auto-register.",
                            },
                        )
                    wh_reg = register_yoco_webhook(current_yoco["secret_key"], target_url)
                    if not wh_reg.get("ok") or not wh_reg.get("secret"):
                        return _send_json(
                            handler,
                            502,
                            {
                                "ok": False,
                                "error": f"Could not auto-register Yoco webhook ({wh_reg.get('error') or 'unknown error'}). Note: payments still confirm automatically via Yoco API verification.",
                            },
                        )
                    set_site_settings(db, {"yoco_webhook_secret": wh_reg["secret"]})
                    db.commit()
                    sync_local_dotenv({"YOCO_WEBHOOK_SECRET": wh_reg["secret"]})
                    invalidate_db_settings_cache()
                    return _send_json(
                        handler,
                        200,
                        {
                            "ok": True,
                            "message": f"Yoco webhook registered for {target_url} and signing secret saved!",
                            "config": get_admin_diagnostics(),
                        },
                    )

                if method == "POST" and path == "/api/admin/settings/yoco/test-checkout":
                    current_yoco = get_yoco_config()
                    if not current_yoco["configured"]:
                        return _send_json(handler, 400, {"ok": False, "error": "Save your Yoco Secret Key first to test checkout creation."})
                    try:
                        chk = create_yoco_checkout(
                            amount_zar=2,
                            case_id=0,
                            ticket_ref="ADMIN-VERIFY",
                            user_id=admin["id"],
                            tier_id="verify",
                            plan_name="Appeal Desk Gateway Check",
                            base_url=origin,
                        )
                    except RuntimeError as exc:
                        return _send_json(handler, 502, {"ok": False, "error": str(exc)})
                    mode_label = "LIVE" if current_yoco["is_live_mode"] else "TEST / SANDBOX"
                    return _send_json(
                        handler,
                        200,
                        {
                            "ok": True,
                            "mode": "live" if current_yoco["is_live_mode"] else "test",
                            "checkoutId": chk["checkout_id"],
                            "redirectUrl": chk["redirect_url"],
                            "message": f"Yoco {mode_label} Checkout session created! Click 'Preview Hosted Checkout' to inspect your live payment page.",
                        },
                    )

                if method == "POST" and path == "/api/admin/test-email":
                    body = _read_json_body(handler)
                    to_email = (body.get("toEmail") or "").strip().lower()
                    if not to_email or not _EMAIL_RE.match(to_email):
                        return _send_json(handler, 400, {"ok": False, "error": "Please enter a valid recipient email address."})
                    cfg = get_mail_config()
                    if not cfg["configured"]:
                        return _send_json(handler, 503, {"ok": False, "error": "Outbound email is not configured in environment variables yet."})
                    res = send_admin_test_email(
                        db=db,
                        to_email=to_email,
                        host=cfg["host"],
                        port=int(cfg["port"]),
                        from_email=cfg["from_email"],
                        provider=cfg["provider"],
                        user_id=admin["id"],
                        base_url=origin,
                    )
                    if not res.get("sent_ok"):
                        return _send_json(
                            handler,
                            502,
                            {
                                "ok": False,
                                "error": f"SMTP delivery failed: {res.get('error_message') or 'Check SMTP host, port, or mailbox password.'}",
                            },
                        )
                    return _send_json(
                        handler,
                        200,
                        {
                            "ok": True,
                            "deliveryStatus": res["delivery_status"],
                            "message": f"Test email delivered to {to_email} from {cfg['from_email']}!",
                        },
                    )

                if method == "GET" and path == "/api/admin/clients":
                    rows = db.fetchall(
                        """
                        SELECT u.id AS user_id, u.email, u.full_name, u.auth_provider, u.email_verified,
                               u.preferred_faculty, u.phone, u.created_at AS user_created_at,
                               c.id AS case_id, c.ticket_ref, c.stage, c.status_note,
                               c.assigned_agent_name, c.assigned_desk, c.application_json,
                               c.plan_tier, c.net_amount_zar, c.payment_status, c.payment_ref,
                               c.final_ready_at, c.updated_at
                        FROM users u
                        LEFT JOIN cases c ON c.user_id = u.id
                        WHERE u.role = 'client'
                        ORDER BY c.updated_at DESC, u.id DESC
                        """
                    )
                    clients = []
                    stats = {"total": 0, "verified": 0, "paid": 0, "in_review": 0, "final_ready": 0, "revenue_zar": 0}
                    for r in rows:
                        if not r.get("case_id"):
                            u_obj = db.fetchone("SELECT * FROM users WHERE id = ?", (r["user_id"],))
                            c_obj = _ensure_case_for_client(db, u_obj)
                            r["case_id"] = c_obj["id"]
                            r["ticket_ref"] = c_obj["ticket_ref"]
                            r["stage"] = c_obj["stage"]
                            r["assigned_agent_name"] = c_obj["assigned_agent_name"]
                            r["assigned_desk"] = c_obj["assigned_desk"]
                            r["application_json"] = c_obj["application_json"]
                            r["payment_status"] = c_obj["payment_status"]
                            r["net_amount_zar"] = c_obj["net_amount_zar"]
                            r["updated_at"] = c_obj["updated_at"]
                        app = _safe_json(r.get("application_json"), {})
                        diag = build_case_diagnostic(r["full_name"], app)
                        st = STAGE_BY_KEY.get(r.get("stage"), STAGES[0])
                        is_paid = r.get("payment_status") in ("Paid", "Waiver Applied")
                        stats["total"] += 1
                        if r.get("email_verified"):
                            stats["verified"] += 1
                        if is_paid:
                            stats["paid"] += 1
                            if r.get("payment_status") == "Paid":
                                stats["revenue_zar"] += int(r.get("net_amount_zar") or 0)
                        if r.get("stage") in ("payment_confirmed", "agent_gathering", "client_submitted_docs", "drafting_appeal"):
                            stats["in_review"] += 1
                        if r.get("stage") == "final_ready":
                            stats["final_ready"] += 1
                        clients.append({
                            "case_id": r["case_id"],
                            "user_id": r["user_id"],
                            "ticket_ref": r["ticket_ref"],
                            "full_name": r["full_name"],
                            "email": r["email"],
                            "phone": r.get("phone") or "",
                            "auth_provider": r.get("auth_provider") or "email",
                            "email_verified": bool(r.get("email_verified")),
                            "faculty": diag["faculty_key"],
                            "faculty_name": diag["faculty_name"],
                            "sims_code": diag["code"],
                            "cutoff": diag["cutoff"],
                            "readiness_score": diag["readiness_score"],
                            "stage": r.get("stage") or "account_created",
                            "stage_order": st["order"],
                            "stage_label": st["label"],
                            "assigned_agent_name": r.get("assigned_agent_name") or diag["lead_agent"],
                            "plan_tier": r.get("plan_tier") or "",
                            "net_amount_zar": int(r.get("net_amount_zar") or 0),
                            "payment_status": r.get("payment_status") or "Unpaid",
                            "updated_at": r.get("updated_at") or r.get("user_created_at"),
                        })
                    return _send_json(handler, 200, {"ok": True, "stats": stats, "clients": clients, "stages": STAGES, "config": get_admin_diagnostics()})

                m_cid = re.match(r"^/api/admin/clients/(\d+)$", path)
                if method == "GET" and m_cid:
                    cid = int(m_cid.group(1))
                    case_row = db.fetchone("SELECT * FROM cases WHERE id = ?", (cid,))
                    if not case_row:
                        return _send_json(handler, 404, {"ok": False, "error": "Client case not found."})
                    user = db.fetchone("SELECT * FROM users WHERE id = ?", (case_row["user_id"],))
                    return _send_json(handler, 200, {"ok": True, "profile": _serialize_case_bundle(db, user, case_row, include_admin_emails=True)})

                m_stage = re.match(r"^/api/admin/clients/(\d+)/stage$", path)
                if method == "POST" and m_stage:
                    cid = int(m_stage.group(1))
                    body = _read_json_body(handler)
                    case_row = db.fetchone("SELECT * FROM cases WHERE id = ?", (cid,))
                    if not case_row:
                        return _send_json(handler, 404, {"ok": False, "error": "Client case not found."})
                    user = db.fetchone("SELECT * FROM users WHERE id = ?", (case_row["user_id"],))
                    new_stage = body.get("stage") or case_row["stage"]
                    if new_stage not in STAGE_BY_KEY:
                        return _send_json(handler, 400, {"ok": False, "error": "Invalid stage key."})
                    note = (body.get("statusNote") or "").strip() or STAGE_BY_KEY[new_stage]["desc"]
                    agent_name = (body.get("assignedAgentName") or case_row.get("assigned_agent_name") or "").strip()
                    pay_status = body.get("paymentStatus") or case_row.get("payment_status")
                    now = utc_now_iso()

                    db.execute(
                        "UPDATE cases SET stage = ?, status_note = ?, assigned_agent_name = ?, payment_status = ?, updated_at = ? WHERE id = ?",
                        (new_stage, note, agent_name, pay_status, now, cid),
                    )
                    db.execute(
                        "INSERT INTO case_messages (case_id, sender_role, sender_name, body, created_at) VALUES (?, 'admin', ?, ?, ?)",
                        (cid, admin["full_name"], f"Status updated to [{STAGE_BY_KEY[new_stage]['label']}]: {note}", now),
                    )
                    case_row = db.fetchone("SELECT * FROM cases WHERE id = ?", (cid,))
                    return _send_json(handler, 200, {"ok": True, "message": "Client status updated.", "profile": _serialize_case_bundle(db, user, case_row)})

                m_contact = re.match(r"^/api/admin/clients/(\d+)/contact$", path)
                if method == "POST" and m_contact:
                    cid = int(m_contact.group(1))
                    body = _read_json_body(handler)
                    case_row = db.fetchone("SELECT * FROM cases WHERE id = ?", (cid,))
                    if not case_row:
                        return _send_json(handler, 404, {"ok": False, "error": "Client case not found."})
                    user = db.fetchone("SELECT * FROM users WHERE id = ?", (case_row["user_id"],))
                    forms = body.get("forms") if isinstance(body.get("forms"), list) else _safe_json(case_row.get("agent_forms_json"), [])
                    questions = body.get("questions") if isinstance(body.get("questions"), list) else _safe_json(case_row.get("agent_questions_json"), [])
                    agent_msg = (body.get("message") or "Please complete the attached forms, gather your supporting documents, and answer the follow-up questions in your profile.").strip()
                    agent_name = (body.get("assignedAgentName") or case_row.get("assigned_agent_name") or admin["full_name"]).strip()
                    now = utc_now_iso()

                    db.execute(
                        """
                        UPDATE cases
                        SET stage = 'agent_gathering', status_note = ?, assigned_agent_name = ?,
                            agent_forms_json = ?, agent_questions_json = ?, updated_at = ?
                        WHERE id = ?
                        """,
                        (f"{agent_name} contacted you with required forms, document checklist & follow-up questions.", agent_name, json.dumps(forms), json.dumps(questions), now, cid),
                    )
                    db.execute(
                        "INSERT INTO case_messages (case_id, sender_role, sender_name, body, created_at) VALUES (?, 'agent', ?, ?, ?)",
                        (cid, agent_name, agent_msg, now),
                    )
                    email_res = send_agent_contact_email(
                        db, user["email"], user["full_name"], case_row["ticket_ref"], agent_name, agent_msg, forms, questions, user["id"], cid, origin
                    )
                    case_row = db.fetchone("SELECT * FROM cases WHERE id = ?", (cid,))
                    return _send_json(
                        handler,
                        200,
                        {
                            "ok": True,
                            "message": "Forms, document checklist & follow-up questions dispatched to the client.",
                            "emailDelivery": email_res["delivery_status"],
                            "profile": _serialize_case_bundle(db, user, case_row),
                        },
                    )

                m_letter = re.match(r"^/api/admin/clients/(\d+)/letter$", path)
                if method == "POST" and m_letter:
                    cid = int(m_letter.group(1))
                    body = _read_json_body(handler)
                    case_row = db.fetchone("SELECT * FROM cases WHERE id = ?", (cid,))
                    if not case_row:
                        return _send_json(handler, 404, {"ok": False, "error": "Client case not found."})
                    user = db.fetchone("SELECT * FROM users WHERE id = ?", (case_row["user_id"],))
                    letter_text = body.get("appealLetterText") or ""
                    instructions_text = body.get("compiledInstructionsText") or case_row.get("compiled_instructions_text") or ""
                    now = utc_now_iso()

                    current_order = STAGE_BY_KEY.get(case_row.get("stage"), STAGES[0])["order"]
                    next_stage = "drafting_appeal" if current_order < 7 else case_row["stage"]
                    db.execute(
                        "UPDATE cases SET appeal_letter_text = ?, compiled_instructions_text = ?, stage = ?, status_note = ?, updated_at = ? WHERE id = ?",
                        (letter_text, instructions_text, next_stage, "Agent saved draft Appeal Letter & compiled submission instructions.", now, cid),
                    )
                    case_row = db.fetchone("SELECT * FROM cases WHERE id = ?", (cid,))
                    return _send_json(handler, 200, {"ok": True, "message": "Appeal letter & instructions saved.", "profile": _serialize_case_bundle(db, user, case_row)})

                m_pub = re.match(r"^/api/admin/clients/(\d+)/publish-final$", path)
                if method == "POST" and m_pub:
                    cid = int(m_pub.group(1))
                    body = _read_json_body(handler)
                    case_row = db.fetchone("SELECT * FROM cases WHERE id = ?", (cid,))
                    if not case_row:
                        return _send_json(handler, 404, {"ok": False, "error": "Client case not found."})
                    user = db.fetchone("SELECT * FROM users WHERE id = ?", (case_row["user_id"],))
                    app = _safe_json(case_row.get("application_json"), {})
                    forms = _safe_json(case_row.get("agent_forms_json"), [])
                    questions = _safe_json(case_row.get("agent_questions_json"), [])
                    diag = build_case_diagnostic(user["full_name"], app)
                    now = utc_now_iso()

                    letter_text = (body.get("appealLetterText") or case_row.get("appeal_letter_text") or "").strip()
                    if not letter_text:
                        letter_text = draft_appeal_letter(user["full_name"], user["email"], case_row["ticket_ref"], app, questions)
                    instructions_text = (body.get("compiledInstructionsText") or case_row.get("compiled_instructions_text") or "").strip()
                    if not instructions_text:
                        instructions_text = default_submission_instructions(user["full_name"], case_row["ticket_ref"], app)

                    status_note = f"Final Appeal Letter and Compiled Application Pack PDF produced! Please download and submit on Wits Student Self-Service before {diag['cutoff']}."
                    db.execute(
                        """
                        UPDATE cases
                        SET appeal_letter_text = ?, compiled_instructions_text = ?, stage = 'final_ready',
                            status_note = ?, final_ready_at = ?, updated_at = ?
                        WHERE id = ?
                        """,
                        (letter_text, instructions_text, status_note, now, now, cid),
                    )
                    case_row = db.fetchone("SELECT * FROM cases WHERE id = ?", (cid,))
                    files = db.fetchall("SELECT filename, category, size_bytes FROM case_files WHERE case_id = ? ORDER BY id DESC", (cid,))
                    pdf_name, pdf_bytes = generate_case_pdf("compiled-pack", user, case_row, app, forms, questions, files)

                    db.execute(
                        "INSERT INTO case_messages (case_id, sender_role, sender_name, body, created_at) VALUES (?, 'agent', ?, ?, ?)",
                        (cid, case_row.get("assigned_agent_name") or admin["full_name"], status_note, now),
                    )
                    email_res = send_final_package_email(
                        db=db,
                        to_email=user["email"],
                        full_name=user["full_name"],
                        ticket_ref=case_row["ticket_ref"],
                        agent_name=case_row.get("assigned_agent_name") or diag["lead_agent"],
                        cutoff=diag["cutoff"],
                        pdf_filename=pdf_name,
                        pdf_bytes=pdf_bytes,
                        user_id=user["id"],
                        case_id=cid,
                        base_url=origin,
                    )
                    return _send_json(
                        handler,
                        200,
                        {
                            "ok": True,
                            "message": f"Final Submission PDF Pack ({pdf_name}) published and emailed to {user['email']}!",
                            "emailDelivery": email_res["delivery_status"],
                            "profile": _serialize_case_bundle(db, user, case_row),
                        },
                    )

                m_admin_upload = re.match(r"^/api/admin/clients/(\d+)/files$", path)
                if method == "POST" and m_admin_upload:
                    cid = int(m_admin_upload.group(1))
                    body = _read_json_body(handler)
                    case_row = db.fetchone("SELECT * FROM cases WHERE id = ?", (cid,))
                    if not case_row:
                        return _send_json(handler, 404, {"ok": False, "error": "Client case not found."})
                    user = db.fetchone("SELECT * FROM users WHERE id = ?", (case_row["user_id"],))
                    filename = (body.get("filename") or "agent_form.pdf").strip()
                    mime_type = (body.get("mimeType") or "application/pdf").strip()
                    category = body.get("category") or "agent_form"
                    b64_data = (body.get("contentBase64") or "").strip()
                    if "," in b64_data and b64_data.startswith("data:"):
                        b64_data = b64_data.split(",", 1)[1]
                    try:
                        raw_bytes = base64.b64decode(b64_data)
                    except Exception:
                        return _send_json(handler, 400, {"ok": False, "error": "Invalid base64 file content."})
                    if not raw_bytes or len(raw_bytes) > MAX_UPLOAD_BYTES:
                        return _send_json(handler, 400, {"ok": False, "error": "File must be between 1 byte and 5 MB."})
                    now = utc_now_iso()
                    db.execute(
                        """
                        INSERT INTO case_files (case_id, uploaded_by_role, uploader_name, category, filename, mime_type, size_bytes, file_data, created_at)
                        VALUES (?, 'admin', ?, ?, ?, ?, ?, ?, ?)
                        """,
                        (cid, admin["full_name"], category, filename, mime_type, len(raw_bytes), raw_bytes, now),
                    )
                    db.execute("UPDATE cases SET updated_at = ? WHERE id = ?", (now, cid))
                    return _send_json(handler, 200, {"ok": True, "message": f"Attached {filename} to client profile.", "profile": _serialize_case_bundle(db, user, case_row)})

                m_admin_pdf = re.match(r"^/api/admin/clients/(\d+)/pdf/([a-z-]+)$", path)
                if method == "GET" and m_admin_pdf:
                    cid = int(m_admin_pdf.group(1))
                    doc_type = m_admin_pdf.group(2)
                    case_row = db.fetchone("SELECT * FROM cases WHERE id = ?", (cid,))
                    if not case_row:
                        return _send_json(handler, 404, {"ok": False, "error": "Client case not found."})
                    user = db.fetchone("SELECT * FROM users WHERE id = ?", (case_row["user_id"],))
                    app = _safe_json(case_row.get("application_json"), {})
                    forms = _safe_json(case_row.get("agent_forms_json"), [])
                    questions = _safe_json(case_row.get("agent_questions_json"), [])
                    files = db.fetchall("SELECT filename, category, size_bytes FROM case_files WHERE case_id = ? ORDER BY id DESC", (cid,))
                    fname, pdf_bytes = generate_case_pdf(doc_type, user, case_row, app, forms, questions, files)
                    inline = (query.get("inline", ["0"])[0] == "1")
                    return _send_bytes(handler, 200, pdf_bytes, "application/pdf", fname, inline=inline)

                m_admin_file = re.match(r"^/api/admin/files/(\d+)$", path)
                if method == "GET" and m_admin_file:
                    fid = int(m_admin_file.group(1))
                    row = db.fetchone("SELECT * FROM case_files WHERE id = ?", (fid,))
                    if not row:
                        return _send_json(handler, 404, {"ok": False, "error": "File not found."})
                    return _send_bytes(handler, 200, bytes(row["file_data"]), row["mime_type"], row["filename"])

        return _send_json(handler, 404, {"ok": False, "error": f"Endpoint not found: {method} {path}"})
    except ValueError as ve:
        return _send_json(handler, 400, {"ok": False, "error": str(ve)})
    except Exception as exc:
        return _send_json(handler, 500, {"ok": False, "error": f"Server error: {exc}"})
