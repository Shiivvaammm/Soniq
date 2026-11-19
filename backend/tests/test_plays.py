from datetime import datetime, timedelta, timezone

from sqlalchemy import func, select, update

from app.models import ListeningHistory, Track


def play(c, track):
    return c.post("/api/plays", json={"track_id": track.id})


def play_count(db, track):
    return db.scalar(select(Track.play_count).where(Track.id == track.id))


def history_rows(db):
    return db.scalar(select(func.count()).select_from(ListeningHistory))


def ids(response):
    return [t["id"] for t in response.json()]


def test_requires_login(client, seeded):
    assert play(client, seeded[0]).status_code == 401
    assert client.get("/api/history").status_code == 401


def test_a_play_is_counted_and_logged(logged_in, seeded, db_session):
    assert play(logged_in, seeded[0]).status_code == 204
    assert play_count(db_session, seeded[0]) == 1
    assert history_rows(db_session) == 1


def test_a_quick_repeat_is_not_counted_twice(logged_in, seeded, db_session):
    assert play(logged_in, seeded[0]).status_code == 204
    assert play(logged_in, seeded[0]).status_code == 204  # accepted, but ignored
    assert play_count(db_session, seeded[0]) == 1
    assert history_rows(db_session) == 1


def test_a_play_after_the_cooldown_counts_again(logged_in, seeded, db_session):
    play(logged_in, seeded[0])
    db_session.execute(
        update(ListeningHistory).values(played_at=datetime.now(timezone.utc) - timedelta(seconds=60))
    )
    db_session.commit()

    play(logged_in, seeded[0])
    assert play_count(db_session, seeded[0]) == 2


def test_the_cooldown_is_per_user_and_per_track(logged_in, other_client, seeded, db_session):
    play(logged_in, seeded[0])
    play(other_client, seeded[0])  # a different user: counts
    assert play_count(db_session, seeded[0]) == 2

    play(logged_in, seeded[1])  # the same user, a different track: counts
    assert play_count(db_session, seeded[1]) == 1


def test_playing_an_unknown_track_is_404(logged_in, seeded):
    assert logged_in.post("/api/plays", json={"track_id": 9999}).status_code == 404


def test_invalid_play_body_is_422(logged_in, seeded):
    assert logged_in.post("/api/plays", json={"track_id": "abc"}).status_code == 422


def test_history_lists_each_track_once_most_recent_first(logged_in, seeded, db_session):
    t0, t1, _ = seeded
    uid = logged_in.get("/api/auth/me").json()["id"]
    now = datetime.now(timezone.utc)
    db_session.add_all(
        [
            ListeningHistory(user_id=uid, track_id=t0.id, played_at=now - timedelta(seconds=300)),
            ListeningHistory(user_id=uid, track_id=t1.id, played_at=now - timedelta(seconds=200)),
            ListeningHistory(user_id=uid, track_id=t0.id, played_at=now - timedelta(seconds=100)),
        ]
    )
    db_session.commit()

    r = logged_in.get("/api/history")
    assert r.status_code == 200
    assert ids(r) == [t0.id, t1.id]  # t0 was played most recently, and appears once


def test_history_respects_limit(logged_in, seeded, db_session):
    t0, t1, _ = seeded
    uid = logged_in.get("/api/auth/me").json()["id"]
    now = datetime.now(timezone.utc)
    db_session.add_all(
        [
            ListeningHistory(user_id=uid, track_id=t1.id, played_at=now - timedelta(seconds=200)),
            ListeningHistory(user_id=uid, track_id=t0.id, played_at=now - timedelta(seconds=100)),
        ]
    )
    db_session.commit()

    assert ids(logged_in.get("/api/history", params={"limit": 1})) == [t0.id]


def test_history_is_private_to_each_user(logged_in, other_client, seeded):
    play(logged_in, seeded[0])
    assert ids(logged_in.get("/api/history")) == [seeded[0].id]
    assert other_client.get("/api/history").json() == []


def test_history_starts_empty(logged_in, seeded):
    assert logged_in.get("/api/history").json() == []