import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Color, DoubleSide } from "three";
import { audioData } from "../../audio/audioData";
import { useSceneStore } from "../../stores/sceneStore";
import { ShockwavePool, shockOpacity, shockRadius } from "./shockwave";

const COLOR = new Color("#00e5ff").multiplyScalar(2);

export default function Shockwaves({ size = 4 }) {
  const pool = useMemo(() => new ShockwavePool(size), [size]);
  const meshes = useRef([]);

  useFrame((_, dt) => {
    // Beat rings are skipped entirely when Reduce motion is on.
    if (audioData.beatHit && !useSceneStore.getState().reduceMotion) pool.trigger();
    pool.update(dt);

    pool.waves.forEach((w, i) => {
      const m = meshes.current[i];
      if (!m) return;
      m.visible = w.active;
      if (w.active) {
        const r = shockRadius(w.t);
        m.scale.set(r, r, r);
        m.material.opacity = shockOpacity(w.t);
      }
    });
  });

  return (
    <group>
      {Array.from({ length: size }, (_, i) => (
        <mesh
          key={i}
          ref={(el) => (meshes.current[i] = el)}
          rotation-x={-Math.PI / 2}
          position={[0, 0.03, 0]}
          visible={false}
        >
          <ringGeometry args={[0.96, 1, 128]} />
          <meshBasicMaterial
            color={COLOR}
            transparent
            opacity={0}
            depthWrite={false}
            toneMapped={false}
            side={DoubleSide}
          />
        </mesh>
      ))}
    </group>
  );
}