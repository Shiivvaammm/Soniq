import { useState } from "react";
import { Link } from "react-router-dom";
import { Play, Pause, Disc3 } from "lucide-react";
import { usePlayerStore } from "../stores/playerStore";
import { formatTime } from "../utils/formatTime";
import AddToPlaylistButton from "./AddToPlaylistButton";
import HeartButton from "./HeartButton";

export default function TrackCard({ track, queue, index }) {
  const setQueueAndPlay = usePlayerStore((s) => s.setQueueAndPlay);
  const togglePlay = usePlayerStore((s) => s.togglePlay);
  // Selecting primitives means this card does NOT re-render on every timeupdate.
  const currentId = usePlayerStore((s) => s.queue[s.currentIndex]?.id);
  const isPlaying = usePlayerStore((s) => s.isPlaying);

  const [imgLoaded, setImgLoaded] = useState(false);
  const [imgSrc, setImgSrc] = useState(track.cover);

  const active = currentId === track.id;
  const showPause = active && isPlaying;

  const handlePlay = () => {
    if (active) togglePlay();
    else setQueueAndPlay(queue, index);
  };

  return (
    <div
      className={`group relative flex flex-col rounded-xl border p-3 transition duration-300 ${
        active
          ? "border-neon/70 bg-panel/95 shadow-[0_0_24px_rgba(0,229,255,0.16)]"
          : "border-edge bg-panel/75 hover:-translate-y-0.5 hover:border-neon/50 hover:bg-panel"
      }`}
    >
      <div className="relative">
        <button
          onClick={handlePlay}
          aria-label={`${showPause ? "Pause" : "Play"} ${track.title}`}
          className="relative block aspect-square w-full overflow-hidden rounded-lg bg-void"
        >
          {!imgLoaded && (
            <div className="skeleton-shimmer absolute inset-0" aria-hidden="true" />
          )}
          <img
            src={imgSrc}
            alt=""
            loading="lazy"
            onLoad={() => setImgLoaded(true)}
            onError={() => {
              if (imgSrc !== "/placeholder-cover.svg") {
                setImgSrc("/placeholder-cover.svg");
              }
              setImgLoaded(true);
            }}
            className={`h-full w-full object-cover transition duration-500 group-hover:scale-105 ${
              imgLoaded ? "opacity-100" : "opacity-0"
            }`}
          />

          <span
            className={`absolute inset-0 grid place-items-center bg-void/55 backdrop-blur-[2px] transition duration-200 ${
              active ? "opacity-100" : "opacity-0 group-hover:opacity-100 focus-within:opacity-100"
            }`}
          >
            <span
              className={`grid h-12 w-12 place-items-center rounded-full bg-neon text-void shadow-[0_0_20px_var(--color-neon)] transition-transform duration-200 group-hover:scale-105 ${
                showPause ? "scale-105" : ""
              }`}
            >
              {showPause ? <Pause size={20} /> : <Play size={20} className="translate-x-0.5" />}
            </span>
          </span>

          {active && (
            <span className="absolute bottom-2 left-2 inline-flex items-center gap-1 rounded-full bg-void/80 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-neon backdrop-blur">
              <Disc3 size={11} className={showPause ? "animate-spin" : ""} />
              {showPause ? "Playing" : "Paused"}
            </span>
          )}
        </button>

        {/* Siblings of the play button (a button can't contain buttons).
            Always visible, because touch screens have no hover. */}
        <div className="absolute right-2 top-2 flex gap-1">
          <HeartButton track={track} />
          <AddToPlaylistButton track={track} />
        </div>
      </div>

      <Link
        to={`/track/${track.id}`}
        className={`mt-3 block truncate text-sm font-medium transition-colors hover:text-neon ${
          active ? "text-neon" : "text-ink"
        }`}
      >
        {track.title}
      </Link>
      
      {track.artistId ? (
        <Link
          to={`/artist/${track.artistId}`}
          className="block truncate text-xs text-mute transition hover:text-neon hover:underline"
        >
          {track.artist}
        </Link>
      ) : (
       <p className="truncate text-xs text-mute">{track.artist}</p>
      )}

      {(track.genre || track.duration) && (
        <div className="mt-2 flex items-center justify-between gap-2 text-[11px] text-mute">
          {track.genre ? (
            <span className="truncate rounded-full border border-edge bg-void/60 px-2 py-0.5">
              {track.genre}
            </span>
          ) : (
            <span />
          )}
          {track.duration ? <span className="shrink-0 tabular-nums">{formatTime(track.duration)}</span> : null}
        </div>
      )}
    </div>
  );
}