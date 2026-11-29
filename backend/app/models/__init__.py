# Importing every model here registers all tables on Base.metadata,
# which Alembic's autogenerate and the test setup both rely on.
from app.models.catalog import Album, Artist, Track
from app.models.library import Favourite, ListeningHistory, Playlist, PlaylistTrack
from app.models.user import RefreshToken, User, UserProfile

__all__ = [
    "Album", "Artist", "Track",
    "Favourite", "ListeningHistory", "Playlist", "PlaylistTrack",
    "RefreshToken", "User", "UserProfile",
]