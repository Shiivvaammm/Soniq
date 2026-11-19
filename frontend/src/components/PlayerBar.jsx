import { Link } from "react-router-dom";
import { Play, Pause, SkipBack, SkipForward, Volume2, ListMusic } from "lucide-react";
import { usePlayerStore } from "../stores/playerStore";
import { useUiStore } from "../stores/uiStore";
import { formatTime } from "../utils/formatTime";
import HeartButton from "./HeartButton";

export default function PlayerBar() {
  const {
    queue, currentIndex, isPlaying, currentTime, duration, volume,error,
    togglePlay, next, previous, seek, setVolume,
  } = usePlayerStore();
  const queueOpen = useUiStore((s) => s.queueOpen);
  const toggleQueue = useUiStore((s) => s.toggleQueue);

  const track = queue[currentIndex];

  // Drop focus after dragging a slider so keyboard shortcuts keep working.
  const blurOnRelease = (e) => e.currentTarget.blur();

  return (
    <footer className="fixed bottom-0 left-0 right-0 z-10 border-t border-edge bg-panel/90 px-4 py-3 backdrop-blur">
      <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-3 md:grid-cols-[1fr_2fr_1fr] md:gap-4">
        {/* Now playing */}
        <div className="flex min-w-0 items-center gap-3">
          {track ? (
            <>
              <img src={track.cover} alt="" className="h-12 w-12 rounded object-cover" />
              <div className="min-w-0">
                <Link
                  to={`/track/${track.id}`}
                  className="block truncate text-sm font-medium hover:underline"
                >
                  {track.title}
                </Link>
                <p className="truncate text-xs text-mute">{track.artist}</p>
                {error && (
                  <p role="alert" className="truncate text-xs text-magenta">{error} Press play to retry.</p>
                )}
              </div>
              <HeartButton track={track} />
            </>
          ) : (
            <p className="text-sm text-mute">Nothing playing</p>
          )}
        </div>

        {/* Controls + seek */}
        <div className="flex flex-col items-center gap-2">
          <div className="flex items-center gap-5">
            <button onClick={previous} aria-label="Previous" className="text-mute hover:text-neon">
              <SkipBack size={20} />
            </button>
            <button
              onClick={togglePlay}
              aria-label={isPlaying ? "Pause" : "Play"}
              className="grid h-10 w-10 place-items-center rounded-full bg-neon text-void shadow-[0_0_16px_var(--color-neon)]"
            >
              {isPlaying ? <Pause size={18} /> : <Play size={18} />}
            </button>
            <button onClick={next} aria-label="Next" className="text-mute hover:text-neon">
              <SkipForward size={20} />
            </button>
            <button
              onClick={toggleQueue}
              aria-label="Toggle queue"
              aria-pressed={queueOpen}
              className={queueOpen ? "text-neon" : "text-mute hover:text-neon"}
            >
              <ListMusic size={20} />
            </button>
          </div>
          <div className="flex w-full items-center gap-2 text-xs text-mute">
            <span className="w-10 text-right">{formatTime(currentTime)}</span>
            <input
              type="range"
              min={0}
              max={duration || 0}
              step={0.1}
              value={currentTime}
              onChange={(e) => seek(Number(e.target.value))}
              onPointerUp={blurOnRelease}
              className="flex-1"
              aria-label="Seek"
            />
            <span className="w-10">{formatTime(duration)}</span>
          </div>
        </div>

        {/* Volume (hidden on phones: they use hardware volume) */}
        <div className="hidden items-center justify-end gap-2 md:flex">
          <Volume2 size={18} className="text-mute" />
          <input
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={volume}
            onChange={(e) => setVolume(Number(e.target.value))}
            onPointerUp={blurOnRelease}
            className="w-24"
            aria-label="Volume"
          />
        </div>
      </div>
    </footer>
  );
}