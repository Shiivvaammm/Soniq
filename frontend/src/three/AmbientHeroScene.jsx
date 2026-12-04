import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas } from "@react-three/fiber";
import AudioDriver from "./visuals/AudioDriver";
import ReactiveBackground from "./visuals/ReactiveBackground";
import BassParticles from "./visuals/BassParticles";
import WaveLoop from "./visuals/WaveLoop";
import SceneBoundary from "./SceneBoundary";
import { isWebGLAvailable } from "./webgl";
import { usePlayerStore } from "../stores/playerStore";

export default function AmbientHeroScene() {
  const wrapRef = useRef(null);
  const [visible, setVisible] = useState(true);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const webgl = useMemo(() => isWebGLAvailable(), []);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => setVisible(entry.isIntersecting),
      { threshold: 0.05 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  if (!webgl) return null;

  return (
    <div
      ref={wrapRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 opacity-65"
    >
      <SceneBoundary resetKey="ambient-hero" fallback={null}>
        <Canvas
          frameloop={visible ? "always" : "never"}
          dpr={1}
          camera={{ position: [0, 1.4, 4.6], fov: 45 }}
        >
          <color attach="background" args={["#05060a"]} />
          <AudioDriver enabled={isPlaying} />
          <ReactiveBackground />
          <BassParticles count={600} />
          <WaveLoop />
        </Canvas>
      </SceneBoundary>
    </div>
  );
}