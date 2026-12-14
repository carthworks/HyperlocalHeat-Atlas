import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

interface PostProcessingProps {
  heatIntensity: number; // 0..1 derived from peak feels-like & heatwave
  isDay: boolean;
  reducedMotion: boolean;
}

const HeatAtmosphereShader = {
  uniforms: {
    tDiffuse: { value: null as THREE.Texture | null },
    uTime: { value: 0 },
    uHeat: { value: 0 },
    uVignette: { value: 0.22 },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float uTime;
    uniform float uHeat;
    uniform float uVignette;
    varying vec2 vUv;

    void main() {
      vec2 uv = vUv;

      // Subtle rising heat shimmer when heat intensity is elevated
      float shimmerAmp = uHeat * 0.0014;
      uv.x += sin(uv.y * 42.0 - uTime * 2.6) * shimmerAmp;
      uv.y += cos(uv.x * 36.0 - uTime * 1.9) * shimmerAmp * 0.5;

      vec4 texel = texture2D(tDiffuse, clamp(uv, 0.001, 0.999));

      // Gentle warm tint at high heat
      vec3 warmShift = vec3(1.0 + uHeat * 0.05, 1.0 + uHeat * 0.01, 1.0 - uHeat * 0.04);
      texel.rgb *= warmShift;

      // Soft radial diorama vignette
      vec2 centered = vUv - 0.5;
      float dist = length(centered);
      float vig = smoothstep(0.45, 0.95, dist) * uVignette;
      texel.rgb *= (1.0 - vig);

      gl_FragColor = texel;
    }
  `,
};

export function PostProcessing({
  heatIntensity,
  isDay,
  reducedMotion,
}: PostProcessingProps) {
  const { gl, scene, camera, size } = useThree();

  const { composer, bloomPass, heatPass } = useMemo(() => {
    const comp = new EffectComposer(gl);
    const renderPass = new RenderPass(scene, camera);
    const bloom = new UnrealBloomPass(
      new THREE.Vector2(size.width, size.height),
      0.18,
      0.45,
      0.88,
    );
    const heat = new ShaderPass(HeatAtmosphereShader);
    const output = new OutputPass();

    comp.addPass(renderPass);
    comp.addPass(bloom);
    comp.addPass(heat);
    comp.addPass(output);

    return { composer: comp, bloomPass: bloom, heatPass: heat };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gl, scene, camera]);

  useEffect(() => {
    composer.setSize(size.width, size.height);
    composer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    bloomPass.resolution.set(size.width, size.height);
  }, [composer, bloomPass, size.width, size.height]);

  useEffect(() => {
    return () => {
      composer.dispose();
    };
  }, [composer]);

  useFrame((state) => {
    const clampedHeat = Math.max(0, Math.min(1, heatIntensity));
    bloomPass.strength = isDay ? 0.14 + clampedHeat * 0.14 : 0.24 + clampedHeat * 0.18;
    bloomPass.threshold = isDay ? 0.88 : 0.72;

    heatPass.uniforms.uTime.value = reducedMotion ? 0 : state.clock.getElapsedTime();
    heatPass.uniforms.uHeat.value = reducedMotion ? clampedHeat * 0.25 : clampedHeat;
    heatPass.uniforms.uVignette.value = isDay ? 0.16 : 0.28;

    composer.render();
  }, 1);

  return null;
}
