from fastapi import APIRouter, Depends
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.deps import get_current_user
from app.db.session import get_db
from app.models import User, UserProfile
from app.schemas.profile import ProfileIn, ProfileOut

router = APIRouter(prefix="/profile", tags=["profile"])

FIELDS = ("full_name", "phone", "country", "city", "bio")


def _out(user: User, profile: UserProfile | None) -> ProfileOut:
    return ProfileOut(
        id=user.id,
        username=user.username,
        email=user.email,
        role=user.role,
        updated_at=profile.updated_at if profile else None,
        **{f: getattr(profile, f) if profile else None for f in FIELDS},
    )


@router.get("", response_model=ProfileOut)
def get_profile(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    # The user comes from the session cookie, never from the URL or body, so
    # there is no way to ask for somebody else's profile.
    return _out(user, db.get(UserProfile, user.id))


@router.put("", response_model=ProfileOut)
def update_profile(
    body: ProfileIn, user: User = Depends(get_current_user), db: Session = Depends(get_db)
):
    """Replaces all editable details. Fields left out, or sent blank, are cleared."""
    values = body.model_dump()

    profile = db.get(UserProfile, user.id)
    if profile is None:
        profile = UserProfile(user_id=user.id)
        db.add(profile)
    for field, value in values.items():
        setattr(profile, field, value)

    try:
        db.commit()
    except IntegrityError:
        # Two first-time saves arrived together; the other one created the row.
        db.rollback()
        profile = db.get(UserProfile, user.id)
        if profile is None:
            raise
        for field, value in values.items():
            setattr(profile, field, value)
        db.commit()

    db.refresh(profile)
    return _out(user, profile)