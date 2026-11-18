import { useLayoutEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Color, Object3D } from "three";
import { audioData } from "../../audio/audioData";
import { getSampleRate } from "../../audio/audioEngine";
import { buildBarRanges } from "../../audio/analysis";
import { useSceneStore } from "../../stores/sceneStore";

const RADIUS = 3.4; // just outside the plinth corners (~2.9 from centre)
const dummy = new Object3D();
const cyan = new Color("#00e5ff");
const magenta = new Color("#ff2bd6");
const tmp = new Color();

export default function FrequencyRing({ count = 128 }) {
  const mesh = useRef();
  const group = useRef();
  const heights = useMemo(() => new Float32Array(count), [count]);
  const cache = useRef({ sr: 0, count: 0, ranges: [] });
  const half = Math.ceil(count / 2);

  // Gradient colour per bar: cyan (bass) to magenta (treble)
  useLayoutEffect(() => {
    if (!mesh.current) return;
    for (let i = 0; i < count; i++) {
      const k = i < half ? i : count - 1 - i;
      tmp.copy(cyan).lerp(magenta, k / half).multiplyScalar(2.2); 
      mesh.current.setColorAt(i, tmp);
    }
    mesh.current.instanceColor.needsUpdate = true;
  }, [count, half]);

  useFrame((_, dt) => {
    const m = mesh.current;
    if (!m) return;

    // Bar -> FFT bin mapping depends on the sample rate (known once audio starts)
    const sr = getSampleRate();
    const c = cache.current;
    if (c.sr !== sr || c.count !== count) {
      c.sr = sr;
      c.count = count;
      c.ranges = buildBarRanges(count, sr);
    }

    const reduce = useSceneStore.getState().reduceMotion;
    const freq = audioData.freq;

    for (let i = 0; i < count; i++) {
      const [lo, hi] = c.ranges[i];
      let sum = 0;
      for (let b = lo; b <= hi; b++) sum += freq[b];
      const k = i < half ? i : count - 1 - i;
      // Tilt: highs are naturally quieter, so lift them a little
      const v = Math.min(1, (sum / ((hi - lo + 1) * 255)) * (0.8 + 1.4 * (k / half)));

      // Fast rise, slow fall
      const h = heights[i];
      heights[i] = h + (v - h) * Math.min(1, dt * (v > h ? 30 : 7));

      const height = 0.06 + heights[i] * (1.4 + audioData.beat * (reduce ? 0.1 : 0.35));
      const angle = (i / count) * Math.PI * 2;
      dummy.position.set(Math.cos(angle) * RADIUS, height / 2, Math.sin(angle) * RADIUS);
      dummy.rotation.y = -angle;
      dummy.scale.set(1, height, 1);
      dummy.updateMatrix();
      m.setMatrixAt(i, dummy.matrix);
    }
    m.instanceMatrix.needsUpdate = true;

    if (!reduce) group.current.rotation.y += dt * 0.15; // slow drift
  });

  return (
    <group ref={group}>
      {/* args = [geometry, material, count]; passing a new count rebuilds it */}
      <instancedMesh ref={mesh} args={[undefined, undefined, count]} frustumCulled={false}>
        <boxGeometry args={[0.1, 1, 0.1]} />
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>
    </group>
  );
}