import mimetypes

from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import FileResponse
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session, contains_eager, joinedload

from app.core.config import settings
from app.core.deps import get_current_user
from app.core.media import safe_media_path
from app.db.session import get_db
from app.models import Album, Artist, Track, User
from app.schemas.track import TrackOut, TrackPage

router = APIRouter(prefix="/tracks", tags=["tracks"])


def like_pattern(q: str) -> str:
    """Escape LIKE wildcards so a search for '%' or '_' is treated literally."""
    escaped = q.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")
    return f"%{escaped}%"


@router.get("", response_model=TrackPage)
def list_tracks(
    q: str | None = Query(None, max_length=100),
    genre: str | None = Query(None, max_length=80),
    limit: int = Query(20, ge=1, le=100),
    offset: int = Query(0, ge=0),
    db: Session = Depends(get_db),
):
    stmt = (
        select(Track)
        .join(Track.artist)
        .outerjoin(Track.album)
        .where(Track.is_published.is_(True))
    )

    if q and q.strip():
        p = like_pattern(q.strip())
        stmt = stmt.where(
            or_(
                Track.title.ilike(p, escape="\\"),
                Artist.name.ilike(p, escape="\\"),
                Album.title.ilike(p, escape="\\"),
                Track.genre.ilike(p, escape="\\"),
            )
        )
    if genre:
        stmt = stmt.where(Track.genre == genre)

    total = db.scalar(select(func.count()).select_from(stmt.order_by(None).subquery()))
    rows = db.scalars(
        stmt.options(contains_eager(Track.artist), contains_eager(Track.album))
        .order_by(Track.title, Track.id)
        .limit(limit)
        .offset(offset)
    ).all()

    # FastAPI converts these ORM rows into TrackPage using the response_model.
    return {"items": rows, "total": total, "limit": limit, "offset": offset}


# Declared BEFORE /{track_id}, so "genres" isn't mistaken for an id.
@router.get("/genres", response_model=list[str])
def list_genres(db: Session = Depends(get_db)):
    return db.scalars(
        select(Track.genre)
        .where(Track.is_published.is_(True), Track.genre.is_not(None))
        .distinct()
        .order_by(Track.genre)
    ).all()


def _get_track_or_404(db: Session, track_id: int) -> Track:
    track = db.scalar(
        select(Track)
        .options(joinedload(Track.artist), joinedload(Track.album))
        .where(Track.id == track_id)
    )
    if track is None:
        raise HTTPException(status_code=404, detail="Track not found")
    return track


@router.get("/{track_id}", response_model=TrackOut)
def get_track(track_id: int, db: Session = Depends(get_db)):
    return _get_track_or_404(db, track_id)


@router.get("/{track_id}/stream")
def stream_track(
    track_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    track = _get_track_or_404(db, track_id)
    if not track.is_published and track.creator_id != user.id:
        raise HTTPException(status_code=404, detail="Track not found")

    path = safe_media_path(settings.audio_dir, track.audio_path)
    if path is None or not path.is_file():
        raise HTTPException(status_code=404, detail="Audio file not found")

    media_type = mimetypes.guess_type(path.name)[0] or "application/octet-stream"
    # Starlette's FileResponse understands Range requests, which is what lets
    # the <audio> element seek without downloading the whole file first.
    return FileResponse(path, media_type=media_type)