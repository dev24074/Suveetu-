
import os
import uuid
import mimetypes
from pathlib import Path

import cloudinary
import cloudinary.uploader
from dotenv import load_dotenv
from fastapi import HTTPException, UploadFile

load_dotenv()

BACKEND_DIR = Path(__file__).resolve().parent
UPLOAD_DIR = Path(os.getenv("UPLOAD_DIR", "uploads"))
if not UPLOAD_DIR.is_absolute():
    UPLOAD_DIR = BACKEND_DIR / UPLOAD_DIR

UPLOAD_DIR.mkdir(parents=True, exist_ok=True)

MAX_FILE_SIZE = 100 * 1024 * 1024

ALLOWED_TYPES = {
    "image": {
        ".jpg": "image/jpeg",
        ".jpeg": "image/jpeg",
        ".png": "image/png",
        ".webp": "image/webp",
    },
    "video": {
        ".mp4": "video/mp4",
        ".webm": "video/webm",
        ".mov": "video/quicktime",
    },
}




async def save_media(file: UploadFile, kind: str) -> str:
    if kind not in ALLOWED_TYPES:
        raise HTTPException(status_code=400, detail="Invalid media type.")

    suffix = Path(file.filename or "").suffix.lower()
    expected_type = ALLOWED_TYPES[kind].get(suffix)

    if not expected_type or file.content_type != expected_type:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported {kind} format.",
        )

    filename = f"{uuid.uuid4().hex}{suffix}"
    temp_path = UPLOAD_DIR / f".{filename}.tmp"
    final_path = UPLOAD_DIR / filename
    size = 0

    try:
        with temp_path.open("wb") as output:
            while True:
                chunk = await file.read(1024 * 1024)
                if not chunk:
                    break

                size += len(chunk)
                if size > MAX_FILE_SIZE:
                    raise HTTPException(
                        status_code=413,
                        detail="Each file must be 100 MB or smaller.",
                    )

                output.write(chunk)

        if size == 0:
            raise HTTPException(status_code=400, detail="Empty file.")

        storage = os.getenv("MEDIA_STORAGE", "local").strip().lower()

        if storage == "local":
            temp_path.replace(final_path)
            return f"/uploads/{filename}"

        elif storage == "cloud":
            cloud_name = os.getenv("CLOUDINARY_CLOUD_NAME", "").strip()
            api_key = os.getenv("CLOUDINARY_API_KEY", "").strip()
            api_secret = os.getenv("CLOUDINARY_API_SECRET", "").strip()

            if not all([cloud_name, api_key, api_secret]):
                raise HTTPException(
                    status_code=500,
                    detail="Cloudinary credentials are missing from backend .env.",
                )

            cloudinary.config(
                cloud_name=cloud_name,
                api_key=api_key,
                api_secret=api_secret,
                secure=True,
            )

            result = cloudinary.uploader.upload(
                str(temp_path),
                resource_type=kind,
                folder="suveetu",
                use_filename=False,
                unique_filename=True,
            )

            return result["secure_url"]

        else:
            raise HTTPException(
                status_code=500,
                detail="Invalid MEDIA_STORAGE setting.",
            )

    except HTTPException:
        raise

    except Exception as exc:
        print(f"Media upload failed: {type(exc).__name__}: {exc}")
        raise HTTPException(
            status_code=502,
            detail="Media upload failed. Check Cloudinary configuration.",
        ) from exc

    finally:
        temp_path.unlink(missing_ok=True)
        await file.close()
