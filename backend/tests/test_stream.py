from app.models import Track


def test_stream_requires_login(client, seeded):
    assert client.get(f"/api/tracks/{seeded[0].id}/stream").status_code == 401


def test_stream_full_file(logged_in, seeded):
    r = logged_in.get(f"/api/tracks/{seeded[0].id}/stream")
    assert r.status_code == 200
    assert len(r.content) == 1024
    assert r.headers["content-type"].startswith("audio/")


def test_stream_supports_range_requests(logged_in, seeded):
    r = logged_in.get(
        f"/api/tracks/{seeded[0].id}/stream", headers={"Range": "bytes=0-99"}
    )
    assert r.status_code == 206
    assert r.headers["content-range"] == "bytes 0-99/1024"
    assert len(r.content) == 100


def test_stream_missing_file_is_404(logged_in, seeded):
    assert logged_in.get(f"/api/tracks/{seeded[1].id}/stream").status_code == 404


def test_stream_unknown_track_is_404(logged_in, seeded):
    assert logged_in.get("/api/tracks/9999/stream").status_code == 404


def test_stream_rejects_path_traversal(logged_in, db_session, tmp_path, seeded):
    (tmp_path / "outside.mp3").write_bytes(b"secret")  # exists, but outside media/audio
    evil = Track(title="Evil", artist_id=seeded[0].artist_id, audio_path="../outside.mp3")
    db_session.add(evil)
    db_session.commit()
    assert logged_in.get(f"/api/tracks/{evil.id}/stream").status_code == 404