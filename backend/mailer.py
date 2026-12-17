import base64
import html
import json
import smtplib
import ssl
import urllib.error
import urllib.request
from email.message import EmailMessage
from typing import Optional

from backend.config import get_base_url, get_mail_config
from backend.db import DBConnection, utc_now_iso


def _wrap_html_email(title: str, preheader: str, body_html: str) -> str:
    return f"""<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8"><title>{html.escape(title)}</title></head>
<body style="margin:0;padding:0;background:#f4f8fc;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#1e293b;">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;">{html.escape(preheader)}</div>
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f4f8fc;padding:28px 14px;">
    <tr>
      <td align="center">
        <table role="presentation" width="600" cellspacing="0" cellpadding="0" style="max-width:600px;width:100%;background:#ffffff;border-radius:14px;overflow:hidden;border:1px solid #dbe5f0;">
          <tr>
            <td style="background:#002855;padding:22px 28px;border-bottom:4px solid #0d4785;">
              <div style="font-size:12px;letter-spacing:0.08em;text-transform:uppercase;color:#93c5fd;font-weight:700;">Academic Appeal Desk</div>
              <div style="font-size:21px;font-weight:700;color:#ffffff;margin-top:4px;font-family:Georgia,serif;">{html.escape(title)}</div>
            </td>
          </tr>
          <tr>
            <td style="padding:26px 28px;font-size:15px;line-height:1.62;color:#334155;">
              {body_html}
            </td>
          </tr>
          <tr>
            <td style="background:#f8fbff;padding:18px 28px;border-top:1px solid #e2e8f0;font-size:12px;color:#64748b;line-height:1.5;">
              <strong>Academic Appeal Desk</strong> (<a href="https://appealdesk.co.za" style="color:#0d4785;text-decoration:none;">appealdesk.co.za</a>) &middot; Independent Wits Readmissions &amp; WRC Advisory<br/>
              POPIA Act 4 of 2013 Compliant &middot; Wits 24h Crisis Line: 0800 111 331
            </td>
          </tr>
        </table>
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
    """Send real email via Resend HTTPS API or SMTP (Gmail / custom domain), and log into email_logs."""
    cfg = get_mail_config()
    delivery_status = "not_configured"
    error_message = ""

    if cfg["provider"] == "resend" and cfg["resend_api_key"]:
        try:
            payload: dict = {
                "from": f"{cfg['from_name']} <{cfg['from_email']}>",
                "to": [to_email],
                "subject": subject,
                "html": body_html,
                "text": body_text,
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
            with urllib.request.urlopen(req, timeout=12) as resp:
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
            msg["Subject"] = subject
            msg["From"] = f"{cfg['from_name']} <{cfg['from_email']}>"
            msg["To"] = to_email
            if cfg.get("reply_to"):
                msg["Reply-To"] = cfg["reply_to"]
            msg.set_content(body_text)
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
            subject,
            template_key,
            body_html,
            body_text,
            attachment_name or "",
            delivery_status,
            error_message,
            now,
        ),
    )
    return {
        "id": email_id,
        "to": to_email,
        "subject": subject,
        "template_key": template_key,
        "delivery_status": delivery_status,
        "sent_ok": sent_ok,
        "error_message": error_message,
    }


def send_otp_email(db: DBConnection, to_email: str, full_name: str, otp_code: str, purpose: str = "signup", user_id: Optional[int] = None) -> dict:
    is_reset = purpose == "reset"
    title = "Reset Your Password: Verification Code" if is_reset else "Verify Your Academic Appeal Desk Account"
    subject = f"[{otp_code}] {'Password Reset OTP' if is_reset else 'Verify Your Account'} - Academic Appeal Desk"
    intro = (
        "We received a request to reset your Academic Appeal Desk password. Enter the 6-digit verification code below within 15 minutes:"
        if is_reset
        else "Thank you for creating your Academic Appeal Desk account to get help with your Wits readmission appeal. Enter this 6-digit OTP to activate your profile:"
    )
    body_html = _wrap_html_email(
        title,
        f"Your 6-digit verification code is {otp_code}",
        f"""
        <p style="margin-top:0;">Hi <strong>{html.escape(full_name)}</strong>,</p>
        <p>{intro}</p>
        <div style="margin:22px 0;padding:18px;text-align:center;background:#eef5fd;border:1px dashed #0d4785;border-radius:10px;">
          <div style="font-size:12px;color:#475569;text-transform:uppercase;letter-spacing:0.08em;font-weight:600;">One-Time Verification Code</div>
          <div style="font-size:34px;font-weight:800;letter-spacing:0.26em;color:#002855;margin-top:6px;font-family:monospace;">{html.escape(otp_code)}</div>
          <div style="font-size:12px;color:#64748b;margin-top:6px;">Valid for 15 minutes &middot; Never share this code with anyone</div>
        </div>
        <p style="font-size:13px;color:#64748b;">If you did not request this code, you can safely ignore this email.</p>
        """,
    )
    body_text = (
        f"Hi {full_name},\n\n{intro}\n\n"
        f"Your 6-digit OTP code: {otp_code} (valid for 15 minutes).\n\n"
        f"Academic Appeal Desk"
    )
    return send_email(db, to_email, subject, f"otp_{purpose}", body_html, body_text, user_id=user_id)


def send_welcome_email(db: DBConnection, to_email: str, full_name: str, ticket_ref: str, user_id: int, case_id: int, base_url: str = "") -> dict:
    portal_url = f"{get_base_url(base_url)}/?portal=application"
    subject = f"Welcome to Academic Appeal Desk ({ticket_ref}): Start Your Comprehensive Appeal"
    body_html = _wrap_html_email(
        "Welcome: Let's Build Your Strongest Appeal",
        "Your account is verified. Complete your comprehensive appeal application next.",
        f"""
        <p style="margin-top:0;">Hi <strong>{html.escape(full_name)}</strong>,</p>
        <p>Your account is now verified and active under case reference <strong>{html.escape(ticket_ref)}</strong>. You don't have to face Wits academic exclusion rules alone.</p>
        <p><strong>Your Next Step: Complete the Comprehensive Appeal Application:</strong></p>
        <ol style="padding-left:20px;line-height:1.7;">
          <li>Confirm your Faculty, SIMS progression code (e.g. MRNM, MRNL, M1E), and any 47–49% borderline marks.</li>
          <li>Share your 2026 extenuating circumstances, intra-year support used, and current documentation status.</li>
          <li>Submit your application so our system can review your case and match you to the right advisory plan and Faculty specialist agent.</li>
        </ol>
        <p style="margin:24px 0;">
          <a href="{html.escape(portal_url)}" style="display:inline-block;background:#002855;color:#ffffff;text-decoration:none;font-weight:700;padding:12px 22px;border-radius:8px;">Open My Comprehensive Application &rarr;</a>
        </p>
        <p style="font-size:13px;color:#475569;">You can log into your profile anytime to track every stage of your appeal.</p>
        """,
    )
    body_text = (
        f"Hi {full_name},\n\n"
        f"Welcome to Academic Appeal Desk! Your account is verified (Reference: {ticket_ref}).\n\n"
        f"Next step: Log in and complete your Comprehensive Appeal Application so we can review your case, "
        f"identify any BoE condonation or Health Form gaps, and match you with your Faculty specialist:\n"
        f"{portal_url}\n\n"
        f"Academic Appeal Desk"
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
    subject = f"We Reviewed Your {diag['faculty_name']} ({diag['code']}) Case: Select Your Advisory Plan"
    findings_html = "".join(f"<li>{html.escape(f)}</li>" for f in diag.get("findings", []))
    gaps_html = "".join(f"<li style='color:#991b1b;'>{html.escape(g)}</li>" for g in diag.get("gaps", []))

    body_html = _wrap_html_email(
        "We Understand Your Case. Next Step: Choose a Plan",
        f"Case review complete for {diag['faculty_name']} ({diag['code']}). Proceed to select your plan.",
        f"""
        <p style="margin-top:0;">Hi <strong>{html.escape(full_name)}</strong>,</p>
        <p>Thank you for submitting your comprehensive appeal application (<strong>{html.escape(ticket_ref)}</strong>). We have reviewed your academic record and circumstances:</p>
        <div style="background:#f4f9ff;border-left:4px solid #002855;padding:14px 16px;border-radius:6px;margin:16px 0;font-size:14px;">
          <div><strong>Faculty &amp; Desk:</strong> {html.escape(diag['faculty_name'])} ({html.escape(diag['desk_name'])})</div>
          <div><strong>SIMS Status &amp; Route:</strong> {html.escape(diag['code'])} ({html.escape(diag['committee'])})</div>
          <div><strong>Strict 24:00 Cutoff:</strong> {html.escape(diag['cutoff'])}</div>
          <div><strong>Matched Lead Specialist:</strong> {html.escape(diag['lead_agent'])}</div>
          <div><strong>Initial Evidentiary Readiness:</strong> {diag['readiness_score']}%</div>
        </div>
        {f'<p><strong>Key Observations on Your Case:</strong></p><ul style="padding-left:20px;">{findings_html}</ul>' if findings_html else ''}
        {f'<p><strong>Priority Gaps Your Agent Will Help You Fix:</strong></p><ul style="padding-left:20px;">{gaps_html}</ul>' if gaps_html else ''}
        <p><strong>Next Step: Select Your Advisory Plan &amp; Connect With Your Agent:</strong><br/>
        Choose the fixed-fee ZAR plan that fits your case (from R250 to R650, with hardship fee waivers available). Immediately after payment, <strong>{html.escape(diag['lead_agent'])}</strong> will be connected to your profile to send your exact forms, document checklist, and follow-up questions.</p>
        <p style="margin:24px 0;">
          <a href="{html.escape(plan_url)}" style="display:inline-block;background:#002855;color:#ffffff;text-decoration:none;font-weight:700;padding:12px 22px;border-radius:8px;">Select My Advisory Plan &rarr;</a>
        </p>
        """,
    )
    body_text = (
        f"Hi {full_name},\n\n"
        f"We received and reviewed your comprehensive appeal application ({ticket_ref}).\n\n"
        f"{diag['summary_text']}\n\n"
        f"Next step: Select your advisory plan and complete payment to connect directly with {diag['lead_agent']}:\n"
        f"{plan_url}\n\n"
        f"Academic Appeal Desk"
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
    subject = f"Payment Confirmed ({ticket_ref}): Connected With {agent_name}"
    body_html = _wrap_html_email(
        "Payment Confirmed & Specialist Agent Assigned",
        f"{agent_name} has been assigned to your case.",
        f"""
        <p style="margin-top:0;">Hi <strong>{html.escape(full_name)}</strong>,</p>
        <p>Your advisory plan payment is confirmed and your dedicated Faculty specialist agent is now connected to your case!</p>
        <div style="background:#ecfdf5;border-left:4px solid #059669;padding:14px 16px;border-radius:6px;margin:16px 0;font-size:14px;">
          <div><strong>Case Reference:</strong> {html.escape(ticket_ref)}</div>
          <div><strong>Plan:</strong> {html.escape(plan_name)}</div>
          <div><strong>Amount Settled:</strong> R {net_zar}.00 (Ref: {html.escape(payment_ref)})</div>
          <div><strong>Assigned Agent:</strong> {html.escape(agent_name)} ({html.escape(desk_name)})</div>
        </div>
        <p>Your agent is reviewing your application and will shortly contact you via your profile and email with the exact forms you need to fill, supporting documents to gather, and targeted follow-up questions.</p>
        <p style="margin:22px 0;">
          <a href="{html.escape(profile_url)}" style="display:inline-block;background:#002855;color:#ffffff;text-decoration:none;font-weight:700;padding:12px 22px;border-radius:8px;">Track My Profile &amp; Agent Updates &rarr;</a>
        </p>
        """,
    )
    body_text = (
        f"Hi {full_name},\n\nPayment confirmed for {plan_name} (R {net_zar}.00, Ref: {payment_ref}).\n"
        f"You are now connected with {agent_name} ({desk_name}). Track updates here: {profile_url}\n\nAcademic Appeal Desk"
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
    subject = f"Action Required ({ticket_ref}): {agent_name} Sent Your Forms, Documents & Questions"
    forms_html = "".join(f"<li><strong>{html.escape(f.get('title', ''))}</strong>: {html.escape(f.get('note', ''))}</li>" for f in forms)
    qs_html = "".join(f"<li>{html.escape(q.get('question', ''))}</li>" for q in questions)
    body_html = _wrap_html_email(
        "Your Agent Sent Forms & Follow-Up Questions",
        f"{agent_name} needs your documents and answers to compile your Appeal Letter.",
        f"""
        <p style="margin-top:0;">Hi <strong>{html.escape(full_name)}</strong>,</p>
        <p>Your assigned specialist <strong>{html.escape(agent_name)}</strong> has reviewed your case ({html.escape(ticket_ref)}) and sent a message:</p>
        <blockquote style="margin:14px 0;padding:12px 16px;background:#f4f9ff;border-left:4px solid #0d4785;border-radius:6px;color:#1e293b;">
          {html.escape(agent_message)}
        </blockquote>
        <p><strong>Forms to Fill &amp; Documents to Gather:</strong></p>
        <ul style="padding-left:20px;">{forms_html}</ul>
        <p><strong>Follow-Up Questions to Answer in Your Profile:</strong></p>
        <ol style="padding-left:20px;">{qs_html}</ol>
        <p>Log into your profile to upload your documents and answer these questions. As soon as you submit, your agent will finalize your tailored Appeal Letter and Compiled Application PDF.</p>
        <p style="margin:22px 0;">
          <a href="{html.escape(profile_url)}" style="display:inline-block;background:#002855;color:#ffffff;text-decoration:none;font-weight:700;padding:12px 22px;border-radius:8px;">Upload Documents &amp; Answer Questions &rarr;</a>
        </p>
        """,
    )
    body_text = (
        f"Hi {full_name},\n\n{agent_name} sent your required forms, documents checklist, and follow-up questions for {ticket_ref}.\n\n"
        f"Message: {agent_message}\n\nLog in to respond and upload documents: {profile_url}\n\nAcademic Appeal Desk"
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
    subject = f"FINAL DOCUMENTS READY ({ticket_ref}): Please Submit Before {cutoff}"
    body_html = _wrap_html_email(
        "Your Final Appeal Letter & Compiled Pack Are Ready!",
        f"Your final PDF package is attached. Submit on Wits Student Self-Service before {cutoff}.",
        f"""
        <p style="margin-top:0;">Hi <strong>{html.escape(full_name)}</strong>,</p>
        <p>Great news! Your specialist <strong>{html.escape(agent_name)}</strong> has completed your tailored <strong>Motivational Appeal Letter</strong> and <strong>Final Compiled Application Pack</strong> for case <strong>{html.escape(ticket_ref)}</strong>.</p>
        <div style="background:#fef3c7;border-left:4px solid #b45309;padding:14px 16px;border-radius:6px;margin:16px 0;font-size:14px;">
          <strong>Important: Send Your Documents Now:</strong><br/>
          Your strict Faculty deadline is <strong>{html.escape(cutoff)}</strong>. Please download your final PDFs (also attached to this email), merge any stamped external forms/transcripts, and submit on <strong>Wits Student Self-Service &rarr; Application for WRC</strong> immediately.
        </div>
        <p>All four case PDFs (Case Summary, Appeal Letter, Final Compiled Submission Pack, and Payment Receipt) are also permanently downloadable inside your profile:</p>
        <p style="margin:22px 0;">
          <a href="{html.escape(profile_url)}" style="display:inline-block;background:#002855;color:#ffffff;text-decoration:none;font-weight:700;padding:12px 22px;border-radius:8px;">Download My Final PDF Documents &rarr;</a>
        </p>
        """,
    )
    body_text = (
        f"Hi {full_name},\n\nYour final Appeal Letter and Compiled Application Pack ({ticket_ref}) are ready and attached as {pdf_filename}.\n"
        f"Please submit your final package on Wits Student Self-Service before {cutoff}.\n"
        f"Download anytime in your profile: {profile_url}\n\nAcademic Appeal Desk"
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
