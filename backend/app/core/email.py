import logging
import smtplib
from email.message import EmailMessage

from app.core.config import settings

logger = logging.getLogger("soniq.email")


def _send_email(to_email: str, subject: str, body: str, dev_label: str, dev_url: str) -> None:
    if not (settings.smtp_host and settings.smtp_user and settings.smtp_password):
        if settings.environment == "development":
            logger.info("%s for %s: %s", dev_label, to_email, dev_url)
            print(f"\n[DEV] {dev_label} for {to_email}: {dev_url}\n")
        else:
            logger.warning("SMTP is not configured; cannot send %s email.", dev_label.lower())
        return

    msg = EmailMessage()
    msg["Subject"] = subject
    msg["From"] = settings.smtp_from or settings.smtp_user
    msg["To"] = to_email
    msg.set_content(body)

    with smtplib.SMTP(settings.smtp_host, settings.smtp_port, timeout=15) as server:
        server.starttls()
        server.login(settings.smtp_user, settings.smtp_password)
        server.send_message(msg)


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