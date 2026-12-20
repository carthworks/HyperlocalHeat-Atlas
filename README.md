# HyperlocalHeat Atlas

Live 3D heat-risk map of all **141 districts across South India**—**Tamil Nadu (38)**, **Kerala (14)**, **Karnataka (30)**, **Andhra Pradesh (26)**, and **Telangana (33)**: feels-like temperature, work heat (WBGT), rain, humidity, and UV, hour by hour for the next 48 hours, on a tactile 3D diorama of the peninsula.

Built with **React 18**, **TypeScript 5**, **Vite 5**, **Three.js** (`@react-three/fiber`, `@react-three/drei`, JSM Post-Processing), and **Procedural Web Audio API**. Weather from [Open-Meteo](https://open-meteo.com).

## Tech Stack

- **React 18** + **TypeScript 5** + **Vite 5**
- **Three.js** + **@react-three/fiber** + **@react-three/drei**
- **Three.js JSM Post-Processing** (`EffectComposer`, `RenderPass`, `UnrealBloomPass`, heat-shimmer `ShaderPass`, `OutputPass`)
- **Procedural Web Audio API** (adaptive coastal wind, rain, heat shimmer drone, and district selection chimes)

## What's New

- **All 5 South Indian states (141 districts).** Expanded from Tamil Nadu and Kerala to include Karnataka, Andhra Pradesh, and Telangana using real published district boundaries (**1,998 hexagons**, **177 weather sample points**, and true coastal detection against Maharashtra, Goa, Chhattisgarh, and Odisha).
- **Editorial Cartography HUD.** Replaced overlapping floating cards with a zero-collision CSS Grid overlay shell, warm paper/maritime-slate theme tokens, tabular numbers, and a context-aware active-layer color legend above the timeline.
- **Unified Explorer Drawer (Desktop Rail & Mobile Bottom Sheet).** Combines **Hotspots**, **Alerts**, and **District** views in one collapsible drawer—giving mobile users full access to rankings, heat alerts, rain outlook, and WBGT pause watches.
- **Share & Export Everywhere.** One-click **WhatsApp** share (with formatted heat readings, safety guidance, and deep-linked URL), **Copy link** with automatic URL state sync (`?district=…&layer=…&hour=…&wave=…&state=…`), and quick **CSV / GeoJSON** export right from the Explorer footer or Settings.
- **Accessible District Combobox & Labeled Tools Menu.** Instant search across district names, city aliases (`Bengaluru`, `Hyderabad`, `Vijayawada`, `Kochi`, `Trichy`), and states with full keyboard navigation; opaque icon buttons consolidated into a labeled **Tools** popover.
- **Non-blocking First-Visit Cue & Tabbed Guide.** The 3D diorama loads unobstructed with a lightweight bottom cue (`Check my district`), and the `?` How-to guide is reorganized into 5 focused tabs.

## Screenshots

*Archive screenshots from the earlier TN/KL release (sample forecast data); the live app renders all 5 South Indian states with Open-Meteo's current forecast.*

| | |
|---|---|
| ![Overview: 3D heat map with the title card, hottest districts and timeline](docs/screenshots/overview.jpg) | ![Work heat layer showing WBGT across all districts](docs/screenshots/work-heat.jpg) |
| **Overview.** Feels-like heat, hottest ranking, state comparison, and 48-hour timeline. | **Work heat (WBGT).** The measure employers use to plan outdoor work and rest. |
| ![Rain layer with the Chennai district panel open](docs/screenshots/rain-district-panel.jpg) | ![State focus view](docs/screenshots/kerala-focus.jpg) |
| **Rain & district panel.** Rain falls only where forecast; panel shows readings, WBGT in sun/shade, and 48-hour heat & rain charts. | **Focus a state.** Isolate any of the 5 states with its own hotspots and alerts. |
| ![Settings dialog](docs/screenshots/settings.jpg) | ![How to guide](docs/screenshots/how-to.jpg) |
| **Settings.** Start-up view, labels, animation, alert thresholds, refresh, and export. | **How-to guide.** Quick start, layers, alerts & sharing, shortcuts, and data notes. |
| ![Landscape view in natural colours with mountains, forest, rivers and named peaks](docs/screenshots/landscape-natural.jpg) | ![Landscape view with feels-like heat colours draped over the relief](docs/screenshots/landscape-heat.jpg) |
| **Landscape view, natural colours.** Western & Eastern Ghats, rivers, lakes, forest, and peaks. | **Landscape view, heat colours.** The selected weather layer draped over the terrain relief. |

## Core Features

- **5-State 3D Diorama.** Each hexagon belongs to a district; height and color encode the selected layer. Distinct state plinths (`TN` ochre, `KL` green, `KA` terracotta, `AP` coastal blue, `TG` plum) with crisp state walls and thin district lines.
- **Six Live Layers.** Feels like, Air temperature, Work heat (WBGT in sun), Rain (mm/h), Humidity, and UV index—paired with a live color-scale legend.
- **48-Hour Timeline & Heatwave What-If.** Scrub or play through the forecast as sun position, night sky, clouds, rain, and post-processing shimmer adapt. Add up to `+6 °C` to simulate heatwave scenarios.
- **Alerts & Work-Safety Watch.** Counts districts hitting `40 / 42.5 / 45 °C` air temperature, tracks hours with estimated WBGT at or above the work-pause threshold (`31 °C` default, adjustable), and summarizes 24-hour rainfall by IMD category.
- **Landscape Relief & Rivers.** Toggle (`L`) to raise the Western Ghats (Kodagu → Agasthyamala), Nilgiris, Anamalai, Palani, and Eastern Ghats (Nallamala & Araku) with forests, lakes, and major rivers (**Godavari**, **Krishna**, **Tungabhadra**, **Penna**, **Kaveri**, **Vaigai**, **Periyar**).
- **Share & Export.** Deep-linked URLs, one-click **Copy link**, **WhatsApp** share summaries, and **CSV / GeoJSON** downloads of the active view.
- **Offline Fallback.** Automatically caches the last live Open-Meteo response in `localStorage` (marked *Offline*), falling back to clearly labelled sample data if no cache exists.

## Run It

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # type-check and build to dist/
npm run preview    # serve the built site
```

Deploy `dist/` to any static host. On Vercel: framework *Vite*, build command `npm run build`, output `dist`.

### Keyboard Shortcuts

| Key | Action |
|---|---|
| `?` | Open tabbed How-to guide |
| `1`–`6` | Switch layer: Feels, Air, Work heat, Rain, Humidity, UV |
| `L` | Landscape relief view on / off |
| `H` | Clean view (hide / show all HUD panels and labels) |
| `F` | Browser full screen on / off |
| `Space` | Play / pause 48-hour timeline |
| `←` `→` | Step hour back / forward |
| `/` | Focus district search combobox |
| `Esc` | Close active panel, search, or dialog |

## How the Numbers Are Made

| Item | Method |
|---|---|
| Weather | Open-Meteo forecast API, `timezone=Asia/Kolkata`, 3 days hourly, **177 sample points** across **141 districts** in 4 parallel requests of ≤ 50 points. District figures average their points. |
| Feels like | Open-Meteo `apparent_temperature`. Heat bands: Comfortable `< 27`, Caution `27+`, Extreme caution `32+`, Danger `41+`, Extreme danger `54+ °C`. |
| Work heat (WBGT) | Outdoor WBGT = `0.7·wet-bulb + 0.2·globe + 0.1·air` (shade: `0.7·wet-bulb + 0.3·globe`). Globe temperature uses Dimiceli & Piltz (US NWS, Tulsa) from shortwave, direct, and direct-normal radiation + wind. Modelled estimate, not a measurement (`src/services/wbgt.ts`). |
| Rain | Open-Meteo `precipitation` and `precipitation_probability`; 24-hour categories follow IMD (heavy `≥ 64.5 mm`). |
| Urban heat island | Modelled: up to ~`+2.4 °C` near major urban cores (stronger at night). Not sensor-measured. |
| Landscape | Stylised relief built from known South Indian hill ranges and peak heights over an inland-rising coastal plain; rivers and lakes follow approximate courses (`src/data/terrain.ts`). |
| District shapes | Precomputed hex grid (`1,998` hexagons) from published district boundaries. Mayiladuthurai (2020) is split from Nagapattinam by nearest centre; Puducherry/Karaikal remain separate UT gaps. |

## Project Layout

```text
index.html
docs/screenshots/                 README screenshots
scripts/build_hexgrid.py          builds hex grid + weather points from boundary GeoJSON
src/
  App.tsx                         app state, URL sync, WhatsApp/CSV/GeoJSON export, shortcuts
  settings.ts                     persisted settings (localStorage)
  audio/heatAudio.ts              procedural Web Audio API soundscape & chimes
  data/districts.ts               141 districts (5 states), projection, state colors, borders
  data/hexgrid.generated.ts       generated: 1,998 hexagons & 177 weather points
  data/terrain.ts                 stylised relief, rivers, lakes, forest, peak labels
  data/layers.ts                  layers, color ramps, heat bands, alert thresholds
  services/weatherApi.ts          Open-Meteo batched fetch, cache, alerts, rain outlook
  services/wbgt.ts                WBGT, globe temperature, Stull wet bulb
  components/scene/               3D: HeatScene, HexMap, DioramaBase, WeatherEffects, SeaLife, PostProcessing, CameraRig
  components/hud/                 TitleCard, Toolbar (combobox + Tools menu), ExplorerDrawer, DistrictPanel, TimelineBar
  components/overlay/             WelcomePopup (first-visit cue), HowToModal (tabbed guide), SettingsModal, Modal
  styles/app.css                  editorial cartography design tokens & responsive HUD shell
```

## Rebuilding the District Grid

```bash
git clone --depth 1 https://github.com/udit-001/india-maps-data /tmp/india-maps-data
python scripts/build_hexgrid.py /tmp/india-maps-data
```

The script needs only Python 3 and expects `geojson/states/{tamil-nadu,kerala,karnataka,andhra-pradesh,telangana,maharashtra,goa,chhattisgarh,odisha,puducherry}.geojson` (properties: `district`).

## Before Commercial Use

- **Weather licence.** Open-Meteo's free API is for non-commercial use; a paid plan is needed for a commercial product. Each of the 177 points counts toward its limits, so consider a 30-minute refresh or a small server-side cache.
- **Boundary licence.** The current boundaries come from `udit-001/india-maps-data`, which states no licence and says the data was collected from public sources for personal use. Replace them with officially licensed boundaries (e.g., Survey of India or LGD) and re-run the script.
- **WBGT and heat-island values are modelled.** Label them as estimates in any client material; calibrate against ground sensors before using them for payouts or compliance.

## Roadmap

- Ward-level land-surface temperature for Chennai, Bengaluru, Hyderabad, and Kochi from Landsat thermal imagery.
- Automated WhatsApp and SMS alert broadcasts in Tamil, Malayalam, Kannada, and Telugu (WhatsApp Business API / DLT-registered SMS).
- Regional language UI (Tamil, Malayalam, Kannada, Telugu).
- Vulnerability layer: population density, older residents, outdoor workers.

## Credits and Contact

Weather data © Open-Meteo.com (CC BY 4.0).

**Karthikeyan Thiagarajan** · tkarthikeyan@gmail.com · +91 94867 72206 · [GitHub](https://github.com/carthworks) · [LinkedIn](https://www.linkedin.com/in/carthworks)
