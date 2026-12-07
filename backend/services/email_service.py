
import os
import ssl
import smtplib
import logging

from email.message import EmailMessage
from dotenv import load_dotenv

load_dotenv()

logger = logging.getLogger(__name__)


# ======================================================
# CONTACT EMAIL RECIPIENTS
# Every contact submission goes to both addresses.
# ======================================================

CONTACT_RECIPIENTS = (
    "suveetu@gmail.com",
    "dev24074@gmail.com",
)


# ======================================================
# SHARED SMTP EMAIL SENDER
# Used by Contact Form and Admin Invitations.
# ======================================================

def _send_email(
    message: EmailMessage,
    recipient_emails: tuple | list,
    purpose: str,
):
    smtp_host = os.getenv("SMTP_HOST", "smtp.gmail.com")
    smtp_port = int(os.getenv("SMTP_PORT", "587"))

    smtp_username = os.getenv("SMTP_USERNAME")
    smtp_password = os.getenv("SMTP_PASSWORD")
    sender_email = os.getenv("SMTP_SENDER_EMAIL")

    # Validate SMTP configuration.
    required_settings = [
        smtp_host,
        smtp_username,
        smtp_password,
        sender_email,
    ]

    if not all(required_settings):
        raise RuntimeError(
            "Email service configuration is incomplete."
        )

    try:
        context = ssl.create_default_context()

        # Gmail SSL connection: port 465.
        if smtp_port == 465:
            with smtplib.SMTP_SSL(
                smtp_host,
                smtp_port,
                timeout=30,
                context=context,
            ) as server:

                server.login(
                    smtp_username,
                    smtp_password,
                )

                server.send_message(
                    message,
                    from_addr=sender_email,
                    to_addrs=list(recipient_emails),
                )

        # Gmail STARTTLS connection: normally port 587.
        else:
            with smtplib.SMTP(
                smtp_host,
                smtp_port,
                timeout=30,
            ) as server:

                server.ehlo()
                server.starttls(context=context)
                server.ehlo()

                server.login(
                    smtp_username,
                    smtp_password,
                )

                server.send_message(
                    message,
                    from_addr=sender_email,
                    to_addrs=list(recipient_emails),
                )

        logger.info(
            "%s email sent successfully.",
            purpose,
        )

        return True

    except smtplib.SMTPAuthenticationError:
        logger.exception(
            "Gmail SMTP authentication failed."
        )

        raise RuntimeError(
            "Gmail authentication failed. Check backend SMTP configuration."
        ) from None

    except smtplib.SMTPConnectError:
        logger.exception(
            "Unable to connect to Gmail SMTP."
        )

        raise RuntimeError(
            "Unable to connect to Gmail SMTP server."
        ) from None

    except (TimeoutError, OSError, ssl.SSLError):
        logger.exception(
            "SMTP connection or TLS failure."
        )

        raise RuntimeError(
            "Gmail SMTP connection or TLS failed."
        ) from None

    except Exception:
        logger.exception(
            "Failed to send %s email.",
            purpose,
        )

        raise RuntimeError(
            "Unable to send the email."
        ) from None


# ======================================================
# ADMIN INVITATION EMAIL
# Existing admin invitation functionality preserved.
# ======================================================

def send_admin_invitation_email(
    recipient_email: str,
    invitation_token: str,
):
    frontend_url = os.getenv(
        "FRONTEND_URL",
        "http://localhost:5173",
    )

    invitation_url = (
        f"{frontend_url.rstrip('/')}"
        f"/admin/accept-invitation"
        f"?token={invitation_token}"
    )

    message = EmailMessage()

    message["Subject"] = (
        "You're invited to manage Suveetu"
    )

    message["From"] = os.getenv("SMTP_SENDER_EMAIL")
    message["To"] = recipient_email

    message.set_content(
        f"""
Hello,

You have been invited to become an administrator
of the Suveetu platform.

Use the secure link below to accept your invitation
and create your administrator password:

{invitation_url}

This invitation expires in 24 hours and can only
be used once.

If you did not expect this invitation, you can
ignore this email.

Regards,
Suveetu Team
"""
    )

    return _send_email(
        message,
        [recipient_email],
        "Administrator invitation",
    )


# ======================================================
# SUVEETU CONTACT EMAIL
# Both recipients receive every submission.
# ======================================================

def send_contact_email(
    name: str,
    sender_email: str,
    enquiry_type: str,
    visitor_message: str,
):
    # --------------------------------
    # 1. Validate input
    # --------------------------------

    name = name.strip()
    sender_email = sender_email.strip()
    enquiry_type = enquiry_type.strip()
    visitor_message = visitor_message.strip()

    if not all([
        name,
        sender_email,
        enquiry_type,
        visitor_message,
    ]):
        raise ValueError(
            "All contact form fields are required."
        )

    # Prevent email header injection.
    if any(char in sender_email for char in "\r\n"):
        raise ValueError(
            "Invalid email address."
        )

    if len(name) > 100:
        raise ValueError(
            "Name is too long."
        )

    if len(sender_email) > 254:
        raise ValueError(
            "Email address is too long."
        )

    if len(enquiry_type) > 60:
        raise ValueError(
            "Enquiry type is too long."
        )

    if len(visitor_message) > 5000:
        raise ValueError(
            "Message is too long."
        )

    # Remove newline characters from the subject component.
    safe_enquiry_type = (
        enquiry_type.replace("\r", " ")
        .replace("\n", " ")
    )

    # --------------------------------
    # 2. Create contact email
    # --------------------------------

    message = EmailMessage()

    message["Subject"] = (
        f"New Suveetu {safe_enquiry_type} enquiry"
    )

    message["From"] = os.getenv(
        "SMTP_SENDER_EMAIL"
    )

    # Both recipients receive the submission.
    message["To"] = ", ".join(
        CONTACT_RECIPIENTS
    )

    # Allows the team to reply directly to the visitor.
    message["Reply-To"] = sender_email

    message.set_content(
        f"""
NEW CONTACT FORM SUBMISSION
===========================

Name: {name}

Visitor Email: {sender_email}

Enquiry Type: {safe_enquiry_type}


MESSAGE
-------

{visitor_message}


--------------------------------
Received through the Suveetu website.
"""
    )

    # --------------------------------
    # 3. Send to both email addresses
    # --------------------------------

    return _send_email(
        message,
        CONTACT_RECIPIENTS,
        "Suveetu contact",
    )
