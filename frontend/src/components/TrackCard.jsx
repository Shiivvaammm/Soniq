import { Play, Pause } from "lucide-react";
import { usePlayerStore } from "../stores/playerStore";

export default function TrackCard({ track, queue, index }) {
  const setQueueAndPlay = usePlayerStore((s) => s.setQueueAndPlay);
  const togglePlay = usePlayerStore((s) => s.togglePlay);
  // Selecting primitives means this card does NOT re-render on every timeupdate.
  const currentId = usePlayerStore((s) => s.queue[s.currentIndex]?.id);
  const isPlaying = usePlayerStore((s) => s.isPlaying);

  const active = currentId === track.id;
  const showPause = active && isPlaying;

  const handleClick = () => {
    if (active) togglePlay();
    else setQueueAndPlay(queue, index);
  };

  return (
    <button
      onClick={handleClick}
      className="group w-full rounded-lg border border-edge bg-panel p-3 text-left transition hover:border-neon/60"
    >
      <div className="relative aspect-square overflow-hidden rounded-md">
        <img src={track.cover} alt="" className="h-full w-full object-cover" />
        <div
          className={`absolute inset-0 grid place-items-center bg-void/50 transition ${
            active ? "opacity-100" : "opacity-0 group-hover:opacity-100"
          }`}
        >
          <span className="grid h-12 w-12 place-items-center rounded-full bg-neon text-void shadow-[0_0_18px_var(--color-neon)]">
            {showPause ? <Pause size={20} /> : <Play size={20} />}
          </span>
        </div>
      </div>
      <p className={`mt-3 truncate text-sm font-medium ${active ? "text-neon" : ""}`}>
        {track.title}
      </p>
      <p className="truncate text-xs text-mute">{track.artist}</p>
    </button>
  );
}