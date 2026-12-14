import { useEffect } from 'react';
import * as THREE from 'three';
import { useThree } from '@react-three/fiber';

interface SceneLightingProps {
  hourOfDay: number;
  shadowsEnabled: boolean;
}

const DAY_BG = new THREE.Color('#cfe4f5');
const NIGHT_BG = new THREE.Color('#172636');

export function SceneLighting({ hourOfDay, shadowsEnabled }: SceneLightingProps) {
  const { scene } = useThree();
  const isDay = hourOfDay >= 6 && hourOfDay < 18.5;
  const sunAngle = ((hourOfDay - 6) / 12) * Math.PI;
  const sunPosition: [number, number, number] = [
    Math.cos(sunAngle) * 60,
    Math.max(8, Math.sin(sunAngle) * 70),
    25,
  ];

  useEffect(() => {
    scene.background = (isDay ? DAY_BG : NIGHT_BG).clone();
  }, [scene, isDay]);

  return (
    <>
      <hemisphereLight
        args={['#ffffff', '#9bb7c7', isDay ? 0.75 : 0.35]}
      />
      <directionalLight
        color="#fff3dc"
        intensity={isDay ? 0.95 : 0.15}
        position={sunPosition}
        castShadow={shadowsEnabled}
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-left={-45}
        shadow-camera-right={45}
        shadow-camera-top={45}
        shadow-camera-bottom={-45}
        shadow-camera-near={1}
        shadow-camera-far={200}
      />
    </>
  );
}
