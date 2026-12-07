
from datetime import datetime

from sqlalchemy import (
    DateTime,
    Integer,
    String,
    Text,
    Boolean,
    ForeignKey,
    func
)
from sqlalchemy.orm import Mapped, mapped_column

from database import Base

class Reel(Base):
    __tablename__ = "reels"

    id: Mapped[int] = mapped_column(
        Integer, primary_key=True, index=True
    )
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    category: Mapped[str] = mapped_column(
        String(50), default="Lifestyle", nullable=False
    )
    creator: Mapped[str] = mapped_column(
        String(100), default="SUVEETU ORIGINALS", nullable=False
    )
    image_url: Mapped[str] = mapped_column(Text, nullable=False)
    video_url: Mapped[str | None] = mapped_column(Text, nullable=True)
    instagram_url: Mapped[str | None] = mapped_column(
    Text, nullable=True
    )
    views: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.now(), nullable=False
    )


class CastMember(Base):
    __tablename__ = "cast_members"

    id: Mapped[int] = mapped_column(
        Integer,
        primary_key=True,
        index=True
    )

    name: Mapped[str] = mapped_column(
        String(100),
        nullable=False
    )

    designation: Mapped[str] = mapped_column(
        String(100),
        nullable=False
    )

    portrait_url: Mapped[str] = mapped_column(
        Text,
        nullable=False
    )

    instagram_url: Mapped[str] = mapped_column(
        Text,
        nullable=False
    )

    display_order: Mapped[int] = mapped_column(
        Integer,
        default=0,
        nullable=False
    )

    is_active: Mapped[bool] = mapped_column(
        Boolean,
        default=True,
        nullable=False
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime,
        server_default=func.now(),
        nullable=False
    )



class YouTubeVideo(Base):
    __tablename__ = "youtube_videos"

    id: Mapped[int] = mapped_column(
        Integer, primary_key=True, index=True
    )

    youtube_video_id: Mapped[str] = mapped_column(
        String(30), unique=True, nullable=False, index=True
    )

    title: Mapped[str] = mapped_column(
        String(500), nullable=False
    )

    description: Mapped[str | None] = mapped_column(
        Text, nullable=True
    )

    thumbnail_url: Mapped[str | None] = mapped_column(
        Text, nullable=True
    )

    video_url: Mapped[str] = mapped_column(
        Text, nullable=False
    )

    published_at: Mapped[datetime | None] = mapped_column(
        DateTime, nullable=True
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.now(), nullable=False
    )

class YouTubeSyncStatus(Base):
    __tablename__ = "youtube_sync_status"

    id: Mapped[int] = mapped_column(
        Integer, primary_key=True
    )

    status: Mapped[str] = mapped_column(
        String(20), default="waiting", nullable=False
    )

    last_sync_at: Mapped[datetime | None] = mapped_column(
        DateTime, nullable=True
    )

    last_attempt_at: Mapped[datetime | None] = mapped_column(
        DateTime, nullable=True
    )

    total_fetched: Mapped[int] = mapped_column(
        Integer, default=0, nullable=False
    )

    new_videos_added: Mapped[int] = mapped_column(
        Integer, default=0, nullable=False
    )

    existing_videos_updated: Mapped[int] = mapped_column(
        Integer, default=0, nullable=False
    )

    error_message: Mapped[str | None] = mapped_column(
        Text, nullable=True
    )

class AdminUser(Base):
    __tablename__ = "admin_users"

    id: Mapped[int] = mapped_column(
        Integer,
        primary_key=True,
        index=True
    )

    email: Mapped[str] = mapped_column(
        String(255),
        unique=True,
        nullable=False,
        index=True
    )

    password_hash: Mapped[str] = mapped_column(
        String(255),
        nullable=False
    )

    role: Mapped[str] = mapped_column(
        String(30),
        default="admin",
        nullable=False
    )

    is_active: Mapped[bool] = mapped_column(
        Boolean,
        default=True,
        nullable=False
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime,
        server_default=func.now(),
        nullable=False
    )


class AdminInvitation(Base):
    __tablename__ = "admin_invitations"

    id: Mapped[int] = mapped_column(
        Integer,
        primary_key=True,
        index=True
    )

    email: Mapped[str] = mapped_column(
        String(255),
        nullable=False,
        index=True
    )

    token_hash: Mapped[str] = mapped_column(
        String(255),
        unique=True,
        nullable=False
    )

    role: Mapped[str] = mapped_column(
        String(30),
        default="admin",
        nullable=False
    )

    invited_by: Mapped[int] = mapped_column(
        ForeignKey("admin_users.id"),
        nullable=False
    )

    expires_at: Mapped[datetime] = mapped_column(
        DateTime,
        nullable=False
    )

    accepted_at: Mapped[datetime | None] = mapped_column(
        DateTime,
        nullable=True
    )

    revoked_at: Mapped[datetime | None] = mapped_column(
        DateTime,
        nullable=True
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime,
        server_default=func.now(),
        nullable=False
    )