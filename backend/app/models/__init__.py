# Importing every model here registers all tables on Base.metadata,
# which Alembic's autogenerate and the test setup both rely on.
from app.models.catalog import Album, Artist, Track
from app.models.library import Favourite, Playlist, PlaylistTrack
from app.models.user import RefreshToken, User

__all__ = [
    "Album", "Artist", "Track",
    "Favourite", "Playlist", "PlaylistTrack",
    "RefreshToken", "User",
]