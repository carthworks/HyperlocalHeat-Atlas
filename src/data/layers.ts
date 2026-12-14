import * as THREE from 'three';
import type { HeatBand, LayerConfig, LayerKey } from '../types/weather';

export const BANDS: readonly HeatBand[] = [
  {
    name: 'Comfortable',
    min: -99,
    color: '#3aa6a0',
    advice: 'No heat stress expected. Normal outdoor activity is fine.',
  },
  {
    name: 'Caution',
    min: 27,
    color: '#e9c03f',
    advice:
      'Fatigue is possible with long exposure. Keep water at hand for outdoor work and travel.',
  },
  {
    name: 'Extreme caution',
    min: 32,
    color: '#f08a3c',
    advice:
      'Heat cramps and exhaustion are possible. Move heavy outdoor work out of 12–3 pm and take shade breaks every hour.',
  },
  {
    name: 'Danger',
    min: 41,
    color: '#e0453a',
    advice:
      'Heat exhaustion is likely and heat stroke possible. Stop strenuous outdoor work at midday; check on older people, children and outdoor workers.',
  },
  {
    name: 'Extreme danger',
    min: 54,
    color: '#8e1b3a',
    advice:
      'Heat stroke is highly likely. Stay in cool indoor spaces and get medical help at once for confusion or fainting.',
  },
];

export function getBand(feelsLike: number): HeatBand {
  let result = BANDS[0];
  for (const band of BANDS) {
    if (feelsLike >= band.min) result = band;
  }
  return result;
}

export const LAYERS: Record<LayerKey, LayerConfig> = {
  feels: {
    key: 'apparent_temperature',
    unit: '°C',
    label: 'feels like',
    stops: [
      [18, '#2f8fb0'],
      [24, '#3aa6a0'],
      [27, '#9cc86a'],
      [30, '#e9c03f'],
      [34, '#f08a3c'],
      [41, '#e0453a'],
      [50, '#8e1b3a'],
    ],
    heightScale: (v) => (v - 14) / 34,
    applyWave: true,
  },
  temp: {
    key: 'temperature_2m',
    unit: '°C',
    label: 'air temperature',
    stops: [
      [16, '#2f8fb0'],
      [22, '#3aa6a0'],
      [26, '#9cc86a'],
      [29, '#e9c03f'],
      [33, '#f08a3c'],
      [38, '#e0453a'],
      [44, '#8e1b3a'],
    ],
    heightScale: (v) => (v - 14) / 30,
    applyWave: true,
  },
  wbgt: {
    // Derived from air temperature + humidity (see estimateWbgt); key is the base input
    key: 'temperature_2m',
    unit: '°C',
    label: 'work heat (WBGT est.)',
    stops: [
      [20, '#3aa6a0'],
      [25, '#9cc86a'],
      [28, '#e9c03f'],
      [30, '#f08a3c'],
      [32, '#e0453a'],
      [35, '#8e1b3a'],
    ],
    heightScale: (v) => (v - 16) / 18,
    applyWave: true,
  },
  rain: {
    key: 'precipitation',
    unit: 'mm',
    label: 'rain (mm per hour)',
    stops: [
      [0, '#e4eaee'],
      [0.1, '#cfe8f3'],
      [1, '#8cc8e6'],
      [2.5, '#3f9cd6'],
      [7.5, '#1d5fb0'],
      [15, '#3b2a8f'],
    ],
    heightScale: (v) => Math.sqrt(Math.max(0, v) / 20),
    applyWave: false,
  },
  rh: {
    key: 'relative_humidity_2m',
    unit: '%',
    label: 'relative humidity',
    stops: [
      [30, '#f3e3b5'],
      [55, '#9ed0d8'],
      [75, '#3f9cc0'],
      [95, '#1d4e89'],
    ],
    heightScale: (v) => v / 100,
    applyWave: false,
  },
  uv: {
    key: 'uv_index',
    unit: '',
    label: 'UV index',
    stops: [
      [0, '#6dbb5a'],
      [3, '#e9c03f'],
      [6, '#f08a3c'],
      [8, '#e0453a'],
      [11, '#7b3fa0'],
    ],
    heightScale: (v) => v / 12,
    applyWave: false,
  },
};

export const LAYER_BUTTONS: ReadonlyArray<{ key: LayerKey; label: string; short: string }> = [
  { key: 'feels', label: 'Feels like', short: 'Feels' },
  { key: 'temp', label: 'Air temp', short: 'Air' },
  { key: 'wbgt', label: 'Work heat', short: 'Work heat' },
  { key: 'rain', label: 'Rain', short: 'Rain' },
  { key: 'rh', label: 'Humidity', short: 'Humidity' },
  { key: 'uv', label: 'UV index', short: 'UV' },
];

/**
 * Estimated WBGT (°C) from air temperature and relative humidity, using the
 * Australian Bureau of Meteorology simplified formula. It assumes moderate sun and
 * light wind, so treat it as a screening value, not an ISO 7243 measurement.
 */
export function estimateWbgt(tempC: number, rhPct: number): number {
  const e = (rhPct / 100) * 6.105 * Math.exp((17.27 * tempC) / (237.7 + tempC));
  return 0.567 * tempC + 0.393 * e + 3.94;
}

/** Alert scale for peak air temperature (°C), as used on hyperlocal-heat.vercel.app. */
export const TEMP_ALERT_LEVELS = [40, 42.5, 45] as const;
/** Estimated WBGT at which heavy outdoor work should pause (common occupational guidance). */
export const WBGT_PAUSE = 31;

const _colorA = new THREE.Color();
const _colorB = new THREE.Color();

export function sampleColorRamp(
  stops: ReadonlyArray<readonly [number, string]>,
  value: number,
  target: THREE.Color = new THREE.Color(),
): THREE.Color {
  if (value <= stops[0][0]) {
    return target.set(stops[0][1]);
  }
  for (let i = 1; i < stops.length; i++) {
    if (value <= stops[i][0]) {
      const [a, colorA] = stops[i - 1];
      const [b, colorB] = stops[i];
      _colorA.set(colorA);
      _colorB.set(colorB);
      return target.copy(_colorA).lerp(_colorB, (value - a) / (b - a));
    }
  }
  return target.set(stops[stops.length - 1][1]);
}

export function formatLayerValue(value: number, layer: LayerKey): string {
  if (Number.isNaN(value)) return '–';
  if (layer === 'uv') return value.toFixed(1);
  if (layer === 'rain') return value < 0.05 ? '0 mm' : `${value.toFixed(1)} mm`;
  return Math.round(value) + LAYERS[layer].unit.replace('°C', ' °C');
}
