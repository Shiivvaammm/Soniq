import hashlib
import re
import time
import uuid
from pathlib import Path

import httpx
from fastapi import HTTPException, UploadFile
from mutagen import File as MutagenFile

from app.core.config import settings

MAX_AUDIO_BYTES = 25 * 1024 * 1024  # 25 MB
MAX_COVER_BYTES = 5 * 1024 * 1024   # 5 MB

ALLOWED_AUDIO_EXTS = {".mp3", ".wav", ".ogg", ".flac", ".m4a", ".aac"}
ALLOWED_COVER_EXTS = {".jpg", ".jpeg", ".png", ".webp"}


def _cloudinary_enabled() -> bool:
    return bool(
        settings.cloudinary_cloud_name
        and settings.cloudinary_api_key
        and settings.cloudinary_api_secret
    )


def _cloudinary_signature(params: dict[str, str | int]) -> str:
    joined = "&".join(f"{k}={params[k]}" for k in sorted(params))
    return hashlib.sha1(f"{joined}{settings.cloudinary_api_secret}".encode()).hexdigest()


def _upload_to_cloudinary(
    data: bytes,
    filename: str,
    folder: str,
    resource_type: str,
) -> str:
    timestamp = int(time.time())
    public_id = Path(filename).stem
    params = {"folder": folder, "public_id": public_id, "timestamp": timestamp}
    signature = _cloudinary_signature(params)

    url = f"https://api.cloudinary.com/v1_1/{settings.cloudinary_cloud_name}/{resource_type}/upload"
    res = httpx.post(
        url,
        data={
            "api_key": settings.cloudinary_api_key,
            "timestamp": str(timestamp),
            "folder": folder,
            "public_id": public_id,
            "signature": signature,
        },
        files={"file": (filename, data)},
        timeout=120.0,
    )
    if res.status_code >= 400:
        raise HTTPException(status_code=502, detail="Cloud media upload failed")
    return res.json()["secure_url"]


def _delete_from_cloudinary(secure_url: str, resource_type: str) -> None:
    match = re.search(r"/upload/(?:v\d+/)?(.+)\.[^./]+$", secure_url)
    if not match:
        return
    public_id = match.group(1)
    timestamp = int(time.time())
    signature = _cloudinary_signature({"public_id": public_id, "timestamp": timestamp})
    url = f"https://api.cloudinary.com/v1_1/{settings.cloudinary_cloud_name}/{resource_type}/destroy"
    try:
        httpx.post(
            url,
            data={
                "api_key": settings.cloudinary_api_key,
                "timestamp": str(timestamp),
                "public_id": public_id,
                "signature": signature,
            },
            timeout=15.0,
        )
    except Exception:
        pass


def safe_media_path(base: Path, relative: str) -> Path | None:
    """Resolve `relative` inside `base`. Returns None if it would escape `base`
    (e.g. '../../etc/passwd' or an absolute path)."""
    try:
        base = base.resolve()
        candidate = (base / relative).resolve()
        candidate.relative_to(base)
    except (ValueError, OSError):
        return None
    return candidate


def _read_limited(upload: UploadFile, max_bytes: int, label: str) -> bytes:
    data = upload.file.read(max_bytes + 1)
    if len(data) > max_bytes:
        mb = max_bytes // (1024 * 1024)
        raise HTTPException(status_code=413, detail=f"{label} exceeds {mb} MB limit")
    if not data:
        raise HTTPException(status_code=400, detail=f"{label} is empty")
    return data


def _is_valid_image_bytes(data: bytes, ext: str) -> bool:
    if ext in {".jpg", ".jpeg"}:
        return data.startswith(b"\xff\xd8\xff")
    if ext == ".png":
        return data.startswith(b"\x89PNG\r\n\x1a\n")
    if ext == ".webp":
        return len(data) >= 12 and data[:4] == b"RIFF" and data[8:12] == b"WEBP"
    return False


def save_audio_upload(upload: UploadFile) -> tuple[str, int | None]:
    """Validate and store an audio upload. Returns (filename_or_url, duration_seconds)."""
    ext = Path(upload.filename or "").suffix.lower()
    if ext not in ALLOWED_AUDIO_EXTS:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported audio format. Allowed: {', '.join(sorted(ALLOWED_AUDIO_EXTS))}",
        )

    data = _read_limited(upload, MAX_AUDIO_BYTES, "Audio file")
    settings.audio_dir.mkdir(parents=True, exist_ok=True)
    filename = f"{uuid.uuid4().hex}{ext}"
    dest = settings.audio_dir / filename
    dest.write_bytes(data)

    try:
        parsed = MutagenFile(dest)
        if parsed is None or parsed.info is None:
            raise ValueError("Unrecognized audio stream")
        duration = int(round(parsed.info.length)) if getattr(parsed.info, "length", None) else None
    except Exception:
        dest.unlink(missing_ok=True)
        raise HTTPException(status_code=400, detail="Invalid or corrupted audio file")

    if _cloudinary_enabled():
        try:
            url = _upload_to_cloudinary(data, filename, "soniq/audio", "video")
        finally:
            dest.unlink(missing_ok=True)
        return url, duration

    return filename, duration


def save_cover_upload(upload: UploadFile) -> str:
    """Validate and store a cover image upload. Returns filename or Cloudinary URL."""
    ext = Path(upload.filename or "").suffix.lower()
    if ext not in ALLOWED_COVER_EXTS:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported image format. Allowed: {', '.join(sorted(ALLOWED_COVER_EXTS))}",
        )

    data = _read_limited(upload, MAX_COVER_BYTES, "Cover image")
    if not _is_valid_image_bytes(data, ext):
        raise HTTPException(status_code=400, detail="Invalid or corrupted image file")

    filename = f"{uuid.uuid4().hex}{ext}"
    if _cloudinary_enabled():
        return _upload_to_cloudinary(data, filename, "soniq/covers", "image")

    settings.covers_dir.mkdir(parents=True, exist_ok=True)
    (settings.covers_dir / filename).write_bytes(data)
    return filename


def delete_media_file(base: Path, relative: str | None) -> None:
    if not relative:
        return
    if relative.startswith(("http://", "https://")):
        if _cloudinary_enabled():
            resource_type = "video" if base == settings.audio_dir else "image"
            _delete_from_cloudinary(relative, resource_type)
        return
    path = safe_media_path(base, relative)
    if path is not None:
        path.unlink(missing_ok=True)