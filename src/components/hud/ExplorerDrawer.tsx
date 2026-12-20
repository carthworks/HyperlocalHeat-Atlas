import type { CSSProperties } from 'react';
import { DISTRICTS, STATE_COLORS } from '../../data/districts';
import {
  BANDS,
  formatLayerValue,
  LAYERS,
  sampleColorRamp,
  TEMP_ALERT_LEVELS,
} from '../../data/layers';
import { rainCategory, type DistrictAlert, type DistrictRain } from '../../services/weatherApi';
import type {
  DistrictWeatherResponse,
  LayerKey,
  StateFocus,
} from '../../types/weather';
import { DistrictPanel } from './DistrictPanel';
import type { RankedDistrict } from './HotspotList';
import type { StateSummary } from './TitleCard';

export type ExplorerTab = 'hotspots' | 'alerts' | 'district';

interface ExplorerDrawerProps {
  open: boolean;
  activeTab: ExplorerTab;
  onTabChange: (tab: ExplorerTab) => void;
  onClose: () => void;
  layer: LayerKey;
  ranked: readonly RankedDistrict[];
  bandCounts: readonly number[];
  stateSummaries: readonly StateSummary[];
  focusState: StateFocus;
  onFocusState: (focus: StateFocus) => void;
  rainLine: string;
  alerts: readonly DistrictAlert[];
  maxHour: number;
  wbgtPause: number;
  rainOutlook: readonly DistrictRain[];
  hourLabel: (hourOffset: number) => string;
  selectedDistrict: number | null;
  data: readonly DistrictWeatherResponse[] | null;
  startIndex: number;
  hour: number;
  wave: number;
  onSelectDistrict: (districtIndex: number) => void;
  onExport: (format: 'csv' | 'geojson') => void;
  onCopyLink: () => void;
  onShareWhatsApp: () => void;
}

const LEVEL_COLORS = ['#f08a3c', '#e0453a', '#8e1b3a'];

export function ExplorerDrawer({
  open,
  activeTab,
  onTabChange,
  onClose,
  layer,
  ranked,
  bandCounts,
  stateSummaries,
  focusState,
  onFocusState,
  rainLine,
  alerts,
  maxHour,
  wbgtPause,
  rainOutlook,
  hourLabel,
  selectedDistrict,
  data,
  startIndex,
  hour,
  wave,
  onSelectDistrict,
  onExport,
  onCopyLink,
  onShareWhatsApp,
}: ExplorerDrawerProps) {
  const levelCounts = TEMP_ALERT_LEVELS.map((_, i) => alerts.filter((a) => a.level > i).length);
  const tempAlerts = alerts
    .filter((a) => a.level > 0)
    .sort((a, b) => b.peakTemp - a.peakTemp)
    .slice(0, 6);
  const pauses = alerts
    .filter((a) => a.pauseHours > 0)
    .sort((a, b) => b.pauseHours - a.pauseHours)
    .slice(0, 6);
  const wettest = rainOutlook
    .filter((r) => r.max24 >= 0.1)
    .sort((a, b) => b.max24 - a.max24)
    .slice(0, 6);
  const heavyCount = rainOutlook.filter((r) => r.max24 >= 64.5).length;
  const moderateCount = rainOutlook.filter((r) => r.max24 >= 15.6).length;
  const wetCount = rainOutlook.filter((r) => r.firstWetHour !== null).length;

  const totalAlertBadges = tempAlerts.length + pauses.length + heavyCount;
  const maxVal = ranked[0]?.value || 1;
  const layerCfg = LAYERS[layer];

  return (
    <aside
      id="explorer"
      className={`card${open ? '' : ' collapsed'}`}
      aria-label="Heat and alerts explorer"
    >
      <div className="drawer-header">
        <div className="drawer-tabs" role="tablist" aria-label="Explorer sections">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'hotspots'}
            onClick={() => onTabChange('hotspots')}
          >
            Hotspots
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'alerts'}
            onClick={() => onTabChange('alerts')}
          >
            Alerts
            {totalAlertBadges > 0 && <span className="tab-badge tnum">{totalAlertBadges}</span>}
          </button>
          {selectedDistrict !== null && (
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'district'}
              onClick={() => onTabChange('district')}
            >
              {DISTRICTS[selectedDistrict].label ?? DISTRICTS[selectedDistrict].name}
            </button>
          )}
        </div>

        <button
          type="button"
          className="drawer-close"
          aria-label="Collapse explorer"
          title="Collapse explorer"
          onClick={onClose}
        >
          <svg
            viewBox="0 0 24 24"
            width="16"
            height="16"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <path d="M18 6L6 18M6 6l12 12" />
          </svg>
        </button>
      </div>

      <div className="drawer-body">
        {activeTab === 'hotspots' && (
          <>
            {stateSummaries.length > 0 && (
              <div className="state-compare" role="group" aria-label="State comparison">
                {stateSummaries.map((s) => (
                  <button
                    key={s.state}
                    type="button"
                    aria-pressed={focusState === s.state}
                    onClick={() =>
                      onFocusState(focusState === s.state ? 'all' : s.state)
                    }
                    style={{ '--stc': STATE_COLORS[s.state].chip } as CSSProperties}
                  >
                    <span className="sc-row">
                      <span className="sc-name">{s.state}</span>
                      <span className="sc-val tnum">{Math.round(s.hottestValue)}°</span>
                    </span>
                    <span className="small tnum">
                      {s.hottestName} · avg {Math.round(s.average)}°
                    </span>
                  </button>
                ))}
              </div>
            )}

            <div className="band-key" aria-label="Heat band counts">
              {BANDS.map((band, idx) => (
                <span key={band.name} className="tnum">
                  <b style={{ background: band.color }} />
                  {band.name} {bandCounts[idx] ?? 0}
                </span>
              ))}
            </div>

            {rainLine && (
              <p className="rain-summary">
                <i aria-hidden="true" />
                <span>{rainLine}</span>
              </p>
            )}

            <div>
              <div className="section-head">
                <h2>Highest {layerCfg.label}</h2>
                <span className="small">Top {ranked.length}</span>
              </div>
              <ol id="hotlist">
                {ranked.map(({ district, value }, idx) => {
                  const hex = sampleColorRamp(layerCfg.stops, value).getHexString();
                  return (
                    <li key={district.index}>
                      <button
                        type="button"
                        onClick={() => onSelectDistrict(district.index)}
                      >
                        <span className="rank tnum">{idx + 1}</span>
                        <span>
                          {district.name}
                          <span className="small">
                            {' '}
                            · {STATE_COLORS[district.state].short}
                          </span>
                        </span>
                        <span className="v">{formatLayerValue(value, layer)}</span>
                        <span className="bar-track" aria-hidden="true">
                          <span
                            className="bar"
                            style={{
                              width: `${Math.max(8, (value / maxVal) * 100)}%`,
                              background: `#${hex}`,
                            }}
                          />
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ol>
            </div>
          </>
        )}

        {activeTab === 'alerts' && (
          <>
            <div className="alert-block">
              <div className="section-head">
                <h3>Air temperature · next {maxHour + 1} h</h3>
              </div>
              <div className="levels tnum">
                {TEMP_ALERT_LEVELS.map((lvl, i) => (
                  <span key={lvl} style={{ borderColor: LEVEL_COLORS[i] }}>
                    <b>{levelCounts[i]}</b> ≥ {lvl} °C
                  </span>
                ))}
              </div>
              {tempAlerts.length === 0 ? (
                <p className="small">
                  No district reaches {TEMP_ALERT_LEVELS[0]} °C air temperature.
                </p>
              ) : (
                <ul className="alert-list">
                  {tempAlerts.map((a) => (
                    <li key={a.index}>
                      <button type="button" onClick={() => onSelectDistrict(a.index)}>
                        <span>
                          <i style={{ background: LEVEL_COLORS[a.level - 1] }} />
                          {DISTRICTS[a.index].name}
                        </span>
                        <span className="small tnum">
                          {(Math.round(a.peakTemp * 10) / 10).toFixed(1)} °C ·{' '}
                          {hourLabel(a.peakTempHour)}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="alert-block">
              <h3>Heavy-work pause watch</h3>
              <p className="small">Hours with estimated WBGT ≥ {wbgtPause} °C</p>
              {pauses.length === 0 ? (
                <p className="small">None in this window.</p>
              ) : (
                <ul className="alert-list">
                  {pauses.map((a) => (
                    <li key={a.index}>
                      <button type="button" onClick={() => onSelectDistrict(a.index)}>
                        <span>{DISTRICTS[a.index].name}</span>
                        <span className="small tnum">
                          {a.pauseHours} h · from {hourLabel(a.firstPauseHour ?? 0)}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="alert-block">
              <h3>Rain outlook</h3>
              <div className="levels tnum">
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
                <ul className="alert-list">
                  {wettest.map((r) => {
                    const cat = rainCategory(r.max24);
                    return (
                      <li key={r.index}>
                        <button type="button" onClick={() => onSelectDistrict(r.index)}>
                          <span>
                            <i style={{ background: cat?.color ?? '#cfe8f3' }} />
                            {DISTRICTS[r.index].name}
                          </span>
                          <span className="small tnum">
                            {r.max24 < 1 ? r.max24.toFixed(1) : Math.round(r.max24)} mm/24 h
                            {r.firstWetHour !== null && r.firstWetHour > 0
                              ? ` · ${hourLabel(r.firstWetHour)}`
                              : ''}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
              <p className="small">
                Wettest 24 h in window; IMD categories (heavy ≥ 64.5 mm).
              </p>
            </div>
          </>
        )}

        {activeTab === 'district' && (
          <DistrictPanel
            districtIndex={selectedDistrict}
            data={data}
            startIndex={startIndex}
            hour={hour}
            wave={wave}
            onCopyLink={onCopyLink}
            onShareWhatsApp={onShareWhatsApp}
          />
        )}
      </div>

      {activeTab !== 'district' && data && (
        <div className="drawer-footer">
          <span className="small">Export current view</span>
          <div className="export-btns">
            <button type="button" onClick={() => onExport('csv')}>
              CSV
            </button>
            <button type="button" onClick={() => onExport('geojson')}>
              GeoJSON
            </button>
            <button
              type="button"
              className="wa-btn"
              onClick={onShareWhatsApp}
              title="Share current view on WhatsApp"
            >
              WhatsApp
            </button>
          </div>
        </div>
      )}
    </aside>
  );
}
