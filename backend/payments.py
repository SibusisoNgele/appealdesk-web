import base64
import hashlib
import hmac
import json
import time
import urllib.error
import urllib.request
from typing import Optional

from backend.config import get_yoco_config

YOCO_CHECKOUTS_URL = "https://payments.yoco.com/api/checkouts"


def create_yoco_checkout(
    amount_zar: int,
    case_id: int,
    ticket_ref: str,
    user_id: int,
    tier_id: str,
    plan_name: str,
    base_url: str,
) -> dict:
    """Create a real Yoco Checkout session via POST https://payments.yoco.com/api/checkouts."""
    cfg = get_yoco_config()
    if not cfg["configured"]:
        raise RuntimeError("YOCO_SECRET_KEY is not configured in .env yet.")

    amount_cents = max(200, int(amount_zar) * 100)  # Yoco minimum 200 cents (R2)
    payload = {
        "amount": amount_cents,
        "currency": "ZAR",
        "successUrl": f"{base_url}/?portal=profile&yoco_status=success&case_id={case_id}",
        "cancelUrl": f"{base_url}/?portal=plan&yoco_status=cancelled&case_id={case_id}",
        "failureUrl": f"{base_url}/?portal=plan&yoco_status=failed&case_id={case_id}",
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
        },
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=15) as resp:
            data = json.loads(resp.read().decode("utf-8"))
            return {
                "checkout_id": data.get("id", ""),
                "redirect_url": data.get("redirectUrl", ""),
                "status": data.get("status", "created"),
                "raw": data,
            }
    except urllib.error.HTTPError as e:
        err_body = ""
        try:
            err_body = e.read().decode("utf-8", errors="ignore")
        except Exception:
            pass
        raise RuntimeError(f"Yoco Checkout API error ({e.code}): {err_body or e.reason}") from e
    except Exception as e:
        raise RuntimeError(f"Unable to reach Yoco Checkout API: {e}") from e


def fetch_yoco_checkout_status(checkout_id: str) -> dict:
    """Verify live checkout completion directly against GET https://payments.yoco.com/api/checkouts/{id}."""
    cfg = get_yoco_config()
    clean_id = (checkout_id or "").strip()
    if not cfg["configured"] or not clean_id:
        return {"ok": False, "completed": False, "status": "unconfigured", "payment_id": ""}

    req = urllib.request.Request(
        f"{YOCO_CHECKOUTS_URL}/{clean_id}",
        headers={
            "Authorization": f"Bearer {cfg['secret_key']}",
            "Accept": "application/json",
        },
        method="GET",
    )
    try:
        with urllib.request.urlopen(req, timeout=12) as resp:
            data = json.loads(resp.read().decode("utf-8"))
            status = str(data.get("status") or "").lower()
            payment_id = str(data.get("paymentId") or "").strip()
            completed = (status in ("completed", "succeeded", "paid")) or bool(payment_id)
            return {
                "ok": True,
                "completed": completed,
                "status": status,
                "payment_id": payment_id or clean_id,
                "raw": data,
            }
    except Exception as exc:
        return {"ok": False, "completed": False, "status": "error", "payment_id": "", "error": str(exc)}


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
        secret_bytes = base64.b64decode(secret_part)
    except Exception:
        secret_bytes = secret_part.encode("utf-8")

    signed_content = f"{webhook_id}.{webhook_timestamp}.".encode("utf-8") + raw_body
    expected_digest = base64.b64encode(hmac.new(secret_bytes, signed_content, hashlib.sha256).digest()).decode("ascii")

    # webhook-signature can contain space-delimited entries like "v1,<base64sig>"
    for token in webhook_signature.replace(",", " , ").split():
        pass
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
