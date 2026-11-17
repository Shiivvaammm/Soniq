import { useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import { tracks } from "../data/tracks";
import { getGenres } from "../utils/search";
import TrackGrid from "../components/TrackGrid";

export default function Browse() {
  const [params, setParams] = useSearchParams();
  const genre = params.get("genre");
  const genres = useMemo(() => getGenres(tracks), []);
  const visible = genre ? tracks.filter((t) => t.genre === genre) : tracks;

  const chip = (active) =>
    `rounded-full border px-4 py-1.5 text-sm transition ${
      active
        ? "border-neon bg-neon/10 text-neon"
        : "border-edge text-mute hover:text-ink"
    }`;

  return (
    <div className="space-y-6">
      <h2 className="font-display text-2xl tracking-wider">Browse</h2>

      <div className="flex flex-wrap gap-2">
        <button onClick={() => setParams({})} className={chip(!genre)}>
          All
        </button>
        {genres.map((g) => (
          <button key={g} onClick={() => setParams({ genre: g })} className={chip(genre === g)}>
            {g}
          </button>
        ))}
      </div>

      <TrackGrid tracks={visible} />
    </div>
  );
}