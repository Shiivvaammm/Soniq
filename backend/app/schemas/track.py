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
    genre: str | None = None
    duration_seconds: int | None = None
    license: str | None = None
    source_url: str | None = None
    # Read from the database but never sent to clients; they get cover_url instead.
    cover_path: str | None = Field(default=None, exclude=True)

    @computed_field
    @property
    def cover_url(self) -> str | None:
        return f"/media/covers/{self.cover_path}" if self.cover_path else None

    @computed_field
    @property
    def stream_url(self) -> str:
        return f"/api/tracks/{self.id}/stream"


class TrackPage(BaseModel):
    items: list[TrackOut]
    total: int
    limit: int
    offset: int