from datetime import datetime
from pydantic import BaseModel, ConfigDict, Field, computed_field


class ArtistOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    name: str


class AlbumOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    title: str


class TrackOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    title: str
    artist: ArtistOut
    album: AlbumOut | None = None
    creator_id: int | None = None
    genre: str | None = None
    description: str | None = None
    duration_seconds: int | None = None
    license: str | None = None
    source_url: str | None = None
    is_published: bool = True
    play_count: int = 0
    created_at: datetime | None = None
    # Read from the database but never sent to clients; they get cover_url instead.
    cover_path: str | None = Field(default=None, exclude=True)

    @computed_field
    @property
    def cover_url(self) -> str | None:
        if not self.cover_path:
            return None
        if self.cover_path.startswith(("http://", "https://")):
            return self.cover_path
        return f"/media/covers/{self.cover_path}"

    @computed_field
    @property
    def stream_url(self) -> str:
        return f"/api/tracks/{self.id}/stream"


class TrackPage(BaseModel):
    items: list[TrackOut]
    total: int
    limit: int
    offset: int


class CreatorTrackUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=200)
    artist_name: str | None = Field(default=None, min_length=1, max_length=200)
    album_name: str | None = Field(default=None, max_length=200)
    genre: str | None = Field(default=None, max_length=80)
    description: str | None = Field(default=None, max_length=2000)
    license: str | None = Field(default=None, max_length=200)
    source_url: str | None = Field(default=None, max_length=500)
    is_published: bool | None = None


class CreatorStatsOut(BaseModel):
    total_tracks: int
    published_tracks: int
    total_plays: int
    total_favourites: int

class ArtistDetailOut(BaseModel):
    id: int
    name: str
    bio: str | None = None
    total_plays: int = 0
    follower_count: int = 0
    is_following: bool = False
    albums: list[AlbumOut]
    tracks: list[TrackOut]

class AlbumDetailOut(BaseModel):
    id: int
    title: str
    release_year: int | None = None
    artist: ArtistOut
    tracks: list[TrackOut]