import logging
import smtplib
from email.message import EmailMessage

import httpx

from app.core.config import settings

logger = logging.getLogger("soniq.email")


def _send_via_brevo(to_email: str, subject: str, body: str) -> None:
    sender_email = settings.smtp_from or settings.smtp_user
    if not sender_email:
        raise ValueError("Set SMTP_FROM to your verified sender email in Brevo.")

    res = httpx.post(
        "https://api.brevo.com/v3/smtp/email",
        headers={
            "api-key": settings.brevo_api_key,
            "Content-Type": "application/json",
        },
        json={
            "sender": {"name": "SONIQ", "email": sender_email},
            "to": [{"email": to_email}],
            "subject": subject,
            "textContent": body,
        },
        timeout=15.0,
    )
    res.raise_for_status()


def _send_email(to_email: str, subject: str, body: str, dev_label: str, dev_url: str) -> None:
    if settings.brevo_api_key:
        try:
            _send_via_brevo(to_email, subject, body)
        except Exception as exc:
            logger.error("Brevo email failed for %s: %s", to_email, exc)
        return

    if settings.smtp_host and settings.smtp_user and settings.smtp_password:
        try:
            msg = EmailMessage()
            msg["Subject"] = subject
            msg["From"] = settings.smtp_from or settings.smtp_user
            msg["To"] = to_email
            msg.set_content(body)

            with smtplib.SMTP(settings.smtp_host, settings.smtp_port, timeout=15) as server:
                server.starttls()
                server.login(settings.smtp_user, settings.smtp_password)
                server.send_message(msg)
        except Exception as exc:
            logger.error("SMTP email failed for %s: %s", to_email, exc)
        return

    if settings.environment == "development":
        logger.info("%s for %s: %s", dev_label, to_email, dev_url)
        print(f"\n[DEV] {dev_label} for {to_email}: {dev_url}\n")
    else:
        logger.warning("No email provider configured; cannot send %s email.", dev_label.lower())


def send_password_reset_email(to_email: str, reset_url: str) -> None:
    _send_email(
        to_email=to_email,
        subject="SONIQ — Reset your password",
        body=(
            f"You requested a password reset for your SONIQ account.\n\n"
            f"Open this link within {settings.reset_token_minutes} minutes to set a new password:\n"
            f"{reset_url}\n\n"
            f"If you did not request this, you can safely ignore this email."
        ),
        dev_label="Password reset link",
        dev_url=reset_url,
    )


def send_verification_email(to_email: str, verify_url: str) -> None:
    _send_email(
        to_email=to_email,
        subject="SONIQ — Verify your email address",
        body=(
            f"Welcome to SONIQ!\n\n"
            f"Please verify your email address within 24 hours by opening this link:\n"
            f"{verify_url}\n\n"
            f"If you did not create this account, you can safely ignore this email."
        ),
        dev_label="Email verification link",
        dev_url=verify_url,
    )