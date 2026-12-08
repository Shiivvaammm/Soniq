import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Color } from "three";
import { audioData } from "../../audio/audioData";
import { useSceneStore } from "../../stores/sceneStore";

const PALETTES = {
  ambient: ["#00e5ff", "#6366f1"],
  jazz: ["#38bdf8", "#818cf8"],
  "lo-fi": ["#00e5ff", "#8b5cf6"],
  blues: ["#38bdf8", "#2563eb"],
  rock: ["#ff3b5c", "#ff2bd6"],
  "classic rock": ["#ff5533", "#ff2bd6"],
  pop: ["#a855f7", "#00e5ff"],
  "hip-hop": ["#c026d3", "#00e5ff"],
  "soul-rnb": ["#ec4899", "#8b5cf6"],
  default: ["#00e5ff", "#ff2bd6"],
};

export default function ReactiveLights({ genre = "" }) {
  const light = useRef();

  const [primary, secondary] = useMemo(() => {
    const key = genre.trim().toLowerCase();
    const [a, b] = PALETTES[key] ?? PALETTES.default;
    return [new Color(a), new Color(b)];
  }, [genre]);

  useFrame(() => {
    const motion = useSceneStore.getState().reduceMotion ? 0.35 : 1;
    const l = light.current;
    // Brightness follows bass; each beat adds a pulse
    l.intensity = 4 + audioData.bass * 30 + audioData.beat * 20 * motion;
    // Colour slides from primary toward secondary with the mids and on beats
    l.color.copy(primary).lerp(secondary, Math.min(1, audioData.mid * 1.5 + audioData.beat * 0.3));
  });

  return <pointLight ref={light} position={[0, 3.2, 0]} distance={14} decay={2} />;
}