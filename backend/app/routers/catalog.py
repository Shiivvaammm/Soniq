from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import delete, func, select
from sqlalchemy.orm import Session, joinedload

from app.core.deps import get_current_user, get_optional_user
from app.db.session import get_db
from app.models import Album, Artist, ArtistFollow, Track, User
from app.schemas.track import AlbumDetailOut, ArtistDetailOut, TrackOut

router = APIRouter(tags=["catalog"])


def _follower_count(db: Session, artist_id: int) -> int:
    return (
        db.scalar(
            select(func.count())
            .select_from(ArtistFollow)
            .where(ArtistFollow.artist_id == artist_id)
        )
        or 0
    )


@router.get("/artists/{artist_id}", response_model=ArtistDetailOut)
def get_artist(
    artist_id: int,
    user: User | None = Depends(get_optional_user),
    db: Session = Depends(get_db),
):
    artist = db.get(Artist, artist_id)
    if artist is None:
        raise HTTPException(status_code=404, detail="Artist not found")

    tracks = db.scalars(
        select(Track)
        .options(joinedload(Track.artist), joinedload(Track.album))
        .where(Track.artist_id == artist_id, Track.is_published.is_(True))
        .order_by(Track.play_count.desc(), Track.title)
    ).all()

    albums = db.scalars(
        select(Album).where(Album.artist_id == artist_id).order_by(Album.title)
    ).all()

    is_following = False
    if user is not None:
        is_following = (
            db.get(ArtistFollow, (user.id, artist_id)) is not None
        )

    return {
        "id": artist.id,
        "name": artist.name,
        "bio": artist.bio,
        "total_plays": sum(t.play_count for t in tracks),
        "follower_count": _follower_count(db, artist_id),
        "is_following": is_following,
        "albums": albums,
        "tracks": tracks,
    }


@router.post("/artists/{artist_id}/follow")
def follow_artist(
    artist_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if db.get(Artist, artist_id) is None:
        raise HTTPException(status_code=404, detail="Artist not found")

    if db.get(ArtistFollow, (user.id, artist_id)) is None:
        db.add(ArtistFollow(user_id=user.id, artist_id=artist_id))
        db.commit()

    return {"following": True, "follower_count": _follower_count(db, artist_id)}


@router.delete("/artists/{artist_id}/follow")
def unfollow_artist(
    artist_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if db.get(Artist, artist_id) is None:
        raise HTTPException(status_code=404, detail="Artist not found")

    db.execute(
        delete(ArtistFollow).where(
            ArtistFollow.user_id == user.id,
            ArtistFollow.artist_id == artist_id,
        )
    )
    db.commit()
    return {"following": False, "follower_count": _follower_count(db, artist_id)}


@router.get("/feed", response_model=list[TrackOut])
def personalized_feed(
    limit: int = Query(15, ge=1, le=50),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Latest published tracks from artists the signed-in user follows."""
    return db.scalars(
        select(Track)
        .join(ArtistFollow, Track.artist_id == ArtistFollow.artist_id)
        .options(joinedload(Track.artist), joinedload(Track.album))
        .where(ArtistFollow.user_id == user.id, Track.is_published.is_(True))
        .order_by(Track.created_at.desc(), Track.id.desc())
        .limit(limit)
    ).all()


@router.get("/albums/{album_id}", response_model=AlbumDetailOut)
def get_album(album_id: int, db: Session = Depends(get_db)):
    album = db.scalar(
        select(Album).options(joinedload(Album.artist)).where(Album.id == album_id)
    )
    if album is None:
        raise HTTPException(status_code=404, detail="Album not found")

    tracks = db.scalars(
        select(Track)
        .options(joinedload(Track.artist), joinedload(Track.album))
        .where(Track.album_id == album_id, Track.is_published.is_(True))
        .order_by(Track.title, Track.id)
    ).all()

    return {
        "id": album.id,
        "title": album.title,
        "release_year": album.release_year,
        "artist": album.artist,
        "tracks": tracks,
    }