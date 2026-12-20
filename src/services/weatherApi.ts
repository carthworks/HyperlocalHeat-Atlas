import { DISTRICT_POINTS, DISTRICTS } from '../data/districts';
import { LAYERS, TEMP_ALERT_LEVELS, WBGT_PAUSE } from '../data/layers';
import { stullWetBulb, wbgtAt } from './wbgt';
import type {
  DistrictWeatherResponse,
  HexCell,
  HourlyData,
  HourlyVariable,
  LayerKey,
} from '../types/weather';

const HOURLY_VARIABLES: readonly HourlyVariable[] = [
  'temperature_2m',
  'relative_humidity_2m',
  'apparent_temperature',
  'uv_index',
  'cloud_cover',
  'precipitation',
  'precipitation_probability',
  'wind_speed_10m',
  'is_day',
  'wet_bulb_temperature_2m',
  'shortwave_radiation',
  'direct_radiation',
  'direct_normal_irradiance',
];

const POINTS_PER_REQUEST = 50;

/** Every district's sample points, flattened in district order. */
const ALL_POINTS = DISTRICT_POINTS.flatMap((pts, d) => pts.map(([lon, lat], slot) => ({ d, slot, lon, lat })));

async function fetchBatch(points: typeof ALL_POINTS): Promise<DistrictWeatherResponse[]> {
  const url =
    `https://api.open-meteo.com/v1/forecast?latitude=${points.map((p) => p.lat).join(',')}` +
    `&longitude=${points.map((p) => p.lon).join(',')}` +
    `&current=temperature_2m,apparent_temperature,relative_humidity_2m` +
    `&hourly=${HOURLY_VARIABLES.join(',')}&timezone=Asia%2FKolkata&forecast_days=3`;
  const response = await fetch(url);
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const json: unknown = await response.json();
  return Array.isArray(json) ? (json as DistrictWeatherResponse[]) : [json as DistrictWeatherResponse];
}

/** Average several point series hour by hour (is_day and time come from the first point). */
function averageSeries(series: readonly HourlyData[]): HourlyData {
  const first = series[0];
  const out = { ...first } as HourlyData;
  const keys = Object.keys(first) as Array<keyof HourlyData>;
  for (const k of keys) {
    if (k === 'time' || k === 'is_day') continue;
    const arrays = series.map((s) => s[k] as number[] | undefined).filter((a): a is number[] => Array.isArray(a));
    if (!arrays.length) continue;
    (out[k] as number[]) = arrays[0].map((_, i) => {
      let sum = 0;
      let n = 0;
      for (const a of arrays) {
        const v = a[i];
        if (v != null && !Number.isNaN(v)) {
          sum += v;
          n += 1;
        }
      }
      return n ? sum / n : Number.NaN;
    });
  }
  return out;
}

/**
 * Fetch every district's 2–4 sample points from Open-Meteo (in parallel batches), then
 * return one entry per district: the averaged series plus each point's own series.
 */
export async function fetchLiveWeather(): Promise<DistrictWeatherResponse[]> {
  const batches: Array<typeof ALL_POINTS> = [];
  for (let i = 0; i < ALL_POINTS.length; i += POINTS_PER_REQUEST) {
    batches.push(ALL_POINTS.slice(i, i + POINTS_PER_REQUEST));
  }
  const results = (await Promise.all(batches.map(fetchBatch))).flat();
  if (results.length !== ALL_POINTS.length) throw new Error('Incomplete response');

  const byDistrict: HourlyData[][] = DISTRICTS.map(() => []);
  const currentTime = results[0].current;
  ALL_POINTS.forEach((p, i) => {
    byDistrict[p.d][p.slot] = results[i].hourly;
  });
  return byDistrict.map((points) => ({
    hourly: averageSeries(points),
    points,
    current: currentTime,
  }));
}

export function generateSampleWeather(): DistrictWeatherResponse[] {
  const now = new Date();
  now.setMinutes(0, 0, 0);

  return DISTRICTS.map((d) => {
    const time: string[] = [];
    const hourly: HourlyData = {
      time,
      temperature_2m: [],
      relative_humidity_2m: [],
      apparent_temperature: [],
      uv_index: [],
      cloud_cover: [],
      precipitation: [],
      precipitation_probability: [],
      wet_bulb_temperature_2m: [],
      shortwave_radiation: [],
      direct_radiation: [],
      direct_normal_irradiance: [],
      wind_speed_10m: [],
      is_day: [],
    };

    const hill = [
      'Nilgiris',
      'Idukki',
      'Wayanad',
      'Kodagu',
      'Chikkamagaluru',
      'Alluri Sitharama Raju',
    ].includes(d.name)
      ? -8
      : 0;
    const inland =
      d.state === 'Telangana' ||
      (d.state === 'Tamil Nadu' && d.lon < 79.6) ||
      (d.state === 'Andhra Pradesh' && d.lon < 79.5) ||
      (d.state === 'Karnataka' && d.lat > 14.8 && d.lon > 75.5)
        ? 2
        : 0;

    for (let i = 0; i < 72; i++) {
      const dt = new Date(now.getTime() + i * 36e5);
      const hr = dt.getHours();
      const temp =
        27 +
        inland +
        hill +
        4 * Math.sin(((hr - 9) / 24) * 2 * Math.PI) +
        Math.sin(d.lat * 3) * 0.8;
      const rh = Math.max(
        35,
        Math.min(95, (d.state === 'Kerala' ? 78 : 66) - (temp - 29) * 3),
      );
      const vaporPressure =
        (rh / 100) * 6.105 * Math.exp((17.27 * temp) / (237.7 + temp));

      time.push(
        `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(
          dt.getDate(),
        ).padStart(2, '0')}T${String(hr).padStart(2, '0')}:00`,
      );
      hourly.temperature_2m.push(Number(temp.toFixed(1)));
      hourly.relative_humidity_2m.push(Math.round(rh));
      hourly.apparent_temperature.push(
        Number((temp + 0.33 * vaporPressure - 4.5).toFixed(1)),
      );
      hourly.uv_index.push(
        hr > 6 && hr < 18
          ? Number((9 * Math.sin(((hr - 6) / 12) * Math.PI)).toFixed(1))
          : 0,
      );
      hourly.cloud_cover.push(40);
      hourly.precipitation.push(0);
      hourly.precipitation_probability?.push(0);
      const elev = Math.max(0, Math.sin(((hr - 6) / 12) * Math.PI));
      const sw = hr >= 6 && hr < 18 ? 850 * elev : 0;
      hourly.wet_bulb_temperature_2m?.push(Number(stullWetBulb(temp, rh).toFixed(1)));
      hourly.shortwave_radiation?.push(Math.round(sw));
      hourly.direct_radiation?.push(Math.round(sw * 0.75));
      hourly.direct_normal_irradiance?.push(elev > 0.05 ? Math.round((sw * 0.75) / elev) : 0);
      hourly.wind_speed_10m.push(9);
      hourly.is_day.push(hr >= 6 && hr < 18 ? 1 : 0);
    }

    return { hourly, current: { time: time[0] } };
  });
}

export function getHourlyValue(
  data: readonly DistrictWeatherResponse[],
  districtIndex: number,
  variable: HourlyVariable,
  startIndex: number,
  hourOffset: number,
): number {
  const series = data[districtIndex].hourly[variable];
  if (!series) return Number.NaN;
  const idx = Math.min(series.length - 1, startIndex + hourOffset);
  const val = series[idx];
  return val == null ? Number.NaN : val;
}

export function getDistrictLayerValue(
  data: readonly DistrictWeatherResponse[],
  districtIndex: number,
  layer: LayerKey,
  startIndex: number,
  hourOffset: number,
  wave: number,
): number {
  return layerValueFrom(data[districtIndex].hourly, layer, startIndex, hourOffset, wave);
}

/** Value of a layer for one hour of any series (a district average or one sample point). */
export function layerValueFrom(
  src: HourlyData,
  layer: LayerKey,
  startIndex: number,
  hourOffset: number,
  wave: number,
): number {
  const cfg = LAYERS[layer];
  const i = Math.min(src.time.length - 1, startIndex + hourOffset);
  if (layer === 'wbgt') return wbgtAt(src, i, wave).sun;
  const series = src[cfg.key];
  const v = series?.[i];
  if (v == null) return Number.NaN;
  return v + (cfg.applyWave ? wave : 0);
}

/** Sun and shade WBGT for a district at an hour. */
export function getDistrictWbgt(
  data: readonly DistrictWeatherResponse[],
  districtIndex: number,
  startIndex: number,
  hourOffset: number,
  wave: number,
) {
  const src = data[districtIndex].hourly;
  return wbgtAt(src, Math.min(src.time.length - 1, startIndex + hourOffset), wave);
}

/** Lowest and highest value of a layer across a district's sample points. */
export function getDistrictPointRange(
  data: readonly DistrictWeatherResponse[],
  districtIndex: number,
  layer: LayerKey,
  startIndex: number,
  hourOffset: number,
  wave: number,
): { min: number; max: number; n: number } | null {
  const pts = data[districtIndex].points;
  if (!pts || pts.length < 2) return null;
  const vals = pts.map((p) => layerValueFrom(p, layer, startIndex, hourOffset, wave)).filter((v) => !Number.isNaN(v));
  if (!vals.length) return null;
  return { min: Math.min(...vals), max: Math.max(...vals), n: vals.length };
}

/** IMD 24-hour rainfall categories (mm). */
export const RAIN_CATEGORIES = [
  { name: 'Very light', min: 0.1, color: '#cfe8f3' },
  { name: 'Light', min: 2.5, color: '#8cc8e6' },
  { name: 'Moderate', min: 15.6, color: '#3f9cd6' },
  { name: 'Heavy', min: 64.5, color: '#1d5fb0' },
  { name: 'Very heavy', min: 115.6, color: '#3b2a8f' },
  { name: 'Extremely heavy', min: 204.5, color: '#7a1f6b' },
] as const;

export function rainCategory(mm24: number) {
  let cat: (typeof RAIN_CATEGORIES)[number] | null = null;
  for (const c of RAIN_CATEGORIES) if (mm24 >= c.min) cat = c;
  return cat;
}

export interface DistrictRain {
  index: number;
  total: number; // mm over the window
  max24: number; // wettest 24-hour total in the window, mm
  maxHourly: number; // mm/h
  maxProb: number; // %, NaN when the feed has no probability
  firstWetHour: number | null; // first hour with ≥ 0.2 mm or ≥ 50 % chance
}

/** Rain outlook per district from the hourly forecast. */
export function computeRainOutlook(
  data: readonly DistrictWeatherResponse[],
  districtIndices: readonly number[],
  startIndex: number,
  maxHour: number,
): DistrictRain[] {
  return districtIndices.map((index) => {
    const mm: number[] = [];
    let maxProb = Number.NaN;
    let firstWetHour: number | null = null;
    for (let h = 0; h <= maxHour; h++) {
      const p = getHourlyValue(data, index, 'precipitation', startIndex, h) || 0;
      const prob = getHourlyValue(data, index, 'precipitation_probability', startIndex, h);
      mm.push(p);
      if (!Number.isNaN(prob)) maxProb = Number.isNaN(maxProb) ? prob : Math.max(maxProb, prob);
      if (firstWetHour === null && (p >= 0.2 || prob >= 50)) firstWetHour = h;
    }
    let max24 = 0;
    for (let s = 0; s < mm.length; s++) {
      let sum = 0;
      for (let k = s; k < Math.min(mm.length, s + 24); k++) sum += mm[k];
      max24 = Math.max(max24, sum);
      if (s + 24 >= mm.length) break;
    }
    return {
      index,
      total: mm.reduce((a, b) => a + b, 0),
      max24,
      maxHourly: Math.max(...mm),
      maxProb,
      firstWetHour,
    };
  });
}

export interface DistrictAlert {
  index: number;
  peakTemp: number;
  peakTempHour: number;
  level: number; // 0 none, 1 ≥40, 2 ≥42.5, 3 ≥45
  firstAlertHour: number | null;
  peakWbgt: number;
  pauseHours: number; // hours with estimated WBGT ≥ WBGT_PAUSE
  firstPauseHour: number | null;
}

/** Scan the next hours for each district: peak air temp vs the 40/42.5/45 scale, and WBGT pause hours. */
export function computeAlerts(
  data: readonly DistrictWeatherResponse[],
  districtIndices: readonly number[],
  startIndex: number,
  maxHour: number,
  wave: number,
  pauseAt: number = WBGT_PAUSE,
): DistrictAlert[] {
  return districtIndices.map((index) => {
    let peakTemp = -Infinity;
    let peakTempHour = 0;
    let firstAlertHour: number | null = null;
    let peakWbgt = -Infinity;
    let pauseHours = 0;
    let firstPauseHour: number | null = null;
    for (let h = 0; h <= maxHour; h++) {
      const t = getHourlyValue(data, index, 'temperature_2m', startIndex, h) + wave;
      if (t > peakTemp) {
        peakTemp = t;
        peakTempHour = h;
      }
      if (firstAlertHour === null && t >= TEMP_ALERT_LEVELS[0]) firstAlertHour = h;
      const w = getDistrictLayerValue(data, index, 'wbgt', startIndex, h, wave);
      if (w > peakWbgt) peakWbgt = w;
      if (w >= pauseAt) {
        pauseHours += 1;
        if (firstPauseHour === null) firstPauseHour = h;
      }
    }
    const level = TEMP_ALERT_LEVELS.filter((l) => peakTemp >= l).length;
    return { index, peakTemp, peakTempHour, level, firstAlertHour, peakWbgt, pauseHours, firstPauseHour };
  });
}

export function getCellLayerValue(
  data: readonly DistrictWeatherResponse[],
  cell: HexCell,
  layer: LayerKey,
  startIndex: number,
  hourOffset: number,
  wave: number,
): number {
  const entry = data[cell.districtIndex];
  const src = entry.points?.[cell.slot] ?? entry.hourly;
  const base = layerValueFrom(src, layer, startIndex, hourOffset, wave);
  if (layer === 'rh' || layer === 'uv' || layer === 'rain') return base;
  const isDay = getHourlyValue(data, cell.districtIndex, 'is_day', startIndex, hourOffset);
  return base + cell.uhi * (isDay ? 1.2 : 2);
}

/** Current hour in India as "YYYY-MM-DDTHH", matching Open-Meteo's Asia/Kolkata times. */
export function nowIstHourPrefix(): string {
  return new Date()
    .toLocaleString('sv-SE', { timeZone: 'Asia/Kolkata' })
    .replace(' ', 'T')
    .slice(0, 13);
}

const CACHE_KEY = 'hyperlocalheat3d:last-live';

export function saveWeatherCache(data: readonly DistrictWeatherResponse[]): void {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify({ savedAt: Date.now(), data }));
  } catch {
    /* storage full or unavailable: ignore */
  }
}

/** Last live data saved in this browser, if it still covers the next hours. */
export function loadWeatherCache(): { savedAt: Date; data: DistrictWeatherResponse[] } | null {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { savedAt: number; data: DistrictWeatherResponse[] };
    if (
      !Array.isArray(parsed.data) ||
      parsed.data.length !== DISTRICTS.length ||
      Date.now() - parsed.savedAt > 48 * 36e5
    ) {
      return null;
    }
    return { savedAt: new Date(parsed.savedAt), data: parsed.data };
  } catch {
    return null;
  }
}

export function getCellHeight(value: number, layer: LayerKey): number {
  const scale = LAYERS[layer].heightScale(value);
  return 0.3 + Math.max(0, Math.min(1.25, scale)) * 4;
}

export function getTimeAtHour(
  data: readonly DistrictWeatherResponse[],
  startIndex: number,
  hourOffset: number,
): string {
  const times = data[0].hourly.time;
  return times[Math.min(times.length - 1, startIndex + hourOffset)];
}

export function formatHourLabel(isoTime: string): string {
  const d = new Date(isoTime);
  return d.toLocaleString('en-IN', {
    weekday: 'short',
    hour: 'numeric',
    hour12: true,
  });
}

export function getAverageMetric(
  data: readonly DistrictWeatherResponse[],
  variable: HourlyVariable,
  startIndex: number,
  hourOffset: number,
): number {
  let sum = 0;
  for (let i = 0; i < DISTRICTS.length; i++) {
    sum += getHourlyValue(data, i, variable, startIndex, hourOffset) || 0;
  }
  return sum / DISTRICTS.length;
}
