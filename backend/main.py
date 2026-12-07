from contextlib import asynccontextmanager
from datetime import datetime
import os
import traceback
from dotenv import load_dotenv
from fastapi import (
    Depends,
    FastAPI,
    File,
    Form,
    HTTPException,
    Query,
    Request,
    UploadFile,
)
from routers.admin_auth import (
    router as admin_auth_router,
    get_current_admin,
    verify_csrf,
)
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from googleapiclient.discovery import build
from googleapiclient.errors import HttpError
from sqlalchemy import select
from sqlalchemy.orm import Session

from apscheduler.schedulers.background import BackgroundScheduler
from apscheduler.triggers.interval import IntervalTrigger
from routers.ai import router as ai_router

import models
import schemas
from database import Base, engine, get_db
from media_storage import UPLOAD_DIR, save_media
from collections import defaultdict, deque
from threading import Lock
import time

from services.email_service import send_contact_email


load_dotenv()

import socket

# Prefer IPv4 for Google API connections.
_original_getaddrinfo = socket.getaddrinfo


def ipv4_google_api(host, port, family=0, *args, **kwargs):
    if isinstance(host, str) and host.endswith("googleapis.com"):
        family = socket.AF_INET

    return _original_getaddrinfo(
        host,
        port,
        family,
        *args,
        **kwargs
    )


socket.getaddrinfo = ipv4_google_api


# --------------------------------------------------
# YOUTUBE SYNC STATUS
# --------------------------------------------------

def get_youtube_sync_status(db: Session):
    """Get the single YouTube sync status record, creating it if needed."""

    status = db.get(models.YouTubeSyncStatus, 1)

    if status is None:
        status = models.YouTubeSyncStatus(
            id=1,
            status="waiting",
            total_fetched=0,
            new_videos_added=0,
            existing_videos_updated=0,
        )

        db.add(status)
        db.commit()
        db.refresh(status)

    return status


def update_sync_failure(db: Session, error_message: str):
    """Save a failed sync status after rolling back the failed transaction."""

    db.rollback()

    status = get_youtube_sync_status(db)
    status.status = "failed"
    status.error_message = error_message

    db.commit()


# --------------------------------------------------
# YOUTUBE SYNC SERVICE
# --------------------------------------------------

def perform_youtube_sync(db: Session):
    """
    Fetch ALL uploaded videos from the configured YouTube channel
    using pagination, then insert or update them in MySQL.
    """

    status = get_youtube_sync_status(db)

    status.status = "syncing"
    status.last_attempt_at = datetime.now()
    status.error_message = None

    db.commit()

    try:
        # --------------------------------------------------
        # 1. READ YOUTUBE CONFIGURATION
        # --------------------------------------------------

        api_key = os.getenv("YOUTUBE_API_KEY")
        channel_id = os.getenv("YOUTUBE_CHANNEL_ID")

        if not api_key or not channel_id:
            raise HTTPException(
                status_code=500,
                detail="YouTube API configuration is missing. Check your .env file.",
            )

        # --------------------------------------------------
        # 2. CONNECT TO YOUTUBE DATA API
        # --------------------------------------------------

        youtube = build(
            "youtube",
            "v3",
            developerKey=api_key,
            cache_discovery=False,
        )

        print("STEP 1: Connecting to YouTube API")

        channel_response = youtube.channels().list(
            part="contentDetails",
            id=channel_id,
        ).execute()

        channels = channel_response.get("items", [])

        if not channels:
            raise HTTPException(
                status_code=404,
                detail="YouTube channel not found. Check YOUTUBE_CHANNEL_ID.",
            )

        uploads_playlist = (
            channels[0]["contentDetails"]["relatedPlaylists"]["uploads"]
        )

        print("STEP 2: Uploads playlist retrieved")

        # --------------------------------------------------
        # 3. FETCH ALL VIDEOS USING PAGINATION
        # --------------------------------------------------

        videos = []
        next_page_token = None
        page_number = 0

        while True:

            playlist_request = youtube.playlistItems().list(
                part="snippet,contentDetails",
                playlistId=uploads_playlist,
                maxResults=50,
                pageToken=next_page_token,
            )

            playlist_response = playlist_request.execute()

            page_videos = playlist_response.get("items", [])

            videos.extend(page_videos)

            page_number += 1

            print(
                f"STEP 3: Page {page_number} retrieved "
                f"({len(page_videos)} videos)"
            )

            # Get the next page token.
            next_page_token = playlist_response.get("nextPageToken")

            # Stop when no more pages are available.
            if not next_page_token:
                break

        print(f"STEP 4: Total videos fetched: {len(videos)}")

        # --------------------------------------------------
        # 4. INSERT OR UPDATE VIDEOS IN MYSQL
        # --------------------------------------------------

        inserted = 0
        updated = 0

        for item in videos:

            snippet = item.get("snippet", {})
            content_details = item.get("contentDetails", {})

            video_id = content_details.get("videoId")

            if not video_id:
                continue

            title = snippet.get("title", "Untitled video")
            description = snippet.get("description", "")

            # Select the best available thumbnail.
            thumbnails = snippet.get("thumbnails", {})

            thumbnail = (
                thumbnails.get("maxres")
                or thumbnails.get("high")
                or thumbnails.get("medium")
                or thumbnails.get("default")
            )

            thumbnail_url = thumbnail.get("url") if thumbnail else None

            published_value = snippet.get("publishedAt")

            published_at = (
                datetime.fromisoformat(
                    published_value.replace("Z", "+00:00")
                ).replace(tzinfo=None)
                if published_value
                else None
            )

            video_url = f"https://www.youtube.com/watch?v={video_id}"

            # Check whether the video already exists.
            existing_video = db.scalar(
                select(models.YouTubeVideo).where(
                    models.YouTubeVideo.youtube_video_id == video_id
                )
            )

            if existing_video:

                existing_video.title = title
                existing_video.description = description
                existing_video.thumbnail_url = thumbnail_url
                existing_video.video_url = video_url
                existing_video.published_at = published_at

                updated += 1

            else:

                new_video = models.YouTubeVideo(
                    youtube_video_id=video_id,
                    title=title,
                    description=description,
                    thumbnail_url=thumbnail_url,
                    video_url=video_url,
                    published_at=published_at,
                )

                db.add(new_video)
                inserted += 1

        # --------------------------------------------------
        # 5. SAVE ALL VIDEO CHANGES
        # --------------------------------------------------

        db.commit()

        # --------------------------------------------------
        # 6. UPDATE SYNCHRONIZATION STATUS
        # --------------------------------------------------

        status = get_youtube_sync_status(db)

        status.status = "success"
        status.last_sync_at = datetime.now()
        status.total_fetched = len(videos)
        status.new_videos_added = inserted
        status.existing_videos_updated = updated
        status.error_message = None

        db.commit()

        print("YOUTUBE SYNC COMPLETED SUCCESSFULLY")
        print(f"Total fetched: {len(videos)}")
        print(f"New videos: {inserted}")
        print(f"Updated videos: {updated}")

        return {
            "message": "YouTube sync completed successfully!",
            "total_fetched": len(videos),
            "new_videos_added": inserted,
            "existing_videos_updated": updated,
        }

    except HttpError as error:

        db.rollback()

        reason = getattr(error, "reason", str(error))
        message = f"YouTube API error: {reason}"

        update_sync_failure(db, message)

        raise HTTPException(
            status_code=502,
            detail=message,
        ) from error

    except HTTPException as error:

        db.rollback()
        update_sync_failure(db, str(error.detail))

        raise

    except Exception as error:

        db.rollback()

        print("\n========== YOUTUBE SYNC ERROR ==========")
        traceback.print_exc()
        print("========================================\n")

        update_sync_failure(db, str(error))

        raise HTTPException(
            status_code=500,
            detail=f"YouTube sync failed: {error}",
        ) from error


# --------------------------------------------------
# AUTOMATIC YOUTUBE SYNC
# --------------------------------------------------

def automatic_youtube_sync():
    """Run YouTube synchronization in the background."""

    db = Session(bind=engine)

    try:
        result = perform_youtube_sync(db)
        print("Automatic YouTube sync completed:", result)

    except Exception as error:
        db.rollback()
        print(f"Automatic YouTube sync failed: {error}")

    finally:
        db.close()


# --------------------------------------------------
# FASTAPI LIFESPAN AND SCHEDULER
# --------------------------------------------------

@asynccontextmanager
async def lifespan(app: FastAPI):

    # Create database tables that do not exist yet.
    Base.metadata.create_all(bind=engine)

    scheduler = BackgroundScheduler()

    scheduler.add_job(
        automatic_youtube_sync,
        trigger=IntervalTrigger(minutes=5),
        id="youtube_auto_sync",
        replace_existing=True,
        max_instances=1,
        coalesce=True,
    )

    scheduler.start()

    print("Suveetu YouTube auto-sync started. Interval: 5 minutes.")

    try:
        yield

    finally:
        scheduler.shutdown(wait=False)
        print("YouTube auto-sync stopped.")


# --------------------------------------------------
# FASTAPI APPLICATION
# --------------------------------------------------

app = FastAPI(
    title="Suveetu API",
    description="Backend for the Suveetu creator platform",
    version="1.0.0",
    lifespan=lifespan,
)
app.include_router(ai_router)
app.include_router(admin_auth_router)


# Static uploads directory.
app.mount(
    "/uploads",
    StaticFiles(directory=str(UPLOAD_DIR)),
    name="uploads",
)


# CORS configuration.

# ==========================================
# CORS CONFIGURATION
# ==========================================
    
frontend_origins = os.getenv(
    "FRONTEND_ORIGINS",
    "http://localhost:5173,http://127.0.0.1:5173"
)

allowed_origins = [
    origin.strip()
    for origin in frontend_origins.split(",")
    if origin.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=[
        "GET",
        "POST",
        "PUT",
        "PATCH",
        "DELETE",
        "OPTIONS",
    ],
    allow_headers=[
        "Content-Type",
        "X-CSRF-Token",
    ],
)

# --------------------------------------------------
# GENERAL ENDPOINTS
# --------------------------------------------------

@app.get("/")
def home():
    return {"message": "Welcome to the Suveetu API!"}


@app.get("/api/health")
def health_check(db: Session = Depends(get_db)):

    from sqlalchemy import text

    db.execute(text("SELECT 1"))

    return {
        "status": "healthy",
        "database": "connected",
    }


# --------------------------------------------------
# PUBLIC CONTACT FORM
# --------------------------------------------------

# Maximum 5 messages per IP every 10 minutes.
CONTACT_RATE_LIMIT = 5
CONTACT_RATE_WINDOW_SECONDS = 10 * 60

_contact_attempts = defaultdict(deque)
_contact_attempts_lock = Lock()


def allow_contact_submission(client_ip: str) -> bool:
    now = time.monotonic()

    with _contact_attempts_lock:
        attempts = _contact_attempts[client_ip]

        # Remove expired attempts.
        while (
            attempts
            and now - attempts[0] >= CONTACT_RATE_WINDOW_SECONDS
        ):
            attempts.popleft()

        if len(attempts) >= CONTACT_RATE_LIMIT:
            return False

        attempts.append(now)
        return True


@app.post("/api/contact", status_code=200)
def submit_contact_message(
    payload: schemas.ContactRequest,
    request: Request,
):
    # Identify the visitor.
    client_ip = (
        request.client.host
        if request.client
        else "unknown"
    )

    # Rate-limit submissions.
    if not allow_contact_submission(client_ip):
        raise HTTPException(
            status_code=429,
            detail="Too many messages have been sent. Please try again later.",
            headers={
                "Retry-After": str(CONTACT_RATE_WINDOW_SECONDS)
            },
        )

    try:
        send_contact_email(
            name=payload.name,
            sender_email=payload.email,
            enquiry_type=payload.enquiry_type,
            visitor_message=payload.message,
        )

    except RuntimeError:
        raise HTTPException(
            status_code=503,
            detail="We couldn't send your message right now. Please try again later.",
        ) from None

    return {
        "message": "Your message has been sent to the Suveetu team."
    }

# --------------------------------------------------
# EXISTING REEL ENDPOINTS
# These are preserved from your original project.
# --------------------------------------------------

@app.get("/api/reels", response_model=list[schemas.ReelResponse])
def get_reels(
    category: str | None = None,
    search: str | None = None,
    limit: int = Query(default=50, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    db: Session = Depends(get_db),
):

    statement = select(models.Reel)

    if category and category.lower() != "all":
        statement = statement.where(
            models.Reel.category.ilike(category)
        )

    if search:
        statement = statement.where(
            models.Reel.title.ilike(f"%{search}%")
            | models.Reel.description.ilike(f"%{search}%")
            | models.Reel.creator.ilike(f"%{search}%")
        )

    statement = (
        statement
        .order_by(
            models.Reel.created_at.desc(),
            models.Reel.id.desc(),
        )
        .offset(offset)
        .limit(limit)
    )

    return db.scalars(statement).all()


@app.get(
    "/api/reels/{reel_id}",
    response_model=schemas.ReelResponse,
)
def get_reel(
    reel_id: int,
    db: Session = Depends(get_db),
):

    reel = db.get(models.Reel, reel_id)

    if reel is None:
        raise HTTPException(
            status_code=404,
            detail="Reel not found",
        )

    return reel


@app.post(
    "/api/reels",
    response_model=schemas.ReelResponse,
    status_code=201,
)
def create_reel(
    payload: schemas.ReelCreate,
    db: Session = Depends(get_db),
):

    reel = models.Reel(
        **payload.model_dump(mode="json")
    )

    db.add(reel)
    db.commit()
    db.refresh(reel)

    return reel


@app.delete(
    "/api/reels/{reel_id}",
    status_code=204,
)
def delete_reel(
    reel_id: int,
    db: Session = Depends(get_db),
):

    reel = db.get(models.Reel, reel_id)

    if reel is None:
        raise HTTPException(
            status_code=404,
            detail="Reel not found",
        )

    db.delete(reel)
    db.commit()


@app.post(
    "/api/reels/upload",
    response_model=schemas.ReelResponse,
    status_code=201,
)
async def upload_reel(
    request: Request,
    title: str = Form(...),
    creator: str = Form(...),
    category: str = Form(...),
    description: str = Form(...),
    image_file: UploadFile = File(...),
    video_file: UploadFile | None = File(default=None),
    instagram_url: str = Form(...),
    db: Session = Depends(get_db),
):

    try:
        image_path = await save_media(image_file, "image")

        image_url = (
            image_path
            if image_path.startswith("https://")
            else str(request.base_url).rstrip("/") + image_path
        )

        video_url = None

        if video_file and video_file.filename:
            video_path = await save_media(video_file, "video")

            video_url = (
                video_path
                if video_path.startswith("https://")
                else str(request.base_url).rstrip("/") + video_path
            )

        reel = models.Reel(
            title=title.strip(),
            creator=creator.strip(),
            category=category.strip(),
            description=description.strip(),
            image_url=image_url,
            video_url=video_url,
            instagram_url=instagram_url.strip(),
            views=0,
        )

        db.add(reel)
        db.commit()
        db.refresh(reel)

        return reel

    except Exception:
        db.rollback()
        raise

    finally:
        await image_file.close()

        if video_file is not None:
            await video_file.close()


# --------------------------------------------------
# YOUTUBE MANUAL SYNC ENDPOINT
# --------------------------------------------------

# --------------------------------------------------
# YOUTUBE SYNC ENDPOINT
# --------------------------------------------------

@app.post("/api/youtube/sync")
def sync_youtube_videos(
    db: Session = Depends(get_db),
    current_admin=Depends(get_current_admin),
    csrf_check=Depends(verify_csrf),
):
    return perform_youtube_sync(db)


# --------------------------------------------------
# YOUTUBE SYNC STATUS ENDPOINT
# --------------------------------------------------

@app.get("/api/youtube/sync/status")
def get_youtube_sync_status_api(
    db: Session = Depends(get_db),
    current_admin=Depends(get_current_admin),
):
    status = get_youtube_sync_status(db)

    return {
        "status": status.status,
        "last_sync_at": status.last_sync_at,
        "last_attempt_at": status.last_attempt_at,
        "total_fetched": status.total_fetched,
        "new_videos_added": status.new_videos_added,
        "existing_videos_updated": status.existing_videos_updated,
        "error_message": status.error_message,
    }

# --------------------------------------------------
# GET YOUTUBE VIDEOS FROM MYSQL
# --------------------------------------------------

@app.get("/api/youtube/videos")
def get_youtube_videos(
    db: Session = Depends(get_db),
):
    """
    Return every YouTube video currently stored in MySQL.
    No limit is applied, so the frontend receives the full collection.
    """

    statement = (
        select(models.YouTubeVideo)
        .order_by(models.YouTubeVideo.published_at.desc())
    )

    videos = db.scalars(statement).all()

    return [
        {
            "id": video.id,
            "youtube_video_id": video.youtube_video_id,
            "title": video.title,
            "description": video.description,
            "thumbnail_url": video.thumbnail_url,
            "video_url": video.video_url,
            "published_at": video.published_at,
        }
        for video in videos
    ]


# --------------------------------------------------
# DELETE A YOUTUBE VIDEO FROM MYSQL
# --------------------------------------------------

@app.delete("/api/youtube/videos/{video_id}")
def delete_youtube_video(
    video_id: int,
    db: Session = Depends(get_db),
    current_admin=Depends(get_current_admin),
    csrf_check=Depends(verify_csrf),
):
    video = db.get(models.YouTubeVideo, video_id)

    if video is None:
        raise HTTPException(
            status_code=404,
            detail="YouTube video not found.",
        )

    try:
        db.delete(video)
        db.commit()

        return {
            "message": "Video removed from the database successfully."
        }

    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Could not delete the video.",
        )


# --------------------------------------------------
# SUVEETU CAST API
# --------------------------------------------------

# GET ALL ACTIVE CAST MEMBERS
@app.get("/api/cast", response_model=list[schemas.CastResponse])
def get_cast_members(
    db: Session = Depends(get_db),
):
    statement = (
        select(models.CastMember)
        .where(models.CastMember.is_active.is_(True))
        .order_by(models.CastMember.display_order.asc())
    )

    return db.scalars(statement).all()

@app.get(
    "/api/cast/admin",
    response_model=list[schemas.CastResponse]
)
def get_admin_cast_members(
    db: Session = Depends(get_db),
    current_admin=Depends(get_current_admin),
):
    statement = (
        select(models.CastMember)
        .order_by(models.CastMember.display_order.asc())
    )

    return db.scalars(statement).all()


# ADD A NEW CAST MEMBER
@app.post(
    "/api/cast",
    response_model=schemas.CastResponse,
    status_code=201
)
def create_cast_member(
    name: str = Form(...),
    designation: str = Form(...),
    instagram_url: str = Form(...),
    portrait_url: str = Form(...),
    display_order: int = Form(default=0),
    db: Session = Depends(get_db),
    current_admin=Depends(get_current_admin),
    csrf_check=Depends(verify_csrf),
):
    name = name.strip()
    designation = designation.strip()
    instagram_url = instagram_url.strip()
    portrait_url = portrait_url.strip()

    if not name or not designation or not instagram_url:
        raise HTTPException(
            status_code=400,
            detail="Name, designation and Instagram URL are required."
        )

    # Only accept images from the approved frontend cast folder.
    if (
        not portrait_url.startswith("/assets/")
        or ".." in portrait_url
    ):
        raise HTTPException(
            status_code=400,
            detail="Invalid cast portrait path."
        )

    if display_order < 0:
        raise HTTPException(
            status_code=400,
            detail="Display order cannot be negative."
        )

    try:
        member = models.CastMember(
            name=name,
            designation=designation,
            instagram_url=instagram_url,
            portrait_url=portrait_url,
            display_order=display_order,
            is_active=True,
        )

        db.add(member)
        db.commit()
        db.refresh(member)

        return member

    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Could not create cast member."
        )



# UPDATE AN EXISTING CAST MEMBER
@app.put("/api/cast/{cast_id}", response_model=schemas.CastResponse)
async def update_cast_member(
    cast_id: int,
    request: Request,
    name: str | None = Form(default=None),
    designation: str | None = Form(default=None),
    instagram_url: str | None = Form(default=None),
    display_order: int | None = Form(default=None),
    is_active: bool | None = Form(default=None),
    portrait_url: str | None = Form(default=None),
    db: Session = Depends(get_db),
    current_admin=Depends(get_current_admin),
    csrf_check=Depends(verify_csrf),
):
    member = db.get(models.CastMember, cast_id)

    if member is None:
        raise HTTPException(
            status_code=404,
            detail="Cast member not found."
        )

    try:
        if name is not None:
            member.name = name.strip()

        if designation is not None:
            member.designation = designation.strip()

        if instagram_url is not None:
            member.instagram_url = instagram_url.strip()

        if display_order is not None:
            member.display_order = display_order

        if is_active is not None:
            member.is_active = is_active

        if portrait_file and portrait_file.filename:
            portrait_path = await save_media(portrait_file, "image")

            member.portrait_url = (
                portrait_path
                if portrait_path.startswith("https://")
                else str(request.base_url).rstrip("/") + portrait_path
            )

        db.commit()
        db.refresh(member)

        return member

    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Could not update cast member."
        )

    finally:
        if portrait_file is not None:
            await portrait_file.close()


# DELETE A CAST MEMBER
@app.delete("/api/cast/{cast_id}")
def delete_cast_member(
    cast_id: int,
    db: Session = Depends(get_db),
    current_admin=Depends(get_current_admin),
    csrf_check=Depends(verify_csrf),
):
    member = db.get(models.CastMember, cast_id)

    if member is None:
        raise HTTPException(
            status_code=404,
            detail="Cast member not found."
        )

    try:
        db.delete(member)
        db.commit()

        return {
            "message": "Cast member deleted successfully."
        }

    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Could not delete cast member."
        )
