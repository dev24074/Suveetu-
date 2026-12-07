
from datetime import datetime
from typing import Literal

from pydantic import (
    BaseModel,
    ConfigDict,
    Field,
    HttpUrl,
    field_validator,
)


# ==========================================
# REEL SCHEMAS
# ==========================================

class ReelCreate(BaseModel):
    title: str = Field(min_length=1, max_length=200)
    description: str | None = None
    category: str = Field(default="Lifestyle", max_length=50)
    creator: str = Field(default="SUVEETU ORIGINALS", max_length=100)
    image_url: HttpUrl
    video_url: HttpUrl | None = None
    instagram_url: HttpUrl | None = None
    views: int = Field(default=0, ge=0)


class ReelResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    title: str
    description: str | None
    category: str
    creator: str
    image_url: str
    video_url: str | None
    instagram_url: str | None
    views: int
    created_at: datetime


# ==========================================
# CAST MEMBER SCHEMAS
# ==========================================

class CastCreate(BaseModel):
    name: str = Field(min_length=1, max_length=100)
    designation: str = Field(min_length=1, max_length=100)
    instagram_url: HttpUrl
    display_order: int = Field(default=0, ge=0)


class CastUpdate(BaseModel):
    name: str | None = Field(default=None, max_length=100)
    designation: str | None = Field(default=None, max_length=100)
    instagram_url: HttpUrl | None = None
    display_order: int | None = Field(default=None, ge=0)
    is_active: bool | None = None


class CastResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    designation: str
    portrait_url: str
    instagram_url: str
    display_order: int
    is_active: bool
    created_at: datetime


# ==========================================
# CONTACT FORM SCHEMA
# ==========================================

class ContactRequest(BaseModel):
    model_config = ConfigDict(
        str_strip_whitespace=True,
        extra="forbid",
    )

    name: str = Field(min_length=2, max_length=100)

    email: str = Field(
        min_length=5,
        max_length=254,
        pattern=r"^[^@\s]+@[^@\s]+\.[^@\s]+$",
    )

    enquiry_type: Literal[
        "General",
        "Collaboration",
        "Business",
        "Other",
    ]

    message: str = Field(
        min_length=10,
        max_length=5000,
    )

    @field_validator("name")
    @classmethod
    def validate_name(cls, value: str) -> str:
        cleaned = " ".join(value.split())

        if len(cleaned) < 2:
            raise ValueError("Please enter your name.")

        return cleaned

    @field_validator("email")
    @classmethod
    def normalize_email(cls, value: str) -> str:
        cleaned = value.strip().lower()

        if "\r" in cleaned or "\n" in cleaned:
            raise ValueError("Invalid email address.")

        return cleaned

    @field_validator("message")
    @classmethod
    def validate_message(cls, value: str) -> str:
        cleaned = value.strip()

        if len(cleaned) < 10:
            raise ValueError(
                "Please enter a message with at least 10 characters."
            )

        return cleaned
