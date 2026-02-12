import io
import re
import secrets
import string
from datetime import datetime, timezone

import qrcode
from fastapi import Depends, FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import RedirectResponse, Response
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.config import BASE_URL, FRONTEND_ORIGIN
from app.database import Base, engine, get_db
from app.models import ClickEvent, ShortURL
from app.schemas import ShortenRequest, ShortenResponse, StatsResponse
from app.ua_parser import parse_user_agent


app = FastAPI(title="URL Shortener + Analytics", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[FRONTEND_ORIGIN, "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
def on_startup() -> None:
    Base.metadata.create_all(bind=engine)


def generate_slug(size: int = 7) -> str:
    alphabet = string.ascii_letters + string.digits
    return "".join(secrets.choice(alphabet) for _ in range(size))


def pick_available_slug(db: Session) -> str:
    for _ in range(10):
        candidate = generate_slug()
        exists = db.scalar(select(ShortURL.id).where(ShortURL.slug == candidate))
        if exists is None:
            return candidate
    raise HTTPException(status_code=500, detail="Could not generate unique slug")


def normalize_datetime(value: datetime | None) -> datetime | None:
    if value is None:
        return None
    if value.tzinfo is None:
        return value.replace(tzinfo=timezone.utc)
    return value


def is_unavailable(short: ShortURL) -> bool:
    now = datetime.now(timezone.utc)
    return not short.is_active or (short.expires_at is not None and short.expires_at <= now)


@app.get("/api/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


@app.post("/api/shorten", response_model=ShortenResponse)
def shorten_url(payload: ShortenRequest, db: Session = Depends(get_db)) -> ShortenResponse:
    slug = (payload.slug or "").strip() or pick_available_slug(db)

    if len(slug) < 3 or len(slug) > 32:
        raise HTTPException(status_code=400, detail="Slug must have 3 to 32 characters")
    if not re.fullmatch(r"[a-zA-Z0-9_-]+", slug):
        raise HTTPException(
            status_code=400,
            detail="Slug must contain only letters, numbers, underscore or hyphen",
        )

    existing = db.scalar(select(ShortURL).where(ShortURL.slug == slug))
    if existing is not None:
        raise HTTPException(status_code=400, detail="Slug already exists")

    short = ShortURL(
        original_url=str(payload.original_url),
        slug=slug,
        expires_at=normalize_datetime(payload.expires_at),
        is_active=True,
    )
    db.add(short)

    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(status_code=400, detail="Slug already exists") from exc

    db.refresh(short)

    return ShortenResponse(
        id=short.id,
        slug=short.slug,
        original_url=short.original_url,
        short_url=f"{BASE_URL}/{short.slug}",
        expires_at=short.expires_at,
        is_active=short.is_active,
    )


@app.get("/{slug}")
def redirect(slug: str, request: Request, db: Session = Depends(get_db)) -> RedirectResponse:
    short = db.scalar(select(ShortURL).where(ShortURL.slug == slug))
    if short is None:
        raise HTTPException(status_code=404, detail="Short URL not found")

    if is_unavailable(short):
        raise HTTPException(status_code=410, detail="Short URL is inactive or expired")

    user_agent = request.headers.get("user-agent")
    device, os_name, browser = parse_user_agent(user_agent)
    ip = request.client.host if request.client else None

    click = ClickEvent(
        short_url_id=short.id,
        ip=ip,
        user_agent=user_agent,
        device=device,
        os=os_name,
        browser=browser,
    )
    db.add(click)
    db.commit()

    return RedirectResponse(url=short.original_url, status_code=307)


@app.get("/api/{slug}/qrcode")
def qrcode_png(slug: str, db: Session = Depends(get_db)) -> Response:
    short = db.scalar(select(ShortURL).where(ShortURL.slug == slug))
    if short is None:
        raise HTTPException(status_code=404, detail="Short URL not found")

    short_link = f"{BASE_URL}/{short.slug}"
    qr = qrcode.QRCode(box_size=8, border=2)
    qr.add_data(short_link)
    qr.make(fit=True)
    img = qr.make_image(fill_color="black", back_color="white")

    buffer = io.BytesIO()
    img.save(buffer, "PNG")
    png_bytes = buffer.getvalue()

    return Response(content=png_bytes, media_type="image/png")


def aggregate_counts(db: Session, short_id: int, field_name: str) -> dict[str, int]:
    field = getattr(ClickEvent, field_name)
    rows = db.execute(
        select(field, func.count(ClickEvent.id)).where(ClickEvent.short_url_id == short_id).group_by(field)
    ).all()
    return {str(label): count for label, count in rows}


@app.get("/api/{slug}/stats", response_model=StatsResponse)
def get_stats(slug: str, db: Session = Depends(get_db)) -> StatsResponse:
    short = db.scalar(select(ShortURL).where(ShortURL.slug == slug))
    if short is None:
        raise HTTPException(status_code=404, detail="Short URL not found")

    total_clicks = db.scalar(
        select(func.count(ClickEvent.id)).where(ClickEvent.short_url_id == short.id)
    ) or 0

    return StatsResponse(
        slug=slug,
        total_clicks=total_clicks,
        by_device=aggregate_counts(db, short.id, "device"),
        by_os=aggregate_counts(db, short.id, "os"),
        by_browser=aggregate_counts(db, short.id, "browser"),
    )
