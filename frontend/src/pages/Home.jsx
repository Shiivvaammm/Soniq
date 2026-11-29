import { useMemo } from "react";
import { Link } from "react-router-dom";
import { Play, Pause, Sparkles, Compass, Disc3 } from "lucide-react";
import { useTracks } from "../hooks/useTracks";
import { usePlayerStore } from "../stores/playerStore";
import { getGenres } from "../utils/search";
import TrackGrid from "../components/TrackGrid";
import { TrackGridSkeleton, ErrorState } from "../components/States";

export default function Home() {
  const { tracks, loading, error } = useTracks();
  const setQueueAndPlay = usePlayerStore((s) => s.setQueueAndPlay);
  const togglePlay = usePlayerStore((s) => s.togglePlay);
  const currentId = usePlayerStore((s) => s.queue[s.currentIndex]?.id);
  const isPlaying = usePlayerStore((s) => s.isPlaying);

  const genres = useMemo(() => getGenres(tracks), [tracks]);
  const featured = tracks[0];
  const featuredActive = featured && currentId === featured.id;
  const featuredPlaying = featuredActive && isPlaying;

  const handleFeaturedPlay = () => {
    if (!featured) return;
    if (featuredActive) togglePlay();
    else setQueueAndPlay(tracks, 0);
  };

  return (
    <div className="space-y-10">
      {/* Hero Spotlight */}
      <section className="glass-panel relative overflow-hidden rounded-2xl p-6 md:p-8">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-neon/10 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 left-1/3 h-56 w-56 rounded-full bg-magenta/10 blur-3xl"
        />

        <div className="relative flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="max-w-xl space-y-3">
            <p className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.28em] text-magenta">
              <Sparkles size={14} />
              Immersive 3D Audio
            </p>
            <h2 className="font-display text-3xl leading-tight tracking-wide md:text-4xl">
              Feel every beat in <span className="text-neon">3D</span>
            </h2>
            <p className="text-sm leading-relaxed text-mute md:text-base">
              Stream music powered by a real-time Web Audio visualiser. Drop the needle on any
              track to watch the vinyl, tonearm, and room react to every frequency.
            </p>

            {featured && (
              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  onClick={handleFeaturedPlay}
                  className="inline-flex items-center gap-2 rounded-full bg-neon px-5 py-2.5 text-sm font-medium text-void shadow-[0_0_20px_rgba(0,229,255,0.4)] transition hover:brightness-110"
                >
                  {featuredPlaying ? <Pause size={16} /> : <Play size={16} />}
                  {featuredPlaying ? "Pause Spotlight" : `Play "${featured.title}"`}
                </button>
                <Link
                  to={`/track/${featured.id}`}
                  className="inline-flex items-center gap-2 rounded-full border border-edge bg-void/60 px-5 py-2.5 text-sm text-ink transition hover:border-neon/60 hover:text-neon"
                >
                  <Disc3 size={16} />
                  Open 3D Deck
                </Link>
              </div>
            )}
          </div>

          {featured && (
            <Link
              to={`/track/${featured.id}`}
              className="group flex items-center gap-4 rounded-xl border border-edge bg-void/60 p-3 transition hover:border-neon/60 lg:w-80"
            >
              <img
                src={featured.cover}
                alt=""
                className="h-20 w-20 shrink-0 rounded-lg object-cover transition duration-300 group-hover:scale-105"
              />
              <div className="min-w-0">
                <p className="text-[11px] uppercase tracking-wider text-neon">Now Featured</p>
                <p className="mt-0.5 truncate font-medium text-ink">{featured.title}</p>
                <p className="truncate text-xs text-mute">{featured.artist}</p>
                {featured.genre && (
                  <span className="mt-1.5 inline-block rounded-full border border-edge px-2 py-0.5 text-[10px] text-mute">
                    {featured.genre}
                  </span>
                )}
              </div>
            </Link>
          )}
        </div>
      </section>

      {/* Quick Genre Discovery */}
      {!loading && !error && genres.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="flex items-center gap-2 font-display text-sm uppercase tracking-widest text-mute">
              <Compass size={15} className="text-neon" />
              Explore Genres
            </h3>
            <Link to="/browse" className="text-xs text-neon hover:underline">
              View all
            </Link>
          </div>
          <div className="flex flex-wrap gap-2">
            {genres.map((g) => (
              <Link
                key={g}
                to={`/browse?genre=${encodeURIComponent(g)}`}
                className="rounded-full border border-edge bg-panel/70 px-3.5 py-1.5 text-xs text-mute transition hover:border-neon/60 hover:bg-neon/10 hover:text-neon"
              >
                {g}
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Main Catalog */}
      <section className="space-y-4">
        <div className="flex items-baseline justify-between">
          <h3 className="font-display text-lg tracking-wider">All Tracks</h3>
          {!loading && !error && (
            <span className="text-xs text-mute">{tracks.length} tracks</span>
          )}
        </div>
        {loading && <TrackGridSkeleton count={10} />}
        {error && <ErrorState message={error} />}
        {!loading && !error && <TrackGrid tracks={tracks} />}
      </section>
    </div>
  );
}