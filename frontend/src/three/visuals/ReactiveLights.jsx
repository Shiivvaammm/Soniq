import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Color } from "three";
import { audioData } from "../../audio/audioData";
import { useSceneStore } from "../../stores/sceneStore";

const CYAN = new Color("#00e5ff");
const MAGENTA = new Color("#ff2bd6");

export default function ReactiveLights() {
  const light = useRef();

  useFrame(() => {
    const motion = useSceneStore.getState().reduceMotion ? 0.35 : 1;
    const l = light.current;
    // Brightness follows bass; each beat adds a pulse
    l.intensity = 4 + audioData.bass * 30 + audioData.beat * 20 * motion;
    // Colour slides from cyan toward magenta with the mids and on beats
    l.color.copy(CYAN).lerp(MAGENTA, Math.min(1, audioData.mid * 1.5 + audioData.beat * 0.3));
  });

  return <pointLight ref={light} position={[0, 3.2, 0]} distance={14} decay={2} />;
}