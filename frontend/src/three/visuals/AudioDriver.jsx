import { useFrame } from "@react-three/fiber";
import { updateAudioData } from "../../audio/audioData";

// Negative priority = runs BEFORE the visuals each frame, so they always
// see fresh data. (It does not take over rendering; only positive priorities do.)
export default function AudioDriver({ enabled }) {
  useFrame((_, dt) => updateAudioData(Math.min(dt, 0.1), enabled), -10);
  return null;
}