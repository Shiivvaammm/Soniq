from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import func, select, update
from sqlalchemy.orm import Session, joinedload

from app.core.deps import get_current_user
from app.db.session import get_db
from app.models import ListeningHistory, Track, User
from app.schemas.library import PlayIn
from app.schemas.track import TrackOut

# The same user replaying the same track within this window counts once.
PLAY_COOLDOWN = timedelta(seconds=30)

router = APIRouter(tags=["listening"])


@router.post("/plays", status_code=204)
def record_play(
    body: PlayIn, user: User = Depends(get_current_user), db: Session = Depends(get_db)
):
    """The client calls this after genuine listening, not on every seek or Range request."""
    if db.get(Track, body.track_id) is None:
        raise HTTPException(status_code=404, detail="Track not found")

    now = datetime.now(timezone.utc)
    recent = db.scalar(
        select(ListeningHistory.id)
        .where(
            ListeningHistory.user_id == user.id,
            ListeningHistory.track_id == body.track_id,
            ListeningHistory.played_at > now - PLAY_COOLDOWN,
        )
        .limit(1)
    )
    if recent is not None:
        return  # a repeat inside the cooldown: accepted, but not counted

    db.add(ListeningHistory(user_id=user.id, track_id=body.track_id, played_at=now))
    # Incremented inside the database, so two simultaneous plays can't overwrite each other.
    db.execute(
        update(Track).where(Track.id == body.track_id).values(play_count=Track.play_count + 1)
    )
    db.commit()


@router.get("/history", response_model=list[TrackOut])
def listening_history(
    limit: int = Query(20, ge=1, le=100),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Recently played tracks: each track once, most recently played first."""
    last_played = func.max(ListeningHistory.played_at)
    rows = db.execute(
        select(ListeningHistory.track_id)
        .where(ListeningHistory.user_id == user.id)
        .group_by(ListeningHistory.track_id)
        .order_by(last_played.desc())
        .limit(limit)
    ).all()
    ids = [row.track_id for row in rows]
    if not ids:
        return []

    tracks = {
        t.id: t
        for t in db.scalars(
            select(Track)
            .where(Track.id.in_(ids))
            .options(joinedload(Track.artist), joinedload(Track.album))
        ).all()
    }
    return [tracks[i] for i in ids if i in tracks]  # keep the "most recent first" order