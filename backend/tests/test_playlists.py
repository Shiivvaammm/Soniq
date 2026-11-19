from app.routers import playlists as playlists_router

URL = "/api/playlists"


def create(c, name="Road trip", **extra):
    r = c.post(URL, json={"name": name, **extra})
    assert r.status_code == 201, r.text
    return r.json()


def add(c, playlist_id, track):
    return c.post(f"{URL}/{playlist_id}/tracks", json={"track_id": track.id})


def order(c, playlist_id):
    return [t["id"] for t in c.get(f"{URL}/{playlist_id}").json()["tracks"]]


def test_requires_login(client):
    assert client.get(URL).status_code == 401
    assert client.post(URL, json={"name": "x"}).status_code == 401
    assert client.get(f"{URL}/1").status_code == 401


def test_create_and_list(logged_in):
    p = create(logged_in, "  Road trip  ")
    assert p["name"] == "Road trip"  # trimmed
    assert p["track_count"] == 0
    assert p["is_public"] is False
    assert p["description"] is None

    create(logged_in, "Focus")
    names = sorted(x["name"] for x in logged_in.get(URL).json())
    assert names == ["Focus", "Road trip"]


def test_blank_name_is_rejected(logged_in):
    assert logged_in.post(URL, json={"name": "   "}).status_code == 422
    assert logged_in.post(URL, json={"name": ""}).status_code == 422


def test_tracks_keep_the_order_they_were_added_in(logged_in, seeded):
    p = create(logged_in)
    assert add(logged_in, p["id"], seeded[2]).status_code == 201
    r = add(logged_in, p["id"], seeded[0])
    assert r.json()["track_count"] == 2

    detail = logged_in.get(f"{URL}/{p['id']}").json()
    assert [t["id"] for t in detail["tracks"]] == [seeded[2].id, seeded[0].id]
    assert detail["track_count"] == 2
    assert detail["is_owner"] is True
    assert detail["owner"] == "listener"


def test_adding_a_duplicate_track_is_409(logged_in, seeded):
    p = create(logged_in)
    assert add(logged_in, p["id"], seeded[0]).status_code == 201
    assert add(logged_in, p["id"], seeded[0]).status_code == 409


def test_adding_an_unknown_track_is_404(logged_in, seeded):
    p = create(logged_in)
    r = logged_in.post(f"{URL}/{p['id']}/tracks", json={"track_id": 9999})
    assert r.status_code == 404


def test_removing_a_track_closes_the_gap(logged_in, seeded):
    t0, t1, t2 = seeded
    p = create(logged_in)
    for t in (t0, t1, t2):
        add(logged_in, p["id"], t)

    assert logged_in.delete(f"{URL}/{p['id']}/tracks/{t1.id}").status_code == 204
    assert order(logged_in, p["id"]) == [t0.id, t2.id]

    add(logged_in, p["id"], t1)  # goes to the end
    assert order(logged_in, p["id"]) == [t0.id, t2.id, t1.id]


def test_removing_a_track_that_is_not_there_is_404(logged_in, seeded):
    p = create(logged_in)
    assert logged_in.delete(f"{URL}/{p['id']}/tracks/{seeded[0].id}").status_code == 404


def test_reorder(logged_in, seeded):
    t0, t1, t2 = seeded
    p = create(logged_in)
    for t in (t0, t1, t2):
        add(logged_in, p["id"], t)

    r = logged_in.put(f"{URL}/{p['id']}/order", json={"track_ids": [t2.id, t0.id, t1.id]})
    assert r.status_code == 204
    assert order(logged_in, p["id"]) == [t2.id, t0.id, t1.id]


def test_reorder_rejects_anything_but_the_exact_set(logged_in, seeded):
    t0, t1, t2 = seeded
    p = create(logged_in)
    for t in (t0, t1, t2):
        add(logged_in, p["id"], t)

    bad_orders = (
        [t0.id, t1.id],                # missing one
        [t0.id, t0.id, t1.id],         # duplicate
        [t0.id, t1.id, 9999],          # a stranger
        [],                            # empty
    )
    for bad in bad_orders:
        r = logged_in.put(f"{URL}/{p['id']}/order", json={"track_ids": bad})
        assert r.status_code == 422
    assert order(logged_in, p["id"]) == [t0.id, t1.id, t2.id]  # unchanged


def test_patch_updates_only_the_fields_sent(logged_in):
    p = create(logged_in, "Old name")
    r = logged_in.patch(
        f"{URL}/{p['id']}",
        json={"name": " New name ", "description": "Evening drive", "is_public": True},
    )
    assert r.status_code == 200
    body = r.json()
    assert body["name"] == "New name"
    assert body["description"] == "Evening drive"
    assert body["is_public"] is True

    r = logged_in.patch(f"{URL}/{p['id']}", json={"description": "Changed"})
    assert r.json()["name"] == "New name"  # untouched
    assert r.json()["description"] == "Changed"

    assert logged_in.patch(f"{URL}/{p['id']}", json={"name": None}).status_code == 422
    assert logged_in.patch(f"{URL}/{p['id']}", json={"name": "   "}).status_code == 422


def test_delete_removes_the_playlist_but_not_the_tracks(logged_in, seeded):
    p = create(logged_in)
    add(logged_in, p["id"], seeded[0])

    assert logged_in.delete(f"{URL}/{p['id']}").status_code == 204
    assert logged_in.get(f"{URL}/{p['id']}").status_code == 404
    assert logged_in.get("/api/tracks").json()["total"] == 3


def test_unknown_playlist_is_404(logged_in):
    assert logged_in.get(f"{URL}/9999").status_code == 404


def test_a_private_playlist_cannot_be_seen_or_changed_by_someone_else(
    logged_in, other_client, seeded
):
    p = create(logged_in, "Private")
    add(logged_in, p["id"], seeded[0])
    pid = p["id"]

    # Everything answers 404, which doesn't even reveal that the playlist exists.
    assert other_client.get(f"{URL}/{pid}").status_code == 404
    assert other_client.patch(f"{URL}/{pid}", json={"name": "Hacked"}).status_code == 404
    assert other_client.delete(f"{URL}/{pid}").status_code == 404
    assert add(other_client, pid, seeded[1]).status_code == 404
    assert other_client.delete(f"{URL}/{pid}/tracks/{seeded[0].id}").status_code == 404
    reorder = other_client.put(f"{URL}/{pid}/order", json={"track_ids": [seeded[0].id]})
    assert reorder.status_code == 404

    # ...and nothing changed.
    detail = logged_in.get(f"{URL}/{pid}").json()
    assert detail["name"] == "Private"
    assert len(detail["tracks"]) == 1


def test_a_public_playlist_is_readable_but_not_editable_by_others(
    logged_in, other_client, seeded
):
    p = create(logged_in, "Shared", is_public=True)
    add(logged_in, p["id"], seeded[0])

    r = other_client.get(f"{URL}/{p['id']}")
    assert r.status_code == 200
    body = r.json()
    assert body["is_owner"] is False
    assert body["owner"] == "listener"
    assert len(body["tracks"]) == 1

    assert other_client.patch(f"{URL}/{p['id']}", json={"name": "Mine now"}).status_code == 404
    assert add(other_client, p["id"], seeded[1]).status_code == 404
    assert other_client.get(URL).json() == []  # not in their own list


def test_playlist_count_limit(logged_in, monkeypatch):
    monkeypatch.setattr(playlists_router, "MAX_PLAYLISTS_PER_USER", 2)
    create(logged_in, "One")
    create(logged_in, "Two")
    assert logged_in.post(URL, json={"name": "Three"}).status_code == 409


def test_playlist_size_limit(logged_in, seeded, monkeypatch):
    monkeypatch.setattr(playlists_router, "MAX_TRACKS_PER_PLAYLIST", 1)
    p = create(logged_in)
    assert add(logged_in, p["id"], seeded[0]).status_code == 201
    assert add(logged_in, p["id"], seeded[1]).status_code == 409