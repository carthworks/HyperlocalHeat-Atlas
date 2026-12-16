import { BANDS, TEMP_ALERT_LEVELS } from '../../data/layers';
import { STATE_COLORS } from '../../data/districts';
import { Modal } from './Modal';

interface HowToModalProps {
  wbgtPause: number;
  onClose: () => void;
}

const SECTIONS = [
  ['new', "What's new"],
  ['read', 'Read the map'],
  ['landscape', 'Landscape'],
  ['move', 'Move around'],
  ['layers', 'Layers'],
  ['time', 'Look ahead'],
  ['find', 'Find places'],
  ['alerts', 'Alerts and export'],
  ['keys', 'Shortcuts'],
  ['data', 'About the data'],
  ['contact', 'Contact'],
] as const;

const LAYER_HELP: ReadonlyArray<[string, string]> = [
  ['Feels like', 'Apparent temperature: air temperature adjusted for humidity, wind and sun. The default, and what the heat bands use.'],
  ['Air temp', 'Plain air temperature 2 m above the ground. Used for the 40 / 42.5 / 45 °C alert scale.'],
  ['Work heat', 'WBGT (wet-bulb globe temperature) in the sun, the measure employers use to plan outdoor work and rest. It combines heat, humidity, sunshine and wind; the district panel also shows it in the shade.'],
  ['Rain', 'Forecast rain in mm per hour. Rain falls on the map only over districts where it is forecast, under grey clouds; the Rain outlook lists the wettest districts by IMD category.'],
  ['Humidity', 'Relative humidity. High humidity makes the same temperature much harder on the body.'],
  ['UV index', 'Strength of sunburn-causing UV. 8 and above needs shade and cover at midday.'],
];

const KEYS: ReadonlyArray<[string, string]> = [
  ['?', 'Open this guide'],
  ['1 – 6', 'Switch layer (Feels, Air, Work heat, Rain, Humidity, UV)'],
  ['Space', 'Play or pause the timeline'],
  ['← →', 'Step one hour back or forward'],
  ['L', 'Landscape view on or off'],
  ['H', 'Hide or show all panels and labels (clean view)'],
  ['F', 'Browser full screen on or off'],
  ['/', 'Jump to the search box'],
  ['Esc', 'Close a panel or dialog'],
];

export function HowToModal({ wbgtPause, onClose }: HowToModalProps) {
  const jump = (id: string) =>
    document.getElementById(`howto-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });

  return (
    <Modal id="howto" title="How to use HyperlocalHeat Atlas" onClose={onClose}>
      <nav className="chips" aria-label="Guide sections">
        {SECTIONS.map(([id, label]) => (
          <button key={id} type="button" onClick={() => jump(id)}>
            {label}
          </button>
        ))}
      </nav>

      <section id="howto-new">
        <h3>What's new in HyperlocalHeat Atlas</h3>
        <ul>
          <li><b>Clean view and full screen.</b> Press <kbd>H</kbd> (or the eye button) to hide every panel and label and see only the map; <kbd>H</kbd> or <kbd>Esc</kbd> brings them back. <kbd>F</kbd> fills the whole screen.</li>
          <li><b>Landscape view.</b> Press the mountain button (or <kbd>L</kbd>) to raise the map into hills and mountains, with rivers, lakes, forest and named peaks.</li>
          <li><b>Real district shapes.</b> All 52 districts follow published boundaries, with thin lines between them and the real coastline.</li>
          <li><b>2 to 4 forecast points per district.</b> 138 points in all, so hills and plains inside one district can differ; the district panel shows the range.</li>
          <li><b>Proper work heat (WBGT).</b> Now uses sunshine and wind as well as heat and humidity, in sun and in shade.</li>
          <li><b>Live rain.</b> A Rain layer, rain falling only where it is forecast, a rain outlook by IMD category, and 48-hour rain bars per district.</li>
          <li><b>Tamil Nadu and Kerala side by side.</b> Compare the two states or focus on one from the title card.</li>
          <li><b>Find faster.</b> Search any district or city, jump to your location, and use the shortcuts below.</li>
          <li><b>Alerts and export.</b> 40 / 42.5 / 45 °C alerts, a work-pause watch, and CSV or GeoJSON downloads in Settings.</li>
          <li><b>Settings that stick.</b> Start-up view, labels, animation, refresh rate and the work-pause threshold are remembered.</li>
          <li><b>A livelier sea.</b> Ships, fishing fleets, gulls and lighthouses, laid out so nothing ever collides.</li>
        </ul>
      </section>

      <section id="howto-read">
        <h3>Taller and redder means more heat stress</h3>
        <p>
          Every hexagon belongs to a district. Its height and colour show the selected layer; the city
          shading inside a district adds a modelled urban heat-island effect.
        </p>
        <div className="legend">
          {BANDS.map((b) => (
            <span key={b.name}>
              <b style={{ background: b.color }} />
              {b.name}
              <small>{b.min > -50 ? ` ${b.min} °C+` : ' below 27 °C'}</small>
            </span>
          ))}
        </div>
        <p>
          The base shows the state: <b style={{ color: STATE_COLORS['Tamil Nadu'].chip }}>sand for Tamil Nadu</b>,{' '}
          <b style={{ color: STATE_COLORS.Kerala.chip }}>green for Kerala</b>, with a white wall along the border.
          Grey hexagons belong to the state you have hidden.
        </p>
      </section>

      <section id="howto-landscape">
        <h3>Landscape view shows the lie of the land</h3>
        <p>
          The mountain button in the top bar switches column height from the selected layer to the land
          itself: the Western Ghats with the Palghat Gap, the Nilgiris, Anamalai and Palani hills, and the
          Eastern Ghats hills, with forest on the slopes, lakes such as Vembanad, and the main rivers. Colours
          still show the selected layer, or natural colours if you choose that in Settings. The relief is
          stylised from the known hill ranges and peak heights, not survey elevation data; rivers and lakes
          follow their main courses approximately.
        </p>
      </section>

      <section id="howto-move">
        <h3>Drag to turn, scroll to zoom, click for details</h3>
        <ul>
          <li><b>Turn:</b> drag with the left mouse button, or one finger.</li>
          <li><b>Pan:</b> drag with the right mouse button, or two fingers.</li>
          <li><b>Zoom:</b> scroll the wheel, or pinch.</li>
          <li><b>Details:</b> click a district for its readings, a 48-hour chart and advice.</li>
        </ul>
      </section>

      <section id="howto-layers">
        <h3>Pick the measure that fits your decision</h3>
        <dl>
          {LAYER_HELP.map(([k, v]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section id="howto-time">
        <h3>Slide through the next 48 hours</h3>
        <p>
          Drag the timeline or press <b>Play</b> to watch the day heat up and cool down; the sun, night sky,
          clouds and rain follow the forecast. The <b>Heatwave what-if</b> slider adds up to 6 °C to every
          reading to show which districts tip into danger. It is a scenario, not a forecast.
        </p>
      </section>

      <section id="howto-find">
        <h3>Get to a place in one step</h3>
        <ul>
          <li><b>Search</b> a district or city name, such as Trichy or Kochi.</li>
          <li><b>My location</b> jumps to your nearest district (your browser asks first).</li>
          <li><b>Both / Tamil Nadu / Kerala</b> in the title card compares the states and focuses one.</li>
          <li><b>Hottest list</b> on the left, and <b>Hotspot tour</b> flies through the five worst.</li>
        </ul>
      </section>

      <section id="howto-alerts">
        <h3>Use the alerts to plan work and outreach</h3>
        <p>
          The alerts card counts districts whose air temperature reaches{' '}
          {TEMP_ALERT_LEVELS.map((l) => `${l} °C`).join(', ')} in the next 48 hours, and lists hours when
          estimated WBGT reaches {wbgtPause} °C, when heavy outdoor work should pause. You can change that
          threshold in Settings, and export the current readings as CSV or GeoJSON from there.
        </p>
      </section>

      <section id="howto-keys">
        <h3>Keyboard shortcuts</h3>
        <table className="keys">
          <tbody>
            {KEYS.map(([k, v]) => (
              <tr key={k}>
                <td>
                  <kbd>{k}</kbd>
                </td>
                <td>{v}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section id="howto-data">
        <h3>Where the numbers come from</h3>
        <p>
          Forecasts come live from Open-Meteo for 2 to 4 points spread across each district (138 in all);
          each hexagon shows its nearest point, and district figures are the average. They refresh every
          15 minutes (change this in Settings). If the feed fails, the map shows the last live data saved in
          your browser, then clearly marked sample data.
        </p>
        <p>
          District shapes follow published boundaries; Mayiladuthurai, formed in 2020, is approximated from
          the Nagapattinam boundary, and Puducherry and Karaikal are shown as gaps because they are a separate
          union territory. Work heat (WBGT) is modelled from forecast temperature, humidity, sunshine and
          wind using the US National Weather Service method, not measured. The city heat-island shading is
          modelled too.
        </p>
      </section>

      <section id="howto-contact">
        <h3>Questions, feedback or a demo? Get in touch</h3>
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
          <a href="https://www.linkedin.com/in/carthworks" target="_blank" rel="noopener noreferrer">
            <span>LinkedIn</span>linkedin.com/in/carthworks
          </a>
        </address>
      </section>
    </Modal>
  );
}
