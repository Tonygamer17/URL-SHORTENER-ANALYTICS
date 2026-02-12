from datetime import datetime

from pydantic import BaseModel, ConfigDict, HttpUrl


class ShortenRequest(BaseModel):
    original_url: HttpUrl
    slug: str | None = None
    expires_at: datetime | None = None


class ShortenResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    slug: str
    original_url: str
    short_url: str
    expires_at: datetime | None
    is_active: bool


class StatsResponse(BaseModel):
    slug: str
    total_clicks: int
    by_device: dict[str, int]
    by_os: dict[str, int]
    by_browser: dict[str, int]
