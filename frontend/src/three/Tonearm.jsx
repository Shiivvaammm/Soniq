import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { MathUtils } from "three";
import { usePlayerStore } from "../stores/playerStore";
import { audioData } from "../audio/audioData";

// Arm pivot, back-right of the platter (the record centre is at x=0, z=0)
const PIVOT = [1.8, 0.62, -1.1];

// Angle at which the arm points straight at the record centre
const CENTER_ANGLE = Math.atan2(PIVOT[2], -PIVOT[0]);

// Offsets from that angle (radians), tuned for an arm length of ~2 units:
const OUTER = 0.69; // stylus on the outermost groove (~1.4 from centre)
const INNER = 0.31; // stylus on the innermost groove (~0.65 from centre)
const REST = 0.96;  // parked beside the record, off the platter
const LIFT = 0.12;  // how far the arm tilts up when parked

// Constant reference so React never resets the rotation on re-render
const START_ROTATION = [0, CENTER_ANGLE + REST, 0];

export default function Tonearm({ playing }) {
  const swing = useRef();
  const lift = useRef();
  const headshellMat = useRef();

  useFrame((_, dt) => {
    if (headshellMat.current) {
      headshellMat.current.emissiveIntensity = playing ? 0.6 + audioData.beat * 1.4 : 0.25;
    }
    // Read fresh values every frame without causing React re-renders
    const { currentTime, duration } = usePlayerStore.getState();
    const progress = duration > 0 ? MathUtils.clamp(currentTime / duration, 0, 1) : 0;

    const offset = playing ? MathUtils.lerp(OUTER, INNER, progress) : REST;
    swing.current.rotation.y = MathUtils.damp(
      swing.current.rotation.y,
      CENTER_ANGLE + offset,
      2,
      dt
    );
    lift.current.rotation.z = MathUtils.damp(
      lift.current.rotation.z,
      playing ? 0 : LIFT,
      4,
      dt
    );
  });

  return (
    <group position={PIVOT}>
      <group ref={swing} rotation={START_ROTATION}>
        {/* Pivot housing */}
        <mesh position={[0, -0.13, 0]}>
          <cylinderGeometry args={[0.25, 0.28, 0.52, 32]} />
          <meshStandardMaterial color="#1a1e29" metalness={0.8} roughness={0.3} />
        </mesh>

        <group ref={lift}>
          {/* Arm tube */}
          <mesh position={[0.95, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.04, 0.04, 1.9, 16]} />
            <meshStandardMaterial color="#c8ccd6" metalness={1} roughness={0.2} />
          </mesh>
          {/* Counterweight */}
          <mesh position={[-0.35, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.12, 0.12, 0.3, 24]} />
            <meshStandardMaterial color="#2a2f3d" metalness={0.9} roughness={0.35} />
          </mesh>
          {/* Headshell */}
          <mesh position={[2.0, 0, 0]}>
            <boxGeometry args={[0.3, 0.05, 0.16]} />
            <meshStandardMaterial
              ref={headshellMat}
              color="#00e5ff"
              emissive="#00e5ff"
              emissiveIntensity={0.6}
           />
          </mesh>
          {/* Stylus */}
          <mesh position={[2.04, -0.06, 0]}>
            <cylinderGeometry args={[0.012, 0.004, 0.08, 8]} />
            <meshStandardMaterial color="#e8ecf5" metalness={1} roughness={0.2} />
          </mesh>
        </group>
      </group>
    </group>
  );
}