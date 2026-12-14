import { DISTRICTS } from '../../data/districts';
import {
  formatLayerValue,
  LAYERS,
  sampleColorRamp,
  TEMP_ALERT_LEVELS,
} from '../../data/layers';
import { rainCategory, type DistrictAlert, type DistrictRain } from '../../services/weatherApi';
import type { District, LayerKey } from '../../types/weather';

export interface RankedDistrict {
  district: District;
  value: number;
}

interface HotspotListProps {
  layer: LayerKey;
  ranked: readonly RankedDistrict[];
  topOffset: number;
  alerts: readonly DistrictAlert[];
  maxHour: number;
  wbgtPause: number;
  rainOutlook: readonly DistrictRain[];
  hourLabel: (hourOffset: number) => string;
  onSelectDistrict: (districtIndex: number) => void;
}

export function HotspotList({
  layer,
  ranked,
  topOffset,
  alerts,
  maxHour,
  wbgtPause,
  rainOutlook,
  hourLabel,
  onSelectDistrict,
}: HotspotListProps) {
  const levelCounts = TEMP_ALERT_LEVELS.map((_, i) => alerts.filter((a) => a.level > i).length);
  const tempAlerts = alerts
    .filter((a) => a.level > 0)
    .sort((a, b) => b.peakTemp - a.peakTemp)
    .slice(0, 6);
  const pauses = alerts
    .filter((a) => a.pauseHours > 0)
    .sort((a, b) => b.pauseHours - a.pauseHours)
    .slice(0, 6);
  const LEVEL_COLORS = ['#f08a3c', '#e0453a', '#8e1b3a'];
  const wettest = rainOutlook
    .filter((r) => r.max24 >= 0.1)
    .sort((a, b) => b.max24 - a.max24)
    .slice(0, 6);
  const heavyCount = rainOutlook.filter((r) => r.max24 >= 64.5).length;
  const moderateCount = rainOutlook.filter((r) => r.max24 >= 15.6).length;
  const wetCount = rainOutlook.filter((r) => r.firstWetHour !== null).length;
  const maxVal = ranked[0]?.value || 1;
  const layerCfg = LAYERS[layer];

  return (
    <aside
      id="hot"
      className="card"
      style={{
        top: `${topOffset}px`,
        maxHeight: `calc(100% - ${topOffset + 130}px)`,
      }}
    >
      <h2>Highest {layerCfg.label}</h2>
      <ol id="hotlist">
        {ranked.map(({ district, value }) => {
          const hex = sampleColorRamp(layerCfg.stops, value).getHexString();
          return (
            <li key={district.index}>
              <button
                type="button"
                onClick={() => onSelectDistrict(district.index)}
              >
                <span>
                  {district.name}
                  <span className="small">
                    {' '}
                    · {district.state === 'Kerala' ? 'KL' : 'TN'}
                  </span>
                </span>
                <span className="v">{formatLayerValue(value, layer)}</span>
                <span
                  className="bar"
                  style={{
                    width: `${Math.max(8, (value / maxVal) * 100)}%`,
                    background: `#${hex}`,
                  }}
                />
              </button>
            </li>
          );
        })}
      </ol>

      <section id="alerts" aria-label={`Alerts, next ${maxHour + 1} hours`}>
        <h2>Alerts · next {maxHour + 1} h</h2>
        <div className="levels">
          {TEMP_ALERT_LEVELS.map((lvl, i) => (
            <span key={lvl} style={{ borderColor: LEVEL_COLORS[i] }}>
              <b>{levelCounts[i]}</b> ≥ {lvl} °C
            </span>
          ))}
        </div>
        {tempAlerts.length === 0 ? (
          <p className="small">No district reaches {TEMP_ALERT_LEVELS[0]} °C air temperature.</p>
        ) : (
          <ul>
            {tempAlerts.map((a) => (
              <li key={a.index}>
                <button type="button" onClick={() => onSelectDistrict(a.index)}>
                  <span>
                    <i style={{ background: LEVEL_COLORS[a.level - 1] }} />
                    {DISTRICTS[a.index].name}
                  </span>
                  <span className="small">
                    {Math.round(a.peakTemp * 10) / 10} °C · {hourLabel(a.peakTempHour)}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
        <h3>Rain outlook</h3>
        <div className="levels rain">
          <span style={{ borderColor: '#8cc8e6' }}>
            <b>{wetCount}</b> wet
          </span>
          <span style={{ borderColor: '#3f9cd6' }}>
            <b>{moderateCount}</b> moderate+
          </span>
          <span style={{ borderColor: '#1d5fb0' }}>
            <b>{heavyCount}</b> heavy+
          </span>
        </div>
        {wettest.length === 0 ? (
          <p className="small">No rain forecast in this window.</p>
        ) : (
          <ul>
            {wettest.map((r) => {
              const cat = rainCategory(r.max24);
              return (
                <li key={r.index}>
                  <button type="button" onClick={() => onSelectDistrict(r.index)}>
                    <span>
                      <i style={{ background: cat?.color ?? '#cfe8f3' }} />
                      {DISTRICTS[r.index].name}
                    </span>
                    <span className="small">
                      {r.max24 < 1 ? r.max24.toFixed(1) : Math.round(r.max24)} mm/24 h
                      {r.firstWetHour !== null && r.firstWetHour > 0 ? ` · from ${hourLabel(r.firstWetHour)}` : ''}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
        <p className="small">Wettest 24 hours in the window; IMD categories (heavy is 64.5 mm or more).</p>

        <h3>Heavy-work pause watch</h3>
        <p className="small">Hours with estimated WBGT ≥ {wbgtPause} °C</p>
        {pauses.length === 0 ? (
          <p className="small">None in this window.</p>
        ) : (
          <ul>
            {pauses.map((a) => (
              <li key={a.index}>
                <button type="button" onClick={() => onSelectDistrict(a.index)}>
                  <span>{DISTRICTS[a.index].name}</span>
                  <span className="small">
                    {a.pauseHours} h · from {hourLabel(a.firstPauseHour ?? 0)}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </aside>
  );
}
