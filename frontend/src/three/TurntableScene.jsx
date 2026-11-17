import { Suspense } from "react";
import { Canvas } from "@react-three/fiber";
import { OrbitControls, Environment, Lightformer, ContactShadows } from "@react-three/drei";
import Turntable from "./Turntable";
import { usePlayerStore } from "../stores/playerStore";

export default function TurntableScene({ track }) {
  // The deck only "plays" when THIS track is the one playing,
  // so viewing another track's page doesn't spin the wrong record.
  const currentId = usePlayerStore((s) => s.queue[s.currentIndex]?.id);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const playing = currentId === track.id && isPlaying;

  return (
    <Canvas camera={{ position: [0, 3.4, 5.4], fov: 40 }} dpr={[1, 2]}>
      <color attach="background" args={["#05060a"]} />

      <ambientLight intensity={0.15} />
      <directionalLight position={[3, 5, 4]} intensity={1.2} />

      <Suspense fallback={null}>
        <Environment resolution={256}>
          <Lightformer form="rect" intensity={2} position={[0, 5, -5]} scale={[10, 4, 1]} />
          <Lightformer
            form="rect"
            color="#00e5ff"
            intensity={3}
            position={[-6, 2, 2]}
            rotation-y={Math.PI / 2}
            scale={[6, 2, 1]}
          />
          <Lightformer
            form="rect"
            color="#ff2bd6"
            intensity={3}
            position={[6, 2, 2]}
            rotation-y={-Math.PI / 2}
            scale={[6, 2, 1]}
          />
        </Environment>

        <Turntable track={track} playing={playing} />
      </Suspense>

      <ContactShadows position={[0, 0.001, 0]} opacity={0.7} scale={12} blur={2.5} far={2} />

      <OrbitControls
        makeDefault
        enableDamping
        dampingFactor={0.08}
        enablePan={false}
        minDistance={3.5}
        maxDistance={9}
        minPolarAngle={0.2}
        maxPolarAngle={Math.PI / 2.1}
        target={[0, 0.4, 0]}
      />
    </Canvas>
  );
}