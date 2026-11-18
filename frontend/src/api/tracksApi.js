import { request } from "./client";

const PLACEHOLDER_COVER = "/placeholder-cover.svg";

// The API's shape -> the flat shape every component already uses.
// This adapter is why no component needed to change.
export function adaptTrack(t) {
  return {
    id: t.id,
    title: t.title,
    artist: t.artist?.name ?? "Unknown artist",
    album: t.album?.title ?? "",
    genre: t.genre ?? "",
    duration: t.duration_seconds ?? null,
    license: t.license ?? "",
    sourceUrl: t.source_url ?? "",
    cover: t.cover_url ?? PLACEHOLDER_COVER,
    audio: t.stream_url, // protected: only plays for a logged-in user
  };
}

async function loadAll() {
  const items = [];
  let offset = 0;
  for (;;) {
    // The API caps a page at 100, so keep asking until we have everything.
    const page = await request(`/api/tracks?limit=100&offset=${offset}`);
    items.push(...page.items);
    offset += page.items.length;
    if (page.items.length === 0 || offset >= page.total) break;
  }
  return items.map(adaptTrack);
}

let cache = null;

// Cached after the first success. A failure is NOT cached, so retrying works.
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