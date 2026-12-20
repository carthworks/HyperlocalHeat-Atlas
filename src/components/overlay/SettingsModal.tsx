import type { ReactNode } from 'react';
import { STATE_NAMES } from '../../data/districts';
import { LAYER_BUTTONS } from '../../data/layers';
import type { Settings } from '../../settings';
import type { StateFocus } from '../../types/weather';
import { Modal } from './Modal';

interface SettingsModalProps {
  settings: Settings;
  update: <K extends keyof Settings>(key: K, value: Settings[K]) => void;
  reset: () => void;
  lastUpdated: string;
  onRefresh: () => void;
  onExport: (format: 'csv' | 'geojson') => void;
  onShareWhatsApp: () => void;
  onClose: () => void;
}

function Switch({ checked, onChange, children, hint }: { checked: boolean; onChange: (v: boolean) => void; children: ReactNode; hint?: string }) {
  return (
    <label className="switch">
      <input type="checkbox" role="switch" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span className="track" aria-hidden="true" />
      <span>
        {children}
        {hint && <small>{hint}</small>}
      </span>
    </label>
  );
}

function Segmented<T extends string | number>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: ReadonlyArray<readonly [T, string]>;
  onChange: (v: T) => void;
}) {
  return (
    <div className="field">
      <span className="flabel">{label}</span>
      <div className="seg" role="radiogroup" aria-label={label}>
        {options.map(([v, text]) => (
          <button key={String(v)} type="button" role="radio" aria-checked={value === v} onClick={() => onChange(v)}>
            {text}
          </button>
        ))}
      </div>
    </div>
  );
}

export function SettingsModal({ settings: s, update, reset, lastUpdated, onRefresh, onExport, onShareWhatsApp, onClose }: SettingsModalProps) {
  return (
    <Modal
      id="settings"
      title="Settings"
      onClose={onClose}
      footer={
        <>
          <span className="small">Saved automatically in this browser.</span>
          <span className="grow" />
          <button type="button" onClick={reset}>
            Reset to defaults
          </button>
        </>
      }
    >
      <fieldset>
        <legend>When the map opens</legend>
        <Switch checked={s.showWelcome} onChange={(v) => update('showWelcome', v)}>
          Show the welcome message
        </Switch>
        <Segmented
          label="Start on layer"
          value={s.defaultLayer}
          options={LAYER_BUTTONS.map((b) => [b.key, b.label] as const)}
          onChange={(v) => update('defaultLayer', v)}
        />
        <Segmented<StateFocus>
          label="Start with"
          value={s.defaultFocus}
          options={[
            ['all', 'All 5 states'] as const,
            ...STATE_NAMES.map((st) => [st, st] as const),
          ]}
          onChange={(v) => update('defaultFocus', v)}
        />
      </fieldset>

      <fieldset>
        <legend>Display</legend>
        <Switch checked={s.cityLabels} onChange={(v) => update('cityLabels', v)}>
          City labels with readings
        </Switch>
        <Switch checked={s.stateLabels} onChange={(v) => update('stateLabels', v)}>
          State names over the map
        </Switch>
        <Switch checked={s.seaLife} onChange={(v) => update('seaLife', v)} hint="Turn off on slow phones or laptops">
          Ships, birds, lighthouses and waves
        </Switch>
        <Segmented
          label="Animation"
          value={s.motion}
          options={[
            ['auto', 'Full'],
            ['reduced', 'Reduced'],
          ]}
          onChange={(v) => update('motion', v)}
        />
        <Segmented
          label="Shadows"
          value={s.shadows}
          options={[
            ['auto', 'Auto'],
            ['on', 'On'],
            ['off', 'Off'],
          ]}
          onChange={(v) => update('shadows', v)}
        />
      </fieldset>

      <fieldset>
        <legend>Landscape</legend>
        <Switch checked={s.rivers} onChange={(v) => update('rivers', v)} hint="Kaveri, Vaigai, Periyar and other main rivers">
          Show rivers on every view
        </Switch>
        <Switch checked={s.startLandscape} onChange={(v) => update('startLandscape', v)}>
          Open in Landscape view
        </Switch>
        <Segmented
          label="Landscape view colours"
          value={s.landscapeColors}
          options={[
            ['heat', 'Selected layer'],
            ['natural', 'Natural'],
          ]}
          onChange={(v) => update('landscapeColors', v)}
        />
      </fieldset>

      <fieldset>
        <legend>Alerts</legend>
        <div className="field">
          <label className="flabel" htmlFor="wbgtPause">
            Heavy-work pause at estimated WBGT of <b>{s.wbgtPause} °C</b>
          </label>
          <input
            id="wbgtPause"
            type="range"
            min={28}
            max={33}
            step={0.5}
            value={s.wbgtPause}
            onChange={(e) => update('wbgtPause', Number(e.target.value))}
          />
          <small>Lower it for heavy labour or workers not used to the heat; 31 °C is a common default.</small>
        </div>
      </fieldset>

      <fieldset>
        <legend>Data</legend>
        <Segmented<Settings['refreshMinutes']>
          label="Refresh live data"
          value={s.refreshMinutes}
          options={[
            [15, 'Every 15 min'],
            [30, '30 min'],
            [60, '1 hour'],
            [0, 'Off'],
          ]}
          onChange={(v) => update('refreshMinutes', v)}
        />
        <div className="field">
          <span className="flabel">{lastUpdated}</span>
          <div className="btnrow">
            <button type="button" onClick={onRefresh}>
              Refresh now
            </button>
            <button type="button" onClick={() => onExport('csv')}>
              Download CSV
            </button>
            <button type="button" onClick={() => onExport('geojson')}>
              Download GeoJSON
            </button>
            <button type="button" className="wa-btn" onClick={onShareWhatsApp}>
              Share on WhatsApp
            </button>
          </div>
          <small>Exports hold the shown hour for the districts in view, with 48-hour peaks.</small>
        </div>
      </fieldset>
    </Modal>
  );
}
