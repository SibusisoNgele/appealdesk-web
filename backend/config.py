import os
import time
from pathlib import Path
from urllib.parse import parse_qsl, urlencode, urlsplit, urlunsplit

ROOT_DIR = Path(__file__).resolve().parent.parent
DATA_DIR = ROOT_DIR / "data"

DEFAULT_DEV_SECRET = "dev-academic-appeal-desk-secret-2026-change-in-production"


_DOTENV_MTIME: float = 0.0
_DOTENV_MANAGED_KEYS: set[str] = set()
_DB_SETTINGS_CACHE: dict[str, str] = {}
_DB_SETTINGS_TS: float = 0.0
_DB_SETTINGS_TTL_SEC: float = 5.0


def invalidate_db_settings_cache() -> None:
    global _DB_SETTINGS_TS
    _DB_SETTINGS_TS = 0.0


def _load_db_settings() -> dict[str, str]:
    global _DB_SETTINGS_CACHE, _DB_SETTINGS_TS
    now = time.monotonic()
    if _DB_SETTINGS_TS and (now - _DB_SETTINGS_TS) < _DB_SETTINGS_TTL_SEC:
        return _DB_SETTINGS_CACHE
    try:
        from backend.db import DBConnection

        with DBConnection() as db:
            rows = db.fetchall("SELECT key, value FROM site_settings")
            _DB_SETTINGS_CACHE = {str(r["key"]): str(r.get("value") or "").strip() for r in rows}
            _DB_SETTINGS_TS = now
            return _DB_SETTINGS_CACHE
    except Exception:
        return _DB_SETTINGS_CACHE


def sync_local_dotenv(updates: dict[str, str]) -> None:
    """Best-effort sync of updated keys to local .env during local development (no-op on Vercel)."""
    if os.environ.get("VERCEL"):
        return
    env_path = ROOT_DIR / ".env"
    try:
        lines = env_path.read_text(encoding="utf-8").splitlines() if env_path.exists() else []
        remaining = {k: (v or "").strip() for k, v in updates.items()}
        new_lines: list[str] = []
        for raw_line in lines:
            stripped = raw_line.strip()
            if stripped and not stripped.startswith("#") and "=" in stripped:
                k = stripped.split("=", 1)[0].strip()
                if k in remaining:
                    new_lines.append(f"{k}={remaining.pop(k)}")
                    continue
            new_lines.append(raw_line)
        for k, v in remaining.items():
            new_lines.append(f"{k}={v}")
        env_path.write_text("\n".join(new_lines) + "\n", encoding="utf-8")
        for k, v in updates.items():
            os.environ[k] = (v or "").strip()
            _DOTENV_MANAGED_KEYS.add(k)
        _load_dotenv(force_reload=True)
    except OSError:
        pass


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
    return env("APP_BASE_URL", "http://localhost:8000").rstrip("/")


def get_public_https_url() -> str:
    """Return a valid public HTTPS base URL required by Yoco Live Checkout return URLs."""
    for key in ("PUBLIC_SITE_URL", "APP_PROD_URL", "APP_BASE_URL"):
        val = env(key, "").rstrip("/")
        if val.startswith("https://") and "localhost" not in val.lower() and "127.0.0.1" not in val:
            return val
    vercel_url = env("VERCEL_PROJECT_PRODUCTION_URL", "") or env("VERCEL_URL", "")
    if vercel_url:
        clean_v = vercel_url.replace("https://", "").replace("http://", "").rstrip("/")
        if clean_v:
            return f"https://{clean_v}"
    return "https://appealdesk.co.za"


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


def get_google_client_ids() -> list[str]:
    raw = env("GOOGLE_CLIENT_ID", "")
    if not raw:
        return []
    out: list[str] = []
    for part in raw.replace(";", ",").split(","):
        cleaned = part.strip().strip('"').strip("'").rstrip("/")
        if cleaned and cleaned.endswith(".apps.googleusercontent.com") and " " not in cleaned:
            out.append(cleaned)
    return out


def get_google_client_id() -> str:
    ids = get_google_client_ids()
    return ids[0] if ids else ""


def _mask_key(val: str, prefix_len: int = 8, suffix_len: int = 4) -> str:
    clean = (val or "").strip()
    if not clean:
        return ""
    if len(clean) <= prefix_len + suffix_len + 2:
        return clean[:4] + "••••"
    return f"{clean[:prefix_len]}••••{clean[-suffix_len:]}"


def _normalize_yoco_payment_link(raw_link: str) -> str:
    clean = (raw_link or "").strip()
    if not clean:
        return ""
    if not clean.startswith(("http://", "https://")):
        clean = "https://" + clean.lstrip("/")
    return clean.split("?", 1)[0].rstrip("/")


def get_yoco_config() -> dict:
    db_cfg = _load_db_settings()
    secret = (db_cfg.get("yoco_secret_key") or env("YOCO_SECRET_KEY", "")).strip()
    public = (db_cfg.get("yoco_public_key") or env("YOCO_PUBLIC_KEY", "")).strip()
    webhook_secret = (db_cfg.get("yoco_webhook_secret") or env("YOCO_WEBHOOK_SECRET", "")).strip()
    payment_link = _normalize_yoco_payment_link(db_cfg.get("yoco_payment_link") or env("YOCO_PAYMENT_LINK", ""))
    source = "admin_db" if (db_cfg.get("yoco_secret_key") or db_cfg.get("yoco_payment_link")) else ("env" if (secret or payment_link) else "none")
    is_live = secret.startswith(("sk_live_", "yoco_live_", "sklive_")) or (not secret and bool(payment_link))
    is_test = (not is_live) and (not secret or secret.startswith(("sk_test_", "yoco_test_", "sktest_")))
    prefix_len = 10 if secret.startswith("yoco_") else 8
    return {
        "secret_key": secret,
        "public_key": public,
        "webhook_secret": webhook_secret,
        "payment_link": payment_link,
        "api_configured": bool(secret),
        "payment_link_configured": bool(payment_link),
        "configured": bool(secret or payment_link),
        "webhook_configured": bool(webhook_secret),
        "is_live_mode": is_live,
        "is_test_mode": is_test,
        "source": source,
        "secret_key_masked": _mask_key(secret, prefix_len, 4),
        "webhook_secret_masked": _mask_key(webhook_secret, 6, 4),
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
        "yocoApiConfigured": yoco["api_configured"],
        "yocoPaymentLink": yoco["payment_link"],
        "yocoLiveMode": yoco["is_live_mode"],
        "yocoTestMode": yoco["is_test_mode"],
        "yocoPublicKey": yoco["public_key"],
        "yocoSecretMasked": yoco["secret_key_masked"],
        "yocoWebhookConfigured": yoco["webhook_configured"],
        "yocoWebhookMasked": yoco["webhook_secret_masked"],
        "yocoSource": yoco["source"],
    }
