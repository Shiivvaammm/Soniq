import pytest
from sqlalchemy import func, select

from app.models import UserProfile

URL = "/api/profile"

FULL = {
    "full_name": "Asha Verma",
    "phone": "+91 98765 43210",
    "country": "India",
    "city": "Delhi",
    "bio": "Loves vinyl.",
}


def test_requires_login(client):
    assert client.get(URL).status_code == 401
    assert client.put(URL, json=FULL).status_code == 401


def test_new_user_has_an_empty_profile(logged_in):
    body = logged_in.get(URL).json()
    assert body["username"] == "listener"
    assert body["email"] == "listener@example.com"
    assert body["role"] == "listener"
    for field in ("full_name", "phone", "country", "city", "bio"):
        assert body[field] is None


def test_save_and_read_back(logged_in):
    r = logged_in.put(URL, json=FULL)
    assert r.status_code == 200
    saved = r.json()
    assert saved["full_name"] == "Asha Verma"
    assert saved["country"] == "India"
    assert saved["updated_at"] is not None
    assert logged_in.get(URL).json()["city"] == "Delhi"


def test_phone_is_normalised(logged_in):
    r = logged_in.put(URL, json={"phone": "+91 (98765) 43-210"})
    assert r.json()["phone"] == "+919876543210"


@pytest.mark.parametrize("phone", ["98765 43210", "abc", "+0123456789", "+12"])
def test_bad_phone_numbers_are_rejected(logged_in, phone):
    assert logged_in.put(URL, json={"phone": phone}).status_code == 422


def test_blank_values_clear_fields(logged_in):
    logged_in.put(URL, json=FULL)
    r = logged_in.put(URL, json={"full_name": "   ", "phone": "", "country": None})
    body = r.json()
    assert body["full_name"] is None
    assert body["phone"] is None
    assert body["country"] is None
    # PUT replaces everything, so fields that were left out are cleared as well.
    assert body["city"] is None
    assert body["bio"] is None


def test_overlong_bio_is_rejected(logged_in):
    assert logged_in.put(URL, json={"bio": "x" * 501}).status_code == 422


def test_extra_fields_are_rejected(logged_in):
    assert logged_in.put(URL, json={"role": "creator"}).status_code == 422
    assert logged_in.get("/api/auth/me").json()["role"] == "listener"


def test_saving_twice_updates_one_row(logged_in, db_session):
    logged_in.put(URL, json={"full_name": "First"})
    logged_in.put(URL, json={"full_name": "Second"})
    assert db_session.scalar(select(func.count()).select_from(UserProfile)) == 1
    assert logged_in.get(URL).json()["full_name"] == "Second"


def test_profiles_are_private(logged_in, other_client):
    logged_in.put(URL, json=FULL)
    assert other_client.get(URL).json()["full_name"] is None


def test_profile_details_do_not_leak_into_other_responses(logged_in):
    logged_in.put(URL, json=FULL)
    me = logged_in.get("/api/auth/me").json()
    assert "phone" not in me
    assert "full_name" not in me