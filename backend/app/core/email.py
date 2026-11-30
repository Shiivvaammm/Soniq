import logging
import smtplib
from email.message import EmailMessage

from app.core.config import settings

logger = logging.getLogger("soniq.email")


def send_password_reset_email(to_email: str, reset_url: str) -> None:
    """Send a password reset link via SMTP when configured, or log in development."""
    if not (settings.smtp_host and settings.smtp_user and settings.smtp_password):
        if settings.environment == "development":
            logger.info("Password reset link for %s: %s", to_email, reset_url)
            print(f"\n[DEV] Password reset link for {to_email}: {reset_url}\n")
        else:
            logger.warning("SMTP is not configured; cannot send password reset email.")
        return

    msg = EmailMessage()
    msg["Subject"] = "SONIQ — Reset your password"
    msg["From"] = settings.smtp_from or settings.smtp_user
    msg["To"] = to_email
    msg.set_content(
        f"You requested a password reset for your SONIQ account.\n\n"
        f"Open this link within {settings.reset_token_minutes} minutes to set a new password:\n"
        f"{reset_url}\n\n"
        f"If you did not request this, you can safely ignore this email."
    )

    with smtplib.SMTP(settings.smtp_host, settings.smtp_port, timeout=15) as server:
        server.starttls()
        server.login(settings.smtp_user, settings.smtp_password)
        server.send_message(msg)