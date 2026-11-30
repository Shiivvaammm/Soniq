from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException, Request, Response
from fastapi.responses import JSONResponse
from sqlalchemy import delete, func, select, update
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.deps import get_current_user
from app.core.email import send_password_reset_email, send_verification_email
from app.core.security import (
    ACCESS_COOKIE,
    DUMMY_HASH,
    REFRESH_COOKIE,
    create_access_token,
    hash_password,
    hash_token,
    needs_rehash,
    new_refresh_token,
    verify_password,
)
from app.db.session import get_db
from app.models import EmailVerificationToken, PasswordResetToken, RefreshToken, User
from app.schemas.auth import (
    ForgotPasswordIn,
    LoginIn,
    RegisterIn,
    ResetPasswordIn,
    UserOut,
    VerifyEmailIn,
)

router = APIRouter(prefix="/auth", tags=["auth"])

# The refresh cookie is only ever sent to the auth endpoints.
REFRESH_PATH = "/api/auth"


# ---------- helpers ----------
def _now() -> datetime:
    return datetime.now(timezone.utc)


def _as_utc(dt: datetime) -> datetime:
    # SQLite hands datetimes back without a timezone; everything we store is UTC.
    return dt if dt.tzinfo else dt.replace(tzinfo=timezone.utc)


def _cookie_kwargs() -> dict:
    return {
        "httponly": True,
        "secure": settings.cookie_secure,
        "samesite": settings.cookie_samesite,
    }


def _set_session_cookies(response: Response, access: str, refresh: str) -> None:
    response.set_cookie(
        ACCESS_COOKIE, access,
        max_age=settings.access_token_minutes * 60, path="/", **_cookie_kwargs(),
    )
    response.set_cookie(
        REFRESH_COOKIE, refresh,
        max_age=settings.refresh_token_days * 86400, path=REFRESH_PATH, **_cookie_kwargs(),
    )


def _clear_session_cookies(response: Response) -> None:
    # Attributes must match the originals, or some browsers won't delete the cookie.
    response.delete_cookie(ACCESS_COOKIE, path="/", **_cookie_kwargs())
    response.delete_cookie(REFRESH_COOKIE, path=REFRESH_PATH, **_cookie_kwargs())


def _reject(detail: str = "Not authenticated") -> JSONResponse:
    """A 401 that also clears the cookies, so the browser stops retrying a dead session."""
    response = JSONResponse(status_code=401, content={"detail": detail})
    _clear_session_cookies(response)
    return response


def _issue_session(response: Response, db: Session, user: User) -> None:
    now = _now()

    # Housekeeping: drop this user's expired tokens.
    db.execute(
        delete(RefreshToken)
        .where(
            RefreshToken.user_id == user.id,
            RefreshToken.expires_at < now
        )
        .execution_options(synchronize_session=False)
    )

    raw, hashed = new_refresh_token()

    db.add(
        RefreshToken(
            user_id=user.id,
            token_hash=hashed,
            expires_at=now + timedelta(days=settings.refresh_token_days),
        )
    )

    db.commit()

    _set_session_cookies(response, create_access_token(user.id), raw)


def _invalid_credentials() -> HTTPException:
    # One message for every failure, so it never reveals which part was wrong.
    return HTTPException(status_code=401, detail="Invalid email or password")

def _send_user_verification(db: Session, user: User) -> None:
    now = _now()
    db.execute(
        update(EmailVerificationToken)
        .where(
            EmailVerificationToken.user_id == user.id,
            EmailVerificationToken.used.is_(False),
        )
        .values(used=True)
    )
    raw, hashed = new_refresh_token()
    db.add(
        EmailVerificationToken(
            user_id=user.id,
            token_hash=hashed,
            expires_at=now + timedelta(hours=24),
        )
    )
    db.commit()

    base = settings.frontend_url.rstrip("/")
    verify_url = f"{base}/verify-email?token={raw}"
    send_verification_email(user.email, verify_url)

def _register_user(body: RegisterIn, response: Response, db: Session, role: str) -> User:
    email = body.email.lower()

    if db.scalar(select(User.id).where(User.email == email)):
        raise HTTPException(status_code=409, detail="Email already registered")
    if db.scalar(select(User.id).where(func.lower(User.username) == body.username.lower())):
        raise HTTPException(status_code=409, detail="Username already taken")

    user = User(
        email=email,
        username=body.username,
        password_hash=hash_password(body.password),
        role=role,
    )
    db.add(user)
    try:
        db.commit()
    except IntegrityError:  # two people registering the same name at the same instant
        db.rollback()
        raise HTTPException(status_code=409, detail="Email or username already in use")

    _issue_session(response, db, user)  # registering also logs you in
    _send_user_verification(db, user)
    return user


def _authenticate_user(body: LoginIn, db: Session) -> User:
    user = db.scalar(select(User).where(User.email == body.email.lower()))

    if user is None:
        verify_password(DUMMY_HASH, body.password)  # equalise timing
        raise _invalid_credentials()
    if not verify_password(user.password_hash, body.password) or not user.is_active:
        raise _invalid_credentials()

    if needs_rehash(user.password_hash):  # upgrades old hashes if settings get stronger
        user.password_hash = hash_password(body.password)

    return user


# ---------- listener endpoints ----------
@router.post("/register", response_model=UserOut, status_code=201)
def register(body: RegisterIn, response: Response, db: Session = Depends(get_db)):
    return _register_user(body, response, db, role="listener")


@router.post("/login", response_model=UserOut)
def login(body: LoginIn, response: Response, db: Session = Depends(get_db)):
    user = _authenticate_user(body, db)
    _issue_session(response, db, user)
    return user


# ---------- creator endpoints ----------
@router.post("/creator/register", response_model=UserOut, status_code=201)
def creator_register(body: RegisterIn, response: Response, db: Session = Depends(get_db)):
    return _register_user(body, response, db, role="creator")


@router.post("/creator/login", response_model=UserOut)
def creator_login(body: LoginIn, response: Response, db: Session = Depends(get_db)):
    user = _authenticate_user(body, db)
    if user.role != "creator":
        raise HTTPException(
            status_code=403,
            detail="This account is registered as a listener, not a creator",
        )
    _issue_session(response, db, user)
    return user


# ---------- session endpoints ----------
@router.post("/refresh", response_model=UserOut)
def refresh(request: Request, response: Response, db: Session = Depends(get_db)):
    raw = request.cookies.get(REFRESH_COOKIE)
    if not raw:
        return _reject()

    record = db.scalar(select(RefreshToken).where(RefreshToken.token_hash == hash_token(raw)))
    if record is None:
        return _reject("Invalid session")

    if record.revoked:
        # A token that was already used or revoked is being presented again.
        # Someone may have copied it, so end every session for this user.
        db.execute(
            update(RefreshToken)
            .where(RefreshToken.user_id == record.user_id)
            .values(revoked=True)
        )
        db.commit()
        return _reject("Session expired, please log in again")

    if _as_utc(record.expires_at) <= _now():
        return _reject("Session expired, please log in again")

    user = db.get(User, record.user_id)
    if user is None or not user.is_active:
        return _reject()

    record.revoked = True  # rotation: this token can never be used again
    _issue_session(response, db, user)  # also commits the revocation
    return user


@router.post("/logout", status_code=204)
def logout(request: Request, response: Response, db: Session = Depends(get_db)):
    raw = request.cookies.get(REFRESH_COOKIE)
    if raw:
        db.execute(
            update(RefreshToken)
            .where(RefreshToken.token_hash == hash_token(raw))
            .values(revoked=True)
        )
        db.commit()
    _clear_session_cookies(response)


@router.get("/me", response_model=UserOut)
def me(user: User = Depends(get_current_user)):
    return user

@router.post("/forgot-password")
def forgot_password(body: ForgotPasswordIn, db: Session = Depends(get_db)):
    """Always returns 200 so attackers cannot enumerate registered emails."""
    user = db.scalar(select(User).where(User.email == body.email.lower()))
    if user and user.is_active:
        now = _now()
        # Invalidate any older unused reset tokens for this user
        db.execute(
            update(PasswordResetToken)
            .where(PasswordResetToken.user_id == user.id, PasswordResetToken.used.is_(False))
            .values(used=True)
        )
        raw, hashed = new_refresh_token()
        db.add(
            PasswordResetToken(
                user_id=user.id,
                token_hash=hashed,
                expires_at=now + timedelta(minutes=settings.reset_token_minutes),
            )
        )
        db.commit()

        base = settings.frontend_url.rstrip("/")
        reset_url = f"{base}/reset-password?token={raw}"
        send_password_reset_email(user.email, reset_url)

    return {"message": "If an account exists with that email, a password reset link has been sent."}


@router.post("/reset-password")
def reset_password(body: ResetPasswordIn, db: Session = Depends(get_db)):
    record = db.scalar(
        select(PasswordResetToken).where(PasswordResetToken.token_hash == hash_token(body.token))
    )
    if record is None or record.used or _as_utc(record.expires_at) <= _now():
        raise HTTPException(status_code=400, detail="Reset link is invalid or has expired")

    user = db.get(User, record.user_id)
    if user is None or not user.is_active:
        raise HTTPException(status_code=400, detail="Reset link is invalid or has expired")

    user.password_hash = hash_password(body.new_password)
    record.used = True

    # Revoke all active sessions so old tokens cannot be used after a password reset
    db.execute(
        update(RefreshToken)
        .where(RefreshToken.user_id == user.id)
        .values(revoked=True)
    )
    db.commit()
    return {"message": "Password updated. You can now log in."}

@router.post("/verify-email")
def verify_email(body: VerifyEmailIn, db: Session = Depends(get_db)):
    record = db.scalar(
        select(EmailVerificationToken).where(
            EmailVerificationToken.token_hash == hash_token(body.token)
        )
    )
    if record is None or record.used or _as_utc(record.expires_at) <= _now():
        raise HTTPException(status_code=400, detail="Verification link is invalid or has expired")

    user = db.get(User, record.user_id)
    if user is None or not user.is_active:
        raise HTTPException(status_code=400, detail="Verification link is invalid or has expired")

    user.is_verified = True
    record.used = True
    db.commit()
    return {"message": "Email verified successfully!"}


@router.post("/resend-verification")
def resend_verification(
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if user.is_verified:
        return {"message": "Your email is already verified."}
    _send_user_verification(db, user)
    return {"message": "Verification email sent. Please check your inbox."}