def titles(response):
    return sorted(t["title"] for t in response.json()["items"])


def test_list_returns_all_tracks(client, seeded):
    r = client.get("/api/tracks")
    assert r.status_code == 200
    assert r.json()["total"] == 3
    assert titles(r) == ["Neon Drive", "Pulse", "Slow Tide"]


def test_search_matches_artist_name(client, seeded):
    r = client.get("/api/tracks", params={"q": "aria"})
    assert titles(r) == ["Neon Drive", "Pulse"]


def test_search_matches_title_case_insensitively(client, seeded):
    r = client.get("/api/tracks", params={"q": "SLOW"})
    assert titles(r) == ["Slow Tide"]


def test_search_treats_percent_literally(client, seeded):
    r = client.get("/api/tracks", params={"q": "%"})
    assert r.json()["total"] == 0


def test_genre_filter(client, seeded):
    r = client.get("/api/tracks", params={"genre": "Ambient"})
    assert titles(r) == ["Slow Tide"]


def test_genres_endpoint_is_unique_and_sorted(client, seeded):
    r = client.get("/api/tracks/genres")
    assert r.json() == ["Ambient", "Electronic"]


def test_pagination(client, seeded):
    first = client.get("/api/tracks", params={"limit": 2}).json()
    assert len(first["items"]) == 2 and first["total"] == 3
    last = client.get("/api/tracks", params={"limit": 2, "offset": 2}).json()
    assert len(last["items"]) == 1


def test_get_track_shape(client, seeded):
    track = seeded[0]
    body = client.get(f"/api/tracks/{track.id}").json()
    assert body["title"] == "Neon Drive"
    assert body["artist"]["name"] == "Aria"
    assert body["album"]["title"] == "Night"
    assert body["cover_url"] == "/media/covers/neon.jpg"
    assert body["stream_url"] == f"/api/tracks/{track.id}/stream"
    assert "cover_path" not in body  # internal field is not exposed


def test_get_unknown_track_is_404(client, seeded):
    assert client.get("/api/tracks/9999").status_code == 404