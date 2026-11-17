export function filterTracks(tracks, query) {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  return tracks.filter((t) =>
    [t.title, t.artist, t.album, t.genre].some((field) =>
      (field ?? "").toLowerCase().includes(q)
    )
  );
}

export function getGenres(tracks) {
  return [...new Set(tracks.map((t) => t.genre).filter(Boolean))].sort();
}