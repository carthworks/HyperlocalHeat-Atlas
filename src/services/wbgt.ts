/*
 * Outdoor WBGT (wet-bulb globe temperature) from forecast data.
 *
 * WBGT = 0.7·Tnwb + 0.2·Tg + 0.1·Ta in sun, 0.7·Tnwb + 0.3·Tg in shade (OSHA / ISO 7243 weighting).
 * Globe temperature Tg uses the closed-form estimate of Dimiceli & Piltz (US National Weather
 * Service, Tulsa), driven by solar radiation, its direct/diffuse split, sun height, wind,
 * temperature and humidity. The wet bulb is Open-Meteo's psychrometric wet-bulb temperature
 * (or Stull's 2011 formula when that is missing or the what-if offset changes the air
 * temperature), as in the NWS method. It is a modelled estimate, not an instrument reading.
 */
import type { HourlyData } from '../types/weather';

const SIGMA = 5.67e-8;
const H_COEF = 0.315;
const PRESSURE_HPA = 1010;

/** Stull (2011) wet-bulb temperature (°C) from air temperature (°C) and relative humidity (%). */
export function stullWetBulb(t: number, rh: number): number {
  return (
    t * Math.atan(0.151977 * Math.sqrt(rh + 8.313659)) +
    Math.atan(t + rh) -
    Math.atan(rh - 1.676331) +
    0.00391838 * rh ** 1.5 * Math.atan(0.023101 * rh) -
    4.686035
  );
}

/** Dimiceli & Piltz closed-form black-globe temperature (°C). */
export function globeTemperature(
  ta: number,
  rh: number,
  solar: number,
  fDirect: number,
  cosZenith: number,
  windMs: number,
): number {
  const ea = (rh / 100) * 6.112 * Math.exp((17.502 * ta) / (240.97 + ta)) * (1.0007 + 0.00000346 * PRESSURE_HPA);
  const emissivity = 0.575 * ea ** (1 / 7);
  const fDiffuse = 1 - fDirect;
  const b =
    solar * (fDirect / (4 * SIGMA * Math.max(0.05, cosZenith)) + (1.2 / SIGMA) * fDiffuse) + emissivity * ta ** 4;
  const uMetresPerHour = Math.max(0.5, windMs) * 3600;
  const c = (H_COEF * uMetresPerHour ** 0.58) / 5.3865e-8;
  return (b + c * ta + 7680000) / (c + 256000);
}

export interface WbgtResult {
  sun: number;
  shade: number;
  /** false when radiation inputs were missing and the simple humidity-only estimate was used */
  physical: boolean;
}

/** WBGT for one hour of a forecast series; `wave` is the what-if offset added to air temperature. */
export function wbgtAt(src: HourlyData, i: number, wave = 0): WbgtResult {
  const ta = src.temperature_2m[i] + wave;
  const rh = src.relative_humidity_2m[i];
  const owm = src.wet_bulb_temperature_2m?.[i];
  const tw = wave === 0 && owm != null ? owm : stullWetBulb(ta, rh);
  const solar = src.shortwave_radiation?.[i];
  const windMs = (src.wind_speed_10m[i] ?? 0) / 3.6;

  if (solar == null || Number.isNaN(ta) || Number.isNaN(rh)) {
    // Fallback: Australian BoM simplified formula (shade-like, no sun or wind)
    const e = (rh / 100) * 6.105 * Math.exp((17.27 * ta) / (237.7 + ta));
    const v = 0.567 * ta + 0.393 * e + 3.94;
    return { sun: v, shade: v, physical: false };
  }

  const direct = src.direct_radiation?.[i] ?? 0;
  const dni = src.direct_normal_irradiance?.[i] ?? 0;
  const fDirect = solar > 1 ? Math.min(1, Math.max(0, direct / solar)) : 0;
  const cosZ = dni > 5 ? Math.min(1, Math.max(0.05, direct / dni)) : 0.5;

  const tgSun = globeTemperature(ta, rh, Math.max(0, solar), fDirect, cosZ, windMs);
  const tgShade = globeTemperature(ta, rh, 0, 0, 1, windMs);
  return {
    sun: 0.7 * tw + 0.2 * tgSun + 0.1 * ta,
    shade: 0.7 * tw + 0.3 * tgShade,
    physical: true,
  };
}
