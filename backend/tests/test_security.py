from datetime import datetime, timedelta, timezone

import jwt

from app.core.config import settings
from app.core.security import (
    create_access_token,
    decode_access_token,
    hash_password,
    hash_token,
    new_refresh_token,
    verify_password,
)

LONG_OTHER_KEY = "a-completely-different-secret-key-that-is-long-enough-0123456789"


def future(minutes=5):
    return datetime.now(timezone.utc) + timedelta(minutes=minutes)


def test_hash_is_not_plaintext_and_verifies():
    h = hash_password("correct-horse-1")
    assert "correct-horse-1" not in h
    assert h.startswith("$argon2")
    assert verify_password(h, "correct-horse-1") is True


def test_wrong_password_fails():
    assert verify_password(hash_password("correct-horse-1"), "wrong") is False


def test_garbage_hash_returns_false_instead_of_crashing():
    assert verify_password("not-a-real-hash", "anything") is False


def test_hashes_are_salted():
    assert hash_password("same") != hash_password("same")


def test_access_token_round_trip():
    assert decode_access_token(create_access_token(42)) == 42


def test_expired_token_is_rejected():
    token = create_access_token(1, expires_delta=timedelta(seconds=-5))
    assert decode_access_token(token) is None


def test_tampered_token_is_rejected():
    token = create_access_token(1)
    head, payload, sig = token.split(".")
    forged = ".".join([head, payload[:-2] + ("AA" if payload[-2:] != "AA" else "BB"), sig])
    assert decode_access_token(forged) is None


def test_token_signed_with_another_key_is_rejected():
    token = jwt.encode({"sub": "1", "exp": future()}, LONG_OTHER_KEY, algorithm="HS256")
    assert decode_access_token(token) is None


def test_alg_none_token_is_rejected():
    token = jwt.encode({"sub": "1", "exp": future()}, None, algorithm="none")
    assert decode_access_token(token) is None


def test_non_numeric_subject_is_rejected():
    token = jwt.encode({"sub": "abc", "exp": future()}, settings.secret_key, algorithm="HS256")
    assert decode_access_token(token) is None


def test_refresh_tokens_are_unique_and_hash_matches():
    raw1, hash1 = new_refresh_token()
    raw2, _ = new_refresh_token()
    assert raw1 != raw2
    assert hash1 == hash_token(raw1)
    assert raw1 != hash1
    assert len(hash1) == 64  # fits the String(64) column