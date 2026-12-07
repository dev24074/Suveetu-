import os
import secrets
import hmac
from datetime import datetime
from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
    Request,
    Response,
    Cookie,
    Header
)
from sqlalchemy import select
from sqlalchemy.orm import Session
from services.email_service import send_admin_invitation_email

from database import get_db
from models import AdminUser
from schemas_admin import (
    AdminLoginRequest,
    AdminLoginResponse,
    AdminMeResponse,
    AdminLogoutResponse,
    AdminInvitationCreate,
    AdminInvitationCreateResponse,
    AdminInvitationAccept,
    AdminInvitationAcceptResponse,
)
from services.auth_service import (
    verify_password,
    create_access_token,
    decode_access_token
)
from services.invitation_service import (
    create_admin_invitation,
    accept_admin_invitation,
)

router = APIRouter(
    prefix="/api/admin",
    tags=["Admin Authentication"]
)

COOKIE_NAME = "suveetu_admin_access"
CSRF_COOKIE_NAME = "suveetu_admin_csrf"

COOKIE_SECURE = (
    os.getenv("COOKIE_SECURE", "false").lower() == "true"
)

COOKIE_SAMESITE = os.getenv("COOKIE_SAMESITE", "lax")


def get_current_admin(
    access_token: str | None = Cookie(default=None, alias=COOKIE_NAME),
    db: Session = Depends(get_db)
) -> AdminUser:

    if not access_token:
        raise HTTPException(
            status_code=401,
            detail="Authentication required."
        )

    payload = decode_access_token(access_token)

    if not payload:
        raise HTTPException(
            status_code=401,
            detail="Invalid or expired authentication."
        )

    admin = db.scalar(
        select(AdminUser).where(
            AdminUser.id == int(payload["sub"])
        )
    )

    if not admin or not admin.is_active:
        raise HTTPException(
            status_code=401,
            detail="Administrator account is inactive or unavailable."
        )

    # The database is authoritative for the administrator's role.
    if admin.role not in ("admin", "super_admin"):
        raise HTTPException(
            status_code=403,
            detail="Invalid administrator role."
        )

    return admin


def verify_csrf(
    csrf_token: str | None = Cookie(
        default=None,
        alias=CSRF_COOKIE_NAME
    ),
    header_token: str | None = Header(
        default=None,
        alias="X-CSRF-Token"
    )
):
    if not csrf_token or not header_token:
        raise HTTPException(
            status_code=403,
            detail="CSRF validation failed."
        )

    if not hmac.compare_digest(csrf_token, header_token):
        raise HTTPException(
            status_code=403,
            detail="Invalid CSRF token."
        )

@router.post(
    "/login",
    response_model=AdminLoginResponse
)
def admin_login(
    payload: AdminLoginRequest,
    response: Response,
    db: Session = Depends(get_db)
):

    email = str(payload.email).strip().lower()

    admin = db.scalar(
        select(AdminUser).where(
            AdminUser.email == email
        )
    )

    # Use a generic message to avoid revealing whether an email exists.
    if (
        not admin
        or not admin.is_active
        or not verify_password(
            payload.password,
            admin.password_hash
        )
    ):
        raise HTTPException(
            status_code=401,
            detail="Invalid email or password."
        )

    token, expires_in = create_access_token(
        admin_id=admin.id,
        role=admin.role
    )

    csrf_token = secrets.token_urlsafe(32)

    response.set_cookie(
        key=COOKIE_NAME,
        value=token,
        max_age=expires_in,
        httponly=True,
        secure=COOKIE_SECURE,
        samesite=COOKIE_SAMESITE,
        path="/"
    )

    response.set_cookie(
        key=CSRF_COOKIE_NAME,
        value=csrf_token,
        max_age=expires_in,
        httponly=False,
        secure=COOKIE_SECURE,
        samesite=COOKIE_SAMESITE,
        path="/"
    )

    return AdminLoginResponse(
        message="Login successful.",
        csrf_token=csrf_token,
        admin=admin
    )


@router.get(
    "/me",
    response_model=AdminMeResponse
)
def get_admin_profile(
    admin: AdminUser = Depends(get_current_admin)
):
    return AdminMeResponse(admin=admin)


@router.post(
    "/logout",
    response_model=AdminLogoutResponse
)
def admin_logout(
    response: Response,
    request: Request,
    admin: AdminUser = Depends(get_current_admin),
    _: None = Depends(verify_csrf)
):

    response.delete_cookie(
        key=COOKIE_NAME,
        path="/",
        httponly=True,
        secure=COOKIE_SECURE,
        samesite=COOKIE_SAMESITE
    )

    response.delete_cookie(
        key=CSRF_COOKIE_NAME,
        path="/",
        httponly=False,
        secure=COOKIE_SECURE,
        samesite=COOKIE_SAMESITE
    )

    return AdminLogoutResponse(
        message="Logged out successfully."
    )

@router.post(
    "/invitations",
    response_model=AdminInvitationCreateResponse,
    status_code=201,
)
def invite_admin(
    payload: AdminInvitationCreate,
    db: Session = Depends(get_db),
    current_admin: AdminUser = Depends(get_current_admin),
    _: None = Depends(verify_csrf),
):
    # Only Admin can invite another administrator
    if current_admin.role not in ("admin", "super_admin"):
        raise HTTPException(
            status_code=403,
            detail="You are not authorized to invite administrators."
            )
    try:
        invitation, raw_token = create_admin_invitation(
            db=db,
            email=str(payload.email),
            invited_by=current_admin.id,
            expires_hours=24,
        )
    except ValueError as error:
        raise HTTPException(
            status_code=409,
            detail=str(error),
        )

    # Send the invitation email
    try:
        send_admin_invitation_email(
            recipient_email=invitation.email,
            invitation_token=raw_token,
        ) 
    
    except RuntimeError:
        # Revoke invitation if email delivery fails
        invitation.revoked_at = datetime.utcnow()
        db.commit()

        raise HTTPException(
            status_code=503,
            detail="Unable to send invitation email. Please try again.",
        )

    return AdminInvitationCreateResponse(
        message="Invitation sent successfully.",
        email=invitation.email,
        expires_at=invitation.expires_at,
    )


@router.post(
    "/accept-invitation",
    response_model=AdminInvitationAcceptResponse,
    status_code=201,
)
def accept_invitation(
    payload: AdminInvitationAccept,
    db: Session = Depends(get_db),
):
    try:
        new_admin = accept_admin_invitation(
            db=db,
            token=payload.token,
            password=payload.password,
        )

        return AdminInvitationAcceptResponse(
            message="Administrator account created successfully.",
            admin=new_admin,
        )

    except ValueError as error:
        raise HTTPException(
            status_code=400,
            detail=str(error),
        )
