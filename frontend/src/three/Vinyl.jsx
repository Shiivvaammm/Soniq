import { useEffect, useMemo } from "react";
import { useTexture } from "@react-three/drei";
import { createGrooveTexture } from "./grooveTexture";

export default function Vinyl({ track }) {
  // useTexture suspends until the cover has loaded (handled by <Suspense> above us)
  const cover = useTexture(track.cover);
  const grooves = useMemo(() => createGrooveTexture(), []);
  useEffect(() => () => grooves.dispose(), [grooves]);

  return (
    <group position={[0, 0.495, 0]}>
      {/* Disc. Cylinder material slots: 0 = side, 1 = top, 2 = bottom */}
      <mesh>
        <cylinderGeometry args={[1.5, 1.5, 0.03, 128]} />
        <meshStandardMaterial attach="material-0" color="#0a0a0c" metalness={0.3} roughness={0.4} />
        <meshStandardMaterial attach="material-1" map={grooves} metalness={0.5} roughness={0.28} />
        <meshStandardMaterial attach="material-2" color="#0a0a0c" />
      </mesh>

      {/* Label showing the album artwork (sits a hair above the disc) */}
      <mesh position={[0, 0.002, 0]}>
        <cylinderGeometry args={[0.5, 0.5, 0.034, 64]} />
        <meshStandardMaterial attach="material-0" color="#222222" />
        <meshStandardMaterial attach="material-1" map={cover} roughness={0.6} />
        <meshStandardMaterial attach="material-2" color="#222222" />
      </mesh>

      {/* Spindle */}
      <mesh position={[0, 0.03, 0]}>
        <cylinderGeometry args={[0.03, 0.03, 0.1, 16]} />
        <meshStandardMaterial color="#c8ccd6" metalness={1} roughness={0.2} />
      </mesh>
    </group>
  );
}