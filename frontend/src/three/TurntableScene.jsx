import { Suspense } from "react";
import { Canvas } from "@react-three/fiber";
import { OrbitControls, Environment, Lightformer, ContactShadows } from "@react-three/drei";
import Turntable from "./Turntable";
import CameraRig from "./CameraRig";
import AudioDriver from "./visuals/AudioDriver";
import FrequencyRing from "./visuals/FrequencyRing";
import BassParticles from "./visuals/BassParticles";
import ReactiveLights from "./visuals/ReactiveLights";
import ReactiveBackground from "./visuals/ReactiveBackground";
import WaveLoop from "./visuals/WaveLoop";
import Shockwaves from "./visuals/Shockwaves";
import BeatKick from "./visuals/BeatKick";
import PostFX from "./visuals/PostFX";
import { PRESETS } from "./cameraPresets";
import { usePlayerStore } from "../stores/playerStore";
import { useSceneStore } from "../stores/sceneStore";

export default function TurntableScene({ track, active = true }) {
  // The deck only "plays" when THIS track is the one playing.
  const currentId = usePlayerStore((s) => s.queue[s.currentIndex]?.id);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const playing = currentId === track.id && isPlaying;

  const quality = useSceneStore((s) => s.quality);
  const high = quality === "high";

  return (
    <Canvas
      frameloop={active ? "always" : "never"} // "never" = no rendering while off-screen
      camera={{ position: PRESETS.overview.position, fov: 40 }}
      dpr={high ? [1, 2] : 1}
    >
      <color attach="background" args={["#05060a"]} />

      {/* Refreshes the shared audio data once per frame, before anything draws */}
      <AudioDriver enabled={playing} />

      <ReactiveBackground />

      <ambientLight intensity={0.15} />
      <directionalLight position={[3, 5, 4]} intensity={1.2} />
      <ReactiveLights genre={track?.genre} />
      
      <Suspense fallback={null}>
        <Environment resolution={high ? 256 : 128}>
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

      <FrequencyRing count={high ? 128 : 64} />
      <BassParticles count={high ? 2500 : 800} />
      <WaveLoop />
      <Shockwaves size={high ? 4 : 2} />

      <ContactShadows position={[0, 0.001, 0]} opacity={0.7} scale={12} blur={2.5} far={2} />

      <OrbitControls
        makeDefault
        enableDamping
        dampingFactor={0.08}
        enablePan={false}
        minDistance={1.6}
        maxDistance={10}
        minPolarAngle={0.2}
        maxPolarAngle={Math.PI / 2.1}
        target={[0, 0.4, 0]}
      />

      <CameraRig />
      <BeatKick />

      {/* Bloom only on High quality: it's the most expensive effect */}
      {high && <PostFX />}
    </Canvas>
  );
}