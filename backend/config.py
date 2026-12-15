import os
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent.parent
DATA_DIR = ROOT_DIR / "data"


def _load_dotenv() -> None:
    """Load key=value pairs from .env into os.environ without overwriting existing env vars."""
    env_path = ROOT_DIR / ".env"
    if not env_path.exists():
        return
    try:
        for raw_line in env_path.read_text(encoding="utf-8").splitlines():
            line = raw_line.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            key, val = line.split("=", 1)
            key = key.strip()
            val = val.strip().strip('"').strip("'")
            if key and key not in os.environ:
                os.environ[key] = val
    except OSError:
        pass


_load_dotenv()


def env(key: str, default: str = "") -> str:
    return (os.environ.get(key) or default).strip()


def get_app_secret() -> str:
    return env("APP_SECRET", "dev-academic-appeal-desk-secret-2026-change-in-production")


def get_base_url(request_origin: str = "") -> str:
    if request_origin:
        return request_origin.rstrip("/")
    return env("APP_BASE_URL", "http://127.0.0.1:8000").rstrip("/")


def get_database_url() -> str:
    return env("DATABASE_URL", "")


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
    if explicit in ("1", "true", "yes"):
        return True
    if explicit in ("0", "false", "no"):
        return False
    # Never auto-seed fake demo students on live Vercel production
    return not bool(os.environ.get("VERCEL"))


def get_gmail_config() -> dict:
    user = env("GMAIL_USER", "") or env("SMTP_USER", "")
    pw = (env("GMAIL_APP_PASSWORD", "") or env("SMTP_PASSWORD", "")).replace(" ", "")
    host = env("SMTP_HOST", "smtp.gmail.com")
    port = int(env("SMTP_PORT", "465") or "465")
    from_name = env("MAIL_FROM_NAME", "Academic Appeal Desk")
    from_email = env("MAIL_FROM_EMAIL", user)
    return {
        "user": user,
        "password": pw,
        "host": host,
        "port": port,
        "from_name": from_name,
        "from_email": from_email,
        "configured": bool(user and pw),
    }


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
    gmail = get_gmail_config()
    yoco = get_yoco_config()
    google_id = get_google_client_id()
    db_mode = "postgres" if get_database_url() else "sqlite"
    return {
        "googleClientId": google_id,
        "googleConfigured": bool(google_id),
        "gmailConfigured": gmail["configured"],
        "gmailUser": gmail["user"] if gmail["configured"] else "",
        "yocoConfigured": yoco["configured"],
        "yocoPublicKey": yoco["public_key"],
        "yocoTestMode": yoco["is_test_mode"],
        "databaseMode": db_mode,
        "isVercel": bool(os.environ.get("VERCEL")),
    }
