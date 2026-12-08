
import { request } from "./client";

const API_BASE_URL = (import.meta.env.VITE_API_URL || "").replace(/\/+$/, "");

const PLACEHOLDER_COVER = "/placeholder-cover.svg";

// Convert relative backend URLs into absolute Render URLs.
function getBackendUrl(url) {
  if (!url) return "";

  // Keep URLs that are already absolute.
  if (/^https?:\/\//i.test(url)) return url;

  return `${API_BASE_URL}${url.startsWith("/") ? "" : "/"}${url}`;
}

export function adaptTrack(t) {
  return {
    id: t.id,
    title: t.title,
    artist: t.artist?.name ?? "Unknown artist",
    album: t.album?.title ?? "",
    genre: t.genre ?? "",
    description: t.description ?? "",
    duration: t.duration_seconds ?? null,
    license: t.license ?? "",
    sourceUrl: t.source_url ?? "",
    playCount: t.play_count ?? 0,
    isPublished: t.is_published ?? true,
    creatorId: t.creator_id ?? null,
    artist: t.artist?.name ?? "Unknown artist",
   artistId: t.artist?.id ?? null,
   album: t.album?.title ?? "",
   albumId: t.album?.id ?? null,

    // Covers are public images served by the Render backend.
    cover: t.cover_url
      ? getBackendUrl(t.cover_url)
      : PLACEHOLDER_COVER,

    // Audio is protected and served by the Render backend.
    audio: getBackendUrl(t.stream_url),
  };
}

async function loadAll() {
  const items = [];
  let offset = 0;

  for (;;) {
    const page = await request(`/api/tracks?limit=100&offset=${offset}`);
    items.push(...page.items);
    offset += page.items.length;

    if (page.items.length === 0 || offset >= page.total) break;
  }

  return items.map(adaptTrack);
}

let cache = null;

// Cached after the first success. A failure is NOT cached,
// so retrying works.
export function fetchTracks() {
  if (!cache) {
    cache = loadAll().catch((err) => {
      cache = null;
      throw err;
    });
  }

  return cache;
}

export function clearTracksCache() {
  cache = null;
}

export async function fetchArtist(artistId) {
  const data = await request(`/api/artists/${artistId}`);
  return {
    ...data,
    tracks: (data.tracks ?? []).map(adaptTrack),
  };
}

export async function fetchAlbum(albumId) {
  const data = await request(`/api/albums/${albumId}`);
  return {
    ...data,
    tracks: (data.tracks ?? []).map(adaptTrack),
  };
}

export const followArtist = (artistId) =>
  request(`/api/artists/${artistId}/follow`, { method: "POST" });

export const unfollowArtist = (artistId) =>
  request(`/api/artists/${artistId}/follow`, { method: "DELETE" });

export async function fetchFeed(limit = 15) {
  const rows = await request(`/api/feed?limit=${limit}`);
  return rows.map(adaptTrack);
}