from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import delete, func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, joinedload

from app.core.deps import get_current_user
from app.db.session import get_db
from app.models import Playlist, PlaylistTrack, Track, User
from app.schemas.library import (
    AddTrackIn,
    PlaylistCreate,
    PlaylistDetail,
    PlaylistOut,
    PlaylistUpdate,
    ReorderIn,
)

# Keeps a free-tier database from being filled by accident.
MAX_PLAYLISTS_PER_USER = 50
MAX_TRACKS_PER_PLAYLIST = 500

router = APIRouter(prefix="/playlists", tags=["playlists"])


# ---------- helpers ----------
def _out(p: Playlist, track_count: int) -> PlaylistOut:
    return PlaylistOut(
        id=p.id,
        name=p.name,
        description=p.description,
        is_public=p.is_public,
        track_count=track_count,
        created_at=p.created_at,
    )


def _count(db: Session, playlist_id: int) -> int:
    return db.scalar(
        select(func.count()).select_from(PlaylistTrack).where(PlaylistTrack.playlist_id == playlist_id)
    )


def _not_found() -> HTTPException:
    return HTTPException(status_code=404, detail="Playlist not found")


def _get_owned(db: Session, playlist_id: int, user: User) -> Playlist:
    """For anything that changes a playlist. Non-owners get 404, so existence isn't leaked."""
    p = db.get(Playlist, playlist_id)
    if p is None or p.user_id != user.id:
        raise _not_found()
    return p


def _get_readable(db: Session, playlist_id: int, user: User) -> Playlist:
    p = db.get(Playlist, playlist_id)
    if p is None or (p.user_id != user.id and not p.is_public):
        raise _not_found()
    return p


def _tracks(db: Session, playlist_id: int) -> list[Track]:
    return db.scalars(
        select(Track)
        .join(PlaylistTrack, PlaylistTrack.track_id == Track.id)
        .where(PlaylistTrack.playlist_id == playlist_id)
        .options(joinedload(Track.artist), joinedload(Track.album))
        .order_by(PlaylistTrack.position)
    ).all()


def _renumber(db: Session, playlist_id: int) -> None:
    """Keep positions contiguous (0..n-1) after a removal."""
    items = db.scalars(
        select(PlaylistTrack)
        .where(PlaylistTrack.playlist_id == playlist_id)
        .order_by(PlaylistTrack.position)
    ).all()
    for index, item in enumerate(items):
        if item.position != index:
            item.position = index


# ---------- endpoints ----------
@router.get("", response_model=list[PlaylistOut])
def list_playlists(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    rows = db.execute(
        select(Playlist, func.count(PlaylistTrack.track_id))
        .outerjoin(PlaylistTrack, PlaylistTrack.playlist_id == Playlist.id)
        .where(Playlist.user_id == user.id)
        .group_by(Playlist.id)
        .order_by(Playlist.created_at.desc(), Playlist.id.desc())
    ).all()
    return [_out(p, n) for p, n in rows]


@router.post("", response_model=PlaylistOut, status_code=201)
def create_playlist(
    body: PlaylistCreate, user: User = Depends(get_current_user), db: Session = Depends(get_db)
):
    owned = db.scalar(select(func.count()).select_from(Playlist).where(Playlist.user_id == user.id))
    if owned >= MAX_PLAYLISTS_PER_USER:
        raise HTTPException(status_code=409, detail="Playlist limit reached")

    p = Playlist(
        user_id=user.id,
        name=body.name,
        description=body.description or None,
        is_public=body.is_public,
    )
    db.add(p)
    db.commit()
    db.refresh(p)
    return _out(p, 0)


@router.get("/{playlist_id}", response_model=PlaylistDetail)
def get_playlist(
    playlist_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)
):
    p = _get_readable(db, playlist_id, user)
    tracks = _tracks(db, p.id)
    owner = db.scalar(select(User.username).where(User.id == p.user_id))
    return {
        **_out(p, len(tracks)).model_dump(),
        "is_owner": p.user_id == user.id,
        "owner": owner,
        "tracks": tracks,
    }


@router.patch("/{playlist_id}", response_model=PlaylistOut)
def update_playlist(
    playlist_id: int,
    body: PlaylistUpdate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    p = _get_owned(db, playlist_id, user)
    sent = body.model_fields_set  # only the fields the client actually included

    if "name" in sent:
        if body.name is None:
            raise HTTPException(status_code=422, detail="name cannot be null")
        p.name = body.name
    if "description" in sent:
        p.description = body.description or None
    if "is_public" in sent:
        if body.is_public is None:
            raise HTTPException(status_code=422, detail="is_public cannot be null")
        p.is_public = body.is_public

    db.commit()
    return _out(p, _count(db, p.id))


@router.delete("/{playlist_id}", status_code=204)
def delete_playlist(
    playlist_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)
):
    p = _get_owned(db, playlist_id, user)
    db.delete(p)  # its playlist_tracks rows go with it; the tracks themselves stay in the catalogue
    db.commit()


@router.post("/{playlist_id}/tracks", response_model=PlaylistOut, status_code=201)
def add_track(
    playlist_id: int,
    body: AddTrackIn,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    p = _get_owned(db, playlist_id, user)
    if db.get(Track, body.track_id) is None:
        raise HTTPException(status_code=404, detail="Track not found")

    count, last_position = db.execute(
        select(func.count(), func.coalesce(func.max(PlaylistTrack.position), -1))
        .select_from(PlaylistTrack)
        .where(PlaylistTrack.playlist_id == p.id)
    ).one()

    if count >= MAX_TRACKS_PER_PLAYLIST:
        raise HTTPException(status_code=409, detail="Playlist is full")
    if db.get(PlaylistTrack, (p.id, body.track_id)) is not None:
        raise HTTPException(status_code=409, detail="Track already in playlist")

    db.add(PlaylistTrack(playlist_id=p.id, track_id=body.track_id, position=last_position + 1))
    try:
        db.commit()
    except IntegrityError:  # the same track was added by a simultaneous request
        db.rollback()
        raise HTTPException(status_code=409, detail="Track already in playlist")
    return _out(p, count + 1)


@router.delete("/{playlist_id}/tracks/{track_id}", status_code=204)
def remove_track(
    playlist_id: int,
    track_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    p = _get_owned(db, playlist_id, user)
    result = db.execute(
        delete(PlaylistTrack).where(
            PlaylistTrack.playlist_id == p.id, PlaylistTrack.track_id == track_id
        )
    )
    if result.rowcount == 0:
        db.rollback()
        raise HTTPException(status_code=404, detail="Track not in playlist")
    _renumber(db, p.id)
    db.commit()


@router.put("/{playlist_id}/order", status_code=204)
def reorder_tracks(
    playlist_id: int,
    body: ReorderIn,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    p = _get_owned(db, playlist_id, user)
    items = db.scalars(select(PlaylistTrack).where(PlaylistTrack.playlist_id == p.id)).all()
    by_track = {item.track_id: item for item in items}

    # Must be every current track, exactly once. That rules out duplicates,
    # strangers and omissions, so positions always end up as 0..n-1.
    if len(body.track_ids) != len(items) or set(body.track_ids) != set(by_track):
        raise HTTPException(
            status_code=422,
            detail="track_ids must list every track in the playlist exactly once",
        )

    for position, track_id in enumerate(body.track_ids):
        by_track[track_id].position = position
    db.commit()