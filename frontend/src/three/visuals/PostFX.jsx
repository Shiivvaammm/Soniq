import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { EffectComposer, Bloom, ToneMapping } from "@react-three/postprocessing";
import { ToneMappingMode } from "postprocessing";
import { audioData } from "../../audio/audioData";
import { useSceneStore } from "../../stores/sceneStore";

export default function PostFX() {
  const bloom = useRef();

  useFrame(() => {
    if (!bloom.current) return;
    const motion = useSceneStore.getState().reduceMotion ? 0.3 : 1;
    // Capped at 1.5 so even the loudest beat is a soft swell, never a flash.
    bloom.current.intensity = 0.5 + audioData.bass * 0.4 + audioData.beat * 0.6 * motion;
  });

  return (
    <EffectComposer multisampling={4}>
      {/* Threshold 1: only HDR-bright things (neon, ring, beams) glow; the rest stays crisp */}
      <Bloom
        ref={bloom}
        mipmapBlur
        luminanceThreshold={1}
        luminanceSmoothing={0.15}
        intensity={0.6}
      />
      {/* Keeps the same filmic look the scene had without post-processing */}
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
    </EffectComposer>
  );
}