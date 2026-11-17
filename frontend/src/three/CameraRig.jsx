import { useEffect, useLayoutEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { MathUtils, Vector3 } from "three";
import { PRESETS, INTRO_POSITION } from "./cameraPresets";
import { useSceneStore } from "../stores/sceneStore";

const SPEED = 3.5; // higher = snappier glide

function dampVec(v, goal, dt) {
  v.x = MathUtils.damp(v.x, goal.x, SPEED, dt);
  v.y = MathUtils.damp(v.y, goal.y, SPEED, dt);
  v.z = MathUtils.damp(v.z, goal.z, SPEED, dt);
}

export default function CameraRig() {
  const camera = useThree((s) => s.camera);
  const controls = useThree((s) => s.controls); // set by <OrbitControls makeDefault />
  const nonce = useSceneStore((s) => s.presetNonce);

  const goalPosition = useRef(new Vector3());
  const goalTarget = useRef(new Vector3());
  const animating = useRef(false);
  const introPlayed = useRef(false);

  // Runs on mount (intro) and whenever a preset button is pressed.
  useLayoutEffect(() => {
    if (!controls) return;
    const { preset, reduceMotion } = useSceneStore.getState();
    const view = PRESETS[preset];
    goalPosition.current.set(...view.position);
    goalTarget.current.set(...view.target);

    if (reduceMotion) {
      // Jump instantly, no intro, no glide.
      camera.position.copy(goalPosition.current);
      controls.target.copy(goalTarget.current);
      controls.update();
      animating.current = false;
      introPlayed.current = true;
      return;
    }

    if (!introPlayed.current) {
      introPlayed.current = true;
      camera.position.set(...INTRO_POSITION);
    }
    animating.current = true;
  }, [camera, controls, nonce]);

  // If the user grabs the scene mid-glide, hand control straight back.
  useEffect(() => {
    if (!controls) return;
    const stop = () => {
      animating.current = false;
    };
    controls.addEventListener("start", stop);
    return () => controls.removeEventListener("start", stop);
  }, [controls]);

  useFrame((_, dt) => {
    if (!animating.current || !controls) return;

    dampVec(camera.position, goalPosition.current, dt);
    dampVec(controls.target, goalTarget.current, dt);
    controls.update();

    if (
      camera.position.distanceTo(goalPosition.current) < 0.01 &&
      controls.target.distanceTo(goalTarget.current) < 0.01
    ) {
      animating.current = false;
    }
  });

  return null;
}