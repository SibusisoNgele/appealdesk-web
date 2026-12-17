import base64
import hashlib
import hmac
import json
import re
import secrets
import ssl
import time
import urllib.error
import urllib.parse
import urllib.request
from datetime import datetime, timedelta, timezone
from typing import Optional

from backend.config import get_app_secret, get_google_client_id, get_google_client_ids

CLIENT_COOKIE_NAME = "aad_session"
ADMIN_COOKIE_NAME = "aad_admin_session"
SESSION_TTL_SECONDS = 60 * 60 * 24 * 7  # 7 days
OTP_TTL_MINUTES = 15


def hash_password(password: str) -> str:
    salt = secrets.token_hex(16)
    dk = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt.encode("utf-8"), 260000)
    return f"pbkdf2_sha256$260000${salt}${base64.b64encode(dk).decode('ascii')}"


def verify_password(password: str, stored_hash: str) -> bool:
    if not password or not stored_hash or "$" not in stored_hash:
        return False
    try:
        algo, rounds_str, salt, b64_hash = stored_hash.split("$", 3)
        if algo != "pbkdf2_sha256":
            return False
        rounds = int(rounds_str)
        dk = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt.encode("utf-8"), rounds)
        candidate = base64.b64encode(dk).decode("ascii")
        return hmac.compare_digest(candidate, b64_hash)
    except Exception:
        return False


def generate_otp() -> tuple[str, str, str]:
    """Return (plain_6_digit_code, sha256_hash, iso_expires_at)."""
    code = f"{secrets.randbelow(900000) + 100000:06d}"
    code_hash = hash_otp(code)
    expires_at = (datetime.now(timezone.utc) + timedelta(minutes=OTP_TTL_MINUTES)).strftime("%Y-%m-%dT%H:%M:%SZ")
    return code, code_hash, expires_at


def normalize_otp_input(code: str) -> str:
    return re.sub(r"[\s\-]+", "", (code or "").strip())


def hash_otp(code: str) -> str:
    secret = get_app_secret().encode("utf-8")
    clean = normalize_otp_input(code)
    return hmac.new(secret, clean.encode("utf-8"), hashlib.sha256).hexdigest()


def is_otp_expired(expires_at_iso: str) -> bool:
    try:
        exp = datetime.strptime(expires_at_iso, "%Y-%m-%dT%H:%M:%SZ").replace(tzinfo=timezone.utc)
        return datetime.now(timezone.utc) > exp
    except Exception:
        return True


def _b64url_encode(raw: bytes) -> str:
    return base64.urlsafe_b64encode(raw).decode("ascii").rstrip("=")


def _b64url_decode(s: str) -> bytes:
    pad = "=" * ((4 - len(s) % 4) % 4)
    return base64.urlsafe_b64decode((s + pad).encode("ascii"))


def create_session_token(user_id: int, email: str, role: str) -> str:
    payload = {
        "uid": int(user_id),
        "email": email.lower(),
        "role": role,
        "exp": int(time.time()) + SESSION_TTL_SECONDS,
    }
    encoded = _b64url_encode(json.dumps(payload, separators=(",", ":")).encode("utf-8"))
    sig = hmac.new(get_app_secret().encode("utf-8"), encoded.encode("ascii"), hashlib.sha256).digest()
    return f"{encoded}.{_b64url_encode(sig)}"


def verify_session_token(token: str, required_role: Optional[str] = None) -> Optional[dict]:
    if not token or "." not in token:
        return None
    try:
        encoded, sig_b64 = token.split(".", 1)
        expected_sig = hmac.new(get_app_secret().encode("utf-8"), encoded.encode("ascii"), hashlib.sha256).digest()
        provided_sig = _b64url_decode(sig_b64)
        if not hmac.compare_digest(expected_sig, provided_sig):
            return None
        payload = json.loads(_b64url_decode(encoded).decode("utf-8"))
        if int(payload.get("exp", 0)) < int(time.time()):
            return None
        if required_role and payload.get("role") != required_role:
            return None
        return payload
    except Exception:
        return None


def parse_cookies(cookie_header: str) -> dict:
    out = {}
    if not cookie_header:
        return out
    for part in cookie_header.split(";"):
        if "=" in part:
            k, v = part.split("=", 1)
            out[k.strip()] = v.strip()
    return out


def make_set_cookie_header(name: str, value: str, max_age: int = SESSION_TTL_SECONDS, secure: bool = False) -> str:
    parts = [
        f"{name}={value}",
        "Path=/",
        "HttpOnly",
        "SameSite=Lax",
        f"Max-Age={max_age}",
    ]
    if secure:
        parts.append("Secure")
    return "; ".join(parts)


def verify_google_id_token(id_token: str) -> dict:
    """Verify a real Google Identity Services ID token via Google's tokeninfo endpoint."""
    allowed_ids = get_google_client_ids()
    if not allowed_ids:
        raise ValueError("GOOGLE_CLIENT_ID is not configured with a valid .apps.googleusercontent.com Web Client ID.")
    if not id_token or len(id_token) < 20:
        raise ValueError("Missing or malformed Google credential token.")

    url = "https://oauth2.googleapis.com/tokeninfo?" + urllib.parse.urlencode({"id_token": id_token})
    req = urllib.request.Request(url, headers={"Accept": "application/json"})
    try:
        ctx = ssl.create_default_context()
        with urllib.request.urlopen(req, timeout=12, context=ctx) as resp:
            info = json.loads(resp.read().decode("utf-8"))
    except urllib.error.HTTPError as e:
        raise ValueError(f"Google token verification rejected ({e.code}).") from e
    except Exception as e:
        raise ValueError(f"Could not reach Google verification service: {e}") from e

    aud = (info.get("aud") or "").strip()
    iss = (info.get("iss") or "").strip()
    if aud not in allowed_ids:
        raise ValueError("Google sign-in Client ID mismatch. Please verify GOOGLE_CLIENT_ID matches your Web application Client ID.")
    if iss and iss not in ("accounts.google.com", "https://accounts.google.com"):
        raise ValueError("Invalid Google token issuer.")
    try:
        if int(info.get("exp", 0)) < int(time.time()):
            raise ValueError("Google sign-in token expired. Please try again.")
    except ValueError:
        raise
    except Exception:
        pass
    if str(info.get("email_verified", "")).lower() != "true":
        raise ValueError("Your Google account email is not verified.")
    email = (info.get("email") or "").strip().lower()
    if not email:
        raise ValueError("Google token did not include an email address.")

    return {
        "email": email,
        "full_name": (info.get("name") or email.split("@")[0]).strip(),
        "google_sub": (info.get("sub") or "").strip(),
    }
