import { useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import { BackSide } from "three";
import { audioData } from "../../audio/audioData";
import { useSceneStore } from "../../stores/sceneStore";

const vertexShader = /* glsl */ `
  varying vec3 vDir;
  void main() {
    vDir = normalize(position);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const fragmentShader = /* glsl */ `
  uniform float uTime;
  uniform float uBass;
  uniform float uMid;
  uniform float uTreble;
  uniform float uBeat;
  varying vec3 vDir;

  void main() {
    float h = vDir.y * 0.5 + 0.5; // 0 at the floor, 1 overhead
    vec3 col = mix(vec3(0.015, 0.02, 0.045), vec3(0.0, 0.0, 0.012), h);

    // Colour bands drifting around the room (integer multiplier = no seam)
    float angle = atan(vDir.z, vDir.x);
    float bands = 0.5 + 0.5 * sin(angle * 5.0 + uTime * 0.25 + uMid * 3.0);
    vec3 tint = mix(vec3(0.0, 0.9, 1.0), vec3(1.0, 0.17, 0.84), bands);

    // A horizon glow that swells with the bass and flares on beats
    float horizon = exp(-pow((vDir.y - 0.02) * 4.5, 2.0));
    col += tint * horizon * (0.05 + uBass * 0.3 + uBeat * 0.12);

    // A faint dome wash that follows the treble
    float dome = smoothstep(0.35, 1.0, h);
    col += tint * dome * (0.01 + uTreble * 0.07);

    gl_FragColor = vec4(col, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export default function ReactiveBackground() {
  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uBass: { value: 0 },
      uMid: { value: 0 },
      uTreble: { value: 0 },
      uBeat: { value: 0 },
    }),
    []
  );

  useFrame((_, dt) => {
    const reduce = useSceneStore.getState().reduceMotion;
    uniforms.uTime.value += dt * (reduce ? 0.3 : 1);
    uniforms.uBass.value = audioData.bass;
    uniforms.uMid.value = audioData.mid;
    uniforms.uTreble.value = audioData.treble;
    uniforms.uBeat.value = audioData.beat * (reduce ? 0.3 : 1);
  });

  return (
    <mesh renderOrder={-1} frustumCulled={false}>
      <sphereGeometry args={[40, 48, 32]} />
      <shaderMaterial
        uniforms={uniforms}
        vertexShader={vertexShader}
        fragmentShader={fragmentShader}
        side={BackSide}
        depthWrite={false}
      />
    </mesh>
  );
}