import { useSearchParams } from "react-router-dom";
import { useTracks } from "../hooks/useTracks";
import { filterTracks } from "../utils/search";
import TrackGrid from "../components/TrackGrid";
import { Loading, ErrorState } from "../components/States";

export default function Search() {
  const [params] = useSearchParams();
  const { tracks, loading, error } = useTracks();
  const q = params.get("q") ?? "";
  const results = filterTracks(tracks, q);

  return (
    <div className="space-y-6">
      <h2 className="font-display text-2xl tracking-wider">Search</h2>

      {loading && <Loading label="Loading tracks" />}
      {error && <ErrorState message={error} />}

      {!loading && !error && (
        <>
          {!q.trim() && <p className="text-mute">Type in the search box to find tracks.</p>}
          {q.trim() && results.length === 0 && (
            <p className="text-mute">No results for “{q}”.</p>
          )}
          {results.length > 0 && (
            <>
              <p className="text-sm text-mute">
                {results.length} result{results.length === 1 ? "" : "s"}
              </p>
              <TrackGrid tracks={results} />
            </>
          )}
        </>
      )}
    </div>
  );
}