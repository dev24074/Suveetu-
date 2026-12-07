#authetications process for admin password ...it secures the password by hashing
import hashlib
import secrets

from argon2 import PasswordHasher
from argon2.exceptions import (
    VerifyMismatchError,
    VerificationError,
    InvalidHashError
)
import os
from datetime import datetime, timedelta, timezone

import jwt
from dotenv import load_dotenv
from jwt.exceptions import InvalidTokenError

load_dotenv()


# Argon2 password hashing configuration
password_hasher = PasswordHasher()


def hash_password(password: str) -> str:
    """
    Securely hash an administrator password.
    Never store the original password in the database.
    """

    if not password or len(password) < 12:
        raise ValueError(
            "Password must contain at least 12 characters."
        )

    if len(password) > 128:
        raise ValueError(
            "Password cannot exceed 128 characters."
        )

    return password_hasher.hash(password)


def verify_password(
    plain_password: str,
    stored_hash: str
) -> bool:
    """
    Verify a login password against its stored Argon2 hash.
    """

    if not plain_password or not stored_hash:
        return False

    try:
        return password_hasher.verify(
            stored_hash,
            plain_password
        )

    except (
        VerifyMismatchError,
        VerificationError,
        InvalidHashError
    ):
        return False


def generate_invitation_token() -> str:
    """
    Generate a cryptographically secure invitation token.
    The raw token is sent to the invited administrator.
    Only its hash should be stored in MySQL.
    """

    return secrets.token_urlsafe(48)


def hash_invitation_token(token: str) -> str:
    """
    Hash an invitation token before database storage.
    """

    return hashlib.sha256(
        token.encode("utf-8")
    ).hexdigest()


def create_access_token(admin_id: int, role: str) -> tuple[str, int]:
    """
    Create a signed JWT access token for an administrator.
    """

    secret_key = os.getenv("JWT_SECRET_KEY")
    algorithm = os.getenv("JWT_ALGORITHM", "HS256")
    expiry_minutes = int(
        os.getenv("JWT_ACCESS_TOKEN_EXPIRE_MINUTES", "30")
    )

    if not secret_key:
        raise RuntimeError("JWT_SECRET_KEY is not configured.")

    now = datetime.now(timezone.utc)
    expires_at = now + timedelta(minutes=expiry_minutes)

    payload = {
        "sub": str(admin_id),
        "role": role,
        "type": "access",
        "iat": now,
        "exp": expires_at
    }

    token = jwt.encode(
        payload,
        secret_key,
        algorithm=algorithm
    )

    return token, expiry_minutes * 60


def decode_access_token(token: str) -> dict | None:
    """
    Validate a JWT and return its payload.
    Invalid or expired tokens return None.
    """

    secret_key = os.getenv("JWT_SECRET_KEY")
    algorithm = os.getenv("JWT_ALGORITHM", "HS256")

    if not secret_key:
        raise RuntimeError("JWT_SECRET_KEY is not configured.")

    try:
        payload = jwt.decode(
            token,
            secret_key,
            algorithms=[algorithm],
            options={
                "require": ["exp", "sub", "iat"]
            }
        )

        if payload.get("type") != "access":
            return None

        if payload.get("role") not in ("admin", "super_admin"):
            return None

        if not payload.get("sub", "").isdigit():
            return None

        return payload

    except InvalidTokenError:
        return None
