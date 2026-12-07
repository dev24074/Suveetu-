
from pydantic import BaseModel, EmailStr, Field, ConfigDict


class AdminLoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=128)


class AdminResponse(BaseModel):
    id: int
    email: EmailStr
    role: str
    is_active: bool

    model_config = ConfigDict(from_attributes=True)


class AdminLoginResponse(BaseModel):
    message: str
    csrf_token: str
    admin: AdminResponse


class AdminMeResponse(BaseModel):
    admin: AdminResponse


class AdminLogoutResponse(BaseModel):
    message: str


from datetime import datetime


class AdminInvitationCreate(BaseModel):
    email: EmailStr


class AdminInvitationCreateResponse(BaseModel):
    message: str
    email: EmailStr
    expires_at: datetime


class AdminInvitationAccept(BaseModel):
    token: str = Field(min_length=32, max_length=256)
    password: str = Field(min_length=12, max_length=128)


class AdminInvitationAcceptResponse(BaseModel):
    message: str
    admin: AdminResponse


class AdminInvitationResponse(BaseModel):
    id: int
    email: EmailStr
    role: str
    expires_at: datetime
    accepted_at: datetime | None
    revoked_at: datetime | None

    model_config = ConfigDict(from_attributes=True)
