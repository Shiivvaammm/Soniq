def ids(response):
    return sorted(t["id"] for t in response.json())


def test_requires_login(client, seeded):
    assert client.get("/api/favourites").status_code == 401
    assert client.put(f"/api/favourites/{seeded[0].id}").status_code == 401
    assert client.delete(f"/api/favourites/{seeded[0].id}").status_code == 401


def test_add_and_list(logged_in, seeded):
    for track in (seeded[0], seeded[2]):
        assert logged_in.put(f"/api/favourites/{track.id}").status_code == 204

    r = logged_in.get("/api/favourites")
    assert r.status_code == 200
    assert ids(r) == sorted([seeded[0].id, seeded[2].id])
    first = r.json()[0]
    assert first["artist"]["name"]
    assert first["stream_url"].startswith("/api/tracks/")


def test_adding_twice_is_harmless(logged_in, seeded):
    url = f"/api/favourites/{seeded[0].id}"
    assert logged_in.put(url).status_code == 204
    assert logged_in.put(url).status_code == 204
    assert len(logged_in.get("/api/favourites").json()) == 1


def test_remove_is_idempotent(logged_in, seeded):
    url = f"/api/favourites/{seeded[0].id}"
    logged_in.put(url)
    assert logged_in.delete(url).status_code == 204
    assert logged_in.get("/api/favourites").json() == []
    assert logged_in.delete(url).status_code == 204


def test_favouriting_an_unknown_track_is_404(logged_in, seeded):
    assert logged_in.put("/api/favourites/9999").status_code == 404


def test_favourites_are_private_to_each_user(logged_in, other_client, seeded):
    logged_in.put(f"/api/favourites/{seeded[0].id}")
    assert other_client.get("/api/favourites").json() == []