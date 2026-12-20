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
  // Tamil Nadu (0..37)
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
  ['Thoothukudi', 'Tamil Nadu', 78.13, 8.76, 0.4],
  ['Kanniyakumari', 'Tamil Nadu', 77.43, 8.18, 0.2],

  // Kerala (38..51)
  ['Thiruvananthapuram', 'Kerala', 76.95, 8.52, 0.6, 'Thiruvananthapuram'],
  ['Kollam', 'Kerala', 76.6, 8.89, 0.3],
  ['Pathanamthitta', 'Kerala', 76.78, 9.26, 0.1],
  ['Alappuzha', 'Kerala', 76.34, 9.5, 0.2],
  ['Kottayam', 'Kerala', 76.52, 9.59, 0.2],
  ['Idukki', 'Kerala', 76.97, 9.85, 0.05],
  ['Ernakulam', 'Kerala', 76.3, 10.0, 0.7, 'Kochi'],
  ['Thrissur', 'Kerala', 76.21, 10.52, 0.4],
  ['Palakkad', 'Kerala', 76.65, 10.78, 0.3],
  ['Malappuram', 'Kerala', 76.07, 11.07, 0.2],
  ['Kozhikode', 'Kerala', 75.78, 11.26, 0.5, 'Kozhikode'],
  ['Wayanad', 'Kerala', 76.08, 11.69, 0.05],
  ['Kannur', 'Kerala', 75.37, 11.87, 0.3],
  ['Kasaragod', 'Kerala', 75.0, 12.5, 0.15],

  // Karnataka (52..81)
  ['Bengaluru Urban', 'Karnataka', 77.59, 12.97, 1.0, 'Bengaluru'],
  ['Bengaluru Rural', 'Karnataka', 77.62, 13.2, 0.3],
  ['Ramanagara', 'Karnataka', 77.33, 12.75, 0.2],
  ['Kolar', 'Karnataka', 78.19, 13.14, 0.25],
  ['Chikkaballapura', 'Karnataka', 77.82, 13.55, 0.2],
  ['Tumakuru', 'Karnataka', 77.04, 13.6, 0.35],
  ['Mandya', 'Karnataka', 76.81, 12.58, 0.2],
  ['Mysuru', 'Karnataka', 76.54, 12.25, 0.7, 'Mysuru'],
  ['Chamarajanagara', 'Karnataka', 77.02, 11.98, 0.1],
  ['Kodagu', 'Karnataka', 75.79, 12.44, 0.05],
  ['Hassan', 'Karnataka', 76.12, 12.95, 0.2],
  ['Dakshina Kannada', 'Karnataka', 75.26, 12.82, 0.6, 'Mangaluru'],
  ['Udupi', 'Karnataka', 74.92, 13.5, 0.3],
  ['Chikkamagaluru', 'Karnataka', 75.68, 13.46, 0.1],
  ['Shivamogga', 'Karnataka', 75.2, 14.05, 0.35, 'Shivamogga'],
  ['Davanagere', 'Karnataka', 75.97, 14.44, 0.4],
  ['Chitradurga', 'Karnataka', 76.57, 14.31, 0.2],
  ['Ballari', 'Karnataka', 76.44, 15.05, 0.45, 'Ballari'],
  ['Haveri', 'Karnataka', 75.42, 14.78, 0.15],
  ['Uttara Kannada', 'Karnataka', 74.66, 14.76, 0.1],
  ['Dharwad', 'Karnataka', 75.15, 15.34, 0.6, 'Hubballi'],
  ['Gadag', 'Karnataka', 75.66, 15.51, 0.2],
  ['Koppal', 'Karnataka', 76.14, 15.64, 0.15],
  ['Raichur', 'Karnataka', 76.89, 16.11, 0.3],
  ['Bagalkote', 'Karnataka', 75.65, 16.17, 0.2],
  ['Belagavi', 'Karnataka', 74.76, 16.19, 0.5, 'Belagavi'],
  ['Vijayapura', 'Karnataka', 75.96, 16.88, 0.35],
  ['Yadgir', 'Karnataka', 76.97, 16.66, 0.15],
  ['Kalaburagi', 'Karnataka', 76.83, 17.23, 0.5, 'Kalaburagi'],
  ['Bidar', 'Karnataka', 77.22, 17.98, 0.25],

  // Andhra Pradesh (82..107)
  ['Srikakulam', 'Andhra Pradesh', 84.23, 18.63, 0.2],
  ['Parvathipuram Manyam', 'Andhra Pradesh', 83.48, 18.75, 0.1],
  ['Vizianagaram', 'Andhra Pradesh', 83.42, 18.24, 0.25],
  ['Visakhapatnam', 'Andhra Pradesh', 83.31, 17.73, 0.85, 'Visakhapatnam'],
  ['Anakapalli', 'Andhra Pradesh', 82.77, 17.58, 0.2],
  ['Alluri Sitharama Raju', 'Andhra Pradesh', 82.32, 18.03, 0.05],
  ['Kakinada', 'Andhra Pradesh', 82.3, 17.01, 0.45, 'Kakinada'],
  ['East Godavari', 'Andhra Pradesh', 81.72, 17.03, 0.4],
  ['Konaseema', 'Andhra Pradesh', 82.05, 16.57, 0.15],
  ['West Godavari', 'Andhra Pradesh', 81.54, 16.57, 0.25],
  ['Eluru', 'Andhra Pradesh', 81.18, 16.95, 0.25],
  ['Krishna', 'Andhra Pradesh', 81.08, 16.23, 0.3],
  ['NTR', 'Andhra Pradesh', 80.62, 16.51, 0.75, 'Vijayawada'],
  ['Guntur', 'Andhra Pradesh', 80.45, 16.24, 0.6],
  ['Bapatla', 'Andhra Pradesh', 80.44, 15.88, 0.15],
  ['Palnadu', 'Andhra Pradesh', 79.85, 16.41, 0.2],
  ['Prakasam', 'Andhra Pradesh', 79.68, 15.46, 0.25],
  ['Sri Potti Sriramulu Nellore', 'Andhra Pradesh', 79.85, 14.76, 0.45, 'Nellore'],
  ['Tirupati', 'Andhra Pradesh', 79.42, 13.63, 0.5, 'Tirupati'],
  ['Chittoor', 'Andhra Pradesh', 79.04, 13.27, 0.25],
  ['Annamayya', 'Andhra Pradesh', 78.68, 13.81, 0.15],
  ['YSR', 'Andhra Pradesh', 78.58, 14.71, 0.35, 'Kadapa'],
  ['Nandyal', 'Andhra Pradesh', 78.26, 15.48, 0.2],
  ['Kurnool', 'Andhra Pradesh', 77.81, 15.6, 0.45, 'Kurnool'],
  ['Anantapuramu', 'Andhra Pradesh', 77.63, 14.85, 0.4, 'Anantapur'],
  ['Sri Sathya Sai', 'Andhra Pradesh', 77.73, 14.09, 0.15],

  // Telangana (108..140)
  ['Hyderabad', 'Telangana', 78.47, 17.4, 1.0, 'Hyderabad'],
  ['Medchal Malkajgiri', 'Telangana', 78.55, 17.52, 0.65],
  ['Ranga Reddy', 'Telangana', 78.42, 17.15, 0.5],
  ['Sangareddy', 'Telangana', 77.94, 17.8, 0.25],
  ['Vikarabad', 'Telangana', 77.76, 17.24, 0.1],
  ['Medak', 'Telangana', 78.24, 17.96, 0.15],
  ['Siddipet', 'Telangana', 78.87, 18.04, 0.2],
  ['Yadadri Bhuvanagiri', 'Telangana', 78.99, 17.43, 0.15],
  ['Nalgonda', 'Telangana', 79.05, 16.89, 0.25],
  ['Suryapet', 'Telangana', 79.71, 17.2, 0.2],
  ['Khammam', 'Telangana', 80.37, 17.2, 0.4, 'Khammam'],
  ['Bhadradri Kothagudem', 'Telangana', 80.72, 17.69, 0.2],
  ['Mahabubabad', 'Telangana', 79.91, 17.64, 0.15],
  ['Jangaon', 'Telangana', 79.28, 17.73, 0.15],
  ['Warangal Urban', 'Telangana', 79.5, 18.02, 0.65, 'Warangal'],
  ['Warangal Rural', 'Telangana', 79.7, 17.92, 0.15],
  ['Mulugu', 'Telangana', 80.31, 18.22, 0.05],
  ['Jayashankar Bhupalapally', 'Telangana', 79.84, 18.48, 0.1],
  ['Karimnagar', 'Telangana', 79.2, 18.39, 0.45, 'Karimnagar'],
  ['Peddapalli', 'Telangana', 79.42, 18.63, 0.25],
  ['Rajanna Sircilla', 'Telangana', 78.75, 18.41, 0.15],
  ['Jagtial', 'Telangana', 78.9, 18.79, 0.2],
  ['Mancherial', 'Telangana', 79.46, 19.04, 0.25],
  ['Komaram Bheem', 'Telangana', 79.37, 19.35, 0.1],
  ['Adilabad', 'Telangana', 78.55, 19.5, 0.25, 'Adilabad'],
  ['Nirmal', 'Telangana', 78.33, 19.11, 0.2],
  ['Nizamabad', 'Telangana', 78.27, 18.69, 0.4, 'Nizamabad'],
  ['Kamareddy', 'Telangana', 78.06, 18.29, 0.15],
  ['Mahabubnagar', 'Telangana', 77.99, 16.77, 0.3],
  ['Narayanpet', 'Telangana', 77.58, 16.7, 0.1],
  ['Wanaparthy', 'Telangana', 78.05, 16.3, 0.15],
  ['Jogulamba Gadwal', 'Telangana', 77.82, 16.07, 0.15],
  ['Nagarkurnool', 'Telangana', 78.56, 16.44, 0.1],
];

const SCALE = 6.2;
const CENTER_LON = 78.8;
const CENTER_LAT = 13.8;
const COS_LAT = Math.cos((CENTER_LAT * Math.PI) / 180);

export function project(lon: number, lat: number): [number, number] {
  return [(lon - CENTER_LON) * SCALE * COS_LAT, -(lat - CENTER_LAT) * SCALE];
}

export function unproject(x: number, z: number): [number, number] {
  return [x / (SCALE * COS_LAT) + CENTER_LON, -z / SCALE + CENTER_LAT];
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

export const STATE_NAMES: readonly StateName[] = [
  'Tamil Nadu',
  'Kerala',
  'Karnataka',
  'Andhra Pradesh',
  'Telangana',
];

export const STATE_COLORS: Record<StateName, { base: string; chip: string; short: string }> = {
  'Tamil Nadu': { base: '#d9b27a', chip: '#c98a3a', short: 'TN' },
  Kerala: { base: '#5aa35f', chip: '#2f8a4a', short: 'KL' },
  Karnataka: { base: '#c98e7c', chip: '#b85a43', short: 'KA' },
  'Andhra Pradesh': { base: '#79a7c2', chip: '#2f73a3', short: 'AP' },
  Telangana: { base: '#a68bc2', chip: '#73539e', short: 'TG' },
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
    Karnataka: { x: 0, z: 0, n: 0 },
    'Andhra Pradesh': { x: 0, z: 0, n: 0 },
    Telangana: { x: 0, z: 0, n: 0 },
  };
  for (const c of HEX_CELLS) {
    const a = acc[stateOfCell(c)];
    a.x += c.x;
    a.z += c.z;
    a.n += 1;
  }
  const result = {} as Record<StateName, { x: number; z: number }>;
  for (const state of STATE_NAMES) {
    const a = acc[state];
    result[state] = { x: a.x / Math.max(1, a.n), z: a.z / Math.max(1, a.n) };
  }
  return result;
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
