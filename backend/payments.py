import base64
import hashlib
import hmac
import json
import ssl
import time
import urllib.error
import urllib.parse
import urllib.request
from typing import Optional

from backend.config import get_public_https_url, get_yoco_config

YOCO_CHECKOUTS_URL = "https://payments.yoco.com/api/checkouts"
YOCO_WEBHOOKS_URL = "https://payments.yoco.com/api/webhooks"
_USER_AGENT = "AppealDesk/1.0"


def build_yoco_payment_link_url(payment_link: str, amount_zar: int, ticket_ref: str) -> str:
    """Build a pre-filled Yoco Payment Page URL (https://pay.yoco.com/<slug>?amount=...&reference=...)."""
    base = (payment_link or "").strip()
    if not base:
        return ""
    if not base.startswith(("http://", "https://")):
        base = "https://" + base.lstrip("/")
    base = base.split("?", 1)[0].rstrip("/")
    qs = urllib.parse.urlencode({"amount": f"{max(2, int(amount_zar))}.00", "reference": ticket_ref})
    return f"{base}?{qs}"


def create_yoco_checkout(
    amount_zar: int,
    case_id: int,
    ticket_ref: str,
    user_id: int,
    tier_id: str,
    plan_name: str,
    base_url: str,
) -> dict:
    """Create a real Yoco Checkout session via POST https://payments.yoco.com/api/checkouts (or fallback to Yoco Payment Link)."""
    cfg = get_yoco_config()
    if not cfg["configured"]:
        raise RuntimeError("Yoco payment gateway is not configured yet. Add your Yoco Secret Key or Payment Link in /admin.")

    if not cfg.get("api_configured") and cfg.get("payment_link"):
        link_url = build_yoco_payment_link_url(cfg["payment_link"], amount_zar, ticket_ref)
        return {
            "checkout_id": f"YOCOLINK-{ticket_ref}",
            "redirect_url": link_url,
            "status": "payment_link",
            "mode": "payment_link",
            "raw": {"redirectUrl": link_url},
        }

    # Yoco Live Mode strictly rejects http:// and localhost/127.0.0.1 in successUrl/cancelUrl/failureUrl with HTTP 400.
    return_base = (base_url or "").rstrip("/")
    is_local_or_http = (
        (not return_base.startswith("https://"))
        or ("localhost" in return_base.lower())
        or ("127.0.0.1" in return_base)
    )
    if cfg.get("is_live_mode") and is_local_or_http:
        return_base = get_public_https_url()

    amount_cents = max(200, int(amount_zar) * 100)  # Yoco minimum 200 cents (R2)
    payload = {
        "amount": amount_cents,
        "currency": "ZAR",
        "successUrl": f"{return_base}/?portal=profile&yoco_status=success&case_id={case_id}",
        "cancelUrl": f"{return_base}/?portal=plan&yoco_status=cancelled&case_id={case_id}",
        "failureUrl": f"{return_base}/?portal=plan&yoco_status=failed&case_id={case_id}",
        "metadata": {
            "caseId": str(case_id),
            "ticketRef": ticket_ref,
            "userId": str(user_id),
            "tierId": tier_id,
            "planName": plan_name,
        },
    }

    req = urllib.request.Request(
        YOCO_CHECKOUTS_URL,
        data=json.dumps(payload).encode("utf-8"),
        headers={
            "Authorization": f"Bearer {cfg['secret_key']}",
            "Content-Type": "application/json",
            "Accept": "application/json",
            "User-Agent": _USER_AGENT,
        },
        method="POST",
    )
    try:
        ctx = ssl.create_default_context()
        with urllib.request.urlopen(req, timeout=15, context=ctx) as resp:
            data = json.loads(resp.read().decode("utf-8"))
            return {
                "checkout_id": data.get("id", ""),
                "redirect_url": data.get("redirectUrl", ""),
                "status": data.get("status", "created"),
                "mode": "api",
                "raw": data,
            }
    except urllib.error.HTTPError as e:
        if cfg.get("payment_link"):
            link_url = build_yoco_payment_link_url(cfg["payment_link"], amount_zar, ticket_ref)
            return {
                "checkout_id": f"YOCOLINK-{ticket_ref}",
                "redirect_url": link_url,
                "status": "payment_link",
                "mode": "payment_link",
                "raw": {"redirectUrl": link_url, "fallbackFromHttp": e.code},
            }
        err_body = ""
        try:
            err_body = e.read().decode("utf-8", errors="ignore")
        except Exception:
            pass
        if e.code in (401, 403):
            hint = (
                " Make sure your Yoco online store/domain is verified, or check Selling Online -> Payment Gateway in portal.yoco.com for an sk_live_... Secret Key (or add your https://pay.yoco.com/... link in /admin)."
                if cfg["secret_key"].startswith("yoco_")
                else " Verify your Secret Key in Yoco Portal -> Selling Online -> Payment Gateway (or add your https://pay.yoco.com/... link in /admin)."
            )
            raise RuntimeError(f"Yoco Checkout API rejected the key (HTTP {e.code}).{hint}") from e
        raise RuntimeError(f"Yoco Checkout API error ({e.code}): {err_body or e.reason}") from e
    except Exception as e:
        raise RuntimeError(f"Unable to reach Yoco Checkout API: {e}") from e


def fetch_yoco_checkout_status(checkout_id: str) -> dict:
    """Verify live checkout completion directly against GET https://payments.yoco.com/api/checkouts/{id}."""
    cfg = get_yoco_config()
    clean_id = (checkout_id or "").strip()
    if not cfg.get("api_configured") or not clean_id or clean_id.startswith("YOCOLINK-"):
        return {"ok": False, "completed": False, "status": "payment_link" if clean_id.startswith("YOCOLINK-") else "unconfigured", "payment_id": ""}

    req = urllib.request.Request(
        f"{YOCO_CHECKOUTS_URL}/{clean_id}",
        headers={
            "Authorization": f"Bearer {cfg['secret_key']}",
            "Accept": "application/json",
            "User-Agent": _USER_AGENT,
        },
        method="GET",
    )
    try:
        ctx = ssl.create_default_context()
        with urllib.request.urlopen(req, timeout=12, context=ctx) as resp:
            data = json.loads(resp.read().decode("utf-8"))
            status = str(data.get("status") or "").lower()
            payment_id = str(data.get("paymentId") or "").strip()
            completed = status in ("completed", "succeeded", "paid")
            return {
                "ok": True,
                "completed": completed,
                "status": status,
                "payment_id": payment_id or clean_id,
                "raw": data,
            }
    except Exception as exc:
        return {"ok": False, "completed": False, "status": "error", "payment_id": "", "error": str(exc)}


def verify_yoco_secret_key(secret_key: str) -> dict:
    """Verify a Yoco Secret Key (yoco_live_..., sk_live_..., yoco_test_..., or sk_test_...) live against Yoco's API."""
    clean = (secret_key or "").strip()
    if not clean:
        raise ValueError("Please enter your Yoco Secret Key (starts with yoco_live_, sk_live_, yoco_test_, or sk_test_).")
    if not clean.startswith(("yoco_live_", "sk_live_", "sklive_", "yoco_test_", "sk_test_", "sktest_")):
        raise ValueError(
            "Yoco Secret Key must start with 'yoco_live_' / 'sk_live_' (Live) or 'yoco_test_' / 'sk_test_' (Test/Sandbox)."
        )

    mode = "live" if clean.startswith(("yoco_live_", "sk_live_", "sklive_")) else "test"
    ctx = ssl.create_default_context()
    auth_headers = {
        "Authorization": f"Bearer {clean}",
        "Accept": "application/json",
        "User-Agent": _USER_AGENT,
    }

    req = urllib.request.Request(YOCO_WEBHOOKS_URL, headers=auth_headers, method="GET")
    try:
        with urllib.request.urlopen(req, timeout=12, context=ctx) as resp:
            raw_text = resp.read().decode("utf-8")
            parsed = json.loads(raw_text) if raw_text.strip() else {}
            subs = parsed.get("subscriptions") if isinstance(parsed, dict) else (parsed if isinstance(parsed, list) else [])
            return {"ok": True, "verified": True, "mode": mode, "subscriptions": subs or []}
    except urllib.error.HTTPError as e:
        if e.code in (401, 403):
            raise ValueError(
                f"Yoco rejected this Secret Key (HTTP {e.code}). Copy the exact Secret Key from Yoco Portal -> Sales -> Online -> Checkout API."
            ) from e
        # Some Checkout API tokens only scope /api/checkouts; probe a non-existent checkout ID (404 = authenticated, 401/403 = invalid key)
        probe_req = urllib.request.Request(
            f"{YOCO_CHECKOUTS_URL}/chk_000000000000000000000000",
            headers=auth_headers,
            method="GET",
        )
        try:
            with urllib.request.urlopen(probe_req, timeout=12, context=ctx):
                return {"ok": True, "verified": True, "mode": mode, "subscriptions": []}
        except urllib.error.HTTPError as pe:
            if pe.code in (401, 403):
                raise ValueError(
                    f"Yoco rejected this Secret Key (HTTP {pe.code}). Copy the exact Secret Key from Yoco Portal -> Sales -> Online -> Checkout API."
                ) from pe
            if pe.code in (400, 404):
                return {"ok": True, "verified": True, "mode": mode, "subscriptions": []}
            err_body = ""
            try:
                err_body = pe.read().decode("utf-8", errors="ignore")[:200]
            except Exception:
                pass
            raise RuntimeError(f"Yoco API returned HTTP {pe.code}: {err_body or pe.reason}") from pe
    except Exception as e:
        raise RuntimeError(f"Could not reach Yoco API to verify key: {e}") from e


def register_yoco_webhook(secret_key: str, webhook_url: str, name: str = "Appeal Desk Checkout Webhook") -> dict:
    """Register an HTTPS webhook endpoint on Yoco and return its one-time whsec_... signing secret."""
    clean_key = (secret_key or "").strip()
    clean_url = (webhook_url or "").strip()
    if not clean_key or not clean_url.startswith("https://"):
        return {"ok": False, "secret": "", "error": "HTTPS domain required to register Yoco webhook."}

    payload = {"name": name, "url": clean_url}
    req = urllib.request.Request(
        YOCO_WEBHOOKS_URL,
        data=json.dumps(payload).encode("utf-8"),
        headers={
            "Authorization": f"Bearer {clean_key}",
            "Content-Type": "application/json",
            "Accept": "application/json",
            "User-Agent": _USER_AGENT,
        },
        method="POST",
    )
    try:
        ctx = ssl.create_default_context()
        with urllib.request.urlopen(req, timeout=12, context=ctx) as resp:
            data = json.loads(resp.read().decode("utf-8"))
            wh_secret = str(data.get("secret") or "").strip()
            return {
                "ok": bool(wh_secret),
                "id": str(data.get("id") or ""),
                "secret": wh_secret,
                "mode": str(data.get("mode") or ""),
                "url": str(data.get("url") or clean_url),
            }
    except urllib.error.HTTPError as e:
        err_body = ""
        try:
            err_body = e.read().decode("utf-8", errors="ignore")[:240]
        except Exception:
            pass
        return {"ok": False, "secret": "", "error": f"HTTP {e.code}: {err_body or e.reason}"}
    except Exception as e:
        return {"ok": False, "secret": "", "error": str(e)}


def verify_yoco_webhook_signature(
    raw_body: bytes,
    webhook_id: str,
    webhook_timestamp: str,
    webhook_signature: str,
    secret_override: Optional[str] = None,
) -> bool:
    """Verify Standard Webhooks HMAC-SHA256 signature sent by Yoco."""
    secret = (secret_override or get_yoco_config().get("webhook_secret") or "").strip()
    if not secret or not webhook_id or not webhook_timestamp or not webhook_signature:
        return False

    try:
        ts_int = int(webhook_timestamp)
        if abs(int(time.time()) - ts_int) > 300:
            return False
    except ValueError:
        return False

    secret_part = secret[6:] if secret.startswith("whsec_") else secret
    try:
        normalized_b64 = secret_part.replace("-", "+").replace("_", "/")
        pad = "=" * ((4 - len(normalized_b64) % 4) % 4)
        secret_bytes = base64.b64decode(normalized_b64 + pad)
    except Exception:
        secret_bytes = secret_part.encode("utf-8")

    signed_content = f"{webhook_id}.{webhook_timestamp}.".encode("utf-8") + raw_body
    expected_digest = base64.b64encode(hmac.new(secret_bytes, signed_content, hashlib.sha256).digest()).decode("ascii")

    candidates = []
    for part in webhook_signature.split(" "):
        part = part.strip()
        if not part:
            continue
        if "," in part:
            ver, sig = part.split(",", 1)
            if ver.strip() == "v1":
                candidates.append(sig.strip())
        else:
            candidates.append(part)

    return any(hmac.compare_digest(expected_digest, cand) for cand in candidates)
