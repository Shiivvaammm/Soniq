from pathlib import Path


def safe_media_path(base: Path, relative: str) -> Path | None:
    """Resolve `relative` inside `base`. Returns None if it would escape `base`
    (e.g. '../../etc/passwd' or an absolute path)."""
    try:
        base = base.resolve()
        candidate = (base / relative).resolve()
        candidate.relative_to(base)
    except (ValueError, OSError):
        return None
    return candidate