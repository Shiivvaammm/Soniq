import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { AdditiveBlending, BufferAttribute, BufferGeometry } from "three";
import { audioData } from "../../audio/audioData";
import { useSceneStore } from "../../stores/sceneStore";

const vertexShader = /* glsl */ `
  uniform float uTime;
  uniform float uBass;
  uniform float uMid;
  uniform float uBeat;
  uniform float uPixelRatio;
  attribute float aSeed;
  varying float vSeed;

  void main() {
    vec3 p = position;

    // Slow orbit around the deck; each particle drifts at its own speed
    float angle = uTime * (0.05 + aSeed * 0.1);
    float c = cos(angle);
    float s = sin(angle);
    p.xz = mat2(c, -s, s, c) * p.xz;

    // Bass pushes particles outward, each by its own amount; beats add a kick
    vec3 dir = normalize(p + vec3(0.0001));
    p += dir * (uBass * (0.4 + aSeed * 1.6) + uBeat * 0.5 * aSeed);

    // Gentle float, lifted by the mids
    p.y += sin(uTime * 0.8 + aSeed * 20.0) * 0.08 + uMid * 0.3 * aSeed;

    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;

    // Bigger on bass and beats; shrink with distance
    gl_PointSize = (2.0 + uBass * 5.0 + uBeat * 4.0 * aSeed) * uPixelRatio * (6.0 / -mv.z);
    vSeed = aSeed;
  }
`;

const fragmentShader = /* glsl */ `
  uniform float uBeat;
  varying float vSeed;

  void main() {
    float d = length(gl_PointCoord - 0.5);
    if (d > 0.5) discard;
    float alpha = smoothstep(0.5, 0.0, d);
    vec3 col = mix(vec3(0.0, 0.9, 1.0), vec3(1.0, 0.17, 0.84), vSeed);
    gl_FragColor = vec4(col * (0.8 + uBeat), alpha * 0.8);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export default function BassParticles({ count = 2500 }) {
  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uBass: { value: 0 },
      uMid: { value: 0 },
      uBeat: { value: 0 },
      uPixelRatio: { value: 1 },
    }),
    []
  );
  const time = useRef(0);

  const geometry = useMemo(() => {
    const g = new BufferGeometry();
    const positions = new Float32Array(count * 3);
    const seeds = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      const r = 3.5 + Math.random() * 4;            // a wide shell around the deck
      const theta = Math.random() * Math.PI * 2;
      positions[i * 3] = Math.cos(theta) * r;
      positions[i * 3 + 1] = 0.2 + Math.pow(Math.random(), 1.5) * 5; // more near the floor
      positions[i * 3 + 2] = Math.sin(theta) * r;
      seeds[i] = Math.random();
    }
    g.setAttribute("position", new BufferAttribute(positions, 3));
    g.setAttribute("aSeed", new BufferAttribute(seeds, 1));
    return g;
  }, [count]);

  useEffect(() => () => geometry.dispose(), [geometry]);

  useFrame(({ gl }, dt) => {
    const reduce = useSceneStore.getState().reduceMotion;
    time.current += dt * (reduce ? 0.3 : 1);
    uniforms.uTime.value = time.current;
    uniforms.uBass.value = audioData.bass * (reduce ? 0.5 : 1);
    uniforms.uMid.value = audioData.mid;
    uniforms.uBeat.value = audioData.beat * (reduce ? 0.35 : 1);
    uniforms.uPixelRatio.value = gl.getPixelRatio();
  });

  return (
    <points geometry={geometry} frustumCulled={false}>
      <shaderMaterial
        uniforms={uniforms}
        vertexShader={vertexShader}
        fragmentShader={fragmentShader}
        transparent
        depthWrite={false}
        blending={AdditiveBlending}
      />
    </points>
  );
}