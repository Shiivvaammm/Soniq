import { useMemo } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Search as SearchIcon, Sparkles, X } from "lucide-react";
import { useTracks } from "../hooks/useTracks";
import { filterTracks, getGenres } from "../utils/search";
import TrackGrid from "../components/TrackGrid";
import { EmptyState, ErrorState, TrackGridSkeleton } from "../components/States";

export default function Search() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { tracks, loading, error } = useTracks();

  const q = params.get("q") ?? "";
  const results = useMemo(() => filterTracks(tracks, q), [tracks, q]);
  const genres = useMemo(() => getGenres(tracks), [tracks]);
  const artists = useMemo(
    () => [...new Set(tracks.map((t) => t.artist).filter(Boolean))].slice(0, 8),
    [tracks]
  );

  const quickSearch = (term) => navigate(`/search?q=${encodeURIComponent(term)}`);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl tracking-wider">Search</h2>
          <p className="text-sm text-mute">
            Find tracks by title, artist, album, or genre.
          </p>
        </div>

        {q.trim() && (
          <button
            onClick={() => navigate("/search")}
            className="inline-flex items-center gap-1.5 rounded-full border border-edge bg-panel px-3.5 py-1.5 text-xs text-mute transition hover:border-neon/50 hover:text-ink"
          >
            <X size={14} />
            Clear search
          </button>
        )}
      </div>

      {loading && <TrackGridSkeleton count={10} />}
      {error && <ErrorState message={error} />}

      {!loading && !error && (
        <>
          {!q.trim() ? (
            <div className="glass-panel space-y-6 rounded-2xl p-6">
              <div className="flex items-center gap-2 text-sm text-mute">
                <SearchIcon size={16} className="text-neon" />
                <span>Start typing in the search bar above, or jump in with a quick filter:</span>
              </div>

              {genres.length > 0 && (
                <div className="space-y-2.5">
                  <p className="flex items-center gap-1.5 text-xs uppercase tracking-widest text-mute">
                    <Sparkles size={13} className="text-magenta" />
                    Genres
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {genres.map((g) => (
                      <button
                        key={g}
                        onClick={() => quickSearch(g)}
                        className="rounded-full border border-edge bg-void/70 px-3.5 py-1.5 text-xs text-mute transition hover:border-neon/60 hover:bg-neon/10 hover:text-neon"
                      >
                        {g}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {artists.length > 0 && (
                <div className="space-y-2.5">
                  <p className="text-xs uppercase tracking-widest text-mute">Artists</p>
                  <div className="flex flex-wrap gap-2">
                    {artists.map((artist) => (
                      <button
                        key={artist}
                        onClick={() => quickSearch(artist)}
                        className="rounded-full border border-edge bg-void/70 px-3.5 py-1.5 text-xs text-ink transition hover:border-magenta/60 hover:bg-magenta/10 hover:text-magenta"
                      >
                        {artist}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : results.length === 0 ? (
            <EmptyState title={`No results for “${q}”`}>
              Try another keyword or{" "}
              <Link to="/browse" className="text-neon hover:underline">
                browse all tracks
              </Link>
              .
            </EmptyState>
          ) : (
            <div className="space-y-4">
              <p className="text-sm text-mute">
                Found <span className="text-ink">{results.length}</span>{" "}
                {results.length === 1 ? "result" : "results"} for{" "}
                <span className="text-neon">“{q}”</span>
              </p>
              <TrackGrid tracks={results} />
            </div>
          )}
        </>
      )}
    </div>
  );
}