from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from sqlalchemy import func, select
from sqlalchemy.orm import Session, joinedload

from app.core.config import settings
from app.core.deps import require_creator
from app.core.media import delete_media_file, save_audio_upload, save_cover_upload
from app.db.session import get_db
from app.models import Album, Artist, Favourite, Track, User
from app.schemas.track import CreatorStatsOut, CreatorTrackUpdate, TrackOut

router = APIRouter(prefix="/creator", tags=["creator"])


def _get_or_create_artist(db: Session, name: str) -> Artist:
    clean = name.strip()
    artist = db.scalar(select(Artist).where(func.lower(Artist.name) == clean.lower()))
    if artist is None:
        artist = Artist(name=clean)
        db.add(artist)
        db.flush()
    return artist


def _get_or_create_album(db: Session, artist: Artist, title: str | None) -> Album | None:
    if not title or not title.strip():
        return None
    clean = title.strip()
    album = db.scalar(
        select(Album).where(
            Album.artist_id == artist.id,
            func.lower(Album.title) == clean.lower(),
        )
    )
    if album is None:
        album = Album(title=clean, artist_id=artist.id)
        db.add(album)
        db.flush()
    return album


def _get_owned_track(db: Session, track_id: int, creator: User) -> Track:
    track = db.scalar(
        select(Track)
        .options(joinedload(Track.artist), joinedload(Track.album))
        .where(Track.id == track_id)
    )
    if track is None:
        raise HTTPException(status_code=404, detail="Track not found")
    if track.creator_id != creator.id:
        raise HTTPException(status_code=403, detail="You do not own this track")
    return track


@router.get("/stats", response_model=CreatorStatsOut)
def get_creator_stats(
    user: User = Depends(require_creator),
    db: Session = Depends(get_db),
):
    total_tracks = db.scalar(
        select(func.count()).select_from(Track).where(Track.creator_id == user.id)
    ) or 0
    published_tracks = db.scalar(
        select(func.count())
        .select_from(Track)
        .where(Track.creator_id == user.id, Track.is_published.is_(True))
    ) or 0
    total_plays = db.scalar(
        select(func.coalesce(func.sum(Track.play_count), 0)).where(Track.creator_id == user.id)
    ) or 0
    total_favourites = db.scalar(
        select(func.count())
        .select_from(Favourite)
        .join(Track, Favourite.track_id == Track.id)
        .where(Track.creator_id == user.id)
    ) or 0

    return CreatorStatsOut(
        total_tracks=total_tracks,
        published_tracks=published_tracks,
        total_plays=total_plays,
        total_favourites=total_favourites,
    )


@router.get("/tracks", response_model=list[TrackOut])
def list_my_tracks(
    user: User = Depends(require_creator),
    db: Session = Depends(get_db),
):
    return db.scalars(
        select(Track)
        .options(joinedload(Track.artist), joinedload(Track.album))
        .where(Track.creator_id == user.id)
        .order_by(Track.created_at.desc(), Track.id.desc())
    ).all()


@router.post("/tracks", response_model=TrackOut, status_code=201)
def upload_track(
    title: str = Form(..., min_length=1, max_length=200),
    artist_name: str = Form(..., min_length=1, max_length=200),
    album_name: str | None = Form(default=None, max_length=200),
    genre: str | None = Form(default=None, max_length=80),
    description: str | None = Form(default=None, max_length=2000),
    license: str | None = Form(default=None, max_length=200),
    source_url: str | None = Form(default=None, max_length=500),
    is_published: bool = Form(default=True),
    audio_file: UploadFile = File(...),
    cover_file: UploadFile | None = File(default=None),
    user: User = Depends(require_creator),
    db: Session = Depends(get_db),
):
    audio_filename, duration = save_audio_upload(audio_file)
    cover_filename: str | None = None
    try:
        if cover_file and cover_file.filename:
            cover_filename = save_cover_upload(cover_file)

        artist = _get_or_create_artist(db, artist_name)
        album = _get_or_create_album(db, artist, album_name)

        track = Track(
            title=title.strip(),
            artist_id=artist.id,
            album_id=album.id if album else None,
            creator_id=user.id,
            duration_seconds=duration,
            audio_path=audio_filename,
            cover_path=cover_filename,
            genre=genre.strip() if genre and genre.strip() else None,
            description=description.strip() if description and description.strip() else None,
            license=license.strip() if license and license.strip() else None,
            source_url=source_url.strip() if source_url and source_url.strip() else None,
            is_published=is_published,
        )
        db.add(track)
        db.commit()
    except Exception:
        db.rollback()
        delete_media_file(settings.audio_dir, audio_filename)
        delete_media_file(settings.covers_dir, cover_filename)
        raise

    return _get_owned_track(db, track.id, user)


@router.patch("/tracks/{track_id}", response_model=TrackOut)
def update_my_track(
    track_id: int,
    body: CreatorTrackUpdate,
    user: User = Depends(require_creator),
    db: Session = Depends(get_db),
):
    track = _get_owned_track(db, track_id, user)

    if body.title is not None:
        track.title = body.title.strip()
    if body.artist_name is not None:
        artist = _get_or_create_artist(db, body.artist_name)
        track.artist_id = artist.id
    if body.album_name is not None:
        album = _get_or_create_album(db, track.artist, body.album_name)
        track.album_id = album.id if album else None
    if body.genre is not None:
        track.genre = body.genre.strip() or None
    if body.description is not None:
        track.description = body.description.strip() or None
    if body.license is not None:
        track.license = body.license.strip() or None
    if body.source_url is not None:
        track.source_url = body.source_url.strip() or None
    if body.is_published is not None:
        track.is_published = body.is_published

    db.commit()
    return _get_owned_track(db, track.id, user)


@router.delete("/tracks/{track_id}", status_code=204)
def delete_my_track(
    track_id: int,
    user: User = Depends(require_creator),
    db: Session = Depends(get_db),
):
    track = _get_owned_track(db, track_id, user)
    audio_path = track.audio_path
    cover_path = track.cover_path

    db.delete(track)
    db.commit()

    delete_media_file(settings.audio_dir, audio_path)
    delete_media_file(settings.covers_dir, cover_path)