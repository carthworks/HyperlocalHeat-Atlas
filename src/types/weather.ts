export type StateName = 'Tamil Nadu' | 'Kerala';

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
  | 'is_day';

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
}

export interface DistrictWeatherResponse {
  hourly: HourlyData;
  current?: {
    time?: string;
    temperature_2m?: number;
    apparent_temperature?: number;
    relative_humidity_2m?: number;
  };
}
