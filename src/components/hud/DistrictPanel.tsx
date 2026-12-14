import { useEffect, useRef, useState } from 'react';
import { DISTRICT_PEAK_UHI, DISTRICTS } from '../../data/districts';
import { BANDS, getBand } from '../../data/layers';
import {
  formatHourLabel,
  getDistrictPointRange,
  getDistrictWbgt,
  getHourlyValue,
  getTimeAtHour,
} from '../../services/weatherApi';
import type { DistrictWeatherResponse } from '../../types/weather';

interface DistrictPanelProps {
  districtIndex: number | null;
  data: readonly DistrictWeatherResponse[] | null;
  startIndex: number;
  hour: number;
  wave: number;
  onClose: () => void;
}

export function DistrictPanel({
  districtIndex,
  data,
  startIndex,
  hour,
  wave,
  onClose,
}: DistrictPanelProps) {
  const panelRef = useRef<HTMLElement>(null);
  const [sparkWidth, setSparkWidth] = useState(300);

  useEffect(() => {
    const el = panelRef.current;
    if (!el) return;
    const observer = new ResizeObserver(() => {
      const inner = el.clientWidth - 36;
      if (inner > 120) setSparkWidth(inner);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [districtIndex]);

  if (districtIndex == null || !data) return null;

  const district = DISTRICTS[districtIndex];
  const feelsLike =
    getHourlyValue(data, districtIndex, 'apparent_temperature', startIndex, hour) + wave;
  const airTemp =
    getHourlyValue(data, districtIndex, 'temperature_2m', startIndex, hour) + wave;
  const humidity = getHourlyValue(
    data,
    districtIndex,
    'relative_humidity_2m',
    startIndex,
    hour,
  );
  const uvIndex =
    getHourlyValue(data, districtIndex, 'uv_index', startIndex, hour) || 0;
  const wind = getHourlyValue(
    data,
    districtIndex,
    'wind_speed_10m',
    startIndex,
    hour,
  );
  const isDay = getHourlyValue(data, districtIndex, 'is_day', startIndex, hour);
  const rainNow = getHourlyValue(data, districtIndex, 'precipitation', startIndex, hour) || 0;
  const rainProb = getHourlyValue(data, districtIndex, 'precipitation_probability', startIndex, hour);
  const band = getBand(feelsLike);
  const wbgt = getDistrictWbgt(data, districtIndex, startIndex, hour, wave);
  const range = getDistrictPointRange(data, districtIndex, 'feels', startIndex, hour, wave);

  const peakUhi = DISTRICT_PEAK_UHI[districtIndex] ?? 0;
  const uhiText =
    peakUhi > 0.15
      ? `Hyperlocal: the densest built-up part of the district runs about +${(
          peakUhi * (isDay ? 1.2 : 2)
        ).toFixed(1)} °C above the district reading (modelled urban heat island).`
      : 'Mostly rural or forested: little urban heat-island effect modelled.';

  // 48-hour sparkline geometry
  const n = Math.min(48, data[0].hourly.time.length - startIndex);
  const ys = Array.from({ length: n }, (_, h) =>
    getHourlyValue(data, districtIndex, 'apparent_temperature', startIndex, h) + wave,
  );
  const lo = Math.min(...ys) - 1;
  const hi = Math.max(...ys) + 1;
  const H = 90;
  const W = sparkWidth;
  const toX = (h: number) => (h / Math.max(1, n - 1)) * (W - 30) + 4;
  const toY = (v: number) => H - 14 - ((v - lo) / (hi - lo)) * (H - 26);
  const points = ys.map((v, h) => `${toX(h).toFixed(1)},${toY(v).toFixed(1)}`).join(' ');
  const clampedHour = Math.min(hour, n - 1);
  const rains = Array.from({ length: n }, (_, h) =>
    getHourlyValue(data, districtIndex, 'precipitation', startIndex, h) || 0,
  );
  const probs = Array.from({ length: n }, (_, h) =>
    getHourlyValue(data, districtIndex, 'precipitation_probability', startIndex, h),
  );
  const rainTotal = rains.reduce((a, b) => a + b, 0);
  const rainMax = Math.max(1, ...rains);
  const probMax = Math.max(0, ...probs.filter((p) => !Number.isNaN(p)));
  const RH = 64;
  const barW = Math.max(1, (W - 30) / Math.max(1, n) - 1);

  return (
    <aside id="panel" className="card on" aria-live="polite" ref={panelRef}>
      <button
        id="pclose"
        type="button"
        aria-label="Close district details"
        onClick={onClose}
      >
        Close
      </button>
      <div className="small" id="pstate">
        {district.state} · {hour ? formatHourLabel(getTimeAtHour(data, startIndex, hour)) : 'now'}
      </div>
      <h2 id="pname">
        {district.name}
        {district.label && district.label !== district.name ? ` (${district.label})` : ''}
      </h2>
      <span id="badge" style={{ background: band.color }}>
        {band.name}
      </span>
      <div>
        <span className="num" id="big">
          {Math.round(feelsLike)}°
        </span>{' '}
        <span className="small" id="biglbl">
          feels like
        </span>
      </div>

      {range && (
        <p className="small" id="prange">
          Across {range.n} forecast points in the district: feels like {Math.round(range.min)}–{Math.round(range.max)} °C
        </p>
      )}

      <div id="grid">
        <div>
          <span className="small">Air temp</span>
          <b>{Math.round(airTemp)} °C</b>
        </div>
        <div>
          <span className="small">Humidity</span>
          <b>{Math.round(humidity)}%</b>
        </div>
        <div>
          <span className="small">UV index</span>
          <b>{uvIndex.toFixed(1)}</b>
        </div>
        <div>
          <span className="small">Wind</span>
          <b>{Math.round(wind)} km/h</b>
        </div>
        <div>
          <span className="small">Work heat in sun</span>
          <b>{Math.round(wbgt.sun * 10) / 10} °C</b>
        </div>
        <div>
          <span className="small">Work heat in shade</span>
          <b>{Math.round(wbgt.shade * 10) / 10} °C</b>
        </div>
        <div>
          <span className="small">Rain this hour</span>
          <b>{rainNow < 0.05 ? '0' : rainNow.toFixed(1)} mm</b>
        </div>
        <div>
          <span className="small">Chance of rain</span>
          <b>{Number.isNaN(rainProb) ? '–' : `${Math.round(rainProb)}%`}</b>
        </div>
      </div>

      <svg id="spark" viewBox={`0 0 ${W} ${H}`} aria-label="Next 48 hours">
        {BANDS.slice(1)
          .filter((b) => b.min > lo && b.min < hi)
          .map((b) => (
            <g key={b.name}>
              <line
                x1={0}
                x2={W}
                y1={toY(b.min)}
                y2={toY(b.min)}
                stroke={b.color}
                strokeDasharray="3 3"
              />
              <text
                x={W - 2}
                y={toY(b.min) - 3}
                textAnchor="end"
                fontSize={11}
                fill={b.color}
              >
                {b.min}°
              </text>
            </g>
          ))}
        <polyline points={points} fill="none" stroke="#ff4a1c" strokeWidth={2.2} />
        <circle
          cx={toX(clampedHour)}
          cy={toY(ys[clampedHour])}
          r={4.5}
          fill="#ff4a1c"
        />
        <text x={4} y={H - 1} fontSize={11} fill="currentColor">
          now
        </text>
        <text x={toX(n - 1)} y={H - 1} fontSize={11} textAnchor="end" fill="currentColor">
          +{n - 1} h
        </text>
        <text x={4} y={12} fontSize={11} fill="currentColor">
          {Math.round(hi - 1)}° max
        </text>
      </svg>

      <p className="small" id="sparkcap">
        Feels-like temperature, next 48 hours
      </p>

      <svg id="rainbars" viewBox={`0 0 ${W} ${RH}`} aria-label="Rain, next 48 hours">
        {probs.map((p, h) =>
          Number.isNaN(p) ? null : (
            <rect key={`p${h}`} x={toX(h) - barW / 2} y={RH - 12 - (p / 100) * (RH - 26)} width={barW} height={(p / 100) * (RH - 26)} fill="#3f9cd6" opacity={0.14} />
          ),
        )}
        {rains.map((r, h) =>
          r < 0.05 ? null : (
            <rect key={`r${h}`} x={toX(h) - barW / 2} y={RH - 12 - (r / rainMax) * (RH - 26)} width={barW} height={(r / rainMax) * (RH - 26)} fill="#1d5fb0" />
          ),
        )}
        <line x1={0} x2={W} y1={RH - 12} y2={RH - 12} stroke="currentColor" opacity={0.25} />
        <rect x={toX(clampedHour) - 1} y={0} width={2} height={RH - 12} fill="#ff4a1c" />
        <text x={4} y={RH - 1} fontSize={11} fill="currentColor">
          now
        </text>
        <text x={W - 2} y={11} fontSize={11} textAnchor="end" fill="currentColor">
          peak {rainMax > 1 || rainTotal > 0 ? Math.max(...rains).toFixed(1) : '0'} mm/h
        </text>
      </svg>
      <p className="small" id="raincap">
        {rainTotal < 0.1
          ? 'No rain forecast in the next 48 hours'
          : `Rain: ${rainTotal.toFixed(rainTotal < 10 ? 1 : 0)} mm in the next ${n} hours`}
        {probMax > 0 ? ` · chance up to ${Math.round(probMax)}% (light bars)` : ''}
      </p>
      <p id="advice">{band.advice}</p>
      <p className="small" id="uhi">
        {uhiText}
      </p>
    </aside>
  );
}
