import { Link } from "react-router-dom";
import { Disc3, Pause, Play } from "lucide-react";
import { usePlayerStore } from "../stores/playerStore";
import { formatTime } from "../utils/formatTime";
import AddToPlaylistButton from "./AddToPlaylistButton";
import HeartButton from "./HeartButton";

export default function TrackRow({ track, queue, index, children }) {
  const setQueueAndPlay = usePlayerStore((s) => s.setQueueAndPlay);
  const togglePlay = usePlayerStore((s) => s.togglePlay);
  // Primitive selectors, so rows don't re-render on every timeupdate.
  const currentId = usePlayerStore((s) => s.queue[s.currentIndex]?.id);
  const isPlaying = usePlayerStore((s) => s.isPlaying);

  const active = currentId === track.id;
  const showPause = active && isPlaying;

  const handlePlay = () => (active ? togglePlay() : setQueueAndPlay(queue, index));

  return (
    <li
      className={`group flex items-center gap-3 px-3 py-2.5 transition ${
        active ? "border-l-2 border-neon bg-neon/5" : "hover:bg-edge/30"
      }`}
    >
      <span className="grid w-6 shrink-0 place-items-center text-xs text-mute">
        {showPause ? (
          <Disc3 size={14} className="animate-spin text-neon" />
        ) : (
          <span className={active ? "font-medium text-neon" : ""}>{index + 1}</span>
        )}
      </span>

      <button
        onClick={handlePlay}
        aria-label={`${showPause ? "Pause" : "Play"} ${track.title}`}
        className="relative h-11 w-11 shrink-0 overflow-hidden rounded-lg border border-edge"
      >
        <img src={track.cover} alt="" className="h-full w-full object-cover" />
        <span
          className={`absolute inset-0 grid place-items-center bg-void/60 text-neon transition ${
            active ? "opacity-100" : "opacity-0 group-hover:opacity-100 focus-visible:opacity-100"
          }`}
        >
          {showPause ? <Pause size={16} /> : <Play size={16} className="translate-x-0.5" />}
        </span>
      </button>

      <div className="min-w-0 flex-1">
        <Link
          to={`/track/${track.id}`}
          className={`block truncate text-sm font-medium transition hover:text-neon ${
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
      </div>

      {track.duration ? (
        <span className="hidden pr-2 text-xs tabular-nums text-mute sm:inline">
          {formatTime(track.duration)}
        </span>
      ) : null}

      <HeartButton track={track} />
      <AddToPlaylistButton track={track} />
      {children}
    </li>
  );
}