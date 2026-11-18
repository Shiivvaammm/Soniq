import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { BufferAttribute, BufferGeometry, Color } from "three";
import { audioData } from "../../audio/audioData";
import { mirroredWaveSample } from "../../audio/analysis";
import { useSceneStore } from "../../stores/sceneStore";

const POINTS = 256;
const RADIUS = 4.1;
const COLOR = new Color("#00e5ff").multiplyScalar(2); // above 1.0, so bloom picks it up

export default function WaveLoop() {
  const line = useRef();

  const geometry = useMemo(() => {
    const g = new BufferGeometry();
    g.setAttribute("position", new BufferAttribute(new Float32Array(POINTS * 3), 3));
    return g;
  }, []);
  useEffect(() => () => geometry.dispose(), [geometry]);

  useFrame((_, dt) => {
    const pos = geometry.attributes.position;
    const reduce = useSceneStore.getState().reduceMotion;

    for (let i = 0; i < POINTS; i++) {
      // The raw waveform: when the music is silent, this is a calm flat circle.
      const s = mirroredWaveSample(audioData.wave, i, POINTS);
      const angle = (i / POINTS) * Math.PI * 2;
      const r = RADIUS + s * 0.6;
      const y = 0.8 + s * 0.4 + audioData.bass * 0.3;
      pos.setXYZ(i, Math.cos(angle) * r, y, Math.sin(angle) * r);
    }
    pos.needsUpdate = true;

    if (!reduce) line.current.rotation.y += dt * 0.08;
  });

  return (
    <lineLoop ref={line} geometry={geometry} frustumCulled={false}>
      <lineBasicMaterial color={COLOR} toneMapped={false} transparent opacity={0.9} />
    </lineLoop>
  );
}