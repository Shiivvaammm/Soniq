import { Link } from "react-router-dom";
import { Play, Pause } from "lucide-react";
import { usePlayerStore } from "../stores/playerStore";
import AddToPlaylistButton from "./AddToPlaylistButton";
import HeartButton from "./HeartButton";

export default function TrackCard({ track, queue, index }) {
  const setQueueAndPlay = usePlayerStore((s) => s.setQueueAndPlay);
  const togglePlay = usePlayerStore((s) => s.togglePlay);
  // Selecting primitives means this card does NOT re-render on every timeupdate.
  const currentId = usePlayerStore((s) => s.queue[s.currentIndex]?.id);
  const isPlaying = usePlayerStore((s) => s.isPlaying);

  const active = currentId === track.id;
  const showPause = active && isPlaying;

  const handlePlay = () => {
    if (active) togglePlay();
    else setQueueAndPlay(queue, index);
  };

  return (
    <div className="group rounded-lg border border-edge bg-panel p-3 transition hover:border-neon/60">
      <div className="relative">
        <button
          onClick={handlePlay}
          aria-label={`${showPause ? "Pause" : "Play"} ${track.title}`}
          className="relative block aspect-square w-full overflow-hidden rounded-md"
        >
          <img src={track.cover} alt="" className="h-full w-full object-cover" />
          <span
            className={`absolute inset-0 grid place-items-center bg-void/50 transition ${
              active ? "opacity-100" : "opacity-0 group-hover:opacity-100 focus-within:opacity-100"
            }`}
          >
            <span className="grid h-12 w-12 place-items-center rounded-full bg-neon text-void shadow-[0_0_18px_var(--color-neon)]">
              {showPause ? <Pause size={20} /> : <Play size={20} />}
            </span>
          </span>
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
        className={`mt-3 block truncate text-sm font-medium hover:underline ${active ? "text-neon" : ""}`}
      >
        {track.title}
      </Link>
      <p className="truncate text-xs text-mute">{track.artist}</p>
    </div>
  );
}