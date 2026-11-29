import re
from datetime import datetime
from typing import Annotated

from pydantic import BaseModel, ConfigDict, StringConstraints, field_validator

Text100 = Annotated[str, StringConstraints(strip_whitespace=True, max_length=100)]
Bio = Annotated[str, StringConstraints(strip_whitespace=True, max_length=500)]
RawPhone = Annotated[str, StringConstraints(strip_whitespace=True, max_length=30)]

_PHONE_NOISE = re.compile(r"[\s\-().]")
_E164 = re.compile(r"\+[1-9]\d{6,14}")


class ProfileIn(BaseModel):
    # Unknown fields are rejected, so a client can't try to slip in "role" or "email".
    model_config = ConfigDict(extra="forbid")

    full_name: Text100 | None = None
    phone: RawPhone | None = None
    country: Text100 | None = None
    city: Text100 | None = None
    bio: Bio | None = None

    @field_validator("full_name", "country", "city", "bio")
    @classmethod
    def blank_means_empty(cls, value):
        return value or None  # "" or whitespace-only becomes None

    @field_validator("phone")
    @classmethod
    def normalise_phone(cls, value):
        if value is None:
            return None
        cleaned = _PHONE_NOISE.sub("", value)  # drops spaces, dashes, dots, brackets
        if not cleaned:
            return None
        if not _E164.fullmatch(cleaned):
            raise ValueError("Include the country code, for example +91 98765 43210")
        return cleaned


class ProfileOut(BaseModel):
    # Read-only identity (from the users table) plus the editable details.
    id: int
    username: str
    email: str
    role: str
    full_name: str | None = None
    phone: str | None = None
    country: str | None = None
    city: str | None = None
    bio: str | None = None
    updated_at: datetime | None = None