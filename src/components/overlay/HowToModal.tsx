import { useState } from 'react';
import { DISTRICTS, STATE_COLORS, STATE_NAMES } from '../../data/districts';
import { BANDS, LAYERS, TEMP_ALERT_LEVELS } from '../../data/layers';
import type { LayerKey } from '../../types/weather';
import { Modal } from './Modal';

interface HowToModalProps {
  wbgtPause: number;
  onClose: () => void;
}

type GuideTab = 'start' | 'layers' | 'alerts' | 'keys' | 'data';

const TABS: ReadonlyArray<{ id: GuideTab; label: string }> = [
  { id: 'start', label: 'Quick start' },
  { id: 'layers', label: 'Layers & terrain' },
  { id: 'alerts', label: 'Alerts & share' },
  { id: 'keys', label: 'Shortcuts' },
  { id: 'data', label: 'Data & contact' },
];

const LAYER_GUIDE: ReadonlyArray<{ key: LayerKey; title: string; desc: string }> = [
  {
    key: 'feels',
    title: 'Feels like',
    desc: 'Apparent temperature adjusted for humidity, wind, and sun. Default layer and basis for the heat risk bands.',
  },
  {
    key: 'temp',
    title: 'Air temp',
    desc: '2 m air temperature used for the 40 / 42.5 / 45 °C heat-alert thresholds.',
  },
  {
    key: 'wbgt',
    title: 'Work heat (WBGT)',
    desc: 'Wet-bulb globe temperature in the sun for outdoor work/rest planning; District view also shows WBGT in shade.',
  },
  {
    key: 'rain',
    title: 'Rain (mm/h)',
    desc: 'Forecast rainfall intensity. Rain particles fall only over districts where rain is forecast under grey clouds.',
  },
  {
    key: 'rh',
    title: 'Humidity',
    desc: 'Relative humidity (%). High humidity significantly increases heat stress at the same air temperature.',
  },
  {
    key: 'uv',
    title: 'UV index',
    desc: 'Sunburn-causing UV strength. Readings of 8+ call for shade and sun protection around midday.',
  },
];

const KEYS: ReadonlyArray<readonly [string, string]> = [
  ['1 – 6', 'Switch layer (Feels, Air, Work heat, Rain, Humidity, UV)'],
  ['Space', 'Play or pause the 48-hour timeline'],
  ['← →', 'Step one hour backward or forward'],
  ['/', 'Jump straight to district search'],
  ['L', 'Toggle 3D Landscape relief view'],
  ['H', 'Toggle clean view (hide all HUD panels)'],
  ['F', 'Toggle browser full screen'],
  ['?', 'Open this guide'],
  ['Esc', 'Close active drawer, search, or dialog'],
];

const STATE_COUNTS = STATE_NAMES.map((state) => ({
  state,
  short: STATE_COLORS[state].short,
  color: STATE_COLORS[state].chip,
  count: DISTRICTS.filter((d) => d.state === state).length,
}));

export function HowToModal({ wbgtPause, onClose }: HowToModalProps) {
  const [tab, setTab] = useState<GuideTab>('start');

  return (
    <Modal id="howto" title="HyperlocalHeat Atlas · Guide" onClose={onClose}>
      <div className="guide-tabs" role="tablist" aria-label="Guide sections">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'start' && (
        <div className="guide-pane" role="tabpanel">
          <p className="guide-lead">
            Live 3D heat-risk atlas covering all <b>{DISTRICTS.length} districts</b> across South
            India, updated hour by hour for the next 48 hours.
          </p>

          <div className="guide-grid-3">
            <div className="guide-tile">
              <span className="kicker">Navigate</span>
              <strong>Orbit, pan &amp; zoom</strong>
              <p className="small">Drag to turn, right-drag (or two fingers) to pan, scroll or pinch to zoom.</p>
            </div>
            <div className="guide-tile">
              <span className="kicker">Inspect</span>
              <strong>Click any district</strong>
              <p className="small">Opens its 48-hour heat &amp; rain outlook, WBGT in sun/shade, and safety advice.</p>
            </div>
            <div className="guide-tile">
              <span className="kicker">Simulate</span>
              <strong>48 h &amp; what-if</strong>
              <p className="small">Scrub the timeline or add up to +6 °C with the Heatwave what-if slider.</p>
            </div>
          </div>

          <h3>5 South Indian states</h3>
          <div className="state-pills">
            {STATE_COUNTS.map((s) => (
              <span key={s.state} className="state-pill">
                <b style={{ background: s.color }} />
                <span>{s.state}</span>
                <small className="tnum">{s.count}</small>
              </span>
            ))}
          </div>
          <p className="small">
            Use <b>All | TN | KL | KA | AP | TG</b> in the top-left masthead to focus any state;
            other states softly dim so you can compare hotspots and alerts cleanly.
          </p>

          <h3>Heat risk bands (Feels like)</h3>
          <div className="legend">
            {BANDS.map((b) => (
              <span key={b.name}>
                <b style={{ background: b.color }} />
                {b.name}
                <small className="tnum">{b.min > -50 ? ` ${b.min} °C+` : ' < 27 °C'}</small>
              </span>
            ))}
          </div>

          <h3>What's new</h3>
          <ul className="guide-list">
            <li>
              <b>All 5 South Indian states:</b> Added Karnataka (30), Andhra Pradesh (26), and
              Telangana (33) alongside Tamil Nadu (38) and Kerala (14) with real district shapes.
            </li>
            <li>
              <b>Editorial cartography HUD:</b> Unified Explorer Drawer (left rail on desktop,
              bottom sheet on phones), labeled <b>Tools</b> menu, and an active-layer color legend.
            </li>
            <li>
              <b>Share &amp; export anywhere:</b> Share the current view or district straight to{' '}
              <b>WhatsApp</b>, copy a deep link, or export <b>CSV / GeoJSON</b> from the drawer.
            </li>
            <li>
              <b>Instant district search:</b> Search by district, city alias (e.g. Bengaluru,
              Hyderabad, Vijayawada, Kochi, Trichy), or state with keyboard support.
            </li>
          </ul>
        </div>
      )}

      {tab === 'layers' && (
        <div className="guide-pane" role="tabpanel">
          <h3>Six live weather layers</h3>
          <div className="layer-cards">
            {LAYER_GUIDE.map((item) => {
              const stops = LAYERS[item.key].stops;
              const gradient = `linear-gradient(90deg, ${stops.map(([, c]) => c).join(', ')})`;
              return (
                <div key={item.key} className="layer-card">
                  <div className="layer-card-head">
                    <strong>{item.title}</strong>
                    <span className="layer-swatch" style={{ background: gradient }} aria-hidden="true" />
                  </div>
                  <p className="small">{item.desc}</p>
                </div>
              );
            })}
          </div>

          <h3>Landscape view &amp; rivers</h3>
          <p>
            Toggle <b>Landscape terrain</b> in the <b>Tools</b> menu (or press <kbd>L</kbd>) to
            switch column heights from weather values to South India's relief: the Western Ghats
            (Kodagu to Agasthyamala), Nilgiris, Anamalai, Palani, and Eastern Ghats (Nallamala
            &amp; Araku), with forests, lakes, and major rivers including the <b>Godavari</b>,{' '}
            <b>Krishna</b>, <b>Tungabhadra</b>, <b>Penna</b>, <b>Kaveri</b>, <b>Vaigai</b>, and{' '}
            <b>Periyar</b>. Choose weather colours or natural terrain colours in Settings.
          </p>
        </div>
      )}

      {tab === 'alerts' && (
        <div className="guide-pane" role="tabpanel">
          <h3>Explorer drawer: Hotspots, Alerts &amp; District</h3>
          <p>
            On desktop, the Explorer sits cleanly on the left rail and can be collapsed anytime. On
            mobile, tap <b>Explore</b> in the masthead to slide it up from the bottom—giving full
            access to rankings, alerts, and district details on phones.
          </p>

          <div className="guide-grid-2">
            <div className="guide-tile">
              <span className="kicker">Heat &amp; work safety</span>
              <strong>40 / 42.5 / 45 °C &amp; WBGT</strong>
              <p className="small">
                Counts districts crossing {TEMP_ALERT_LEVELS.map((l) => `${l}°`).join(' / ')} air
                temperature and flags hours where estimated WBGT reaches <b>{wbgtPause} °C</b>{' '}
                (adjustable in Settings).
              </p>
            </div>
            <div className="guide-tile">
              <span className="kicker">Monsoon &amp; showers</span>
              <strong>IMD rain outlook</strong>
              <p className="small">
                Tracks wet, moderate+, and heavy+ (≥ 64.5 mm/24 h) districts plus 48-hour rainfall
                and probability bars in every district panel.
              </p>
            </div>
          </div>

          <h3>Share &amp; export current view</h3>
          <ul className="guide-list">
            <li>
              <b>WhatsApp:</b> Send a formatted summary of the active region or selected district
              with live readings, health advice, and a clickable link.
            </li>
            <li>
              <b>Copy link:</b> Every view syncs to the URL (<code>?district=…&amp;layer=…&amp;hour=…</code>)
              so colleagues open the exact same forecast hour and district.
            </li>
            <li>
              <b>CSV &amp; GeoJSON:</b> Download all districts in view (with 48-hour peaks and WBGT
              pause hours) directly from the Explorer footer or Settings.
            </li>
          </ul>
        </div>
      )}

      {tab === 'keys' && (
        <div className="guide-pane" role="tabpanel">
          <h3>Keyboard shortcuts</h3>
          <div className="keys-grid">
            {KEYS.map(([k, desc]) => (
              <div key={k} className="key-row">
                <kbd>{k}</kbd>
                <span>{desc}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'data' && (
        <div className="guide-pane" role="tabpanel">
          <h3>Where the numbers come from</h3>
          <p>
            Forecasts are fetched live from <b>Open-Meteo</b> (CC BY 4.0) across <b>177 sample points</b>{' '}
            spanning all 141 districts in 4 parallel requests, refreshed every 15 minutes
            (configurable in Settings). If the live feed is unreachable, the app falls back to the
            last saved live forecast in your browser, then clearly marked sample data.
          </p>
          <p className="small">
            District boundaries follow published shapes (Mayiladuthurai is split from Nagapattinam
            by nearest centre; Puducherry and Karaikal remain separate UT gaps). Work heat (WBGT)
            uses the US NWS closed-form globe-temperature method, and within-district urban heat
            island shading is modelled rather than sensor-measured.
          </p>

          <h3>Questions, feedback or a demo?</h3>
          <address className="contact">
            <strong>Karthikeyan Thiagarajan</strong>
            <a href="mailto:tkarthikeyan@gmail.com">
              <span>Email</span>tkarthikeyan@gmail.com
            </a>
            <a href="tel:+919486772206">
              <span>Phone</span>+91 94867 72206
            </a>
            <a href="https://github.com/carthworks" target="_blank" rel="noopener noreferrer">
              <span>GitHub</span>github.com/carthworks
            </a>
            <a
              href="https://www.linkedin.com/in/carthworks"
              target="_blank"
              rel="noopener noreferrer"
            >
              <span>LinkedIn</span>linkedin.com/in/carthworks
            </a>
          </address>
        </div>
      )}
    </Modal>
  );
}
