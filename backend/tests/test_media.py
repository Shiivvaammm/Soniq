from app.core.media import safe_media_path


def test_path_inside_base_is_allowed(tmp_path):
    (tmp_path / "a.mp3").write_bytes(b"x")
    assert safe_media_path(tmp_path, "a.mp3") == (tmp_path / "a.mp3").resolve()


def test_paths_outside_base_are_rejected(tmp_path):
    assert safe_media_path(tmp_path, "../a.mp3") is None
    assert safe_media_path(tmp_path, "/etc/passwd") is None