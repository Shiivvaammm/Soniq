from fastapi import Depends, HTTPException, Request
from sqlalchemy.orm import Session

from app.core.security import ACCESS_COOKIE, decode_access_token
from app.db.session import get_db
from app.models import User


def get_current_user(request: Request, db: Session = Depends(get_db)) -> User:
    """The single gatekeeper. Any route that needs a logged-in user depends on this."""
    token = request.cookies.get(ACCESS_COOKIE)
    user_id = decode_access_token(token) if token else None
    if user_id is None:
        raise HTTPException(status_code=401, detail="Not authenticated")

    user = db.get(User, user_id)
    # Re-checked on every request, so deactivating an account takes effect
    # immediately, not when the token expires.
    if user is None or not user.is_active:
        raise HTTPException(status_code=401, detail="Not authenticated")
    return user


def require_creator(user: User = Depends(get_current_user)) -> User:
    """Gatekeeper for creator-only routes. Enforces role on the backend."""
    if user.role != "creator":
        raise HTTPException(status_code=403, detail="Creator account required")
    return user

def get_optional_user(request: Request, db: Session = Depends(get_db)) -> User | None:
    """Returns the signed-in user if authenticated, otherwise None."""
    token = request.cookies.get(ACCESS_COOKIE)
    user_id = decode_access_token(token) if token else None
    if user_id is None:
        return None
    user = db.get(User, user_id)
    if user is None or not user.is_active:
        return None
    return user