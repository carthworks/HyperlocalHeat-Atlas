import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { DISTRICT_CENTER_CELLS, HEX_CELLS } from '../../data/districts';

interface WeatherEffectsProps {
  cloudCover: number;
  isRaining: boolean;
  reducedMotion: boolean;
  /** mm of rain this hour, per district index */
  rainByDistrict: readonly number[];
}

interface CloudSeed {
  x: number;
  y: number;
  z: number;
  speed: number;
  puffs: Array<{ x: number; y: number; z: number; r: number }>;
}

interface BoatSeed {
  angle: number;
  radius: number;
  speed: number;
  color: string;
}

const RAIN_COUNT = 3000;
const RAIN_TOP = 12.5;

export function WeatherEffects({
  cloudCover,
  isRaining,
  reducedMotion,
  rainByDistrict,
}: WeatherEffectsProps) {
  const cloudRefs = useRef<Array<THREE.Group | null>>([]);
  const boatRefs = useRef<Array<THREE.Group | null>>([]);
  const rainRef = useRef<THREE.LineSegments>(null);

  const clouds = useMemo<CloudSeed[]>(
    () =>
      Array.from({ length: 9 }, () => ({
        x: Math.random() * 80 - 40,
        y: 14 + Math.random() * 5,
        z: Math.random() * 70 - 35,
        speed: 0.6 + Math.random() * 1.2,
        puffs: Array.from({ length: 4 }, (_, k) => ({
          x: k * 1.5 - 2,
          y: Math.random() * 0.8,
          z: Math.random() * 1.2,
          r: 1.4 + Math.random(),
        })),
      })),
    [],
  );

  const boats = useMemo<BoatSeed[]>(
    () =>
      // Boats now live in SeaLife; keep this empty
      Array.from({ length: 0 }, (_, i) => ({
        angle: Math.random() * Math.PI * 2,
        radius: 40 + Math.random() * 8,
        speed: 0.036 + Math.random() * 0.048,
        color: i % 2 ? '#e0453a' : '#2f6fa8',
      })),
    [],
  );

  const boatAngles = useRef<number[]>(boats.map((b) => b.angle));

  const rainGeometry = useMemo(() => {
    const geom = new THREE.BufferGeometry();
    const positions = new Float32Array(RAIN_COUNT * 6);
    for (let i = 0; i < RAIN_COUNT; i++) {
      const x = Math.random() * 80 - 40;
      const y = Math.random() * 20;
      const z = Math.random() * 80 - 40;
      positions.set([x, y, z, x, y - 0.6, z], i * 6);
    }
    geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geom.setDrawRange(0, 0);
    return geom;
  }, []);

  // Place raindrops only over hexes of districts where the forecast has rain this hour;
  // heavier rain gets more drops per hex.
  const rainKey = rainByDistrict.map((v) => (v >= 0.1 ? v.toFixed(1) : '0')).join(',');
  const dropCount = useMemo(() => {
    const attr = rainGeometry.getAttribute('position') as THREE.BufferAttribute;
    const arr = attr.array as Float32Array;
    let n = 0;
    for (const c of HEX_CELLS) {
      const mm = rainByDistrict[c.districtIndex] ?? 0;
      if (mm < 0.1) continue;
      const k = 1 + Math.round(Math.min(6, mm * 2));
      for (let j = 0; j < k && n < RAIN_COUNT; j++, n++) {
        const x = c.x + (Math.random() - 0.5) * 1.1;
        const z = c.z + (Math.random() - 0.5) * 1.1;
        const y = 1 + Math.random() * (RAIN_TOP - 1);
        arr.set([x, y, z, x, y - 0.6, z], n * 6);
      }
    }
    attr.needsUpdate = true;
    rainGeometry.setDrawRange(0, n * 2);
    return n;
  }, [rainKey, rainGeometry]); // eslint-disable-line react-hooks/exhaustive-deps

  // A dark rain cloud over each of the wettest districts
  const rainClouds = useMemo(
    () =>
      rainByDistrict
        .map((mm, i) => ({ mm, i }))
        .filter((r) => r.mm >= 0.3)
        .sort((a, b) => b.mm - a.mm)
        .slice(0, 14)
        .map(({ mm, i }) => {
          const c = DISTRICT_CENTER_CELLS.get(i);
          return c ? { i, x: c.x, z: c.z, s: 0.8 + Math.min(0.6, mm / 10) } : null;
        })
        .filter((v): v is { i: number; x: number; z: number; s: number } => v !== null),
    [rainKey], // eslint-disable-line react-hooks/exhaustive-deps
  );

  useEffect(() => {
    return () => {
      rainGeometry.dispose();
    };
  }, [rainGeometry]);

  const visibleClouds = Math.round((cloudCover / 100) * 9) + 1;

  useFrame((_, delta) => {
    if (reducedMotion) return;
    const dt = Math.min(delta, 0.05);

    clouds.forEach((seed, i) => {
      const group = cloudRefs.current[i];
      if (!group) return;
      group.position.x += seed.speed * dt;
      if (group.position.x > 48) group.position.x = -48;
    });

    boats.forEach((seed, i) => {
      const group = boatRefs.current[i];
      if (!group) return;
      boatAngles.current[i] += seed.speed * dt;
      const a = boatAngles.current[i];
      group.position.set(Math.cos(a) * seed.radius, 0, Math.sin(a) * seed.radius);
      group.rotation.y = -a;
    });

    if (isRaining && rainRef.current) {
      const attr = rainGeometry.getAttribute('position') as THREE.BufferAttribute;
      const arr = attr.array as Float32Array;
      const fall = 21 * dt;
      for (let i = 0; i < dropCount * 6; i += 3) {
        arr[i + 1] -= fall;
        if (arr[i + 1] < 0.5) arr[i + 1] += RAIN_TOP - 0.5;
      }
      attr.needsUpdate = true;
    }
  });

  return (
    <group>
      {/* Clouds */}
      {clouds.map((cloud, i) => (
        <group
          key={i}
          ref={(el) => {
            cloudRefs.current[i] = el;
          }}
          position={[cloud.x, cloud.y, cloud.z]}
          visible={i < visibleClouds}
        >
          {cloud.puffs.map((p, k) => (
            <mesh key={k} position={[p.x, p.y, p.z]}>
              <sphereGeometry args={[p.r, 10, 8]} />
              <meshLambertMaterial color="#ffffff" transparent opacity={0.95} />
            </mesh>
          ))}
        </group>
      ))}

      {/* Boats */}
      {boats.map((boat, i) => (
        <group
          key={i}
          ref={(el) => {
            boatRefs.current[i] = el;
          }}
          position={[
            Math.cos(boat.angle) * boat.radius,
            0,
            Math.sin(boat.angle) * boat.radius,
          ]}
          rotation={[0, -boat.angle, 0]}
        >
          <mesh>
            <boxGeometry args={[1.2, 0.35, 0.5]} />
            <meshLambertMaterial color={boat.color} />
          </mesh>
          <mesh position={[0, 0.7, 0]}>
            <coneGeometry args={[0.35, 1, 3]} />
            <meshLambertMaterial color="#ffffff" />
          </mesh>
        </group>
      ))}

      {/* Rain clouds over the wettest districts */}
      {rainClouds.map((c) => (
        <group key={c.i} position={[c.x, 13.6, c.z]} scale={c.s}>
          {[
            [-1.1, 0, 0, 1.2],
            [0, 0.35, 0.2, 1.45],
            [1.1, 0, -0.1, 1.15],
            [0.2, -0.2, 0.9, 1],
          ].map(([x, y, z, r], k) => (
            <mesh key={k} position={[x, y, z]}>
              <sphereGeometry args={[r, 9, 7]} />
              <meshLambertMaterial color="#7f8d98" />
            </mesh>
          ))}
        </group>
      ))}

      {/* Rain, only where the forecast has it */}
      <lineSegments ref={rainRef} geometry={rainGeometry} visible={isRaining && dropCount > 0}>
        <lineBasicMaterial color="#3f6f96" transparent opacity={0.6} />
      </lineSegments>
    </group>
  );
}
