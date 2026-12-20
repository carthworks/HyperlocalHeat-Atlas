/*
 * Stylised landscape for the Landscape view: relief, rivers, lakes, forest and peak names.
 *
 * Relief is built from the known hill ranges and peak heights of Tamil Nadu and Kerala
 * (Western Ghats spine with the Palghat Gap, Nilgiris, Anamalai and Palani hills, the
 * Eastern Ghats hills) on top of a coastal plain that rises inland. It is a stylised
 * picture for orientation, not survey elevation data. Rivers and lakes follow their
 * main courses approximately.
 */
import { HEX_CELLS, project, unproject } from './districts';

type LatLon = readonly [lat: number, lon: number];
type Ridge = ReadonlyArray<readonly [lat: number, lon: number, elev: number]>;

const COS = Math.cos((13.8 * Math.PI) / 180);

/* ---------- relief ---------- */

const RIDGES: ReadonlyArray<{ pts: Ridge; sigma: number }> = [
  // Western Ghats, north of the Palghat Gap (Kasaragod hills to Wayanad and the Nilgiris)
  { sigma: 0.15, pts: [[12.7, 75.45, 700], [12.2, 75.75, 900], [11.85, 75.95, 1000], [11.7, 76.1, 1100], [11.55, 76.45, 1700], [11.4, 76.72, 2500], [11.3, 76.95, 1500]] },
  // Nilgiris to the Sathyamangalam hills
  { sigma: 0.14, pts: [[11.45, 76.9, 1500], [11.6, 77.2, 1100], [11.75, 77.5, 900]] },
  // Western Ghats, south of the gap (Anamalai, Cardamom hills, Agasthyamala, Mahendragiri)
  { sigma: 0.15, pts: [[10.5, 76.85, 1300], [10.3, 76.95, 2000], [10.17, 77.06, 2650], [9.95, 77.15, 1600], [9.7, 77.18, 1400], [9.45, 77.2, 1300], [9.15, 77.22, 1250], [8.85, 77.25, 1500], [8.62, 77.24, 1850], [8.4, 77.5, 1400], [8.25, 77.5, 500]] },
  // Palani hills (Kodaikanal) spur
  { sigma: 0.11, pts: [[10.2, 77.15, 1900], [10.23, 77.49, 2100], [10.3, 77.75, 1200]] },
  // Varushanad and Meghamalai hills
  { sigma: 0.1, pts: [[9.95, 77.35, 1500], [9.7, 77.45, 1300]] },
  // Western Ghats through Karnataka (Kodagu, Chikkamagaluru, Shivamogga, Uttara Kannada)
  { sigma: 0.18, pts: [[12.4, 75.7, 1650], [13.4, 75.6, 1850], [14.0, 75.0, 1200], [14.9, 74.6, 850], [15.7, 74.4, 800]] },
  // Eastern Ghats (Nallamala & Araku / Visakhapatnam Agency)
  { sigma: 0.22, pts: [[13.7, 79.35, 950], [15.0, 78.9, 850], [16.0, 78.9, 750], [17.8, 82.2, 1250], [18.3, 82.9, 1550]] },
];

/** Isolated hills and plateaus: lat, lon, elevation (m), spread (degrees). */
const HILLS: ReadonlyArray<readonly [number, number, number, number]> = [
  [11.8, 78.2, 1500, 0.12], // Shevaroy Hills (Yercaud)
  [11.27, 78.35, 1300, 0.12], // Kolli Hills
  [11.35, 78.62, 1000, 0.13], // Pachaimalai
  [11.9, 78.8, 900, 0.18], // Kalrayan Hills
  [12.58, 78.85, 1000, 0.18], // Javadhu Hills
  [12.58, 78.64, 1000, 0.06], // Yelagiri
  [10.2, 78.05, 1300, 0.08], // Sirumalai
  [12.55, 77.85, 850, 0.35], // Hosur plateau
  [12.2, 78.1, 520, 0.4], // Dharmapuri plateau
  [11.0, 77.0, 420, 0.3], // Coimbatore plateau
];

function segDist(lat: number, lon: number, a: Ridge[number], b: Ridge[number]): { d: number; e: number } {
  const ax = a[1] * COS;
  const ay = a[0];
  const bx = b[1] * COS;
  const by = b[0];
  const px = lon * COS;
  const py = lat;
  const vx = bx - ax;
  const vy = by - ay;
  const q = vx * vx + vy * vy;
  const u = q ? Math.max(0, Math.min(1, ((px - ax) * vx + (py - ay) * vy) / q)) : 0;
  return { d: Math.hypot(px - ax - u * vx, py - ay - u * vy), e: a[2] + (b[2] - a[2]) * u };
}

/** Small deterministic noise so neighbouring hexagons differ a little. */
function hash(i: number): number {
  const s = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}

/* ---------- rivers and lakes (approximate main courses, lat/lon) ---------- */

export const RIVERS: ReadonlyArray<{ name: string; major: boolean; pts: readonly LatLon[] }> = [
  { name: 'Kaveri', major: true, pts: [[12.12, 77.78], [11.95, 77.8], [11.8, 77.8], [11.6, 77.72], [11.45, 77.68], [11.34, 77.73], [11.08, 77.89], [11.05, 78.14], [10.95, 78.4], [10.86, 78.69], [10.83, 78.95], [10.9, 79.2], [11.0, 79.5], [11.14, 79.84]] },
  { name: 'Kollidam', major: true, pts: [[10.87, 78.7], [10.95, 78.95], [11.05, 79.2], [11.2, 79.5], [11.36, 79.82]] },
  { name: 'Bhavani', major: false, pts: [[11.25, 76.72], [11.3, 76.95], [11.47, 77.11], [11.45, 77.4], [11.45, 77.68]] },
  { name: 'Amaravathi', major: false, pts: [[10.4, 77.25], [10.55, 77.4], [10.73, 77.52], [10.88, 77.8], [10.96, 78.08]] },
  { name: 'Vaigai', major: true, pts: [[9.98, 77.25], [10.05, 77.58], [9.98, 77.85], [9.93, 78.12], [9.72, 78.4], [9.54, 78.59], [9.38, 78.83], [9.35, 79.0]] },
  { name: 'Thamirabarani', major: false, pts: [[8.71, 77.37], [8.71, 77.45], [8.73, 77.7], [8.63, 77.91], [8.64, 78.12]] },
  { name: 'Palar', major: false, pts: [[12.68, 78.62], [12.79, 78.72], [12.92, 79.13], [12.9, 79.32], [12.75, 79.7], [12.69, 79.98], [12.53, 80.17]] },
  { name: 'Thenpennai', major: false, pts: [[12.52, 78.21], [12.35, 78.45], [12.1, 78.85], [11.95, 79.2], [11.85, 79.5], [11.75, 79.78]] },
  { name: 'Periyar', major: true, pts: [[9.6, 77.17], [9.75, 77.05], [9.85, 76.97], [10.05, 76.78], [10.11, 76.5], [10.11, 76.35], [10.18, 76.17]] },
  { name: 'Bharathapuzha', major: true, pts: [[10.78, 76.75], [10.78, 76.65], [10.77, 76.38], [10.81, 76.12], [10.78, 75.92]] },
  { name: 'Pamba', major: false, pts: [[9.43, 77.08], [9.38, 76.79], [9.32, 76.61], [9.45, 76.42]] },
  { name: 'Chaliyar', major: false, pts: [[11.3, 76.3], [11.28, 76.23], [11.2, 76.0], [11.17, 75.8]] },
  { name: 'Krishna', major: true, pts: [[16.4, 74.8], [16.25, 75.8], [16.3, 76.9], [16.05, 78.0], [16.1, 79.0], [16.52, 80.62], [15.85, 80.95]] },
  { name: 'Godavari', major: true, pts: [[18.9, 77.9], [18.85, 78.9], [18.75, 79.8], [17.9, 80.85], [17.0, 81.78], [16.65, 82.25]] },
  { name: 'Tungabhadra', major: false, pts: [[14.0, 75.6], [14.6, 75.85], [15.35, 76.45], [15.85, 77.85]] },
  { name: 'Penna', major: false, pts: [[13.8, 77.6], [14.75, 77.9], [14.55, 78.8], [14.48, 80.15]] },
];

/** Lakes and backwaters: name, centre, half-extent in lat and lon. */
const LAKES: ReadonlyArray<readonly [string, number, number, number, number]> = [
  ['Vembanad', 9.68, 76.38, 0.3, 0.07],
  ['Ashtamudi', 8.98, 76.6, 0.06, 0.06],
  ['Pulicat', 13.45, 80.2, 0.12, 0.08],
  ['Veeranam', 11.33, 79.53, 0.06, 0.05],
  ['Mettur', 11.85, 77.75, 0.07, 0.06],
];

/* ---------- per-hexagon terrain ---------- */

const toLonLat = (x: number, z: number): [number, number] => unproject(x, z);

export interface CellTerrain {
  elev: number; // metres (stylised)
  water: boolean;
  forest: boolean;
  river: boolean;
}

function buildTerrain(): CellTerrain[] {
  // distance from the sea, in hexagon steps, for the coastal plain's gentle rise
  const coast = HEX_CELLS.filter((c) => c.coast);
  const out = HEX_CELLS.map((c, i): CellTerrain => {
    const [lon, lat] = toLonLat(c.x, c.z);
    let dCoast = Infinity;
    for (const k of coast) dCoast = Math.min(dCoast, Math.hypot(k.x - c.x, k.z - c.z));
    let elev = 8 + Math.min(320, dCoast * 9) + hash(i) * 25;
    for (const r of RIDGES) {
      for (let s = 0; s < r.pts.length - 1; s++) {
        const { d, e } = segDist(lat, lon, r.pts[s], r.pts[s + 1]);
        elev = Math.max(elev, e * Math.exp(-(d * d) / (2 * r.sigma * r.sigma)));
      }
    }
    for (const [hl, hn, he, sg] of HILLS) {
      const d = Math.hypot((lon - hn) * COS, lat - hl);
      elev = Math.max(elev, he * Math.exp(-(d * d) / (2 * sg * sg)));
    }
    elev *= 0.94 + hash(i + 7) * 0.12;
    let water = false;
    for (const [, la, lo, hla, hlo] of LAKES) {
      if (((lat - la) / hla) ** 2 + ((lon - lo) / hlo) ** 2 <= 1) water = true;
    }
    return { elev, water, forest: false, river: false };
  });
  // every lake gets at least its nearest hexagon
  for (const [, la, lo] of LAKES) {
    const [x, z] = project(lo, la);
    let best = -1;
    let bd = Infinity;
    HEX_CELLS.forEach((c, i) => {
      const d = Math.hypot(c.x - x, c.z - z);
      if (d < bd) {
        bd = d;
        best = i;
      }
    });
    if (best >= 0 && bd < 1.6) out[best].water = true;
  }
  return out;
}

export const CELL_TERRAIN: readonly CellTerrain[] = buildTerrain();

/* rivers sampled along their course, each sample tied to the hexagon under it */
export interface RiverPath {
  name: string;
  width: number;
  samples: Array<{ x: number; z: number; cell: number }>;
}

function nearestCell(x: number, z: number): { i: number; d: number } {
  let i = -1;
  let d = Infinity;
  HEX_CELLS.forEach((c, k) => {
    const dd = (c.x - x) ** 2 + (c.z - z) ** 2;
    if (dd < d) {
      d = dd;
      i = k;
    }
  });
  return { i, d: Math.sqrt(d) };
}

function buildRivers(): RiverPath[] {
  return RIVERS.map((r) => {
    const pts = r.pts.map(([lat, lon]) => project(lon, lat));
    const samples: RiverPath['samples'] = [];
    for (let s = 0; s < pts.length - 1; s++) {
      const [ax, az] = pts[s];
      const [bx, bz] = pts[s + 1];
      const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 0.2));
      for (let k = 0; k < n; k++) {
        const x = ax + ((bx - ax) * k) / n;
        const z = az + ((bz - az) * k) / n;
        const near = nearestCell(x, z);
        if (near.d < 0.75) samples.push({ x, z, cell: near.i });
      }
    }
    samples.forEach((s) => (CELL_TERRAIN[s.cell] as CellTerrain).river = true);
    return { name: r.name, width: r.major ? 0.26 : 0.18, samples };
  });
}

export const RIVER_PATHS: readonly RiverPath[] = buildRivers();

// forest on hill slopes away from rivers and lakes
CELL_TERRAIN.forEach((t, i) => {
  (t as CellTerrain).forest = t.elev > 550 && !t.water && !t.river && hash(i + 31) < 0.6;
});

/** Names shown in the Landscape view (peak heights are published figures). */
export const LANDSCAPE_LABELS: ReadonlyArray<{ text: string; lat: number; lon: number; kind: 'peak' | 'hills' | 'river' | 'lake' }> = [
  { text: 'Anamudi 2,695 m', lat: 10.17, lon: 77.06, kind: 'peak' },
  { text: 'Doddabetta 2,637 m', lat: 11.4, lon: 76.74, kind: 'peak' },
  { text: 'Agasthyamala 1,868 m', lat: 8.62, lon: 77.24, kind: 'peak' },
  { text: 'Palani Hills', lat: 10.25, lon: 77.5, kind: 'hills' },
  { text: 'Shevaroy Hills', lat: 11.8, lon: 78.2, kind: 'hills' },
  { text: 'Kolli Hills', lat: 11.27, lon: 78.35, kind: 'hills' },
  { text: 'Javadhu Hills', lat: 12.58, lon: 78.85, kind: 'hills' },
  { text: 'Palghat Gap', lat: 10.75, lon: 76.75, kind: 'hills' },
  { text: 'Kaveri', lat: 10.92, lon: 78.42, kind: 'river' },
  { text: 'Vaigai', lat: 9.7, lon: 78.42, kind: 'river' },
  { text: 'Periyar', lat: 10.08, lon: 76.62, kind: 'river' },
  { text: 'Bharathapuzha', lat: 10.79, lon: 76.3, kind: 'river' },
  { text: 'Thamirabarani', lat: 8.68, lon: 77.8, kind: 'river' },
  { text: 'Palar', lat: 12.88, lon: 79.4, kind: 'river' },
  { text: 'Vembanad', lat: 9.62, lon: 76.36, kind: 'lake' },
];

/** Natural colour for a hexagon in the Landscape view. */
export function naturalColor(t: CellTerrain, coast: boolean, i: number): string {
  if (t.water) return '#3f9db3';
  const v = hash(i + 101);
  if (coast && t.elev < 60) return v < 0.5 ? '#e3cf9a' : '#dcc68e';
  if (t.elev < 150) return v < 0.33 ? '#9cc65a' : v < 0.66 ? '#a8cc66' : '#93bd55';
  if (t.elev < 400) return v < 0.5 ? '#88b551' : '#7fae4c';
  if (t.elev < 800) return v < 0.5 ? '#6a9f45' : '#62983f';
  if (t.elev < 1400) return v < 0.5 ? '#4f8a3d' : '#478137';
  if (t.elev < 2000) return '#3f7436';
  return v < 0.5 ? '#6f7a58' : '#7d7a66';
}

/** Column height for the Landscape view (world units, without the base plinth). */
export function reliefHeight(t: CellTerrain): number {
  if (t.water) return 0.12;
  return 0.22 + (Math.min(2700, t.elev) / 2700) * 3.6;
}
