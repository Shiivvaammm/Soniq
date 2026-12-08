import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { useTracks } from "../hooks/useTracks";
import { usePlayerStore } from "../stores/playerStore";
import { getGenres } from "../utils/search";
import TrackGrid from "../components/TrackGrid";
import { TrackGridSkeleton, ErrorState } from "../components/States";
import { lazy, Suspense, useEffect, useMemo, useState } from "react";
import { Play, Pause, Sparkles, Compass, Disc3, Flame, Radio, UserCheck } from "lucide-react";
import { fetchFeed } from "../api/tracksApi";
import { useAuthStore } from "../stores/authStore";

export default function Home() {
  const { tracks, loading, error } = useTracks();
  const setQueueAndPlay = usePlayerStore((s) => s.setQueueAndPlay);
  const togglePlay = usePlayerStore((s) => s.togglePlay);
  const currentId = usePlayerStore((s) => s.queue[s.currentIndex]?.id);
  const isPlaying = usePlayerStore((s) => s.isPlaying);

  const AmbientHeroScene = lazy(() => import("../three/AmbientHeroScene"));

  const genres = useMemo(() => getGenres(tracks), [tracks]);

  const authStatus = useAuthStore((s) => s.status);
  const [feed, setFeed] = useState([]);

  useEffect(() => {
    if (authStatus !== "authenticated") return;
    let cancelled = false;
    fetchFeed(10)
      .then((rows) => !cancelled && setFeed(rows))
     .catch(() => {});
    return () => {
     cancelled = true;
    };
  }, [authStatus]);

  const trending = useMemo(
    () =>
      [...tracks]
        .sort((a, b) => (b.playCount ?? 0) - (a.playCount ?? 0))
        .slice(0, 5),
    [tracks]
  );

  const quickPicks = useMemo(() => tracks.slice(0, 6), [tracks]);

  const featured = trending[0] ?? tracks[0];
  const featuredIndex = featured ? tracks.findIndex((t) => t.id === featured.id) : -1;
  const featuredActive = featured && currentId === featured.id;
  const featuredPlaying = featuredActive && isPlaying;

  const handleFeaturedPlay = () => {
    if (!featured || featuredIndex < 0) return;
    if (featuredActive) togglePlay();
    else setQueueAndPlay(tracks, featuredIndex);
  };

  return (
    <div className="space-y-10">
      {/* Studio Hero Stage */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="glass-panel relative overflow-hidden rounded-2xl p-6 md:p-9"
      >
        <Suspense fallback={null}>
          <AmbientHeroScene />
        </Suspense>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-neon/15 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-28 left-1/3 h-64 w-64 rounded-full bg-magenta/15 blur-3xl"
        />

        <div className="relative flex flex-col justify-between gap-8 lg:flex-row lg:items-center">
          <div className="max-w-xl space-y-4">
            <div className="flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-magenta/40 bg-magenta/10 px-3 py-1 text-[11px] font-medium uppercase tracking-[0.22em] text-magenta">
                <Sparkles size={12} />
                Immersive 3D Audio
              </span>
              {!loading && tracks.length > 0 && (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-edge bg-void/60 px-3 py-1 text-[11px] text-mute">
                  <Radio size={12} className="text-neon" />
                  {tracks.length} Tracks · {genres.length} Genres
                </span>
              )}
            </div>

            <h2 className="font-display text-3xl leading-tight tracking-wide md:text-5xl">
              Feel every beat in{" "}
              <span className="bg-gradient-to-r from-neon to-magenta bg-clip-text text-transparent">
                3D
              </span>
            </h2>

            <p className="text-sm leading-relaxed text-mute md:text-base">
              Stream high-energy tracks powered by a real-time Web Audio visualiser. Drop the
              needle on any record and watch the turntable, particles, and lighting react live.
            </p>

            {featured && (
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  onClick={handleFeaturedPlay}
                  className="inline-flex items-center gap-2 rounded-full bg-neon px-6 py-2.5 text-sm font-semibold text-void shadow-[0_0_24px_rgba(0,229,255,0.45)] transition hover:scale-[1.02] hover:brightness-110"
                >
                  {featuredPlaying ? <Pause size={16} /> : <Play size={16} className="translate-x-0.5" />}
                  {featuredPlaying ? "Pause Spotlight" : `Play "${featured.title}"`}
                </button>
                <Link
                  to={`/track/${featured.id}`}
                  className="inline-flex items-center gap-2 rounded-full border border-edge bg-void/70 px-5 py-2.5 text-sm text-ink transition hover:border-neon/60 hover:text-neon"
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
              className="group relative flex items-center gap-4 rounded-2xl border border-edge bg-void/75 p-4 backdrop-blur transition hover:border-neon/60 hover:shadow-[0_0_28px_rgba(0,229,255,0.16)] lg:w-96"
            >
              <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-xl border border-edge">
                <img
                  src={featured.cover}
                  alt=""
                  className="h-full w-full object-cover transition duration-500 group-hover:scale-110"
                />
                <span className="absolute inset-0 bg-gradient-to-t from-void/60 via-transparent to-transparent" />
              </div>
              <div className="min-w-0 space-y-1">
                <p className="text-[10px] font-semibold uppercase tracking-[0.25em] text-neon">
                  Spotlight Track
                </p>
                <p className="truncate font-display text-base text-ink group-hover:text-neon">
                  {featured.title}
                </p>
                <p className="truncate text-xs text-mute">{featured.artist}</p>
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  {featured.genre && (
                    <span className="rounded-full border border-edge bg-panel px-2 py-0.5 text-[10px] text-mute">
                      {featured.genre}
                    </span>
                  )}
                  <span className="text-[10px] text-magenta">Launch 3D →</span>
                </div>
              </div>
            </Link>
          )}
        </div>
      </motion.section>

      {/* Quick Picks Strip */}
      {!loading && !error && quickPicks.length > 0 && (
        <section className="space-y-3">
          <h3 className="font-display text-sm uppercase tracking-widest text-mute">
            Quick Picks
          </h3>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {quickPicks.map((track) => {
              const idx = tracks.findIndex((t) => t.id === track.id);
              const active = currentId === track.id;
              const playing = active && isPlaying;
              return (
                <div
                  key={track.id}
                  className={`group flex items-center justify-between gap-3 rounded-xl border p-2.5 transition ${
                    active
                      ? "border-neon/60 bg-neon/10"
                      : "border-edge bg-panel/70 hover:border-neon/40 hover:bg-panel"
                  }`}
                >
                  <button
                    onClick={() => (active ? togglePlay() : setQueueAndPlay(tracks, idx))}
                    className="flex min-w-0 flex-1 items-center gap-3 text-left"
                  >
                    <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg">
                      <img src={track.cover} alt="" className="h-full w-full object-cover" />
                      <span
                        className={`absolute inset-0 grid place-items-center bg-void/60 transition ${
                          active ? "opacity-100" : "opacity-0 group-hover:opacity-100"
                        }`}
                      >
                        {playing ? (
                          <Pause size={16} className="text-neon" />
                        ) : (
                          <Play size={16} className="translate-x-0.5 text-neon" />
                        )}
                      </span>
                    </div>
                    <div className="min-w-0">
                      <p className={`truncate text-sm font-medium ${active ? "text-neon" : "text-ink"}`}>
                        {track.title}
                      </p>
                      <p className="truncate text-xs text-mute">{track.artist}</p>
                    </div>
                  </button>
                  <Link
                    to={`/track/${track.id}`}
                    aria-label={`Open 3D view for ${track.title}`}
                    className="shrink-0 rounded-lg p-2 text-mute transition hover:bg-void/60 hover:text-neon"
                  >
                    <Disc3 size={16} />
                  </Link>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Explore Genres */}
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
                className="rounded-full border border-edge bg-panel/70 px-4 py-1.5 text-xs font-medium text-mute transition hover:border-neon/60 hover:bg-neon/10 hover:text-neon hover:shadow-[0_0_12px_rgba(0,229,255,0.18)]"
              >
                {g}
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Personalised Feed */}
      {authStatus === "authenticated" && feed.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center gap-2">
            <UserCheck size={18} className="text-neon" />
            <h3 className="font-display text-lg tracking-wider">From Artists You Follow</h3>
          </div>
          <TrackGrid tracks={feed} />
        </section>
      )}

      {/* Trending / Most Played */}
      {!loading && !error && trending.some((t) => (t.playCount ?? 0) > 0) && (
        <section className="space-y-4">
          <div className="flex items-center gap-2">
            <Flame size={18} className="text-magenta" />
            <h3 className="font-display text-lg tracking-wider">Trending Now</h3>
          </div>
          <TrackGrid tracks={trending} />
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