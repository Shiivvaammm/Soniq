from datetime import datetime
from typing import Annotated

from pydantic import BaseModel, StringConstraints

from app.schemas.track import TrackOut

# Whitespace is trimmed before the length checks, so "   " is rejected as empty.
Name = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=100)]
Description = Annotated[str, StringConstraints(strip_whitespace=True, max_length=500)]


class PlaylistCreate(BaseModel):
    name: Name
    description: Description | None = None
    is_public: bool = False


class PlaylistUpdate(BaseModel):
    # Every field is optional. Only the ones actually sent are changed.
    name: Name | None = None
    description: Description | None = None
    is_public: bool | None = None


class PlaylistOut(BaseModel):
    id: int
    name: str
    description: str | None = None
    is_public: bool
    track_count: int
    created_at: datetime


class PlaylistDetail(PlaylistOut):
    is_owner: bool
    owner: str  # username
    tracks: list[TrackOut]


class AddTrackIn(BaseModel):
    track_id: int


class ReorderIn(BaseModel):
    track_ids: list[int]


class PlayIn(BaseModel):
    track_id: int