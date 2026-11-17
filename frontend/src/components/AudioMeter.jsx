import { useEffect, useRef } from "react";
import { audioData } from "../audio/audioData";

const ROWS = ["bass", "mid", "treble"];

export default function AudioMeter() {
  const bars = useRef({});
  const beatDot = useRef(null);

  useEffect(() => {
    let raf;
    const tick = () => {
      for (const name of ROWS) {
        const el = bars.current[name];
        if (el) el.style.transform = `scaleX(${audioData[name]})`;
      }
      if (beatDot.current) beatDot.current.style.opacity = String(audioData.beat);
      raf = requestAnimationFrame(tick);
    };
    tick();
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute bottom-2 right-3 flex items-center gap-3 rounded-md border border-edge bg-void/70 px-2 py-1.5 text-[10px] uppercase tracking-wider text-mute backdrop-blur"
    >
      <div className="space-y-1">
        {ROWS.map((name) => (
          <div key={name} className="flex items-center gap-2">
            <span className="w-10">{name}</span>
            <div className="h-1 w-16 overflow-hidden rounded-full bg-edge">
              <div
                ref={(el) => (bars.current[name] = el)}
                className="h-full w-full origin-left bg-neon"
                style={{ transform: "scaleX(0)" }}
              />
            </div>
          </div>
        ))}
      </div>
      <div className="flex flex-col items-center gap-1">
        <span
          ref={beatDot}
          className="h-3 w-3 rounded-full bg-magenta shadow-[0_0_10px_var(--color-magenta)]"
          style={{ opacity: 0 }}
        />
        <span>beat</span>
      </div>
    </div>
  );
}