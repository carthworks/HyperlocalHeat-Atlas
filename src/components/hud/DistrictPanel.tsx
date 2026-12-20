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
  onCopyLink: () => void;
  onShareWhatsApp: () => void;
}

export function DistrictPanel({
  districtIndex,
  data,
  startIndex,
  hour,
  wave,
  onCopyLink,
  onShareWhatsApp,
}: DistrictPanelProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [sparkWidth, setSparkWidth] = useState(300);
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    onCopyLink();
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const observer = new ResizeObserver(() => {
      const inner = el.clientWidth;
      if (inner > 120) setSparkWidth(inner);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [districtIndex]);

  if (districtIndex == null || !data) {
    return (
      <div className="district-view">
        <p className="small">Click any district on the 3D map or pick one from Hotspots to inspect its 48-hour outlook.</p>
      </div>
    );
  }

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
  const ys = Array.from(
    { length: n },
    (_, h) => getHourlyValue(data, districtIndex, 'apparent_temperature', startIndex, h) + wave,
  );
  const lo = Math.min(...ys) - 1;
  const hi = Math.max(...ys) + 1;
  const H = 86;
  const W = sparkWidth;
  const toX = (h: number) => (h / Math.max(1, n - 1)) * (W - 30) + 4;
  const toY = (v: number) => H - 14 - ((v - lo) / (hi - lo)) * (H - 26);
  const points = ys.map((v, h) => `${toX(h).toFixed(1)},${toY(v).toFixed(1)}`).join(' ');
  const clampedHour = Math.min(hour, n - 1);

  const rains = Array.from(
    { length: n },
    (_, h) => getHourlyValue(data, districtIndex, 'precipitation', startIndex, h) || 0,
  );
  const probs = Array.from({ length: n }, (_, h) =>
    getHourlyValue(data, districtIndex, 'precipitation_probability', startIndex, h),
  );
  const rainTotal = rains.reduce((a, b) => a + b, 0);
  const rainMax = Math.max(1, ...rains);
  const probMax = Math.max(0, ...probs.filter((p) => !Number.isNaN(p)));
  const RH = 60;
  const barW = Math.max(1, (W - 30) / Math.max(1, n) - 1);

  return (
    <div className="district-view" aria-live="polite" ref={containerRef}>
      <div className="district-hero">
        <div>
          <div className="kicker" id="pstate">
            {district.state} · {hour ? formatHourLabel(getTimeAtHour(data, startIndex, hour)) : 'Now'}
          </div>
          <h2 id="pname">
            {district.name}
            {district.label && district.label !== district.name ? ` (${district.label})` : ''}
          </h2>
          <span id="badge" style={{ background: band.color }}>
            {band.name}
          </span>
          <button
            type="button"
            className="share-btn"
            onClick={handleCopy}
            title="Copy shareable link to this district forecast"
          >
            {copied ? 'Link copied' : 'Copy link'}
          </button>
          <button
            type="button"
            className="share-btn wa-btn"
            onClick={onShareWhatsApp}
            title="Share this district forecast on WhatsApp"
          >
            WhatsApp
          </button>
        </div>

        <div className="hero-reading">
          <span className="num" id="big">
            {Math.round(feelsLike)}°
          </span>
          <span className="small" id="biglbl">
            feels like
          </span>
        </div>
      </div>

      {/* Actionable health guidance promoted directly under the hero readout */}
      <p id="advice">{band.advice}</p>

      {range && (
        <p className="small tnum" id="prange">
          Across {range.n} forecast points: feels like {Math.round(range.min)}–{Math.round(range.max)} °C
        </p>
      )}

      {/* Primary 3 decision metrics */}
      <div className="primary-metrics">
        <div>
          <span className="small">Air temp</span>
          <span className="metric-val">{Math.round(airTemp)} °C</span>
        </div>
        <div>
          <span className="small">WBGT (sun)</span>
          <span className="metric-val">{(Math.round(wbgt.sun * 10) / 10).toFixed(1)} °C</span>
        </div>
        <div>
          <span className="small">Rain now</span>
          <span className="metric-val">{rainNow < 0.05 ? '0' : rainNow.toFixed(1)} mm</span>
        </div>
      </div>

      {/* Secondary metrics in a compact definition list instead of repeated cards */}
      <dl className="secondary-metrics">
        <div>
          <dt>Humidity</dt>
          <dd className="tnum">{Math.round(humidity)}%</dd>
        </div>
        <div>
          <dt>UV index</dt>
          <dd className="tnum">{uvIndex.toFixed(1)}</dd>
        </div>
        <div>
          <dt>Wind</dt>
          <dd className="tnum">{Math.round(wind)} km/h</dd>
        </div>
        <div>
          <dt>WBGT (shade)</dt>
          <dd className="tnum">{(Math.round(wbgt.shade * 10) / 10).toFixed(1)} °C</dd>
        </div>
        <div>
          <dt>Rain chance</dt>
          <dd className="tnum">{Number.isNaN(rainProb) ? '–' : `${Math.round(rainProb)}%`}</dd>
        </div>
        <div>
          <dt>48 h rain total</dt>
          <dd className="tnum">{rainTotal < 0.1 ? '0 mm' : `${rainTotal.toFixed(rainTotal < 10 ? 1 : 0)} mm`}</dd>
        </div>
      </dl>

      <div className="chart-block">
        <svg id="spark" viewBox={`0 0 ${W} ${H}`} aria-label="Feels-like temperature, next 48 hours">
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
          <polyline points={points} fill="none" stroke="var(--acc)" strokeWidth={2.2} />
          <circle cx={toX(clampedHour)} cy={toY(ys[clampedHour])} r={4.5} fill="var(--acc)" />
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
      </div>

      <div className="chart-block">
        <svg id="rainbars" viewBox={`0 0 ${W} ${RH}`} aria-label="Rain, next 48 hours">
          {probs.map((p, h) =>
            Number.isNaN(p) ? null : (
              <rect
                key={`p${h}`}
                x={toX(h) - barW / 2}
                y={RH - 12 - (p / 100) * (RH - 24)}
                width={barW}
                height={(p / 100) * (RH - 24)}
                fill="#3f9cd6"
                opacity={0.16}
              />
            ),
          )}
          {rains.map((r, h) =>
            r < 0.05 ? null : (
              <rect
                key={`r${h}`}
                x={toX(h) - barW / 2}
                y={RH - 12 - (r / rainMax) * (RH - 24)}
                width={barW}
                height={(r / rainMax) * (RH - 24)}
                fill="#1d5fb0"
              />
            ),
          )}
          <line x1={0} x2={W} y1={RH - 12} y2={RH - 12} stroke="currentColor" opacity={0.25} />
          <rect x={toX(clampedHour) - 1} y={0} width={2} height={RH - 12} fill="var(--acc)" />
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
            : `Rain: ${rainTotal.toFixed(rainTotal < 10 ? 1 : 0)} mm over ${n} h`}
          {probMax > 0 ? ` · chance up to ${Math.round(probMax)}%` : ''}
        </p>
      </div>

      <p className="small" id="uhi">
        {uhiText}
      </p>
    </div>
  );
}
