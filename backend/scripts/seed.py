import json
from pathlib import Path

from sqlalchemy import select

from app.core.config import settings
from app.db.session import SessionLocal
from app.models import Album, Artist, Track

SEED_FILE = Path(__file__).resolve().parent.parent / "seed" / "tracks.json"


def audio_duration(path: Path) -> int | None:
    try:
        from mutagen import File
    except ImportError:
        return None
    try:
        audio = File(path)
        return round(audio.info.length) if audio is not None and audio.info else None
    except Exception:
        return None


def main() -> None:
    entries = json.loads(SEED_FILE.read_text(encoding="utf-8"))
    created = updated = skipped = 0

    with SessionLocal() as db:
        for e in entries:
            audio_file = settings.audio_dir / e["audio_file"]
            if not audio_file.is_file():
                print(f"! missing audio file, skipping: {audio_file}")
                skipped += 1
                continue

            artist = db.scalar(select(Artist).where(Artist.name == e["artist"]))
            if artist is None:
                artist = Artist(name=e["artist"])
                db.add(artist)
                db.flush()

            album = None
            if e.get("album"):
                album = db.scalar(
                    select(Album).where(Album.title == e["album"], Album.artist_id == artist.id)
                )
                if album is None:
                    album = Album(title=e["album"], artist=artist, cover_path=e.get("cover_file"))
                    db.add(album)
                    db.flush()

            track = db.scalar(select(Track).where(Track.audio_path == e["audio_file"]))
            is_new = track is None
            if is_new:
                track = Track(audio_path=e["audio_file"])
                db.add(track)

            track.title = e["title"]
            track.artist = artist
            track.album = album
            track.genre = e.get("genre")
            track.cover_path = e.get("cover_file")
            track.license = e.get("license")
            track.source_url = e.get("source_url")
            track.duration_seconds = audio_duration(audio_file) or e.get("duration_seconds")

            created += is_new
            updated += not is_new

        db.commit()

    print(f"Seed complete: {created} created, {updated} updated, {skipped} skipped.")


if __name__ == "__main__":
    main()