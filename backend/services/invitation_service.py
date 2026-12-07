
from datetime import datetime, timedelta

from sqlalchemy import select
from sqlalchemy.orm import Session

from models import AdminInvitation, AdminUser
from services.auth_service import (
    generate_invitation_token,
    hash_invitation_token,
    hash_password,
)


def create_admin_invitation(
    db: Session,
    email: str,
    invited_by: int,
    expires_hours: int = 24,
):
    email = email.strip().lower()
    now = datetime.utcnow()

    # Do not invite an email that already has an administrator account.
    existing_admin = db.scalar(
        select(AdminUser).where(AdminUser.email == email)
    )

    if existing_admin:
        raise ValueError(
            "An administrator account already exists for this email."
        )

    # Revoke any previous, unused invitation for this email.
    previous_invitations = db.scalars(
        select(AdminInvitation).where(
            AdminInvitation.email == email,
            AdminInvitation.accepted_at.is_(None),
            AdminInvitation.revoked_at.is_(None),
            AdminInvitation.expires_at > now,
        )
    ).all()

    for invitation in previous_invitations:
        invitation.revoked_at = now

    # Generate a random token. Store only its hash in the database.
    raw_token = generate_invitation_token()
    token_hash = hash_invitation_token(raw_token)

    invitation = AdminInvitation(
        email=email,
        token_hash=token_hash,
        role="admin",
        invited_by=invited_by,
        expires_at=now + timedelta(hours=expires_hours),
    )

    try:
        db.add(invitation)
        db.commit()
        db.refresh(invitation)
    except Exception:
        db.rollback()
        raise

    # Return the raw token only so the email service can send it.
    # Never store the raw token in the database.
    return invitation, raw_token


def accept_admin_invitation(
    db: Session,
    token: str,
    password: str
):
    # Hash the supplied token before looking it up
    token_hash = hash_invitation_token(token)

    now = datetime.utcnow()

    try:
        # Lock the invitation row to prevent simultaneous acceptance
        invitation = db.scalar(
            select(AdminInvitation)
            .where(AdminInvitation.token_hash == token_hash)
            .with_for_update()
        )

        if not invitation:
            raise ValueError("Invalid invitation token.")

        # Check whether invitation was already used
        if invitation.accepted_at is not None:
            raise ValueError("This invitation has already been used.")

        # Check whether invitation was revoked
        if invitation.revoked_at is not None:
            raise ValueError("This invitation has been revoked.")

        # Check expiration
        if invitation.expires_at <= now:
            raise ValueError("This invitation has expired.")

        # Invitations must never create Super Admin accounts
        if invitation.role != "admin":
            raise ValueError("Invalid invitation role.")

        # Check whether an account already exists
        existing_admin = db.scalar(
            select(AdminUser).where(
                AdminUser.email == invitation.email
            )
        )

        if existing_admin:
            raise ValueError(
                "An administrator account already exists."
            )

        # Create the new administrator
        new_admin = AdminUser(
            email=invitation.email,
            password_hash=hash_password(password),
            role="admin",
            is_active=True,
        )

        # Mark invitation as used
        invitation.accepted_at = now

        db.add(new_admin)
        db.commit()
        db.refresh(new_admin)

        return new_admin

    except Exception:
        db.rollback()
        raise