from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from app.core.config import settings
from app.routers import tracks

settings.audio_dir.mkdir(parents=True, exist_ok=True)
settings.covers_dir.mkdir(parents=True, exist_ok=True)

app = FastAPI(title="SONIQ API", version="0.1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,  # needed later for the auth cookies
    allow_methods=["*"],
    allow_headers=["*"],
    # Lets the browser read these on cross-origin audio responses (production).
    expose_headers=["Content-Range", "Accept-Ranges", "Content-Length"],
)

app.include_router(tracks.router, prefix="/api")

# Covers are public images; audio is NOT mounted. It goes through /stream.
app.mount("/media/covers", StaticFiles(directory=settings.covers_dir), name="covers")


@app.get("/api/health", tags=["health"])
def health():
    return {"status": "ok"}