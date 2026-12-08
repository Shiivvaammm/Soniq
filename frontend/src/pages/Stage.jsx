import { Link } from "react-router-dom";
import { Disc3, Play, Pause, SkipBack, SkipForward, Sparkles } from "lucide-react";
import { useTracks } from "../hooks/useTracks";
import { usePlayerStore } from "../stores/playerStore";
import { formatTime } from "../utils/formatTime";
import SceneViewport from "../components/SceneViewport";
import HeartButton from "../components/HeartButton";
import AddToPlaylistButton from "../components/AddToPlaylistButton";
import { ErrorState, Loading } from "../components/States";
import ShareButton from "../components/ShareButton";

export default function Stage() {
  const { tracks, loading, error } = useTracks();
  const queue = usePlayerStore((s) => s.queue);
  const currentIndex = usePlayerStore((s) => s.currentIndex);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const setQueueAndPlay = usePlayerStore((s) => s.setQueueAndPlay);
  const togglePlay = usePlayerStore((s) => s.togglePlay);
  const next = usePlayerStore((s) => s.next);
  const previous = usePlayerStore((s) => s.previous);

  const activeTrack = queue[currentIndex] ?? null;
  const displayTrack = activeTrack ?? tracks[0] ?? null;

  if (loading && !displayTrack) return <Loading label="Preparing 3D Stage" />;
  if (error && !displayTrack) return <ErrorState message={error} />;
  if (!displayTrack) {
    return (
      <div className="glass-panel rounded-2xl p-8 text-center">
        <Disc3 size={32} className="mx-auto text-neon/70" />
        <h2 className="mt-3 font-display text-xl">No tracks available</h2>
        <Link to="/" className="mt-3 inline-block text-sm text-neon hover:underline">
          Back to Home
        </Link>
      </div>
    );
  }

  const isCurrentPlaying = Boolean(activeTrack) && isPlaying;

  const handlePlay = () => {
    if (activeTrack) {
      togglePlay();
    } else if (tracks.length > 0) {
      setQueueAndPlay(tracks, 0);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-neon/40 bg-neon/10 px-3 py-1 text-[11px] font-medium uppercase tracking-[0.22em] text-neon">
            <Sparkles size={12} />
            3D Stage
          </span>
          <span className="text-xs text-mute">
            {activeTrack
              ? isCurrentPlaying
                ? "Audio-reactive mode active"
                : "Paused"
              : "Previewing spotlight track"}
          </span>
        </div>

        <Link
          to={`/track/${displayTrack.id}`}
          className="text-xs text-mute transition hover:text-neon"
        >
          View track details →
        </Link>
      </div>

      <SceneViewport track={displayTrack} />

      <div className="glass-panel flex flex-col justify-between gap-4 rounded-2xl p-5 sm:flex-row sm:items-center">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="truncate font-display text-xl tracking-wide text-ink md:text-2xl">
              {displayTrack.title}
            </h2>
            {displayTrack.genre && (
              <span className="rounded-full border border-neon/30 bg-neon/10 px-2.5 py-0.5 text-xs text-neon">
                {displayTrack.genre}
              </span>
            )}
          </div>

          <p className="text-sm text-mute">
            {displayTrack.artistId ? (
              <Link
                to={`/artist/${displayTrack.artistId}`}
                className="hover:text-neon hover:underline"
              >
                {displayTrack.artist}
              </Link>
            ) : (
              displayTrack.artist
            )}
            {displayTrack.album && (
              <>
                {" · "}
                {displayTrack.albumId ? (
                  <Link
                    to={`/album/${displayTrack.albumId}`}
                    className="hover:text-neon hover:underline"
                  >
                    {displayTrack.album}
                  </Link>
                ) : (
                  displayTrack.album
                )}
              </>
            )}
            {displayTrack.duration ? ` · ${formatTime(displayTrack.duration)}` : ""}
          </p>

        </div>

        <div className="flex shrink-0 items-center gap-2.5">
          <HeartButton track={displayTrack} size={20} className="border border-edge" />
          <AddToPlaylistButton track={displayTrack} size={20} className="border border-edge" />
          <ShareButton
            title={`${displayTrack.title} — ${displayTrack.artist}`}
            text={`Listen to "${displayTrack.title}" by ${displayTrack.artist} on SONIQ`}
            url={`${window.location.origin}/track/${displayTrack.id}`}
            size={20}
          />

          {activeTrack && (
            <button
              onClick={previous}
              aria-label="Previous track"
              className="rounded-full border border-edge bg-void/60 p-2.5 text-mute transition hover:border-neon/50 hover:text-neon"
            >
              <SkipBack size={16} />
            </button>
          )}

          <button
            onClick={handlePlay}
            className="inline-flex items-center gap-2 rounded-full bg-neon px-6 py-2.5 font-medium text-void shadow-[0_0_18px_var(--color-neon)] transition hover:brightness-110"
          >
            {isCurrentPlaying ? <Pause size={18} /> : <Play size={18} className="translate-x-0.5" />}
            {isCurrentPlaying ? "Pause" : "Play"}
          </button>

          {activeTrack && (
            <button
              onClick={next}
              aria-label="Next track"
              className="rounded-full border border-edge bg-void/60 p-2.5 text-mute transition hover:border-neon/50 hover:text-neon"
            >
              <SkipForward size={16} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}