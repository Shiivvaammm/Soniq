import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import { MathUtils } from "three";
import Vinyl from "./Vinyl";
import Tonearm from "./Tonearm";
import { audioData } from "../audio/audioData";
import { useSceneStore } from "../stores/sceneStore";

const RPM_33 = (33.333 / 60) * Math.PI * 2; // ≈ 3.49 rad/s

export default function Turntable({ track, playing }) {
  const spinning = useRef();
  const speed = useRef(0); // current angular speed (rad/s)
  const deck = useRef();
  const trim = useRef();

  useFrame((_, dt) => {
    // Ease toward full speed or toward zero, so start/stop feel physical.
    speed.current = MathUtils.damp(speed.current, playing ? RPM_33 : 0, 2.2, dt);
    // Negative = clockwise when viewed from above
    spinning.current.rotation.y -= speed.current * dt;

    // Audio-reactive scale: a gentle swell with the bass, a small kick on each beat
    const motion = useSceneStore.getState().reduceMotion ? 0.3 : 1;
    deck.current.scale.setScalar(
      1 + (audioData.bass * 0.012 + audioData.beat * 0.022) * motion
    );
    // The neon trim brightens with the music (bloom turns this into a glow)
    trim.current.emissiveIntensity =
      2 + audioData.bass * 2 + audioData.beat * 3 * motion;
  });

  return (
    <group ref={deck}>
      {/* Plinth */}
      <RoundedBox args={[4.6, 0.36, 3.6]} radius={0.08} smoothness={4} position={[0, 0.18, 0]}>
        <meshStandardMaterial color="#12151d" metalness={0.6} roughness={0.35} />
      </RoundedBox>

      {/* Neon trim on the front edge */}
      <mesh position={[0, 0.06, 1.81]}>
        <boxGeometry args={[4.2, 0.03, 0.02]} />
        <meshStandardMaterial
          ref={trim}
          color="#00e5ff"
          emissive="#00e5ff"
          emissiveIntensity={2.5}
          toneMapped={false}
        />
      </mesh>

      {/* Platter + record rotate together */}
      <group ref={spinning}>
        <mesh position={[0, 0.42, 0]}>
          <cylinderGeometry args={[1.6, 1.6, 0.12, 96]} />
          <meshStandardMaterial color="#8a93a6" metalness={0.9} roughness={0.25} />
        </mesh>
        <Vinyl track={track} />
      </group>

      <Tonearm playing={playing} />
    </group>
  );
}