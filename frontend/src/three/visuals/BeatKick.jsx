import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { audioData } from "../../audio/audioData";
import { useSceneStore } from "../../stores/sceneStore";

export default function BeatKick() {
  const camera = useThree((s) => s.camera);
  const baseFov = useRef(null);

  useFrame(() => {
    if (baseFov.current === null) baseFov.current = camera.fov;
    const reduce = useSceneStore.getState().reduceMotion;
    // A narrower field of view = a quick, gentle zoom-in on each beat
    const target = baseFov.current - (reduce ? 0 : audioData.beat * 1.6);
    if (Math.abs(camera.fov - target) > 0.001) {
      camera.fov = target;
      camera.updateProjectionMatrix();
    }
  });

  useEffect(
    () => () => {
      if (baseFov.current !== null) {
        camera.fov = baseFov.current;
        camera.updateProjectionMatrix();
      }
    },
    [camera]
  );

  return null;
}