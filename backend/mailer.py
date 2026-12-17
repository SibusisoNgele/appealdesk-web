import base64
import html
import json
import smtplib
import ssl
import urllib.error
import urllib.request
from email.message import EmailMessage
from typing import Optional

from backend.config import get_base_url, get_mail_config, get_public_https_url
from backend.db import DBConnection, utc_now_iso

_FONT_SANS = "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif"
_FONT_DISPLAY = "'Outfit', 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif"
_FONT_MONO = "'JetBrains Mono', 'SFMono-Regular', Consolas, 'Liberation Mono', Menlo, monospace"


def _clean_prose(val: str) -> str:
    """Normalize text and ensure zero em-dashes appear in outbound correspondence."""
    return str(val or "").replace("\u2014", " - ").replace("\u2013", "-")


def _esc(val: str) -> str:
    return html.escape(_clean_prose(val))


def _resolve_asset_base(base_url: str = "") -> str:
    clean = (base_url or "").strip().rstrip("/")
    if clean.startswith("https://") and "localhost" not in clean.lower() and "127.0.0.1" not in clean:
        return clean
    return get_public_https_url().rstrip("/")


def _build_cta_button(href: str, label: str) -> str:
    safe_href = html.escape(href, quote=True)
    safe_label = _esc(label)
    return f"""
    <table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin:24px 0 6px 0;">
      <tr>
        <td align="center" bgcolor="#002855" style="background-color:#002855;border:1px solid #001f42;border-radius:6px;">
          <a href="{safe_href}" target="_blank" style="display:inline-block;padding:13px 24px;font-family:{_FONT_DISPLAY};font-size:14px;font-weight:700;line-height:1.2;color:#ffffff;text-decoration:none;letter-spacing:0.01em;">
            {safe_label} &rarr;
          </a>
        </td>
      </tr>
    </table>
    """


def _build_dossier_table(rows: list[tuple[str, str]], accent_color: str = "#002855") -> str:
    trs = []
    total = len(rows)
    for idx, (label, value) in enumerate(rows):
        border_b = "border-bottom:1px solid #dfd9ce;" if idx < total - 1 else ""
        is_code = any(k in label.lower() for k in ("reference", "code", "cutoff", "deadline", "amount", "settled"))
        val_font = _FONT_MONO if is_code else _FONT_SANS
        trs.append(
            f"""
            <tr>
              <td width="38%" valign="top" style="padding:10px 14px;{border_b}font-family:{_FONT_SANS};font-size:12.5px;font-weight:600;color:#475569;line-height:1.45;">
                {_esc(label)}
              </td>
              <td width="62%" valign="top" style="padding:10px 14px;{border_b}font-family:{val_font};font-size:13px;font-weight:700;color:#002855;line-height:1.45;">
                {_esc(value)}
              </td>
            </tr>
            """
        )
    return f"""
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:18px 0;background-color:#f4f0e8;border:1px solid #d5cfc3;border-top:3px solid {accent_color};border-radius:6px;overflow:hidden;">
      {''.join(trs)}
    </table>
    """


def _wrap_html_email(
    title: str,
    preheader: str,
    body_html: str,
    eyebrow: str = "WITS READMISSIONS & WRC ADVISORY",
    subtitle: str = "",
    badge_right: str = "POPIA ACT 4 OF 2013",
    hero_image: str = "great-hall-main.jpg",
    base_url: str = "",
) -> str:
    """
    High-level institutional HTML email matching appealdesk.co.za:
    - Outer Great Hall sandstone campus background with warm translucent stone wash (#eae6df / rgba)
    - Top warm editorial paper masthead (#faf8f4) with 3px Wits Navy rule & official logo
    - Deep Wits Navy campus photo hero banner (#002855 + scrim + gold accent rule)
    - Authentic warm editorial paper letter surface (#faf8f4, zero stark white)
    - Exact website font suite: Outfit (headings), Plus Jakarta Sans (body), JetBrains Mono (codes)
    """
    asset_base = _resolve_asset_base(base_url)
    site_url = get_base_url(base_url) if base_url else asset_base
    bg_campus_url = f"{asset_base}/assets/images/great-hall-main.jpg"
    hero_photo_url = f"{asset_base}/assets/images/{hero_image}"
    logo_url = f"{asset_base}/assets/images/logo.png"

    subtitle_block = (
        f'<p style="margin:8px 0 0 0;font-family:{_FONT_SANS};font-size:13.5px;line-height:1.55;color:#dbe7f5;font-weight:400;">{_esc(subtitle)}</p>'
        if subtitle
        else ""
    )

    return f"""<!DOCTYPE html>
<html lang="en-ZA" xmlns="http://www.w3.org/1999/xhtml" xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta http-equiv="X-UA-Compatible" content="IE=edge" />
  <meta name="x-apple-disable-message-reformatting" />
  <meta name="color-scheme" content="light" />
  <meta name="supported-color-schemes" content="light" />
  <title>{_esc(title)}</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@500;600;700&family=Outfit:wght@600;700&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap" rel="stylesheet" />
  <!--[if mso]>
  <noscript>
    <xml>
      <o:OfficeDocumentSettings>
        <o:PixelsPerInch>96</o:PixelsPerInch>
      </o:OfficeDocumentSettings>
    </xml>
  </noscript>
  <![endif]-->
  <style type="text/css">
    @import url('https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@500;600;700&family=Outfit:wght@600;700&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap');
    body, table, td, a {{ -webkit-text-size-adjust: 100%; -ms-text-size-adjust: 100%; }}
    table, td {{ mso-table-lspace: 0pt; mso-table-rspace: 0pt; }}
    img {{ -ms-interpolation-mode: bicubic; border: 0; outline: none; text-decoration: none; }}
    body {{ margin: 0 !important; padding: 0 !important; width: 100% !important; background-color: #eae6df; }}
    @media only screen and (max-width: 640px) {{
      .aad-outer-pad {{ padding: 14px 8px !important; }}
      .aad-card {{ width: 100% !important; max-width: 100% !important; }}
      .aad-px {{ padding-left: 20px !important; padding-right: 20px !important; }}
      .aad-hero-pad {{ padding: 24px 20px !important; }}
      .aad-h1 {{ font-size: 21px !important; line-height: 1.24 !important; }}
      .aad-stack {{ display: block !important; width: 100% !important; text-align: left !important; }}
    }}
  </style>
</head>
<body style="margin:0;padding:0;background-color:#eae6df;font-family:{_FONT_SANS};color:#1e293b;-webkit-font-smoothing:antialiased;">
  <!-- Hidden Inbox Preheader -->
  <div style="display:none;font-size:1px;line-height:1px;max-height:0px;max-width:0px;opacity:0;overflow:hidden;mso-hide:all;">
    {_esc(preheader)}&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;
  </div>

  <!-- Outer Full-Bleed Great Hall Sandstone Campus Backdrop -->
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" bgcolor="#eae6df" background="{html.escape(bg_campus_url, quote=True)}" style="width:100%;background-color:#eae6df;background-image:url('{html.escape(bg_campus_url, quote=True)}');background-size:cover;background-position:center top;background-repeat:no-repeat;">
    <tr>
      <td align="center" bgcolor="#eae6df" style="background-color:rgba(236, 232, 224, 0.84);">
        <!--[if gte mso 9]>
        <v:rect xmlns:v="urn:schemas-microsoft-com:vml" fill="true" stroke="false" style="mso-width-percent:1000;">
          <v:fill type="tile" src="{html.escape(bg_campus_url, quote=True)}" color="#eae6df" />
          <v:textbox style="mso-fit-shape-to-text:true" inset="0,0,0,0">
        <![endif]-->
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
          <tr>
            <td align="center" class="aad-outer-pad" style="padding:32px 14px;">

              <!-- Main 620px Institutional Editorial Sheet (#faf8f4 Warm Paper) -->
              <table role="presentation" width="620" cellspacing="0" cellpadding="0" border="0" class="aad-card" style="max-width:620px;width:100%;background-color:#faf8f4;border:1px solid #c6cfd9;border-top:3.5px solid #002855;border-radius:8px;overflow:hidden;box-shadow:0 14px 34px rgba(6, 21, 42, 0.14);">

                <!-- 1. Editorial Masthead Header (Matches Website Sticky Header) -->
                <tr>
                  <td class="aad-px" bgcolor="#faf8f4" style="padding:16px 30px;background-color:#faf8f4;border-bottom:1px solid #dce2ea;">
                    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                      <tr>
                        <td valign="middle" align="left">
                          <a href="{html.escape(site_url, quote=True)}" target="_blank" style="text-decoration:none;color:#002855;font-family:{_FONT_DISPLAY};font-size:16px;font-weight:700;">
                            <img src="{html.escape(logo_url, quote=True)}" alt="Academic Appeal Desk" height="38" style="display:block;height:38px;width:auto;max-width:175px;border:0;color:#002855;font-family:{_FONT_DISPLAY};font-size:15px;font-weight:700;" />
                          </a>
                        </td>
                        <td valign="middle" align="right" style="padding-left:12px;">
                          <span style="display:inline-block;padding:4px 9px;background-color:#eef2f7;border:1px solid #cbd5e1;border-radius:4px;font-family:{_FONT_MONO};font-size:10.5px;font-weight:700;color:#002855;letter-spacing:0.04em;white-space:nowrap;">
                            {_esc(badge_right)}
                          </span>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>

                <!-- 2. Deep Wits-Navy Campus Photograph Hero Banner -->
                <tr>
                  <td bgcolor="#002855" background="{html.escape(hero_photo_url, quote=True)}" style="background-color:#002855;background-image:url('{html.escape(hero_photo_url, quote=True)}');background-size:cover;background-position:center 38%;background-repeat:no-repeat;border-bottom:2.5px solid #b08a3e;">
                    <!--[if gte mso 9]>
                    <v:rect xmlns:v="urn:schemas-microsoft-com:vml" fill="true" stroke="false" style="width:620px;height:146px;">
                      <v:fill type="frame" src="{html.escape(hero_photo_url, quote=True)}" color="#002855" />
                      <v:textbox inset="0,0,0,0">
                    <![endif]-->
                    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                      <tr>
                        <td class="aad-hero-pad" style="padding:28px 30px;background-color:rgba(6, 22, 45, 0.80);">
                          <div style="font-family:{_FONT_MONO};font-size:11px;font-weight:700;letter-spacing:0.09em;text-transform:uppercase;color:#dfc182;margin-bottom:7px;">
                            {_esc(eyebrow)}
                          </div>
                          <h1 class="aad-h1" style="margin:0;font-family:{_FONT_DISPLAY};font-size:23px;font-weight:700;line-height:1.25;letter-spacing:-0.018em;color:#ffffff;">
                            {_esc(title)}
                          </h1>
                          {subtitle_block}
                        </td>
                      </tr>
                    </table>
                    <!--[if gte mso 9]>
                      </v:textbox>
                    </v:rect>
                    <![endif]-->
                  </td>
                </tr>

                <!-- 3. Warm Editorial Paper Letter Body (#faf8f4) -->
                <tr>
                  <td class="aad-px" bgcolor="#faf8f4" style="padding:28px 30px 30px 30px;background-color:#faf8f4;font-family:{_FONT_SANS};font-size:14.5px;line-height:1.66;color:#1e293b;">
                    {body_html}
                  </td>
                </tr>

                <!-- 4. Sandstone Editorial Footer (Matches Website Footer) -->
                <tr>
                  <td class="aad-px" bgcolor="#f1ede4" style="padding:20px 30px;background-color:#f1ede4;border-top:1px solid #d5cfc3;font-family:{_FONT_SANS};font-size:12px;line-height:1.58;color:#475569;">
                    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                      <tr>
                        <td class="aad-stack" valign="top" style="padding-bottom:10px;">
                          <strong style="font-family:{_FONT_DISPLAY};font-size:13px;color:#002855;">Academic Appeal Desk</strong>
                          <span style="color:#94a3b8;"> &middot; </span>
                          <a href="{html.escape(site_url, quote=True)}" target="_blank" style="color:#0d4785;font-weight:600;text-decoration:none;">appealdesk.co.za</a><br />
                          <span style="color:#64748b;font-size:11.5px;">Independent South African readmissions &amp; WRC appeal advisory for all 5 Wits Faculties. Not part of central University administration.</span>
                        </td>
                      </tr>
                      <tr>
                        <td style="padding-top:10px;border-top:1px solid #dfd9ce;font-size:11.5px;color:#64748b;">
                          Advisory Desk: <a href="mailto:support@appealdesk.co.za" style="color:#002855;font-weight:600;text-decoration:none;">support@appealdesk.co.za</a>
                          &nbsp;&middot;&nbsp; POPIA Act 4 of 2013 Confidential Record
                          &nbsp;&middot;&nbsp; Secure Yoco ZAR Checkout
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>

              </table>
              <!-- /Main 620px Institutional Editorial Sheet -->

            </td>
          </tr>
        </table>
        <!--[if gte mso 9]>
          </v:textbox>
        </v:rect>
        <![endif]-->
      </td>
    </tr>
  </table>
</body>
</html>"""


def send_email(
    db: DBConnection,
    to_email: str,
    subject: str,
    template_key: str,
    body_html: str,
    body_text: str,
    user_id: Optional[int] = None,
    case_id: Optional[int] = None,
    attachment_name: str = "",
    attachment_bytes: Optional[bytes] = None,
) -> dict:
    """Send real email via Resend HTTPS API or SMTP (xneelo / Gmail / custom domain), and log into email_logs."""
    cfg = get_mail_config()
    delivery_status = "not_configured"
    error_message = ""
    clean_subject = _clean_prose(subject)
    clean_text = _clean_prose(body_text)

    if cfg["provider"] == "resend" and cfg["resend_api_key"]:
        try:
            payload: dict = {
                "from": f"{cfg['from_name']} <{cfg['from_email']}>",
                "to": [to_email],
                "subject": clean_subject,
                "html": body_html,
                "text": clean_text,
            }
            if cfg.get("reply_to"):
                payload["reply_to"] = cfg["reply_to"]
            if attachment_bytes and attachment_name:
                payload["attachments"] = [
                    {
                        "filename": attachment_name,
                        "content": base64.b64encode(attachment_bytes).decode("ascii"),
                    }
                ]
            req = urllib.request.Request(
                "https://api.resend.com/emails",
                data=json.dumps(payload).encode("utf-8"),
                headers={
                    "Authorization": f"Bearer {cfg['resend_api_key']}",
                    "Content-Type": "application/json",
                    "Accept": "application/json",
                    "User-Agent": "AppealDesk/1.0",
                },
                method="POST",
            )
            ctx = ssl.create_default_context()
            with urllib.request.urlopen(req, timeout=12, context=ctx) as resp:
                if 200 <= resp.status < 300:
                    delivery_status = "sent_resend"
                else:
                    delivery_status = "failed"
                    error_message = f"Resend HTTP {resp.status}"
        except urllib.error.HTTPError as exc:
            delivery_status = "failed"
            try:
                error_message = exc.read().decode("utf-8", errors="ignore")[:300]
            except Exception:
                error_message = str(exc)
        except Exception as exc:
            delivery_status = "failed"
            error_message = str(exc)

    elif cfg["provider"] == "smtp" and cfg["configured"]:
        try:
            msg = EmailMessage()
            msg["Subject"] = clean_subject
            msg["From"] = f"{cfg['from_name']} <{cfg['from_email']}>"
            msg["To"] = to_email
            if cfg.get("reply_to"):
                msg["Reply-To"] = cfg["reply_to"]
            msg.set_content(clean_text)
            msg.add_alternative(body_html, subtype="html")
            if attachment_bytes and attachment_name:
                msg.add_attachment(
                    attachment_bytes,
                    maintype="application",
                    subtype="pdf",
                    filename=attachment_name,
                )

            context = ssl.create_default_context()
            port = int(cfg["port"])
            if port in (587, 2525, 25):
                with smtplib.SMTP(cfg["host"], port, timeout=12) as server:
                    server.ehlo()
                    if server.has_extn("starttls"):
                        server.starttls(context=context)
                        server.ehlo()
                    server.login(cfg["user"], cfg["password"])
                    server.send_message(msg)
            else:
                with smtplib.SMTP_SSL(cfg["host"], port, context=context, timeout=12) as server:
                    server.login(cfg["user"], cfg["password"])
                    server.send_message(msg)
            delivery_status = "sent_gmail" if "gmail.com" in cfg["host"].lower() else "sent_smtp"
        except Exception as exc:
            delivery_status = "failed"
            error_message = str(exc)

    sent_ok = delivery_status in ("sent_gmail", "sent_smtp", "sent_resend")
    now = utc_now_iso()
    email_id = db.insert_returning_id(
        """
        INSERT INTO email_logs (user_id, case_id, to_email, subject, template_key, body_html, body_text, attachment_name, delivery_status, error_message, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        (
            user_id,
            case_id,
            to_email,
            clean_subject,
            template_key,
            body_html,
            clean_text,
            attachment_name or "",
            delivery_status,
            error_message,
            now,
        ),
    )
    return {
        "id": email_id,
        "to": to_email,
        "subject": clean_subject,
        "template_key": template_key,
        "delivery_status": delivery_status,
        "sent_ok": sent_ok,
        "error_message": error_message,
    }


def send_otp_email(
    db: DBConnection,
    to_email: str,
    full_name: str,
    otp_code: str,
    purpose: str = "signup",
    user_id: Optional[int] = None,
) -> dict:
    is_reset = purpose == "reset"
    title = "Reset Your Portal Password" if is_reset else "Confirm Your Email Address"
    eyebrow = "ACCOUNT SECURITY · PASSWORD RESET" if is_reset else "ACCOUNT SECURITY · EMAIL VERIFICATION"
    subtitle = (
        "Use the single-use security code below to set a new password for your client profile."
        if is_reset
        else "Enter this 6-digit verification code to activate your confidential readmissions workspace."
    )
    subject = f"Verification Code {otp_code} | {'Password Reset' if is_reset else 'Activate Your Account'} - Academic Appeal Desk"
    lead_copy = (
        "We received a request to reset the password associated with your Academic Appeal Desk profile. Enter the 6-digit security code below within 15 minutes to choose a new password:"
        if is_reset
        else "Thank you for registering with Academic Appeal Desk. Enter the 6-digit verification code below in your browser window to confirm your email address and open your appeal workspace:"
    )

    inner_html = f"""
      <p style="margin:0 0 14px 0;">Dear <strong style="color:#002855;">{_esc(full_name)}</strong>,</p>
      <p style="margin:0 0 20px 0;color:#334155;">{_esc(lead_copy)}</p>

      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:22px 0;background-color:#f4f0e8;border:1px solid #d5cfc3;border-top:3px solid #002855;border-radius:6px;">
        <tr>
          <td align="center" style="padding:22px 18px;">
            <div style="font-family:{_FONT_MONO};font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.10em;color:#8a6928;">
              6-Digit Verification Code
            </div>
            <div style="margin-top:8px;font-family:{_FONT_MONO};font-size:34px;font-weight:700;letter-spacing:0.32em;color:#002855;line-height:1.2;">
              {_esc(otp_code)}
            </div>
            <div style="margin-top:8px;font-family:{_FONT_SANS};font-size:12px;color:#64748b;">
              Expires in 15 minutes &middot; Single-use confidential code
            </div>
          </td>
        </tr>
      </table>

      <p style="margin:18px 0 0 0;font-size:13px;color:#64748b;">
        If you did not initiate this request, no action is required and your account remains secure.
      </p>
    """

    body_html = _wrap_html_email(
        title=title,
        preheader=f"Your Academic Appeal Desk verification code is {otp_code} (valid for 15 minutes).",
        body_html=inner_html,
        eyebrow=eyebrow,
        subtitle=subtitle,
        badge_right="SECURITY CODE",
        hero_image="great-hall-main.jpg",
    )
    body_text = (
        f"Dear {full_name},\n\n"
        f"{lead_copy}\n\n"
        f"Verification Code: {otp_code} (valid for 15 minutes)\n\n"
        f"If you did not request this code, you may safely disregard this message.\n\n"
        f"Academic Appeal Desk (appealdesk.co.za)"
    )
    return send_email(db, to_email, subject, f"otp_{purpose}", body_html, body_text, user_id=user_id)


def send_welcome_email(
    db: DBConnection,
    to_email: str,
    full_name: str,
    ticket_ref: str,
    user_id: int,
    case_id: int,
    base_url: str = "",
) -> dict:
    portal_url = f"{get_base_url(base_url)}/?portal=application"
    subject = f"Workspace Active ({ticket_ref}) | Complete Your Appeal Intake - Academic Appeal Desk"

    steps = [
        (
            "01",
            "Enter Your 2026 Academic Record & SIMS Code",
            "Confirm your Faculty, degree duration, progression code (MRNM, MRNL, or M1E), and any 47-49% borderline module marks.",
        ),
        (
            "02",
            "Verify Supporting Proof & Wits Health Form",
            "Check your documents against Senate Rule G and 2026-2027 WRC requirements, including the stamped Wits Health Form or N+2 funding proof.",
        ),
        (
            "03",
            "Connect Your Faculty Specialist & Compile One PDF",
            "Select your fixed-fee ZAR advisory plan so your specialist can draft your representation and compile a single merged PDF under 5 MB before 24:00.",
        ),
    ]
    steps_rows = "".join(
        f"""
        <tr>
          <td width="42" valign="top" style="padding:12px 0 12px 0;border-bottom:1px solid #e5dfd3;">
            <span style="display:inline-block;padding:4px 8px;background-color:#002855;color:#dfc182;border-radius:4px;font-family:{_FONT_MONO};font-size:11px;font-weight:700;">{num}</span>
          </td>
          <td valign="top" style="padding:12px 0 12px 10px;border-bottom:1px solid #e5dfd3;">
            <div style="font-family:{_FONT_DISPLAY};font-size:14.5px;font-weight:700;color:#002855;line-height:1.35;">{_esc(st_title)}</div>
            <div style="margin-top:3px;font-family:{_FONT_SANS};font-size:13px;color:#475569;line-height:1.55;">{_esc(st_desc)}</div>
          </td>
        </tr>
        """
        for num, st_title, st_desc in steps
    )

    inner_html = f"""
      <p style="margin:0 0 14px 0;">Dear <strong style="color:#002855;">{_esc(full_name)}</strong>,</p>
      <p style="margin:0 0 16px 0;color:#334155;">
        Your confidential client profile is now active under matter reference
        <strong style="font-family:{_FONT_MONO};color:#002855;">{_esc(ticket_ref)}</strong>.
        Our role is to make sure your readmission submission is accurate, properly corroborated, and ready well ahead of your Faculty's 24:00 midnight cutoff.
      </p>

      <div style="margin:20px 0 8px 0;font-family:{_FONT_MONO};font-size:11px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#8a6928;">
        Your Three-Step Preparation Roadmap
      </div>
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
        {steps_rows}
      </table>

      {_build_cta_button(portal_url, "Complete My Appeal Form")}

      <p style="margin:16px 0 0 0;font-size:12.5px;color:#64748b;">
        All case records and medical or personal disclosures remain strictly confidential under POPIA Act 4 of 2013. Exact medical diagnosis disclosure is always optional.
      </p>
    """

    body_html = _wrap_html_email(
        title="Your Readmissions Workspace Is Ready",
        preheader=f"Case reference {ticket_ref} is active. Complete your appeal form to receive your Faculty assessment.",
        body_html=inner_html,
        eyebrow=f"MATTER OPENED · {ticket_ref}",
        subtitle="Structured Wits WRC-1 and WRC-2 readmissions preparation across all five Faculties.",
        badge_right=ticket_ref,
        hero_image="great-hall-main.jpg",
        base_url=base_url,
    )
    body_text = (
        f"Dear {full_name},\n\n"
        f"Your Academic Appeal Desk profile is active under matter reference {ticket_ref}.\n\n"
        f"Next Steps:\n"
        f"1. Enter your 2026 academic record, Faculty, and SIMS progression code.\n"
        f"2. Upload your transcript and supporting proof against the Wits verification checklist.\n"
        f"3. Select your advisory plan to connect your Faculty specialist and compile your final PDF.\n\n"
        f"Open your appeal form: {portal_url}\n\n"
        f"Academic Appeal Desk (appealdesk.co.za)"
    )
    return send_email(db, to_email, subject, "welcome", body_html, body_text, user_id=user_id, case_id=case_id)


def send_case_understanding_email(
    db: DBConnection,
    to_email: str,
    full_name: str,
    ticket_ref: str,
    diag: dict,
    user_id: int,
    case_id: int,
    base_url: str = "",
) -> dict:
    plan_url = f"{get_base_url(base_url)}/?portal=plan"
    uploads_url = f"{get_base_url(base_url)}/?portal=uploads"
    subject = f"Initial Case Assessment ({ticket_ref}) | {diag['faculty_name']} ({diag['code']})"

    dossier_html = _build_dossier_table(
        [
            ("Matter Reference", ticket_ref),
            ("Faculty & Desk", f"{diag['faculty_name']} ({diag['desk_name']})"),
            ("SIMS Code & Route", f"{diag['code']} · {diag['committee']}"),
            ("Strict 24:00 Cutoff", diag["cutoff"]),
            ("Matched Specialist", diag["lead_agent"]),
        ]
    )

    findings = diag.get("findings") or []
    gaps = diag.get("gaps") or []

    findings_block = ""
    if findings:
        items = "".join(
            f'<li style="margin:0 0 7px 0;color:#334155;font-size:13.5px;line-height:1.55;">{_esc(f)}</li>'
            for f in findings
        )
        findings_block = f"""
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:16px 0;background-color:#f4f0e8;border:1px solid #d5cfc3;border-top:2.5px solid #166534;border-radius:6px;">
          <tr>
            <td style="padding:14px 18px;">
              <div style="font-family:{_FONT_MONO};font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.08em;color:#166534;margin-bottom:8px;">
                Key Record &amp; Policy Observations
              </div>
              <ul style="margin:0;padding-left:18px;">{items}</ul>
            </td>
          </tr>
        </table>
        """

    gaps_block = ""
    if gaps:
        items = "".join(
            f'<li style="margin:0 0 7px 0;color:#334155;font-size:13.5px;line-height:1.55;">{_esc(g)}</li>'
            for g in gaps
        )
        gaps_block = f"""
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:16px 0;background-color:#faf3f2;border:1px solid #e4c9c6;border-top:2.5px solid #991b1b;border-radius:6px;">
          <tr>
            <td style="padding:14px 18px;">
              <div style="font-family:{_FONT_MONO};font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.08em;color:#991b1b;margin-bottom:8px;">
                Priority Evidentiary Items to Address Before Filing
              </div>
              <ul style="margin:0;padding-left:18px;">{items}</ul>
            </td>
          </tr>
        </table>
        """

    inner_html = f"""
      <p style="margin:0 0 14px 0;">Dear <strong style="color:#002855;">{_esc(full_name)}</strong>,</p>
      <p style="margin:0 0 14px 0;color:#334155;">
        We have recorded your appeal intake for <strong style="color:#002855;">{_esc(diag['faculty_name'])}</strong> and evaluated your progression details against the 2026-2027 Wits Readmissions Committee rules:
      </p>

      {dossier_html}
      {findings_block}
      {gaps_block}

      <p style="margin:18px 0 8px 0;color:#334155;">
        <strong style="font-family:{_FONT_DISPLAY};color:#002855;">Next Step: Instruct Your Faculty Specialist</strong><br />
        Select your fixed-fee ZAR advisory plan via Yoco (Visa, Mastercard, or Instant EFT, with hardship waivers available) to assign <strong style="color:#002855;">{_esc(diag['lead_agent'])}</strong> to your file, audit your uploaded proof, and compile your submission pack.
      </p>

      {_build_cta_button(plan_url, "Choose Plan & Connect Specialist")}

      <p style="margin:14px 0 0 0;font-size:12.5px;color:#64748b;">
        You can also <a href="{html.escape(uploads_url, quote=True)}" style="color:#0d4785;font-weight:600;text-decoration:underline;">upload your 2026 transcript and supporting proof</a> inside your workspace at any time.
      </p>
    """

    body_html = _wrap_html_email(
        title=f"{diag['faculty_name']} Appeal Assessment",
        preheader=f"Assessment ready for {ticket_ref} ({diag['code']}). Strict cutoff: {diag['cutoff']}.",
        body_html=inner_html,
        eyebrow=f"PRELIMINARY ASSESSMENT · {diag['code']}",
        subtitle=f"Matched to {diag['lead_agent']} ({diag['desk_name']}) · Strict cutoff {diag['cutoff']}.",
        badge_right=ticket_ref,
        hero_image="east-campus.jpg",
        base_url=base_url,
    )
    body_text = (
        f"Dear {full_name},\n\n"
        f"We have evaluated your {diag['faculty_name']} appeal intake ({ticket_ref}).\n\n"
        f"{diag['summary_text']}\n\n"
        f"Next step: Choose your advisory plan via Yoco to connect directly with {diag['lead_agent']}:\n"
        f"{plan_url}\n\n"
        f"Academic Appeal Desk (appealdesk.co.za)"
    )
    return send_email(db, to_email, subject, "case_understanding", body_html, body_text, user_id=user_id, case_id=case_id)


def send_payment_confirmed_email(
    db: DBConnection,
    to_email: str,
    full_name: str,
    ticket_ref: str,
    plan_name: str,
    net_zar: int,
    payment_ref: str,
    agent_name: str,
    desk_name: str,
    user_id: int,
    case_id: int,
    base_url: str = "",
) -> dict:
    profile_url = f"{get_base_url(base_url)}/?portal=profile"
    uploads_url = f"{get_base_url(base_url)}/?portal=uploads"
    subject = f"Payment Confirmed ({ticket_ref}) | Assigned to {agent_name}"

    receipt_table = _build_dossier_table(
        [
            ("Matter Reference", ticket_ref),
            ("Advisory Package", plan_name),
            ("Amount Settled", f"R {int(net_zar)}.00 ZAR"),
            ("Payment Reference", payment_ref),
            ("Assigned Specialist", f"{agent_name} ({desk_name})"),
        ],
        accent_color="#059669",
    )

    inner_html = f"""
      <p style="margin:0 0 14px 0;">Dear <strong style="color:#002855;">{_esc(full_name)}</strong>,</p>
      <p style="margin:0 0 14px 0;color:#334155;">
        Thank you. Your advisory plan fee has been confirmed, and your file has been assigned to
        <strong style="color:#002855;">{_esc(agent_name)}</strong> at the <strong style="color:#002855;">{_esc(desk_name)}</strong>.
      </p>

      {receipt_table}

      <p style="margin:16px 0 10px 0;color:#334155;">
        <strong style="font-family:{_FONT_DISPLAY};color:#002855;">What Happens Next:</strong><br />
        Your specialist is reviewing your academic record and uploaded documents. Ensure your 2026 unofficial transcript, stamped Wits Health Form (where medical grounds apply), and dated corroborating proof are uploaded in your workspace so drafting can proceed without delay.
      </p>

      {_build_cta_button(profile_url, "Open My Specialist Workspace")}

      <p style="margin:14px 0 0 0;font-size:12.5px;color:#64748b;">
        Your official ZAR Payment Receipt PDF is now unlocked inside your portal, and you can add documents anytime under <a href="{html.escape(uploads_url, quote=True)}" style="color:#0d4785;font-weight:600;text-decoration:underline;">Uploads &amp; Checklist</a>.
      </p>
    """

    body_html = _wrap_html_email(
        title="Payment Confirmed & Specialist Assigned",
        preheader=f"Fee confirmed (R {net_zar}.00, Ref: {payment_ref}). {agent_name} is now assigned to {ticket_ref}.",
        body_html=inner_html,
        eyebrow="SETTLEMENT RECEIPT · SPECIALIST ASSIGNED",
        subtitle=f"Official confirmation for {plan_name} · Assigned to {agent_name}.",
        badge_right=ticket_ref,
        hero_image="library-lawns.jpg",
        base_url=base_url,
    )
    body_text = (
        f"Dear {full_name},\n\n"
        f"Your advisory plan payment is confirmed for {plan_name} (R {net_zar}.00 ZAR, Reference: {payment_ref}).\n"
        f"Your case ({ticket_ref}) is now assigned to {agent_name} ({desk_name}).\n\n"
        f"Open your workspace to upload documents and message your specialist:\n{profile_url}\n\n"
        f"Academic Appeal Desk (appealdesk.co.za)"
    )
    return send_email(db, to_email, subject, "payment_confirmed", body_html, body_text, user_id=user_id, case_id=case_id)


def send_agent_contact_email(
    db: DBConnection,
    to_email: str,
    full_name: str,
    ticket_ref: str,
    agent_name: str,
    agent_message: str,
    forms: list[dict],
    questions: list[dict],
    user_id: int,
    case_id: int,
    base_url: str = "",
) -> dict:
    profile_url = f"{get_base_url(base_url)}/?portal=profile"
    subject = f"Specialist Directive ({ticket_ref}) | Documents & Questions from {agent_name}"

    forms_block = ""
    if forms:
        f_items = "".join(
            f"""
            <tr>
              <td style="padding:10px 14px;border-bottom:1px solid #dfd9ce;font-size:13.5px;line-height:1.55;color:#334155;">
                <strong style="color:#002855;">{_esc(f.get('title', 'Required Document'))}</strong>
                {f'<div style="margin-top:2px;font-size:12.5px;color:#475569;">{_esc(f.get("note", ""))}</div>' if f.get("note") else ''}
              </td>
            </tr>
            """
            for f in forms
        )
        forms_block = f"""
        <div style="margin:20px 0 8px 0;font-family:{_FONT_MONO};font-size:11px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#002855;">
          Required Forms &amp; Supporting Proof ({len(forms)})
        </div>
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#f4f0e8;border:1px solid #d5cfc3;border-radius:6px;overflow:hidden;">
          {f_items}
        </table>
        """

    qs_block = ""
    if questions:
        q_items = "".join(
            f'<li style="margin:0 0 8px 0;font-size:13.5px;line-height:1.55;color:#1e293b;">{_esc(q.get("question", ""))}</li>'
            for q in questions
        )
        qs_block = f"""
        <div style="margin:20px 0 8px 0;font-family:{_FONT_MONO};font-size:11px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#8a6928;">
          Follow-Up Questions to Answer in Your Workspace ({len(questions)})
        </div>
        <div style="padding:14px 18px;background-color:#f4f0e8;border:1px solid #d5cfc3;border-radius:6px;">
          <ol style="margin:0;padding-left:18px;">{q_items}</ol>
        </div>
        """

    inner_html = f"""
      <p style="margin:0 0 14px 0;">Dear <strong style="color:#002855;">{_esc(full_name)}</strong>,</p>
      <p style="margin:0 0 14px 0;color:#334155;">
        <strong style="color:#002855;">{_esc(agent_name)}</strong> has reviewed your file
        (<strong style="font-family:{_FONT_MONO};color:#002855;">{_esc(ticket_ref)}</strong>) and sent the following specialist directive:
      </p>

      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:16px 0;background-color:#f3efe7;border:1px solid #d5cfc3;border-left:4px solid #002855;border-radius:6px;">
        <tr>
          <td style="padding:14px 18px;font-size:14px;line-height:1.62;color:#1e293b;">
            <div style="font-family:{_FONT_MONO};font-size:10.5px;font-weight:700;text-transform:uppercase;letter-spacing:0.07em;color:#0d4785;margin-bottom:5px;">
              Message from {_esc(agent_name)}
            </div>
            {_esc(agent_message)}
          </td>
        </tr>
      </table>

      {forms_block}
      {qs_block}

      <p style="margin:18px 0 6px 0;color:#334155;">
        Sign into your workspace to upload the requested documents and submit your answers so your final Motivational Appeal Letter and Compiled Submission Pack can be completed ahead of cutoff.
      </p>

      {_build_cta_button(profile_url, "Respond & Upload Documents")}
    """

    body_html = _wrap_html_email(
        title="Specialist Directives & Follow-Up Questions",
        preheader=f"Action required on {ticket_ref}: {agent_name} sent your document checklist and follow-up questions.",
        body_html=inner_html,
        eyebrow=f"SPECIALIST CORRESPONDENCE · {ticket_ref}",
        subtitle=f"Direct case review update from {agent_name}.",
        badge_right="ACTION REQUIRED",
        hero_image="east-campus.jpg",
        base_url=base_url,
    )
    body_text = (
        f"Dear {full_name},\n\n"
        f"{agent_name} has reviewed your appeal file ({ticket_ref}) and sent required documents and follow-up questions.\n\n"
        f"Message from {agent_name}:\n{agent_message}\n\n"
        f"Sign in to upload your proof and submit your responses:\n{profile_url}\n\n"
        f"Academic Appeal Desk (appealdesk.co.za)"
    )
    return send_email(db, to_email, subject, "agent_contact", body_html, body_text, user_id=user_id, case_id=case_id)


def send_final_package_email(
    db: DBConnection,
    to_email: str,
    full_name: str,
    ticket_ref: str,
    agent_name: str,
    cutoff: str,
    pdf_filename: str,
    pdf_bytes: bytes,
    user_id: int,
    case_id: int,
    base_url: str = "",
) -> dict:
    profile_url = f"{get_base_url(base_url)}/?portal=profile"
    subject = f"Final Appeal Pack Ready ({ticket_ref}) | Submit Before {cutoff}"

    dossier_table = _build_dossier_table(
        [
            ("Matter Reference", ticket_ref),
            ("Prepared By", agent_name),
            ("Attached PDF Dossier", pdf_filename),
            ("Strict Self-Service Cutoff", cutoff),
        ],
        accent_color="#9a7832",
    )

    inner_html = f"""
      <p style="margin:0 0 14px 0;">Dear <strong style="color:#002855;">{_esc(full_name)}</strong>,</p>
      <p style="margin:0 0 14px 0;color:#334155;">
        <strong style="color:#002855;">{_esc(agent_name)}</strong> has finalized your tailored
        <strong style="color:#002855;">Motivational Appeal Letter</strong> and
        <strong style="color:#002855;">Compiled WRC Application Pack</strong>. Your compiled PDF is attached directly to this email and archived permanently in your portal.
      </p>

      {dossier_table}

      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:18px 0;background-color:#faf4e6;border:1px solid #dec692;border-left:4px solid #9a7832;border-radius:6px;">
        <tr>
          <td style="padding:15px 18px;font-size:13.5px;line-height:1.6;color:#1e293b;">
            <div style="font-family:{_FONT_MONO};font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.08em;color:#8a6928;margin-bottom:6px;">
              Wits Student Self-Service 24:00 Filing Protocol
            </div>
            <ol style="margin:0;padding-left:18px;color:#334155;">
              <li style="margin-bottom:5px;">Merge your signed appeal letter, 2026 transcript, stamped Wits Health Form (where applicable), and supporting annexures into <strong>one single PDF under 5 MB</strong>.</li>
              <li style="margin-bottom:5px;">Log into <strong>Wits Student Self-Service &rarr; Academic Information &rarr; Application for Readmission (WRC)</strong> and upload your merged PDF.</li>
              <li>Submit well ahead of <strong style="color:#002855;font-family:{_FONT_MONO};">{_esc(cutoff)}</strong>. The portal closes automatically at 24:00 sharp.</li>
            </ol>
          </td>
        </tr>
      </table>

      {_build_cta_button(profile_url, "Download All Four Case PDFs in Portal")}
    """

    body_html = _wrap_html_email(
        title="Your Final Appeal Pack Is Ready",
        preheader=f"Final PDF pack attached ({pdf_filename}). Submit on Wits Student Self-Service before {cutoff}.",
        body_html=inner_html,
        eyebrow="FINAL SUBMISSION DOSSIER · PDF ATTACHED",
        subtitle=f"Completed by {agent_name} · Upload on Wits Student Self-Service before {cutoff}.",
        badge_right="FINAL READY",
        hero_image="great-hall-main.jpg",
        base_url=base_url,
    )
    body_text = (
        f"Dear {full_name},\n\n"
        f"Your final Motivational Appeal Letter and Compiled Application Pack ({ticket_ref}) prepared by {agent_name} are complete and attached as {pdf_filename}.\n\n"
        f"Strict Wits Self-Service Cutoff: {cutoff}\n"
        f"Ensure all supporting scans are merged into a single PDF under 5 MB and uploaded via Wits Student Self-Service -> Application for WRC before 24:00.\n\n"
        f"Download all case PDFs anytime in your portal:\n{profile_url}\n\n"
        f"Academic Appeal Desk (appealdesk.co.za)"
    )
    return send_email(
        db,
        to_email,
        subject,
        "final_package_ready",
        body_html,
        body_text,
        user_id=user_id,
        case_id=case_id,
        attachment_name=pdf_filename,
        attachment_bytes=pdf_bytes,
    )


def send_admin_test_email(
    db: DBConnection,
    to_email: str,
    host: str,
    port: int,
    from_email: str,
    provider: str = "smtp",
    user_id: Optional[int] = None,
    base_url: str = "",
) -> dict:
    admin_url = f"{get_base_url(base_url)}/admin"
    transport_label = "Resend HTTPS API" if provider == "resend" else f"{host}:{port} (TLS SMTP)"
    subject = "Client Email Theme & Delivery Verified | Academic Appeal Desk"

    diag_table = _build_dossier_table(
        [
            ("Sender Identity", from_email),
            ("Delivery Transport", transport_label),
            ("Typography Suite", "Outfit · Plus Jakarta Sans · JetBrains Mono"),
            ("Visual Surface", "Great Hall Backdrop & Warm Editorial Paper (#faf8f4)"),
        ]
    )

    inner_html = f"""
      <p style="margin:0 0 14px 0;">Hello <strong style="color:#002855;">Administrator</strong>,</p>
      <p style="margin:0 0 14px 0;color:#334155;">
        This live verification message confirms that outbound client correspondence from
        <strong style="color:#002855;">Academic Appeal Desk</strong> is active and rendering with your full institutional editorial theme, Great Hall campus photography backdrop, and typography.
      </p>
      {diag_table}
      {_build_cta_button(admin_url, "Return to Admin & Specialist Console")}
    """

    body_html = _wrap_html_email(
        title="Outbound Client Email Theme Verified",
        preheader=f"Live email delivery and institutional HTML theme verified from {from_email}.",
        body_html=inner_html,
        eyebrow="INFRASTRUCTURE & DESIGN VERIFICATION",
        subtitle="Previewing the exact HTML masthead, campus backdrop, and editorial paper styling sent to your clients.",
        badge_right="LIVE VERIFIED",
        hero_image="great-hall-main.jpg",
        base_url=base_url,
    )
    body_text = (
        f"Academic Appeal Desk - Outbound Client Email Verified\n\n"
        f"Sender: {from_email}\n"
        f"Transport: {transport_label}\n\n"
        f"Admin Console: {admin_url}\n"
    )
    return send_email(db, to_email, subject, "admin_smtp_test", body_html, body_text, user_id=user_id)
