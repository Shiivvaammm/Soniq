import { Volume1, Volume2, VolumeX } from "lucide-react";
import { usePlayerStore } from "../stores/playerStore";
import { stepVolume, volumeLevel } from "../utils/volume";

const ICONS = { muted: VolumeX, low: Volume1, high: Volume2 };
const THUMB = 14; // px; must match the thumb size in the CSS

const ARROW_STEPS = { ArrowRight: 0.05, ArrowUp: 0.05, ArrowLeft: -0.05, ArrowDown: -0.05 };

export default function VolumeControl() {
  const volume = usePlayerStore((s) => s.volume);
  const setVolume = usePlayerStore((s) => s.setVolume);
  const toggleMute = usePlayerStore((s) => s.toggleMute);

  const level = volumeLevel(volume);
  const Icon = ICONS[level];
  const muted = level === "muted";
  const percent = Math.round(volume * 100);

  // The browser's default arrow-key step is 1%, which is painfully slow. Use 5%.
  const onKeyDown = (e) => {
    const delta = ARROW_STEPS[e.key];
    if (delta === undefined) return;
    e.preventDefault();
    setVolume(stepVolume(volume, delta));
  };

  return (
    <div className="flex items-center gap-1">
      <button
        type="button"
        onClick={toggleMute}
        aria-label={muted ? "Unmute" : "Mute"}
        aria-pressed={muted}
        className={`grid h-8 w-8 place-items-center rounded-full transition hover:bg-edge/60 ${
          muted ? "text-magenta" : "text-mute hover:text-neon"
        }`}
      >
        <Icon size={18} />
      </button>

      <div className="group relative w-28 py-3">
        <input
          type="range"
          min={0}
          max={1}
          step={0.01}
          value={volume}
          onChange={(e) => setVolume(Number(e.target.value))}
          onKeyDown={onKeyDown}
          // Let go of focus after a mouse drag so the Space/N/P shortcuts keep working.
          onPointerUp={(e) => e.currentTarget.blur()}
          aria-label="Volume"
          aria-valuetext={`${percent}%`}
          className="fill-slider w-full"
          style={{ "--fill": `${percent}%` }}
        />

        {/* Percentage bubble, following the thumb */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute bottom-full -translate-x-1/2 rounded border border-edge bg-void px-1.5 py-0.5 text-[10px] tabular-nums text-neon opacity-0 shadow transition-opacity group-focus-within:opacity-100 group-hover:opacity-100"
          style={{ left: `calc(${percent}% + ${(0.5 - volume) * THUMB}px)` }}
        >
          {percent}
        </span>
      </div>
    </div>
  );
}