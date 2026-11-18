import { useFrame } from "@react-three/fiber";
import { updateAudioData } from "../../audio/audioData";

export default function AudioDriver({ enabled }) {
  useFrame((_, dt) => updateAudioData(Math.min(dt, 0.1), enabled), -10);
  return null;
}