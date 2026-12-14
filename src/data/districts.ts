import type { District, HexCell, StateName } from '../types/weather';
import { DISTRICT_POINTS, HEX_CELL_DATA } from './hexgrid.generated';

export { DISTRICT_POINTS };

type RawDistrict = readonly [
  name: string,
  state: StateName,
  lon: number,
  lat: number,
  urbanWeight: number,
  label?: string,
];

const RAW_DISTRICTS: readonly RawDistrict[] = [
  ['Chennai', 'Tamil Nadu', 80.27, 13.08, 1, 'Chennai'],
  ['Tiruvallur', 'Tamil Nadu', 79.91, 13.14, 0.2],
  ['Kanchipuram', 'Tamil Nadu', 79.7, 12.83, 0.2],
  ['Chengalpattu', 'Tamil Nadu', 79.97, 12.69, 0.3],
  ['Vellore', 'Tamil Nadu', 79.13, 12.92, 0.5, 'Vellore'],
  ['Ranipet', 'Tamil Nadu', 79.33, 12.93, 0.2],
  ['Tirupattur', 'Tamil Nadu', 78.57, 12.5, 0.15],
  ['Krishnagiri', 'Tamil Nadu', 78.21, 12.52, 0.2],
  ['Dharmapuri', 'Tamil Nadu', 78.16, 12.13, 0.15],
  ['Tiruvannamalai', 'Tamil Nadu', 79.07, 12.23, 0.2],
  ['Villupuram', 'Tamil Nadu', 79.49, 11.94, 0.15],
  ['Kallakurichi', 'Tamil Nadu', 78.96, 11.74, 0.1],
  ['Cuddalore', 'Tamil Nadu', 79.75, 11.75, 0.2],
  ['Salem', 'Tamil Nadu', 78.15, 11.66, 0.5, 'Salem'],
  ['Namakkal', 'Tamil Nadu', 78.17, 11.22, 0.15],
  ['Erode', 'Tamil Nadu', 77.72, 11.34, 0.4],
  ['Nilgiris', 'Tamil Nadu', 76.7, 11.41, 0.1],
  ['Coimbatore', 'Tamil Nadu', 76.96, 11.02, 0.8, 'Coimbatore'],
  ['Tiruppur', 'Tamil Nadu', 77.34, 11.11, 0.5],
  ['Karur', 'Tamil Nadu', 78.08, 10.96, 0.2],
  ['Perambalur', 'Tamil Nadu', 78.88, 11.23, 0.1],
  ['Ariyalur', 'Tamil Nadu', 79.08, 11.14, 0.1],
  ['Tiruchirappalli', 'Tamil Nadu', 78.7, 10.8, 0.6, 'Trichy'],
  ['Thanjavur', 'Tamil Nadu', 79.14, 10.79, 0.3],
  ['Tiruvarur', 'Tamil Nadu', 79.64, 10.77, 0.1],
  ['Nagapattinam', 'Tamil Nadu', 79.84, 10.77, 0.15],
  ['Mayiladuthurai', 'Tamil Nadu', 79.65, 11.1, 0.1],
  ['Pudukkottai', 'Tamil Nadu', 78.82, 10.38, 0.15],
  ['Dindigul', 'Tamil Nadu', 77.98, 10.36, 0.2],
  ['Madurai', 'Tamil Nadu', 78.12, 9.93, 0.8, 'Madurai'],
  ['Theni', 'Tamil Nadu', 77.48, 10.01, 0.15],
  ['Sivaganga', 'Tamil Nadu', 78.48, 9.85, 0.1],
  ['Ramanathapuram', 'Tamil Nadu', 78.83, 9.37, 0.15],
  ['Virudhunagar', 'Tamil Nadu', 77.96, 9.58, 0.2],
  ['Tenkasi', 'Tamil Nadu', 77.31, 8.96, 0.1],
  ['Tirunelveli', 'Tamil Nadu', 77.7, 8.71, 0.4, 'Tirunelveli'],
  ['Thoothukudi', 'Tamil Nadu', 78.13, 8.76, 0.4, 'Thoothukudi'],
  ['Kanniyakumari', 'Tamil Nadu', 77.43, 8.18, 0.2],
  ['Thiruvananthapuram', 'Kerala', 76.95, 8.52, 0.6, 'Thiruvananthapuram'],
  ['Kollam', 'Kerala', 76.6, 8.89, 0.3],
  ['Pathanamthitta', 'Kerala', 76.78, 9.26, 0.1],
  ['Alappuzha', 'Kerala', 76.34, 9.5, 0.2],
  ['Kottayam', 'Kerala', 76.52, 9.59, 0.2],
  ['Idukki', 'Kerala', 76.97, 9.85, 0.05],
  ['Ernakulam', 'Kerala', 76.3, 10.0, 0.7, 'Kochi'],
  ['Thrissur', 'Kerala', 76.21, 10.52, 0.4],
  ['Palakkad', 'Kerala', 76.65, 10.78, 0.3, 'Palakkad'],
  ['Malappuram', 'Kerala', 76.07, 11.07, 0.2],
  ['Kozhikode', 'Kerala', 75.78, 11.26, 0.5, 'Kozhikode'],
  ['Wayanad', 'Kerala', 76.08, 11.69, 0.05],
  ['Kannur', 'Kerala', 75.37, 11.87, 0.3, 'Kannur'],
  ['Kasaragod', 'Kerala', 75.0, 12.5, 0.15],
];

/* Rough outline of Tamil Nadu + Kerala (lon, lat) */
const REGION_OUTLINE: ReadonlyArray<readonly [number, number]> = [
  [74.86, 12.75], [75.5, 12.3], [76.2, 11.9], [76.6, 11.6], [77.2, 11.9],
  [77.7, 12.2], [77.8, 12.8], [78.4, 12.6], [78.6, 12.95], [79.2, 13.05],
  [79.6, 13.45], [80.3, 13.55], [80.32, 13.0], [80.2, 12.5], [79.86, 11.9],
  [79.85, 11.3], [79.87, 10.3], [79.3, 10.28], [79.2, 9.9], [79.3, 9.3],
  [78.6, 9.05], [78.2, 8.6], [77.8, 8.2], [77.55, 8.07], [77.2, 8.3],
  [76.9, 8.5], [76.5, 9.0], [76.25, 9.5], [76.2, 10.0], [75.9, 10.8],
  [75.75, 11.3], [75.4, 11.9],
];

const SCALE = 11;
const CENTER_LON = 77.6;
const CENTER_LAT = 10.8;
const COS_LAT = Math.cos((CENTER_LAT * Math.PI) / 180);

export function project(lon: number, lat: number): [number, number] {
  return [(lon - CENTER_LON) * SCALE * COS_LAT, -(lat - CENTER_LAT) * SCALE];
}

export function unproject(x: number, z: number): [number, number] {
  return [x / (SCALE * COS_LAT) + CENTER_LON, -z / SCALE + CENTER_LAT];
}

export function isInsideRegion(lon: number, lat: number): boolean {
  let inside = false;
  for (let i = 0, j = REGION_OUTLINE.length - 1; i < REGION_OUTLINE.length; j = i++) {
    const [xi, yi] = REGION_OUTLINE[i];
    const [xj, yj] = REGION_OUTLINE[j];
    if ((yi > lat) !== (yj > lat) && lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) {
      inside = !inside;
    }
  }
  return inside;
}

export const DISTRICTS: readonly District[] = RAW_DISTRICTS.map(
  ([name, state, lon, lat, urbanWeight, label], index) => {
    const [x, z] = project(lon, lat);
    return { index, name, state, lon, lat, urbanWeight, label, x, z };
  },
);

export const HEX_RADIUS = 0.62;

/** Hexagons come from real district boundaries, precomputed by scripts/build_hexgrid.py. */
function buildHexGrid(): {
  cells: HexCell[];
  districtCenterCells: Map<number, HexCell>;
  districtPeakUhi: number[];
} {
  const cells: HexCell[] = HEX_CELL_DATA.map(([x, z, districtIndex, slot, coast], index) => {
    let uhi = 0;
    for (const d of DISTRICTS) {
      if (d.urbanWeight >= 0.3) {
        uhi += d.urbanWeight * Math.exp(-((d.x - x) ** 2 + (d.z - z) ** 2) / (2 * 1.5 ** 2));
      }
    }
    return { index, x, z, districtIndex, slot, uhi: Math.min(uhi, 1.2), coast: coast === 1 };
  });

  const districtCenterCells = new Map<number, HexCell>();
  const districtPeakUhi = new Array<number>(DISTRICTS.length).fill(0);

  for (const d of DISTRICTS) {
    let bestCell: HexCell | undefined;
    let bestDistSq = 1e9;
    let peak = 0;

    for (const c of cells) {
      if (c.districtIndex !== d.index) continue;
      if (c.uhi > peak) peak = c.uhi;
      const distSq = (c.x - d.x) ** 2 + (c.z - d.z) ** 2;
      if (distSq < bestDistSq) {
        bestDistSq = distSq;
        bestCell = c;
      }
    }

    if (bestCell) districtCenterCells.set(d.index, bestCell);
    districtPeakUhi[d.index] = peak;
  }

  return { cells, districtCenterCells, districtPeakUhi };
}

const grid = buildHexGrid();

export const HEX_CELLS: readonly HexCell[] = grid.cells;
export const DISTRICT_CENTER_CELLS: ReadonlyMap<number, HexCell> = grid.districtCenterCells;
export const DISTRICT_PEAK_UHI: readonly number[] = grid.districtPeakUhi;
export const COASTAL_PALM_CELLS: readonly HexCell[] = HEX_CELLS.filter(
  (c) => c.coast,
).filter((_, idx) => idx % 3 === 0);

/* ---------- state identity: colours, border, centres ---------- */

export const PLINTH_HEIGHT = 0.5;

export const STATE_NAMES: readonly StateName[] = ['Tamil Nadu', 'Kerala'];

export const STATE_COLORS: Record<StateName, { base: string; chip: string; short: string }> = {
  'Tamil Nadu': { base: '#d9b27a', chip: '#c98a3a', short: 'TN' },
  Kerala: { base: '#5aa35f', chip: '#2f8a4a', short: 'KL' },
};

export function stateOfCell(cell: HexCell): StateName {
  return DISTRICTS[cell.districtIndex].state;
}

export interface StateBorderEdge {
  x: number;
  z: number;
  angle: number;
  a: number;
  b: number;
}

function buildStateBorder(): StateBorderEdge[] {
  const w = Math.sqrt(3) * HEX_RADIUS;
  const vs = 1.5 * HEX_RADIUS;
  const key = (x: number, z: number) => `${Math.round(x * 20)},${Math.round(z * 20)}`;
  const byPos = new Map(HEX_CELLS.map((c) => [key(c.x, c.z), c] as const));
  const dirs: ReadonlyArray<readonly [number, number]> = [
    [w, 0],
    [w / 2, vs],
    [-w / 2, vs],
  ];
  const edges: StateBorderEdge[] = [];
  for (const c of HEX_CELLS) {
    for (const [dx, dz] of dirs) {
      const n = byPos.get(key(c.x + dx, c.z + dz));
      if (!n || stateOfCell(n) === stateOfCell(c)) continue;
      const len = Math.hypot(dx, dz);
      const ex = -dz / len;
      const ez = dx / len;
      edges.push({ x: c.x + dx / 2, z: c.z + dz / 2, angle: Math.atan2(-ez, ex), a: c.index, b: n.index });
    }
  }
  return edges;
}

export const STATE_BORDER_EDGES: readonly StateBorderEdge[] = buildStateBorder();

/** Edges between hexagons of different districts in the same state (thin district lines). */
function buildDistrictBorder(): StateBorderEdge[] {
  const w = Math.sqrt(3) * HEX_RADIUS;
  const vs = 1.5 * HEX_RADIUS;
  const key = (x: number, z: number) => `${Math.round(x * 20)},${Math.round(z * 20)}`;
  const byPos = new Map(HEX_CELLS.map((c) => [key(c.x, c.z), c] as const));
  const dirs: ReadonlyArray<readonly [number, number]> = [
    [w, 0],
    [w / 2, vs],
    [-w / 2, vs],
  ];
  const edges: StateBorderEdge[] = [];
  for (const c of HEX_CELLS) {
    for (const [dx, dz] of dirs) {
      const n = byPos.get(key(c.x + dx, c.z + dz));
      if (!n || n.districtIndex === c.districtIndex || stateOfCell(n) !== stateOfCell(c)) continue;
      const len = Math.hypot(dx, dz);
      edges.push({ x: c.x + dx / 2, z: c.z + dz / 2, angle: Math.atan2(-dx / len, -dz / len), a: c.index, b: n.index });
    }
  }
  return edges;
}

export const DISTRICT_BORDER_EDGES: readonly StateBorderEdge[] = buildDistrictBorder();

function buildStateCenters(): Record<StateName, { x: number; z: number }> {
  const acc: Record<StateName, { x: number; z: number; n: number }> = {
    'Tamil Nadu': { x: 0, z: 0, n: 0 },
    Kerala: { x: 0, z: 0, n: 0 },
  };
  for (const c of HEX_CELLS) {
    const a = acc[stateOfCell(c)];
    a.x += c.x;
    a.z += c.z;
    a.n += 1;
  }
  return {
    'Tamil Nadu': { x: acc['Tamil Nadu'].x / acc['Tamil Nadu'].n, z: acc['Tamil Nadu'].z / acc['Tamil Nadu'].n },
    Kerala: { x: acc.Kerala.x / acc.Kerala.n, z: acc.Kerala.z / acc.Kerala.n },
  };
}

export const STATE_CENTERS = buildStateCenters();

/** Find a district by name or city label, case-insensitive (exact first, then prefix). */
export function findDistrict(query: string): number | null {
  const q = query.trim().toLowerCase();
  if (!q) return null;
  const exact = DISTRICTS.find(
    (d) => d.name.toLowerCase() === q || (d.label ?? '').toLowerCase() === q,
  );
  if (exact) return exact.index;
  const prefix = DISTRICTS.find(
    (d) => d.name.toLowerCase().startsWith(q) || (d.label ?? '').toLowerCase().startsWith(q),
  );
  return prefix ? prefix.index : null;
}

/** Nearest district to a lat/lon, with distance in degrees. */
export function nearestDistrict(lat: number, lon: number): { index: number; deg: number } {
  let best = 0;
  let bestD = Infinity;
  for (const d of DISTRICTS) {
    const dd = Math.hypot((d.lon - lon) * COS_LAT, d.lat - lat);
    if (dd < bestD) {
      bestD = dd;
      best = d.index;
    }
  }
  return { index: best, deg: bestD };
}
