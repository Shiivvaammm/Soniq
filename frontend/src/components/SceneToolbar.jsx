import { useSceneStore } from "../stores/sceneStore";
import { PRESET_LIST } from "../three/cameraPresets";

const pill = (active) =>
  `rounded-full px-3 py-1 text-xs transition ${
    active ? "bg-neon/15 text-neon" : "text-mute hover:text-ink"
  }`;

export default function SceneToolbar() {
  const preset = useSceneStore((s) => s.preset);
  const selectPreset = useSceneStore((s) => s.selectPreset);
  const quality = useSceneStore((s) => s.quality);
  const toggleQuality = useSceneStore((s) => s.toggleQuality);
  const reduceMotion = useSceneStore((s) => s.reduceMotion);
  const toggleReduceMotion = useSceneStore((s) => s.toggleReduceMotion);

  return (
    <div className="absolute left-3 right-3 top-3 flex flex-wrap items-start justify-between gap-2">
      <div
        role="group"
        aria-label="Camera view"
        className="flex flex-wrap gap-1 rounded-full border border-edge bg-void/70 p-1 backdrop-blur"
      >
        {PRESET_LIST.map(({ id, label }) => (
          <button
            key={id}
            onClick={() => selectPreset(id)}
            aria-pressed={preset === id}
            className={pill(preset === id)}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="flex gap-1 rounded-full border border-edge bg-void/70 p-1 backdrop-blur">
        <button
          onClick={toggleQuality}
          aria-label={`Graphics quality: ${quality}`}
          className={pill(false)}
        >
          Quality: {quality === "high" ? "High" : "Low"}
        </button>
        <button
          onClick={toggleReduceMotion}
          aria-pressed={reduceMotion}
          className={pill(reduceMotion)}
        >
          Reduce motion
        </button>
      </div>
    </div>
  );
}