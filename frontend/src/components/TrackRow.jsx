import { Link } from "react-router-dom";
import { Pause, Play } from "lucide-react";
import { usePlayerStore } from "../stores/playerStore";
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
    <li className="group flex items-center gap-3 p-2 hover:bg-edge/30">
      <span className="w-6 shrink-0 text-center text-xs text-mute">{index + 1}</span>

      <button
        onClick={handlePlay}
        aria-label={`${showPause ? "Pause" : "Play"} ${track.title}`}
        className="relative h-11 w-11 shrink-0 overflow-hidden rounded"
      >
        <img src={track.cover} alt="" className="h-full w-full object-cover" />
        <span
          className={`absolute inset-0 grid place-items-center bg-void/60 text-neon transition ${
            active ? "opacity-100" : "opacity-0 group-hover:opacity-100 focus-visible:opacity-100"
          }`}
        >
          {showPause ? <Pause size={16} /> : <Play size={16} />}
        </span>
      </button>

      <div className="min-w-0 flex-1">
        <Link
          to={`/track/${track.id}`}
          className={`block truncate text-sm font-medium hover:underline ${active ? "text-neon" : ""}`}
        >
          {track.title}
        </Link>
        <p className="truncate text-xs text-mute">{track.artist}</p>
      </div>

      <HeartButton track={track} />
      <AddToPlaylistButton track={track} />
      {children}
    </li>
  );
}