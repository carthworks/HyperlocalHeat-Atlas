import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';

export interface FlyRequest {
  id: number;
  x: number;
  z: number;
  distance?: number;
}

interface CameraRigProps {
  flyRequest: FlyRequest | null;
}

interface ActiveFly {
  t0: number;
  fromTarget: THREE.Vector3;
  toTarget: THREE.Vector3;
  fromPos: THREE.Vector3;
  toPos: THREE.Vector3;
}

export function CameraRig({ flyRequest }: CameraRigProps) {
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const activeFlyRef = useRef<ActiveFly | null>(null);
  const { camera, gl } = useThree();

  useEffect(() => {
    if (!flyRequest || !controlsRef.current) return;
    const dist = flyRequest.distance ?? 36;
    const toTarget = new THREE.Vector3(flyRequest.x, 0, flyRequest.z);
    const toPos = toTarget
      .clone()
      .add(new THREE.Vector3(3, dist * 0.8, dist * 0.75));
    activeFlyRef.current = {
      t0: performance.now(),
      fromTarget: controlsRef.current.target.clone(),
      toTarget,
      fromPos: camera.position.clone(),
      toPos,
    };
  }, [flyRequest, camera]);

  useEffect(() => {
    const dom = gl.domElement;
    const cancelFly = () => {
      activeFlyRef.current = null;
    };
    dom.addEventListener('pointerdown', cancelFly);
    return () => dom.removeEventListener('pointerdown', cancelFly);
  }, [gl]);

  useFrame(() => {
    const fly = activeFlyRef.current;
    const controls = controlsRef.current;
    if (!controls) return;

    if (fly) {
      const k = Math.min(1, (performance.now() - fly.t0) / 1400);
      const ease = k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2;
      controls.target.lerpVectors(fly.fromTarget, fly.toTarget, ease);
      camera.position.lerpVectors(fly.fromPos, fly.toPos, ease);
      if (k >= 1) activeFlyRef.current = null;
    }

    controls.update();
  });

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping
      maxPolarAngle={1.25}
      minDistance={18}
      maxDistance={140}
      target={[2, 0, 0]}
    />
  );
}
