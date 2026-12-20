export type StateName =
  | 'Tamil Nadu'
  | 'Kerala'
  | 'Karnataka'
  | 'Andhra Pradesh'
  | 'Telangana';

export type LayerKey = 'feels' | 'temp' | 'wbgt' | 'rain' | 'rh' | 'uv';

export type WeatherMode = 'live' | 'cached' | 'sample';

export type StateFocus = 'all' | StateName;

export type HourlyVariable =
  | 'temperature_2m'
  | 'relative_humidity_2m'
  | 'apparent_temperature'
  | 'uv_index'
  | 'cloud_cover'
  | 'precipitation'
  | 'precipitation_probability'
  | 'wind_speed_10m'
  | 'is_day'
  | 'wet_bulb_temperature_2m'
  | 'shortwave_radiation'
  | 'direct_radiation'
  | 'direct_normal_irradiance';

export interface District {
  index: number;
  name: string;
  state: StateName;
  lon: number;
  lat: number;
  urbanWeight: number;
  label?: string;
  x: number;
  z: number;
}

export interface HexCell {
  index: number;
  x: number;
  z: number;
  districtIndex: number;
  uhi: number;
  coast: boolean;
  /** which of the district's weather points this hexagon takes its readings from */
  slot: number;
}

export interface HeatBand {
  name: string;
  min: number;
  color: string;
  advice: string;
}

export interface LayerConfig {
  key: HourlyVariable;
  unit: string;
  label: string;
  stops: ReadonlyArray<readonly [number, string]>;
  heightScale: (value: number) => number;
  applyWave: boolean;
}

export interface HourlyData {
  time: string[];
  temperature_2m: number[];
  relative_humidity_2m: number[];
  apparent_temperature: number[];
  uv_index: number[];
  cloud_cover: number[];
  precipitation: number[];
  /** % chance; may be missing in data saved by older versions */
  precipitation_probability?: number[];
  wind_speed_10m: number[];
  is_day: number[];
  /* radiation and wet bulb for WBGT; missing in data saved by older versions */
  wet_bulb_temperature_2m?: number[];
  shortwave_radiation?: number[];
  direct_radiation?: number[];
  direct_normal_irradiance?: number[];
}

export interface DistrictWeatherResponse {
  /** district average of its sample points */
  hourly: HourlyData;
  /** each sample point's own series, indexed by HexCell.slot */
  points?: HourlyData[];
  current?: {
    time?: string;
    temperature_2m?: number;
    apparent_temperature?: number;
    relative_humidity_2m?: number;
  };
}
