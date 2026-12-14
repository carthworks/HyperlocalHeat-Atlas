import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';

/*
 * Animated sea, ships, fishing boats, gulls and lighthouses around the diorama.
 * Everything is procedural low-poly geometry built once; useFrame only moves it.
 */

interface SeaLifeProps {
  hourOfDay: number;
  reducedMotion: boolean;
}

const SEA_RADIUS = 53.6;

/** Wave height at a world point; must match the GLSL in the sea material. */
function waveHeight(x: number, z: number, t: number): number {
  return (
    0.1 * Math.sin(x * 0.35 + t * 1.1) +
    0.07 * Math.sin(z * 0.42 - t * 0.9) +
    0.05 * Math.sin((x + z) * 0.6 + t * 1.7)
  );
}

/* ---------- shared materials ---------- */
const mat = (color: string, extra: THREE.MeshLambertMaterialParameters = {}) =>
  new THREE.MeshLambertMaterial({ color, ...extra });

function useMaterials() {
  return useMemo(
    () => ({
      white: mat('#f4f6f7'),
      offWhite: mat('#e3e7ea'),
      navy: mat('#1f3a5f'),
      antifoul: mat('#b23a2e'),
      deckGrey: mat('#8c959b'),
      deckGreen: mat('#5d7d5a'),
      rust: mat('#7a2a22'),
      black: mat('#22272b'),
      glass: mat('#203040'),
      orange: mat('#ff7a1a'),
      wood: mat('#9a6b3f'),
      sail: mat('#fbf7ee', { side: THREE.DoubleSide }),
      net: mat('#3c6e5a', { transparent: true, opacity: 0.8 }),
      rock: mat('#7d7a73', { flatShading: true }),
      gull: mat('#fafafa'),
      gullWing: mat('#c9d0d6', { side: THREE.DoubleSide }),
      gullTip: mat('#2b2f33', { side: THREE.DoubleSide }),
      beak: mat('#f2b233'),
      lhRed: mat('#c8372d'),
      wake: new THREE.MeshBasicMaterial({
        color: '#ffffff',
        transparent: true,
        opacity: 0.38,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
      navRed: new THREE.MeshBasicMaterial({ color: '#ff3b30' }),
      navGreen: new THREE.MeshBasicMaterial({ color: '#34e36b' }),
      navWhite: new THREE.MeshBasicMaterial({ color: '#fff6d8' }),
      beam: new THREE.MeshBasicMaterial({
        color: '#fff2b0',
        transparent: true,
        opacity: 0.22,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    }),
    [],
  );
}
type Mats = ReturnType<typeof useMaterials>;

/* ---------- geometry helpers ---------- */

/** Pointed-bow hull, top view outline extruded upward; waterline at y=0. */
function hullGeometry(len: number, beam: number, depth: number, bow = 0.22, sternRound = 0.1) {
  const s = new THREE.Shape();
  const hb = beam / 2;
  const bowStart = len / 2 - len * bow;
  s.moveTo(-len / 2 + sternRound, -hb);
  s.lineTo(bowStart, -hb);
  s.quadraticCurveTo(len / 2 - len * bow * 0.25, -hb * 0.7, len / 2, 0);
  s.quadraticCurveTo(len / 2 - len * bow * 0.25, hb * 0.7, bowStart, hb);
  s.lineTo(-len / 2 + sternRound, hb);
  s.quadraticCurveTo(-len / 2, hb, -len / 2, hb - sternRound);
  s.lineTo(-len / 2, -hb + sternRound);
  s.quadraticCurveTo(-len / 2, -hb, -len / 2 + sternRound, -hb);
  const g = new THREE.ExtrudeGeometry(s, {
    depth,
    bevelEnabled: true,
    bevelThickness: depth * 0.12,
    bevelSize: beam * 0.04,
    bevelSegments: 1,
    curveSegments: 6,
  });
  g.rotateX(-Math.PI / 2);
  g.translate(0, -depth * 0.45, 0);
  return g;
}

function box(w: number, h: number, d: number, m: THREE.Material, x = 0, y = 0, z = 0) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  mesh.position.set(x, y + h / 2, z);
  return mesh;
}

function cyl(rt: number, rb: number, h: number, m: THREE.Material, x = 0, y = 0, z = 0, seg = 10) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), m);
  mesh.position.set(x, y + h / 2, z);
  return mesh;
}

function navLights(g: THREE.Group, M: Mats, len: number, beam: number, mastY: number) {
  const r = new THREE.Mesh(new THREE.SphereGeometry(0.045, 6, 4), M.navRed);
  r.position.set(len * 0.1, 0.35, -beam / 2 - 0.02); // port (left of +x heading is -z)
  const gr = new THREE.Mesh(new THREE.SphereGeometry(0.045, 6, 4), M.navGreen);
  gr.position.set(len * 0.1, 0.35, beam / 2 + 0.02);
  const w = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 4), M.navWhite);
  w.position.set(0, mastY, 0);
  g.add(r, gr, w);
}

function wake(len: number, spread: number, M: Mats) {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute(
    'position',
    new THREE.Float32BufferAttribute([0, 0, 0, -len, 0, -spread, -len, 0, spread, 0, 0, -0.08, 0, 0, 0.08], 3),
  );
  geo.setIndex([0, 1, 3, 0, 4, 2]);
  const m = new THREE.Mesh(geo, M.wake);
  m.userData.isWake = true;
  return m;
}

/* ---------- vessel builders (all face +x) ---------- */

const CONTAINER_COLORS = ['#d64541', '#2e86c1', '#f39c12', '#27ae60', '#8e44ad', '#e67e22', '#16a085', '#7f8c8d'];

function containerShip(M: Mats, seed: number) {
  const g = new THREE.Group();
  const len = 6.2;
  const beam = 1.15;
  g.add(new THREE.Mesh(hullGeometry(len, beam, 0.62), M.navy));
  const bottom = new THREE.Mesh(hullGeometry(len * 0.985, beam * 0.99, 0.2), M.antifoul);
  bottom.position.y = -0.12;
  g.add(bottom);
  g.add(box(len * 0.8, 0.04, beam * 0.92, M.deckGrey, -0.2, 0.3, 0));

  // container stacks: bays along length, rows across beam, random tier heights
  const bays = 10;
  const rows = 3;
  const cw = 0.42;
  const cd = (beam * 0.86) / rows;
  const ch = 0.22;
  const rand = mulberry(seed);
  const slots: Array<[number, number, number]> = [];
  for (let b = 0; b < bays; b++) {
    const tiers = 1 + Math.floor(rand() * 3);
    for (let r = 0; r < rows; r++) for (let t = 0; t < tiers; t++) slots.push([b, r, t]);
  }
  const inst = new THREE.InstancedMesh(new THREE.BoxGeometry(cw * 0.94, ch * 0.92, cd * 0.92), mat('#ffffff'), slots.length);
  const m4 = new THREE.Matrix4();
  const c = new THREE.Color();
  slots.forEach(([b, r, t], i) => {
    m4.makeTranslation(-1.85 + b * cw, 0.34 + ch / 2 + t * ch, -beam * 0.43 + cd / 2 + r * cd);
    inst.setMatrixAt(i, m4);
    inst.setColorAt(i, c.set(CONTAINER_COLORS[Math.floor(rand() * CONTAINER_COLORS.length)]));
  });
  g.add(inst);

  // bridge at stern with window band, bridge wings, funnel and mast
  g.add(box(0.7, 0.95, beam * 0.86, M.white, -2.55, 0.32, 0));
  g.add(box(0.72, 0.12, beam * 0.88, M.glass, -2.55, 1.05, 0));
  g.add(box(0.3, 0.06, beam * 1.25, M.white, -2.35, 1.2, 0));
  const funnel = cyl(0.13, 0.16, 0.55, M.black, -2.85, 1.25, 0);
  g.add(funnel);
  g.add(cyl(0.165, 0.165, 0.1, M.antifoul, -2.85, 1.55, 0));
  g.add(cyl(0.025, 0.025, 0.9, M.white, -2.4, 1.26, 0, 5));
  g.add(cyl(0.02, 0.02, 0.6, M.white, 2.6, 0.32, 0, 5));
  navLights(g, M, len, beam, 2.2);
  g.add(wake(4.5, 1.4, M));
  g.userData = { len };
  return g;
}

function tanker(M: Mats) {
  const g = new THREE.Group();
  const len = 6.6;
  const beam = 1.2;
  g.add(new THREE.Mesh(hullGeometry(len, beam, 0.55, 0.18), M.rust));
  const bottom = new THREE.Mesh(hullGeometry(len * 0.985, beam * 0.99, 0.18), M.black);
  bottom.position.y = -0.1;
  g.add(bottom);
  g.add(box(len * 0.82, 0.04, beam * 0.92, M.deckGreen, -0.1, 0.27, 0));
  // pipelines along deck + manifold + catwalk
  for (const z of [-0.2, 0, 0.2]) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 4.6, 6), M.offWhite);
    p.rotation.z = Math.PI / 2;
    p.position.set(0.2, 0.36, z);
    g.add(p);
  }
  g.add(box(0.25, 0.18, 0.9, M.offWhite, 0.2, 0.31, 0));
  g.add(box(4.6, 0.03, 0.14, M.deckGrey, 0.2, 0.55, 0.35));
  for (let i = 0; i < 6; i++) g.add(cyl(0.015, 0.015, 0.25, M.deckGrey, -2 + i * 0.85, 0.31, 0.35, 4));
  // stern superstructure
  g.add(box(0.85, 1.05, beam * 0.86, M.white, -2.6, 0.29, 0));
  g.add(box(0.87, 0.12, beam * 0.88, M.glass, -2.6, 1.1, 0));
  g.add(box(0.3, 0.06, beam * 1.25, M.white, -2.35, 1.26, 0));
  g.add(cyl(0.15, 0.18, 0.5, M.black, -2.95, 1.34, 0));
  g.add(cyl(0.185, 0.185, 0.08, M.orange, -2.95, 1.6, 0));
  navLights(g, M, len, beam, 2.1);
  g.add(wake(4.8, 1.5, M));
  return g;
}

function ferry(M: Mats) {
  const g = new THREE.Group();
  const len = 3.4;
  const beam = 0.9;
  g.add(new THREE.Mesh(hullGeometry(len, beam, 0.45, 0.25, 0.2), M.white));
  const stripe = new THREE.Mesh(hullGeometry(len * 1.002, beam * 1.005, 0.08, 0.25, 0.2), mat('#1f6fb2'));
  stripe.position.y = 0.05;
  g.add(stripe);
  // two passenger decks with window bands
  g.add(box(2.4, 0.32, beam * 0.9, M.white, -0.2, 0.25, 0));
  g.add(box(2.42, 0.1, beam * 0.92, M.glass, -0.2, 0.37, 0));
  g.add(box(1.7, 0.28, beam * 0.8, M.white, -0.35, 0.57, 0));
  g.add(box(1.72, 0.09, beam * 0.82, M.glass, -0.35, 0.66, 0));
  g.add(box(0.5, 0.22, beam * 0.6, M.white, 0.3, 0.85, 0));
  g.add(box(0.52, 0.08, beam * 0.62, M.glass, 0.3, 0.95, 0));
  for (const x of [-0.9, -0.3, 0.3]) {
    g.add(box(0.32, 0.1, 0.12, M.orange, x, 0.62, beam * 0.47));
    g.add(box(0.32, 0.1, 0.12, M.orange, x, 0.62, -beam * 0.47));
  }
  g.add(cyl(0.09, 0.11, 0.35, mat('#1f6fb2'), -0.85, 0.85, 0));
  navLights(g, M, len, beam, 1.35);
  g.add(wake(3, 1, M));
  return g;
}

const FISHING_COLORS = ['#1f78c8', '#e0453a', '#f2b233', '#27a36a', '#7b3fa0'];

function fishingBoat(M: Mats, i: number) {
  const g = new THREE.Group();
  const hullMat = mat(FISHING_COLORS[i % FISHING_COLORS.length]);
  g.add(new THREE.Mesh(hullGeometry(1.4, 0.45, 0.28, 0.3, 0.12), hullMat));
  g.add(box(1.0, 0.03, 0.36, M.wood, -0.05, 0.14, 0));
  g.add(box(0.36, 0.3, 0.3, M.white, -0.3, 0.15, 0));
  g.add(box(0.37, 0.07, 0.31, M.glass, -0.3, 0.36, 0));
  g.add(box(0.42, 0.04, 0.36, hullMat, -0.3, 0.45, 0));
  g.add(cyl(0.018, 0.018, 0.9, M.wood, 0.15, 0.14, 0, 5));
  // outrigger booms and hanging nets
  for (const side of [-1, 1]) {
    const boom = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.9, 4), M.wood);
    boom.position.set(0.15, 0.75, side * 0.3);
    boom.rotation.x = side * 0.95;
    g.add(boom);
    const n = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.35, 5), M.net);
    n.position.set(0.15, 0.4, side * 0.66);
    n.rotation.x = Math.PI;
    g.add(n);
  }
  const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.1), mat('#ff4a1c', { side: THREE.DoubleSide }));
  flag.position.set(0.07, 1.0, 0);
  g.add(flag);
  const w = new THREE.Mesh(new THREE.SphereGeometry(0.035, 6, 4), M.navWhite);
  w.position.set(0.15, 1.06, 0);
  g.add(w);
  g.add(wake(1.2, 0.35, M));
  return g;
}

function catamaran(M: Mats) {
  const g = new THREE.Group();
  for (const z of [-0.22, 0.22]) {
    const h = new THREE.Mesh(hullGeometry(1.3, 0.16, 0.16, 0.35, 0.05), M.white);
    h.position.z = z;
    g.add(h);
  }
  g.add(box(0.8, 0.04, 0.5, M.wood, -0.1, 0.12, 0));
  g.add(cyl(0.015, 0.015, 1.5, M.offWhite, 0.05, 0.14, 0, 5));
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.lineTo(0, 1.3);
  s.lineTo(-0.75, 0.05);
  s.lineTo(0, 0);
  const sail = new THREE.Mesh(new THREE.ShapeGeometry(s), M.sail);
  sail.position.set(0.04, 0.22, 0);
  sail.userData.isSail = true;
  g.add(sail);
  g.add(wake(1, 0.3, M));
  return g;
}

function gull(M: Mats) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.1, 7, 5), M.gull);
  body.scale.set(2.3, 0.75, 0.85);
  g.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.065, 6, 5), M.gull);
  head.position.set(0.22, 0.04, 0);
  g.add(head);
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.09, 4), M.beak);
  beak.rotation.z = -Math.PI / 2;
  beak.position.set(0.3, 0.03, 0);
  g.add(beak);
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.16, 3), M.gull);
  tail.rotation.z = Math.PI / 2;
  tail.scale.set(1, 1, 0.3);
  tail.position.set(-0.26, 0, 0);
  g.add(tail);
  const wings: THREE.Group[] = [];
  for (const side of [-1, 1]) {
    const pivot = new THREE.Group();
    const ws = new THREE.Shape();
    ws.moveTo(0.08, 0);
    ws.lineTo(0.02, 0.46);
    ws.lineTo(-0.12, 0.42);
    ws.lineTo(-0.1, 0);
    const wing = new THREE.Mesh(new THREE.ShapeGeometry(ws), M.gullWing);
    wing.rotation.x = -Math.PI / 2;
    const ts = new THREE.Shape();
    ts.moveTo(0.02, 0.46);
    ts.lineTo(0.0, 0.6);
    ts.lineTo(-0.1, 0.55);
    ts.lineTo(-0.12, 0.42);
    const tip = new THREE.Mesh(new THREE.ShapeGeometry(ts), M.gullTip);
    tip.rotation.x = -Math.PI / 2;
    pivot.add(wing, tip);
    if (side < 0) pivot.scale.z = -1;
    pivot.position.y = 0.03;
    g.add(pivot);
    wings.push(pivot);
  }
  g.userData.wings = wings;
  return g;
}

function lighthouse(M: Mats) {
  const g = new THREE.Group();
  const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(1.1, 0), M.rock);
  rock.scale.set(1.4, 0.5, 1.2);
  rock.position.y = 0.1;
  g.add(rock);
  for (let i = 0; i < 5; i++) {
    g.add(cyl(0.32 - i * 0.035, 0.34 - i * 0.035, 0.5, i % 2 ? M.white : M.lhRed, 0, 0.45 + i * 0.5, 0, 12));
  }
  g.add(cyl(0.3, 0.3, 0.06, M.black, 0, 2.95, 0, 12));
  const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.3, 10), M.navWhite);
  lamp.position.y = 3.16;
  g.add(lamp);
  g.add(cyl(0.02, 0.24, 0.25, M.lhRed, 0, 3.31, 0, 10));
  const beamPivot = new THREE.Group();
  beamPivot.position.y = 3.16;
  const cone = new THREE.Mesh(new THREE.ConeGeometry(1.4, 12, 16, 1, true), M.beam);
  cone.rotation.z = Math.PI / 2;
  cone.position.x = 6;
  beamPivot.add(cone);
  g.add(beamPivot);
  g.userData.beam = beamPivot;
  return g;
}

/** Small deterministic PRNG so container colours stay the same each load. */
function mulberry(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ---------- layout ---------- */

/**
 * Where everything sails. Fishing fleets sit off Chennai, Nagapattinam, Rameswaram,
 * Kanyakumari, Kochi and Kozhikode; the ferry and catamarans run between them, and the
 * big ships keep to outer lanes at r = 45 / 47.5 / 50.5.
 */
export const SEA_LAYOUT = {
  grounds: [
    [37, -11],
    [30.5, 4],
    [25, 16],
    [3, 35.5],
    [-21, 10],
    [-26, -5],
  ] as Array<[number, number]>,
  groundRadii: [1.2, 3.4],
  ferry: [
    [34, -23],
    [30, -4],
  ] as [[number, number], [number, number]],
  catKerala: [
    [-33, -10],
    [-26, 22],
  ] as [[number, number], [number, number]],
  catSouth: [
    [12, 22],
    [24, 30],
  ] as [[number, number], [number, number]],
  lighthouses: [
    [32.0, -27.8],
    [-2.5, 33],
  ] as Array<[number, number]>,
};

/* ---------- routes ---------- */

type Route =
  | { kind: 'orbit'; r: number; speed: number; phase: number } // big ships on outer lanes
  | { kind: 'shuttle'; a: [number, number]; b: [number, number]; period: number; phase: number }
  | { kind: 'circle'; cx: number; cz: number; r: number; speed: number; phase: number };

function routePose(route: Route, t: number): { x: number; z: number; heading: number } {
  if (route.kind === 'orbit') {
    const a = route.phase + route.speed * t;
    const x = Math.cos(a) * route.r;
    const z = Math.sin(a) * route.r;
    // tangent direction of travel
    const dx = -Math.sin(a) * Math.sign(route.speed);
    const dz = Math.cos(a) * Math.sign(route.speed);
    return { x, z, heading: Math.atan2(-dz, dx) };
  }
  if (route.kind === 'circle') {
    const a = route.phase + route.speed * t;
    const s = Math.sign(route.speed);
    return {
      x: route.cx + Math.cos(a) * route.r,
      z: route.cz + Math.sin(a) * route.r,
      heading: Math.atan2(-Math.cos(a) * s, -Math.sin(a) * s),
    };
  }
  const u = ((t / route.period + route.phase) % 1 + 1) % 1;
  const p = (1 - Math.cos(u * Math.PI * 2)) / 2; // ease there and back
  const x = route.a[0] + (route.b[0] - route.a[0]) * p;
  const z = route.a[1] + (route.b[1] - route.a[1]) * p;
  const forward = u < 0.5 ? 1 : -1;
  const dx = (route.b[0] - route.a[0]) * forward;
  const dz = (route.b[1] - route.a[1]) * forward;
  return { x, z, heading: Math.atan2(-dz, dx) };
}

interface Vessel {
  obj: THREE.Group;
  route: Route;
  bob: number;
  phase: number;
  turn: number; // smoothed heading
}

interface Flock {
  birds: THREE.Group[];
  offsets: Array<[number, number, number]>;
  route: { cx: number; cz: number; r: number; y: number; speed: number; phase: number };
  flapRate: number;
}

/* ---------- component ---------- */

export function SeaLife({ hourOfDay, reducedMotion }: SeaLifeProps) {
  const M = useMaterials();
  const isNight = hourOfDay < 6 || hourOfDay >= 18.5;

  // Animated sea surface: low-poly ring displaced in the vertex shader, foam on crests
  const sea = useMemo(() => {
    const uniforms = { uTime: { value: 0 } };
    const geo = new THREE.RingGeometry(0.01, SEA_RADIUS, 150, 56);
    const material = new THREE.MeshLambertMaterial({ color: '#3f9db3', flatShading: true });
    material.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = uniforms.uTime;
      shader.vertexShader =
        'uniform float uTime;\nvarying float vH;\n' +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
          float wx = position.x; float wz = -position.y;
          float h = 0.10 * sin(wx * 0.35 + uTime * 1.1) + 0.07 * sin(wz * 0.42 - uTime * 0.9) + 0.05 * sin((wx + wz) * 0.6 + uTime * 1.7);
          transformed.z += h; vH = h;`,
        );
      shader.fragmentShader =
        'varying float vH;\n' +
        shader.fragmentShader.replace(
          '#include <color_fragment>',
          `#include <color_fragment>
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.88, 0.97, 0.98), smoothstep(0.13, 0.21, vH));
          diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 0.82, smoothstep(-0.05, -0.2, vH));`,
        );
    };
    material.customProgramCacheKey = () => 'hh-sea-v1';
    const mesh = new THREE.Mesh(geo, material);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.y = -0.02;
    mesh.receiveShadow = true;
    return { mesh, uniforms };
  }, []);

  const vessels = useMemo<Vessel[]>(() => {
    const list: Vessel[] = [];
    const add = (obj: THREE.Group, route: Route, bob = 1) =>
      list.push({ obj, route, bob, phase: Math.random() * 10, turn: 0 });
    // Outer shipping lanes (clear of the coast all round)
    add(containerShip(M, 7), { kind: 'orbit', r: 47.5, speed: 0.022, phase: 0.6 }, 0.6);
    add(containerShip(M, 21), { kind: 'orbit', r: 45, speed: 0.018, phase: 3.6 }, 0.6);
    add(tanker(M), { kind: 'orbit', r: 50.5, speed: -0.016, phase: 2.2 }, 0.5);
    // Ferry along the Coromandel coast, catamaran shuttles off Kerala and Thoothukudi
    // Routes are laid out so no two paths, fleets, rocks or the coast ever overlap
    // (checked by a clearance simulation; see SEA_LAYOUT below).
    add(ferry(M), { kind: 'shuttle', a: SEA_LAYOUT.ferry[0], b: SEA_LAYOUT.ferry[1], period: 120, phase: 0 }, 0.8);
    add(catamaran(M), { kind: 'shuttle', a: SEA_LAYOUT.catKerala[0], b: SEA_LAYOUT.catKerala[1], period: 160, phase: 0.3 }, 1.2);
    add(catamaran(M), { kind: 'shuttle', a: SEA_LAYOUT.catSouth[0], b: SEA_LAYOUT.catSouth[1], period: 90, phase: 0.7 }, 1.2);
    // Fishing fleets near Chennai, Nagapattinam, Rameswaram, Kanyakumari, Kochi, Kozhikode
    SEA_LAYOUT.grounds.forEach(([cx, cz], gi) => {
      SEA_LAYOUT.groundRadii.forEach((r, k) => {
        add(
          fishingBoat(M, gi * 2 + k),
          { kind: 'circle', cx, cz, r, speed: (k ? -1 : 1) * (0.07 + gi * 0.008), phase: gi + k * 2 },
          1.4,
        );
      });
    });
    list.forEach((v) => v.obj.traverse((o) => ((o as THREE.Mesh).castShadow = true)));
    return list;
  }, [M]);

  const flocks = useMemo<Flock[]>(() => {
    const result: Flock[] = [];
    // V-formations circling over the open sea
    const vee = (n: number): Array<[number, number, number]> =>
      Array.from({ length: n }, (_, i) => {
        if (i === 0) return [0, 0, 0];
        const rank = Math.ceil(i / 2);
        const side = i % 2 ? 1 : -1;
        return [-rank * 1.15, (Math.random() - 0.5) * 0.2, side * rank * 1.05];
      });
    // Flocks fly between the tallest land features (≈6.8) and the cloud bases (≈11.6),
    // each at its own height so formations never meet.
    const lanes = [
      { cx: 0, cz: 0, r: 43, y: 8.9, speed: 0.05, phase: 0 },
      { cx: 0, cz: 0, r: 38, y: 10.8, speed: -0.04, phase: 2.5 },
      { cx: 6, cz: -4, r: 46, y: 7.0, speed: 0.045, phase: 4.4 },
    ];
    lanes.forEach((route, i) => {
      const offsets = vee(i === 1 ? 9 : 7);
      result.push({ birds: offsets.map(() => gull(M)), offsets, route, flapRate: 7 + i });
    });
    // Gulls wheeling low over the fishing grounds
    [0, 4, 3, 2].map((g) => SEA_LAYOUT.grounds[g]).forEach(([cx, cz], i) => {
      const offsets: Array<[number, number, number]> = [
        [0, 0, 0],
        [1.2, 0.5, 0.8],
        [-0.8, -0.3, 1.5],
      ];
      result.push({
        birds: offsets.map(() => gull(M)),
        offsets,
        route: { cx, cz, r: 2.2, y: 3.6 + i * 0.4, speed: 0.35 * (i % 2 ? -1 : 1), phase: i },
        flapRate: 9,
      });
    });
    return result;
  }, [M]);

  const lighthouses = useMemo(() => {
    // Off Chennai's Marina and off Kanyakumari
    return SEA_LAYOUT.lighthouses.map(([x, z]) => {
      const g = lighthouse(M);
      g.position.set(x, 0, z);
      g.scale.setScalar(0.8);
      return g;
    });
  }, [M]);

  useEffect(() => {
    const beams = lighthouses.map((l) => l.userData.beam as THREE.Group);
    beams.forEach((b) => (b.visible = isNight));
    M.navWhite.color.set(isNight ? '#fff6d8' : '#e8e2cc');
  }, [isNight, lighthouses, M]);

  useEffect(
    () => () => {
      sea.mesh.geometry.dispose();
      (sea.mesh.material as THREE.Material).dispose();
      Object.values(M).forEach((m) => m.dispose());
    },
    [sea, M],
  );

  const tRef = useRef(0);
  const tmp = useMemo(() => new THREE.Vector3(), []);

  const place = (t: number) => {
    vessels.forEach((v) => {
      const pose = routePose(v.route, t);
      // smooth heading so shuttles turn instead of snapping
      let d = pose.heading - v.turn;
      d = Math.atan2(Math.sin(d), Math.cos(d));
      v.turn += d * Math.min(1, t === 0 ? 1 : 0.04);
      const y = waveHeight(pose.x, pose.z, t);
      v.obj.position.set(pose.x, y, pose.z);
      v.obj.rotation.set(
        Math.sin(t * 1.3 + v.phase) * 0.04 * v.bob,
        v.turn,
        Math.sin(t * 0.9 + v.phase) * 0.03 * v.bob,
      );
      v.obj.children.forEach((c) => {
        if (c.userData.isWake) (c as THREE.Mesh).position.y = 0.04 - y * 0.5;
      });
    });

    flocks.forEach((f) => {
      const a = f.route.phase + f.route.speed * t;
      const dir = Math.sign(f.route.speed);
      const cx = f.route.cx + Math.cos(a) * f.route.r;
      const cz = f.route.cz + Math.sin(a) * f.route.r;
      const heading = Math.atan2(-Math.cos(a) * dir, -Math.sin(a) * dir);
      f.birds.forEach((b, i) => {
        const [ox, oy, oz] = f.offsets[i];
        tmp.set(ox, oy, oz).applyAxisAngle(THREE.Object3D.DEFAULT_UP, heading);
        b.position.set(cx + tmp.x, f.route.y + tmp.y + Math.sin(t * 0.8 + i) * 0.15, cz + tmp.z);
        b.rotation.set(0, heading, -0.25 * dir); // bank into the turn
        // flap in bursts, then glide
        const glide = Math.sin(t * 0.45 + i * 0.7 + f.route.phase) > 0.35;
        const amp = glide ? 0.06 : 0.75;
        const ang = Math.sin(t * f.flapRate + i * 0.9) * amp + (glide ? 0.08 : 0);
        const wings = b.userData.wings as THREE.Group[];
        wings[0].rotation.x = -ang;
        wings[1].rotation.x = ang;
      });
    });

    lighthouses.forEach((l, i) => {
      (l.userData.beam as THREE.Group).rotation.y = t * 0.9 + i * 2;
    });
  };

  // place everything once so a reduced-motion view still shows the scene
  useEffect(() => place(0), []); // eslint-disable-line react-hooks/exhaustive-deps

  useFrame((_, delta) => {
    if (reducedMotion) return;
    tRef.current += Math.min(delta, 0.05);
    sea.uniforms.uTime.value = tRef.current;
    place(tRef.current);
  });

  return (
    <group>
      <primitive object={sea.mesh} />
      {vessels.map((v, i) => (
        <primitive key={`v${i}`} object={v.obj} />
      ))}
      {flocks.flatMap((f, fi) => f.birds.map((b, bi) => <primitive key={`b${fi}-${bi}`} object={b} />))}
      {lighthouses.map((l, i) => (
        <primitive key={`l${i}`} object={l} />
      ))}
    </group>
  );
}
