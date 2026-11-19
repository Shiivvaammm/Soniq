from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import delete, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, joinedload

from app.core.deps import get_current_user
from app.db.session import get_db
from app.models import Favourite, Track, User
from app.schemas.track import TrackOut

router = APIRouter(prefix="/favourites", tags=["favourites"])


@router.get("", response_model=list[TrackOut])
def list_favourites(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    """The current user's favourites, most recently added first."""
    return db.scalars(
        select(Track)
        .join(Favourite, Favourite.track_id == Track.id)
        .where(Favourite.user_id == user.id)
        .options(joinedload(Track.artist), joinedload(Track.album))
        .order_by(Favourite.created_at.desc(), Track.id.desc())
    ).all()


@router.put("/{track_id}", status_code=204)
def add_favourite(
    track_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)
):
    # PUT is idempotent: favouriting something already favourited is a success.
    if db.get(Track, track_id) is None:
        raise HTTPException(status_code=404, detail="Track not found")
    if db.get(Favourite, (user.id, track_id)) is None:
        db.add(Favourite(user_id=user.id, track_id=track_id))
        try:
            db.commit()
        except IntegrityError:  # an identical request won a race with this one
            db.rollback()


@router.delete("/{track_id}", status_code=204)
def remove_favourite(
    track_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)
):
    # Also idempotent: removing something that isn't there is fine.
    db.execute(
        delete(Favourite).where(Favourite.user_id == user.id, Favourite.track_id == track_id)
    )
    db.commit()