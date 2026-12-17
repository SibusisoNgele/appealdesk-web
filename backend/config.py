import os
from pathlib import Path
from urllib.parse import parse_qsl, urlencode, urlsplit, urlunsplit

ROOT_DIR = Path(__file__).resolve().parent.parent
DATA_DIR = ROOT_DIR / "data"

DEFAULT_DEV_SECRET = "dev-academic-appeal-desk-secret-2026-change-in-production"


_DOTENV_MTIME: float = 0.0
_DOTENV_MANAGED_KEYS: set[str] = set()


def _load_dotenv(force_reload: bool = False) -> None:
    """Load key=value pairs from .env into os.environ, hot-reloading if .env changes on disk."""
    global _DOTENV_MTIME
    env_path = ROOT_DIR / ".env"
    if not env_path.exists():
        return
    try:
        mtime = env_path.stat().st_mtime
        if not force_reload and _DOTENV_MTIME and mtime == _DOTENV_MTIME:
            return
        _DOTENV_MTIME = mtime
        for raw_line in env_path.read_text(encoding="utf-8").splitlines():
            line = raw_line.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            key, val = line.split("=", 1)
            key = key.strip()
            val = val.strip().strip('"').strip("'")
            if key and (key not in os.environ or key in _DOTENV_MANAGED_KEYS):
                os.environ[key] = val
                _DOTENV_MANAGED_KEYS.add(key)
    except OSError:
        pass


_load_dotenv(force_reload=True)


def env(key: str, default: str = "") -> str:
    _load_dotenv(force_reload=False)
    return (os.environ.get(key) or default).strip()


def get_app_secret() -> str:
    return env("APP_SECRET", DEFAULT_DEV_SECRET)


def is_default_app_secret() -> bool:
    sec = get_app_secret()
    return (not sec) or sec == DEFAULT_DEV_SECRET or sec.startswith("generate-a-64-char")


def is_production() -> bool:
    if os.environ.get("VERCEL"):
        return True
    app_env = env("APP_ENV", "") or env("NODE_ENV", "") or env("ENVIRONMENT", "")
    if app_env.lower() in ("production", "prod"):
        return True
    base = env("APP_BASE_URL", "").lower()
    if base.startswith("https://") and "localhost" not in base and "127.0.0.1" not in base:
        return True
    return False


def get_base_url(request_origin: str = "") -> str:
    if request_origin:
        return request_origin.rstrip("/")
    return env("APP_BASE_URL", "http://127.0.0.1:8000").rstrip("/")


def _normalize_postgres_url(raw_url: str) -> str:
    """Normalize cloud Postgres URIs (Vercel Postgres, Neon, Supabase) for psycopg2 compatibility."""
    url = (raw_url or "").strip()
    if not url:
        return ""
    if url.startswith("postgres://"):
        url = "postgresql://" + url[len("postgres://"):]
    try:
        parts = urlsplit(url)
        if not parts.query:
            return url
        # Strip Prisma / PgBouncer / Supabase pooler query flags rejected by libpq / psycopg2
        unsupported_keys = {"pgbouncer", "supa", "schema", "connection_limit", "pool_timeout"}
        filtered_q = [(k, v) for k, v in parse_qsl(parts.query, keep_blank_values=True) if k.lower() not in unsupported_keys]
        return urlunsplit((parts.scheme, parts.netloc, parts.path, urlencode(filtered_q), parts.fragment))
    except Exception:
        return url


def get_database_url() -> str:
    for key in (
        "DATABASE_URL",
        "POSTGRES_URL",
        "POSTGRES_URL_NON_POOLING",
        "POSTGRES_PRISMA_URL",
        "NEON_DATABASE_URL",
        "SUPABASE_DB_URL",
    ):
        val = env(key, "")
        if val:
            return _normalize_postgres_url(val)
    return ""


def get_sqlite_path() -> Path:
    if os.environ.get("VERCEL"):
        return Path("/tmp/appeal_desk.db")
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    return DATA_DIR / "appeal_desk.db"


def get_admin_seed_credentials() -> tuple[str, str]:
    return (
        env("ADMIN_EMAIL", "admin@appealdesk.co.za").lower(),
        env("ADMIN_PASSWORD", "AdminAppeal2026!"),
    )


def should_seed_demo_clients() -> bool:
    explicit = env("SEED_DEMO_CLIENTS", "").lower()
    return explicit in ("1", "true", "yes")


def get_require_email_otp() -> str:
    """Return 'true', 'false', or 'auto' (default: 'auto' uses OTP whenever email delivery is configured)."""
    raw = env("REQUIRE_EMAIL_OTP", "auto").lower()
    if raw in ("1", "true", "yes", "required"):
        return "true"
    if raw in ("0", "false", "no", "off"):
        return "false"
    return "auto"


def get_mail_config() -> dict:
    resend_key = env("RESEND_API_KEY", "")
    user = env("GMAIL_USER", "") or env("SMTP_USER", "")
    host = env("SMTP_HOST", "smtp.gmail.com")
    raw_pw = env("GMAIL_APP_PASSWORD", "") or env("SMTP_PASSWORD", "")
    pw = raw_pw.replace(" ", "") if "gmail.com" in host.lower() else raw_pw
    try:
        port = int(env("SMTP_PORT", "465") or "465")
    except ValueError:
        port = 465
    from_name = env("MAIL_FROM_NAME", "Academic Appeal Desk")
    from_email = env("MAIL_FROM_EMAIL", "") or user or ("onboarding@resend.dev" if resend_key else "")
    reply_to = env("MAIL_REPLY_TO", "")
    smtp_configured = bool(user and pw)
    resend_configured = bool(resend_key and from_email)
    provider = "resend" if resend_configured else ("smtp" if smtp_configured else "none")
    return {
        "provider": provider,
        "configured": bool(resend_configured or smtp_configured),
        "resend_api_key": resend_key,
        "user": user,
        "password": pw,
        "host": host,
        "port": port,
        "from_name": from_name,
        "from_email": from_email,
        "reply_to": reply_to,
    }


def get_gmail_config() -> dict:
    """Backwards-compatible alias for get_mail_config()."""
    return get_mail_config()


def get_google_client_id() -> str:
    return env("GOOGLE_CLIENT_ID", "")


def get_yoco_config() -> dict:
    secret = env("YOCO_SECRET_KEY", "")
    public = env("YOCO_PUBLIC_KEY", "")
    webhook_secret = env("YOCO_WEBHOOK_SECRET", "")
    return {
        "secret_key": secret,
        "public_key": public,
        "webhook_secret": webhook_secret,
        "configured": bool(secret),
        "is_test_mode": (not secret) or secret.startswith("sk_test_"),
    }


def get_public_config() -> dict:
    """Safe public configuration exposed to the client browser (no internal credentials or usernames)."""
    mail = get_mail_config()
    yoco = get_yoco_config()
    google_id = get_google_client_id()
    otp_mode = get_require_email_otp()
    email_otp_active = (otp_mode == "true") or (otp_mode == "auto" and mail["configured"])
    return {
        "googleClientId": google_id,
        "googleConfigured": bool(google_id),
        "mailConfigured": mail["configured"],
        "emailVerificationRequired": email_otp_active,
        "yocoConfigured": yoco["configured"],
        "yocoPublicKey": yoco["public_key"],
        "isProduction": is_production(),
    }


def get_admin_diagnostics() -> dict:
    """Detailed infrastructure readiness diagnostics visible ONLY to authenticated administrators."""
    mail = get_mail_config()
    yoco = get_yoco_config()
    google_id = get_google_client_id()
    has_pg = bool(get_database_url())
    on_vercel = bool(os.environ.get("VERCEL"))
    otp_mode = get_require_email_otp()
    return {
        "isProduction": is_production(),
        "isVercel": on_vercel,
        "databaseMode": "postgres" if has_pg else "sqlite",
        "ephemeralDbWarning": bool(on_vercel and not has_pg),
        "defaultSecretWarning": bool(is_production() and is_default_app_secret()),
        "mailConfigured": mail["configured"],
        "mailProvider": mail["provider"],
        "mailFrom": mail["from_email"] if mail["configured"] else "",
        "otpMode": otp_mode,
        "emailVerificationRequired": (otp_mode == "true") or (otp_mode == "auto" and mail["configured"]),
        "googleConfigured": bool(google_id),
        "yocoConfigured": yoco["configured"],
        "yocoTestMode": yoco["is_test_mode"],
    }
