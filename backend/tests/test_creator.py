import io
import struct
from fastapi.testclient import TestClient
from app.main import app


def _tiny_wav_bytes() -> bytes:
    """Build a valid 0.1s mono 8kHz 16-bit PCM WAV file in memory."""
    sample_rate = 8000
    num_samples = 800
    data_size = num_samples * 2
    header = struct.pack(
        "<4sI4s4sIHHIIHH4sI",
        b"RIFF",
        36 + data_size,
        b"WAVE",
        b"fmt ",
        16,
        1,
        1,
        sample_rate,
        sample_rate * 2,
        2,
        16,
        b"data",
        data_size,
    )
    return header + (b"\x00" * data_size)


def _register_creator(client, email="creator@example.com", username="creator1"):
    r = client.post(
        "/api/auth/creator/register",
        json={"email": email, "username": username, "password": "correct-horse-1"},
    )
    assert r.status_code == 201
    assert r.json()["role"] == "creator"
    return client


def test_listener_cannot_access_creator_routes(logged_in):
    assert logged_in.get("/api/creator/tracks").status_code == 403
    assert logged_in.get("/api/creator/stats").status_code == 403


def test_listener_cannot_login_as_creator(logged_in, creds):
    r = logged_in.post(
        "/api/auth/creator/login",
        json={"email": creds["email"], "password": creds["password"]},
    )
    assert r.status_code == 403


def test_creator_upload_edit_draft_and_delete(client):
    _register_creator(client)

    upload = client.post(
        "/api/creator/tracks",
        data={
            "title": "Midnight Synth",
            "artist_name": "Nova",
            "album_name": "Neon EP",
            "genre": "Synthwave",
            "description": "Recorded in 3D",
            "license": "CC BY 4.0",
            "is_published": "true",
        },
        files={"audio_file": ("track.wav", io.BytesIO(_tiny_wav_bytes()), "audio/wav")},
    )
    assert upload.status_code == 201
    track = upload.json()
    assert track["title"] == "Midnight Synth"
    assert track["is_published"] is True

    # Appears in public library immediately
    catalog = client.get("/api/tracks").json()
    assert any(t["id"] == track["id"] for t in catalog["items"])

    # Edit + unpublish to draft
    patched = client.patch(
        f"/api/creator/tracks/{track['id']}",
        json={"title": "Midnight Synth (VIP)", "is_published": False},
    )
    assert patched.status_code == 200
    assert patched.json()["title"] == "Midnight Synth (VIP)"
    assert patched.json()["is_published"] is False

    # Hidden from public library when draft
    catalog_after = client.get("/api/tracks").json()
    assert not any(t["id"] == track["id"] for t in catalog_after["items"])

    # Delete
    assert client.delete(f"/api/creator/tracks/{track['id']}").status_code == 204
    assert client.get("/api/creator/tracks").json() == []


def test_creator_cannot_modify_another_creators_track(client):
    _register_creator(client, email="c1@example.com", username="creator_one")
    upload = client.post(
        "/api/creator/tracks",
        data={"title": "Track One", "artist_name": "One"},
        files={"audio_file": ("one.wav", io.BytesIO(_tiny_wav_bytes()), "audio/wav")},
    )
    assert upload.status_code == 201
    track_id = upload.json()["id"]

    with TestClient(app) as second:
        _register_creator(second, email="c2@example.com", username="creator_two")
        assert second.patch(f"/api/creator/tracks/{track_id}", json={"title": "Hijacked"}).status_code == 403
        assert second.delete(f"/api/creator/tracks/{track_id}").status_code == 403


def test_invalid_audio_upload_rejected(client):
    _register_creator(client)
    bad = client.post(
        "/api/creator/tracks",
        data={"title": "Bad File", "artist_name": "Nova"},
        files={"audio_file": ("fake.mp3", io.BytesIO(b"not-real-audio"), "audio/mpeg")},
    )
    assert bad.status_code == 400