from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles

from app.routers import auth, catalog, creator, favourites, playlists, plays, profile, tracks
from app.core.config import settings

settings.audio_dir.mkdir(parents=True, exist_ok=True)
settings.covers_dir.mkdir(parents=True, exist_ok=True)

app = FastAPI(title="SONIQ API", version="0.2.0")

UNSAFE_METHODS = {"POST", "PUT", "PATCH", "DELETE"}
ALLOWED_ORIGINS = set(settings.cors_origins)


@app.middleware("http")
async def block_foreign_origins(request: Request, call_next):
    """CSRF defence in depth (on top of SameSite cookies): state-changing requests
    from a browser page on any other origin are refused. Requests with no Origin
    header (curl, tests, server-to-server) are not browser CSRF and pass through."""
    if request.method in UNSAFE_METHODS:
        origin = request.headers.get("origin")
        own = f"{request.url.scheme}://{request.headers.get('host', '')}"  # lets /docs work
        if origin and origin not in ALLOWED_ORIGINS and origin != own:
            return JSONResponse({"detail": "Origin not allowed"}, status_code=403)
    return await call_next(request)


# Added AFTER the middleware above, which makes CORS the outermost layer,
# so it handles preflight requests before anything else sees them.
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,  # required for cookies on cross-origin requests
    allow_methods=["*"],
    allow_headers=["*"],
    expose_headers=["Content-Range", "Accept-Ranges", "Content-Length"],
)

app.include_router(auth.router, prefix="/api")
app.include_router(tracks.router, prefix="/api")
app.include_router(favourites.router, prefix="/api")
app.include_router(playlists.router, prefix="/api")
app.include_router(plays.router, prefix="/api")
app.include_router(profile.router, prefix="/api")
app.include_router(creator.router, prefix="/api")
app.include_router(catalog.router, prefix="/api")

# Covers are public images; audio is NOT mounted. It goes through the protected /stream.
app.mount("/media/covers", StaticFiles(directory=settings.covers_dir), name="covers")


@app.get("/api/health", tags=["health"])
def health():
    return {"status": "ok"}