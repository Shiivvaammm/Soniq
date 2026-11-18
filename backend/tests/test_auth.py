from datetime import datetime, timedelta, timezone

import pytest
from sqlalchemy import select, update

from app.core.security import create_access_token, hash_token
from app.models import RefreshToken, User

REGISTER = "/api/auth/register"
LOGIN = "/api/auth/login"
LOGOUT = "/api/auth/logout"
REFRESH = "/api/auth/refresh"
ME = "/api/auth/me"


@pytest.fixture()
def registered(client, creds):
    """A registered user, with the browser logged OUT again (for login tests)."""
    assert client.post(REGISTER, json=creds).status_code == 201
    client.cookies.clear()
    return creds


# ---------- register ----------
def test_register_creates_user_and_logs_in(client, creds, db_session):
    r = client.post(REGISTER, json=creds)
    assert r.status_code == 201
    body = r.json()
    assert body["email"] == creds["email"]
    assert body["username"] == "listener"
    assert body["role"] == "listener"
    assert "password" not in body and "password_hash" not in body

    me = client.get(ME)
    assert me.status_code == 200 and me.json()["id"] == body["id"]

    stored = db_session.scalar(select(User))
    assert stored.password_hash.startswith("$argon2")
    assert creds["password"] not in stored.password_hash


def test_register_sets_httponly_cookies_with_scoped_paths(client, creds):
    r = client.post(REGISTER, json=creds)
    cookies = {c.split("=", 1)[0]: c.lower() for c in r.headers.get_list("set-cookie")}
    access, refresh = cookies["soniq_access"], cookies["soniq_refresh"]

    assert "httponly" in access and "httponly" in refresh
    assert "samesite=lax" in access and "samesite=lax" in refresh
    assert "path=/api/auth" in refresh      # refresh cookie only goes to the auth routes
    assert "path=/api" not in access        # access cookie is sent everywhere


def test_register_duplicate_email_is_rejected_case_insensitively(client, creds):
    assert client.post(REGISTER, json=creds).status_code == 201
    r = client.post(REGISTER, json={**creds, "email": "LISTENER@Example.com", "username": "other"})
    assert r.status_code == 409


def test_register_duplicate_username_is_rejected_case_insensitively(client, creds):
    assert client.post(REGISTER, json=creds).status_code == 201
    r = client.post(REGISTER, json={**creds, "email": "other@example.com", "username": "LISTENER"})
    assert r.status_code == 409


@pytest.mark.parametrize(
    "change",
    [
        {"password": "short"},
        {"username": "a b"},
        {"username": "ab"},
        {"email": "not-an-email"},
    ],
)
def test_register_rejects_invalid_input(client, creds, change):
    assert client.post(REGISTER, json={**creds, **change}).status_code == 422


# ---------- login ----------
def test_login_success(client, registered):
    r = client.post(LOGIN, json={"email": registered["email"], "password": registered["password"]})
    assert r.status_code == 200
    assert client.get(ME).status_code == 200


def test_login_email_is_case_insensitive(client, registered):
    r = client.post(LOGIN, json={"email": "LISTENER@EXAMPLE.COM", "password": registered["password"]})
    assert r.status_code == 200


def test_login_wrong_password(client, registered):
    r = client.post(LOGIN, json={"email": registered["email"], "password": "wrong-password"})
    assert r.status_code == 401
    assert r.json()["detail"] == "Invalid email or password"
    assert client.get(ME).status_code == 401  # no session was created


def test_login_unknown_email_gives_the_same_error(client, registered):
    wrong_pw = client.post(LOGIN, json={"email": registered["email"], "password": "nope-nope"})
    no_user = client.post(LOGIN, json={"email": "ghost@example.com", "password": "nope-nope"})
    assert no_user.status_code == 401
    assert no_user.json() == wrong_pw.json()


def test_login_inactive_user_is_rejected(client, registered, db_session):
    db_session.execute(update(User).values(is_active=False))
    db_session.commit()
    r = client.post(LOGIN, json={"email": registered["email"], "password": registered["password"]})
    assert r.status_code == 401


# ---------- me ----------
def test_me_requires_a_session(client):
    assert client.get(ME).status_code == 401


def test_me_rejects_garbage_cookie(client):
    r = client.get(ME, headers={"Cookie": "soniq_access=garbage"})
    assert r.status_code == 401


def test_me_rejects_expired_access_token(client, registered, db_session):
    uid = db_session.scalar(select(User.id))

    good = create_access_token(uid)
    assert client.get(ME, headers={"Cookie": f"soniq_access={good}"}).status_code == 200

    expired = create_access_token(uid, expires_delta=timedelta(seconds=-5))
    assert client.get(ME, headers={"Cookie": f"soniq_access={expired}"}).status_code == 401


def test_me_rejects_a_deleted_user(logged_in, db_session):
    db_session.delete(db_session.scalar(select(User)))
    db_session.commit()
    assert logged_in.get(ME).status_code == 401


# ---------- logout ----------
def test_logout_clears_session_and_revokes_refresh_token(logged_in, db_session):
    raw = logged_in.cookies.get("soniq_refresh")
    assert logged_in.post(LOGOUT).status_code == 204
    assert logged_in.get(ME).status_code == 401

    record = db_session.scalar(select(RefreshToken).where(RefreshToken.token_hash == hash_token(raw)))
    assert record.revoked is True


def test_logout_without_a_session_is_harmless(client):
    assert client.post(LOGOUT).status_code == 204


# ---------- refresh ----------
def test_refresh_rotates_the_token(logged_in, db_session):
    old = logged_in.cookies.get("soniq_refresh")
    r = logged_in.post(REFRESH)
    assert r.status_code == 200

    new = logged_in.cookies.get("soniq_refresh")
    assert new and new != old
    assert logged_in.get(ME).status_code == 200

    old_row = db_session.scalar(select(RefreshToken).where(RefreshToken.token_hash == hash_token(old)))
    new_row = db_session.scalar(select(RefreshToken).where(RefreshToken.token_hash == hash_token(new)))
    assert old_row.revoked is True
    assert new_row.revoked is False


def test_refresh_without_cookie_is_401(client):
    assert client.post(REFRESH).status_code == 401


def test_replaying_a_used_refresh_token_revokes_every_session(logged_in, fresh_client, db_session):
    old = logged_in.cookies.get("soniq_refresh")
    assert logged_in.post(REFRESH).status_code == 200  # rotation: `old` is now spent

    # An attacker (a different browser) replays the spent token.
    replay = fresh_client.post(REFRESH, headers={"Cookie": f"soniq_refresh={old}"})
    assert replay.status_code == 401

    # The legitimate session's newer token is revoked too, so everyone must log in again.
    assert logged_in.post(REFRESH).status_code == 401
    assert all(t.revoked for t in db_session.scalars(select(RefreshToken)))


def test_refresh_with_an_expired_token_is_401(logged_in, db_session):
    db_session.execute(
        update(RefreshToken).values(expires_at=datetime.now(timezone.utc) - timedelta(days=1))
    )
    db_session.commit()
    assert logged_in.post(REFRESH).status_code == 401


# ---------- origin check (CSRF defence in depth) ----------
def test_post_from_a_foreign_origin_is_blocked(client):
    r = client.post(LOGOUT, headers={"Origin": "http://evil.example"})
    assert r.status_code == 403


def test_post_from_an_allowed_origin_passes(client):
    r = client.post(LOGOUT, headers={"Origin": "http://localhost:5173"})
    assert r.status_code == 204