# HyperlocalHeat Atlas

Live 3D heat-risk map of all 52 districts of **Tamil Nadu (38)** and **Kerala (14)**: feels-like temperature, work heat (WBGT), rain, humidity and UV, hour by hour for the next 48 hours, on a toy-model diorama of the two states.

Built with React, TypeScript, Vite, three.js and React Three Fiber. Weather from [Open-Meteo](https://open-meteo.com).

## Screenshots

*Screenshots use sample forecast data; the live app shows Open-Meteo's current forecast.* 

| | |
|---|---|
| ![Overview: 3D heat map of Tamil Nadu and Kerala with the title card, hottest districts and timeline](docs/screenshots/overview.jpg) | ![Work heat layer showing WBGT across all districts](docs/screenshots/work-heat.jpg) |
| **Overview.** Feels-like heat for all 52 districts, hottest list, state comparison and 48-hour timeline. | **Work heat (WBGT).** The measure employers plan outdoor work and rest by. |
| ![Rain layer with the Chennai district panel open](docs/screenshots/rain-district-panel.jpg) | ![Kerala in focus with Tamil Nadu greyed out](docs/screenshots/kerala-focus.jpg) |
| **Rain and district panel.** Rain falls only where it is forecast; the panel shows readings, WBGT in sun and shade, and 48-hour heat and rain. | **Focus a state.** Kerala on its own, with its hottest districts and alerts. |
| ![Settings dialog](docs/screenshots/settings.jpg) | ![How to guide open on What's new](docs/screenshots/how-to.jpg) |
| **Settings.** Start-up view, labels, animation, alerts threshold, refresh and export. | **How to guide.** What's new, map reading, layers, shortcuts, data notes and contact. |
| ![Landscape view in natural colours with mountains, forest, rivers and named peaks](docs/screenshots/landscape-natural.jpg) | ![Landscape view with feels-like heat colours draped over the relief](docs/screenshots/landscape-heat.jpg) |
| **Landscape view, natural colours.** Western Ghats, Nilgiris, Anamalai and Palani hills, forest, rivers, lakes and named peaks. | **Landscape view, heat colours.** The selected layer draped over the hills and valleys. |
| ![Welcome popup](docs/screenshots/welcome.jpg) | ![Phone layout](docs/screenshots/mobile.jpg) |
| **Welcome popup.** Closes by itself after a few seconds. | **On a phone.** Controls stack above the timeline. |

## What it does

- **Map that reads at a glance.** Each hexagon belongs to a district; its height and colour show the chosen layer. Tamil Nadu sits on a sand base, Kerala on green, with a white wall on the state border and thin lines between districts.
- **Six layers.** Feels like, air temperature, work heat (WBGT in sun), rain (mm/h), humidity, UV index.
- **48-hour timeline.** Scrub or play through the forecast; sun, night, clouds and rain follow it. A heatwave what-if slider adds up to +6 °C.
- **Hyperlocal detail.** 2–4 forecast points per district (138 in all); each hexagon shows its nearest point, plus a modelled urban heat-island boost around big cities.
- **Alerts.** Districts reaching 40 / 42.5 / 45 °C air temperature; hours with WBGT at or above a work-pause threshold (31 °C by default, adjustable); rain outlook by IMD 24-hour category.
- **Landscape view.** Raise the map into hills and mountains (Western Ghats with the Palghat Gap, Nilgiris, Anamalai, Palani and Eastern Ghats hills) with forest, lakes, named peaks and the main rivers; colour by the selected layer or natural colours. Rivers can also show on every view.
- **Compare and find.** Both states side by side or one at a time, district/city search, "my location", hottest list, hotspot tour.
- **District panel.** Readings, WBGT in sun and shade, range across the district's points, 48-hour feels-like line and rain bars, advice for the heat band.
- **Export.** CSV and GeoJSON of the shown hour (Settings → Data).
- **Settings.** Start-up layer and state, labels, ship/bird animation, motion, shadows, refresh rate, work-pause threshold; saved in the browser.
- **Offline fallback.** If the feed fails, the last live data saved in the browser is shown (marked *Offline*), then clearly marked sample data.
- **Help built in.** Welcome popup, How to guide (`?`), keyboard shortcuts.

## Run it

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # type-check and build to dist/
npm run preview    # serve the built site
```

Deploy `dist/` to any static host. On Vercel: framework *Vite*, build command `npm run build`, output `dist`.

### Keyboard shortcuts

| Key | Action |
|---|---|
| `?` | How to guide |
| `1`–`6` | Layer: Feels, Air, Work heat, Rain, Humidity, UV |
| `L` | Landscape view on / off |
| `H` | Hide / show all panels and labels (clean view) |
| `F` | Browser full screen on / off |
| `Space` | Play / pause timeline |
| `←` `→` | Hour back / forward |
| `/` | Search |
| `Esc` | Close panel or dialog |

## How the numbers are made

| Item | Method |
|---|---|
| Weather | Open-Meteo forecast API, `timezone=Asia/Kolkata`, 3 days hourly, 138 points in 3 parallel requests of ≤ 50 points. District values are the average of its points. |
| Feels like | Open-Meteo `apparent_temperature`. Heat bands: Comfortable < 27, Caution 27, Extreme caution 32, Danger 41, Extreme danger 54 °C. |
| Work heat (WBGT) | Outdoor WBGT = 0.7·wet-bulb + 0.2·globe + 0.1·air (shade: 0.7·wet-bulb + 0.3·globe). Globe temperature from the closed-form method of Dimiceli & Piltz (US National Weather Service, Tulsa) using shortwave, direct and direct-normal radiation and wind. Wet bulb from Open-Meteo, or Stull (2011) when the what-if offset changes air temperature. A modelled estimate, not a measurement. See `src/services/wbgt.ts`. |
| Rain | Open-Meteo `precipitation` and `precipitation_probability`; 24-hour categories follow IMD (heavy ≥ 64.5 mm). |
| Urban heat island | Modelled: up to about +2.4 °C near large cities, stronger at night. Not measured. |
| Landscape | Stylised relief built from the known hill ranges and peak heights (Anamudi 2,695 m, Doddabetta 2,637 m, Agasthyamala 1,868 m) over a coastal plain that rises inland; not survey elevation data. Rivers and lakes follow their main courses approximately. See `src/data/terrain.ts`. |
| District shapes | Precomputed hex grid from published district boundaries (see below). Mayiladuthurai (formed 2020) is split from the Nagapattinam boundary by nearest centre. Puducherry and Karaikal are left as gaps (separate union territory). |

## Project layout

```
index.html
docs/screenshots/                 README screenshots (sample data)
scripts/build_hexgrid.py          builds the hex grid + weather points from boundary GeoJSON
src/
  App.tsx                         state, data loading, derived figures, shortcuts
  settings.ts                     saved settings (localStorage)
  data/districts.ts               districts, projection, state colours, borders, search
  data/hexgrid.generated.ts       generated: hexagons and weather points (do not edit)
  data/terrain.ts                 stylised relief, rivers, lakes, forest, peak names
  data/layers.ts                  layers, colour ramps, heat bands, alert levels
  services/weatherApi.ts          Open-Meteo fetch, averaging, cache, alerts, rain outlook
  services/wbgt.ts                WBGT, globe temperature, Stull wet bulb
  components/scene/               3D: map, sea life, weather effects, camera, lighting
  components/hud/                 title card, toolbar, hottest list + alerts, panel, timeline
  components/overlay/             welcome popup, How to guide, settings, dialog
  styles/app.css
```

## Rebuilding the district grid

```bash
git clone --depth 1 https://github.com/udit-001/india-maps-data /tmp/india-maps-data
python3 scripts/build_hexgrid.py /tmp/india-maps-data
```

The script needs only Python 3. Point it at any folder with `geojson/states/tamil-nadu.geojson`, `kerala.geojson`, `karnataka.geojson`, `andhra-pradesh.geojson` and `puducherry.geojson` (properties: `district`).

## Before commercial use

- **Weather licence.** Open-Meteo's free API is for non-commercial use; a paid plan is needed for a commercial product. Each of the 138 points counts toward its limits, so consider a 30-minute refresh or a small server-side cache.
- **Boundary licence.** The current boundaries come from `udit-001/india-maps-data`, which states no licence and says the data was collected from public sources for personal use. Replace them with officially licensed boundaries (for example Survey of India or LGD) and re-run the script.
- **WBGT and heat-island values are modelled.** Label them as estimates in any client material; calibrate against ground sensors before using them for payouts or compliance.

## Roadmap

- Ward-level land-surface temperature for Chennai and Kochi from Landsat thermal imagery.
- WhatsApp and SMS alerts in Tamil and Malayalam (needs WhatsApp Business API / DLT-registered SMS).
- Tamil and Malayalam interface.
- Vulnerability layer: population, older people, outdoor workers.

## Credits and contact

Weather data © Open-Meteo.com (CC BY 4.0).

**Karthikeyan Thiagarajan** · tkarthikeyan@gmail.com · +91 94867 72206 · [GitHub](https://github.com/carthworks) · [LinkedIn](https://www.linkedin.com/in/carthworks)
