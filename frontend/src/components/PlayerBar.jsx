import { Link, useLocation } from "react-router-dom";
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  ListMusic,
  Disc3,
  Shuffle,
  Repeat,
  Repeat1,
} from "lucide-react";
import { usePlayerStore } from "../stores/playerStore";
import { useUiStore } from "../stores/uiStore";
import { formatTime } from "../utils/formatTime";
import HeartButton from "./HeartButton";
import VolumeControl from "./VolumeControl";

export default function PlayerBar() {
  const {
    queue,
    currentIndex,
    isPlaying,
    currentTime,
    duration,
    error,
    shuffle,
    repeat,
    togglePlay,
    next,
    previous,
    seek,
    toggleShuffle,
    cycleRepeat,
  } = usePlayerStore();
  const queueOpen = useUiStore((s) => s.queueOpen);
  const toggleQueue = useUiStore((s) => s.toggleQueue);
  const { pathname } = useLocation();
  const onStage = pathname === "/stage";

  const track = queue[currentIndex];
  const progress = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  // Drop focus after dragging a slider so keyboard shortcuts keep working.
  const blurOnRelease = (e) => e.currentTarget.blur();

  return (
    <footer className="fixed bottom-0 left-0 right-0 z-20 border-t border-edge bg-panel/90 px-4 py-3 backdrop-blur-xl">
      <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-3 md:grid-cols-[1fr_2fr_1fr] md:gap-4">
        {/* Now playing */}
        <div className="flex min-w-0 items-center gap-3">
          {track ? (
            <>
              <Link to={`/track/${track.id}`} className="shrink-0">
                <img
                  src={track.cover}
                  alt=""
                  className="h-12 w-12 rounded-lg border border-edge object-cover transition hover:border-neon/60"
                />
              </Link>
              <div className="min-w-0">
                <Link
                  to={`/track/${track.id}`}
                  className="block truncate text-sm font-medium text-ink transition hover:text-neon"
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

                {error && (
                  <p role="alert" className="truncate text-xs text-magenta">
                    {error} Press play to retry.
                  </p>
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
          <div className="flex items-center gap-4 sm:gap-5">
            <button
              onClick={toggleShuffle}
              aria-label="Toggle shuffle"
              aria-pressed={shuffle}
              title={shuffle ? "Shuffle on" : "Shuffle off"}
              className={`transition ${shuffle ? "text-neon" : "text-mute hover:text-neon"}`}
            >
              <Shuffle size={17} />
            </button>
            <button
              onClick={previous}
              aria-label="Previous"
              className="text-mute transition hover:text-neon"
            >
              <SkipBack size={20} />
            </button>
            <button
              onClick={togglePlay}
              aria-label={isPlaying ? "Pause" : "Play"}
              className="grid h-10 w-10 place-items-center rounded-full bg-neon text-void shadow-[0_0_18px_var(--color-neon)] transition hover:scale-105"
            >
              {isPlaying ? <Pause size={18} /> : <Play size={18} className="translate-x-0.5" />}
            </button>
            <button
              onClick={() => next(false)}
              aria-label="Next"
              className="text-mute transition hover:text-neon"
            >
              <SkipForward size={20} />
            </button>
            <button
              onClick={cycleRepeat}
              aria-label={`Repeat: ${repeat}`}
              title={`Repeat: ${repeat}`}
              className={`transition ${repeat !== "off" ? "text-neon" : "text-mute hover:text-neon"}`}
            >
              {repeat === "one" ? <Repeat1 size={18} /> : <Repeat size={18} />}
            </button>
            <button
              onClick={toggleQueue}
              aria-label="Toggle queue"
              aria-pressed={queueOpen}
              className={`transition ${queueOpen ? "text-neon" : "text-mute hover:text-neon"}`}
            >
              <ListMusic size={20} />
            </button>
            <Link
              to={onStage ? "/" : "/stage"}
              aria-label={onStage ? "Exit 3D Stage" : "Open 3D Stage"}
              title={onStage ? "Exit 3D Stage" : "Open 3D Stage"}
              className={`transition ${onStage ? "text-magenta" : "text-mute hover:text-neon"}`}
            >
              <Disc3 size={20} className={isPlaying && !onStage ? "animate-spin" : ""} />
            </Link>
          </div>
          <div className="flex w-full items-center gap-2.5 text-xs text-mute">
            <span className="w-10 text-right tabular-nums">{formatTime(currentTime)}</span>
            <input
              type="range"
              min={0}
              max={duration || 0}
              step={0.1}
              value={currentTime}
              onChange={(e) => seek(Number(e.target.value))}
              onPointerUp={blurOnRelease}
              style={{ "--fill": `${progress}%` }}
              className="fill-slider flex-1"
              aria-label="Seek"
            />
            <span className="w-10 tabular-nums">{formatTime(duration)}</span>
          </div>
        </div>

        {/* Volume (hidden on phones: they use hardware volume) */}
        <div className="hidden items-center justify-end md:flex">
          <VolumeControl />
        </div>
      </div>
    </footer>
  );
}