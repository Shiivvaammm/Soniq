from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.db.session import get_db
from app.models import Album, Artist, Track
from app.schemas.track import AlbumDetailOut, ArtistDetailOut

router = APIRouter(tags=["catalog"])


@router.get("/artists/{artist_id}", response_model=ArtistDetailOut)
def get_artist(artist_id: int, db: Session = Depends(get_db)):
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

    return {
        "id": artist.id,
        "name": artist.name,
        "bio": artist.bio,
        "total_plays": sum(t.play_count for t in tracks),
        "albums": albums,
        "tracks": tracks,
    }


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