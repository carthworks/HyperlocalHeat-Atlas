import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { heatAudio } from './audio/heatAudio';
import { ExplorerDrawer, type ExplorerTab } from './components/hud/ExplorerDrawer';
import type { RankedDistrict } from './components/hud/HotspotList';
import { TimelineBar } from './components/hud/TimelineBar';
import { TitleCard, type StateSummary } from './components/hud/TitleCard';
import { Toolbar } from './components/hud/Toolbar';
import type { FlyRequest } from './components/scene/CameraRig';
import { HeatScene } from './components/scene/HeatScene';
import { HowToModal } from './components/overlay/HowToModal';
import { LoadingScreen } from './components/overlay/LoadingScreen';
import { SettingsModal } from './components/overlay/SettingsModal';
import { WelcomePopup } from './components/overlay/WelcomePopup';
import { useSettings } from './settings';
import type { HoveredCellInfo } from './components/scene/HexMap';
import {
  DISTRICT_CENTER_CELLS,
  DISTRICTS,
  findDistrict,
  nearestDistrict,
  STATE_CENTERS,
  STATE_NAMES,
} from './data/districts';
import { BANDS, getBand } from './data/layers';
import {
  fetchLiveWeather,
  formatHourLabel,
  generateSampleWeather,
  computeAlerts,
  computeRainOutlook,
  getAverageMetric,
  getDistrictLayerValue,
  getHourlyValue,
  getTimeAtHour,
  loadWeatherCache,
  nowIstHourPrefix,
  saveWeatherCache,
} from './services/weatherApi';
import type {
  DistrictWeatherResponse,
  LayerKey,
  StateFocus,
  WeatherMode,
} from './types/weather';

const VALID_LAYERS: readonly LayerKey[] = ['feels', 'temp', 'wbgt', 'rain', 'rh', 'uv'];
const VALID_STATES: readonly StateFocus[] = ['all', ...STATE_NAMES];

function readInitialUrlState() {
  const params = new URLSearchParams(window.location.search);
  const rawLayer = params.get('layer') as LayerKey | null;
  const rawState = params.get('state') as StateFocus | null;
  const rawDistrict = params.get('district');
  const rawHour = Number(params.get('hour'));
  const rawWave = Number(params.get('wave'));

  return {
    layer: rawLayer && VALID_LAYERS.includes(rawLayer) ? rawLayer : null,
    state: rawState && VALID_STATES.includes(rawState) ? rawState : null,
    district: rawDistrict ? findDistrict(rawDistrict) : null,
    hour: Number.isFinite(rawHour) && rawHour >= 0 && rawHour <= 47 ? Math.round(rawHour) : 0,
    wave:
      Number.isFinite(rawWave) && rawWave >= 0 && rawWave <= 6
        ? Math.round(rawWave * 2) / 2
        : 0,
  };
}

export function App() {
  const { settings, update: updateSetting, reset: resetSettings } = useSettings();
  const initialUrl = useMemo(() => readInitialUrlState(), []);
  const [data, setData] = useState<DistrictWeatherResponse[] | null>(null);
  const [startIndex, setStartIndex] = useState(0);
  const [mode, setMode] = useState<WeatherMode | null>(null);
  const [statusText, setStatusText] = useState('Connecting to Open-Meteo');
  const [fetchedAt, setFetchedAt] = useState<Date | null>(null);
  const [layer, setLayer] = useState<LayerKey>(initialUrl.layer ?? settings.defaultLayer);
  const [hour, setHour] = useState(initialUrl.hour);
  const [wave, setWave] = useState(initialUrl.wave);
  const [selectedDistrict, setSelectedDistrict] = useState<number | null>(initialUrl.district);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isTourActive, setIsTourActive] = useState(false);
  const [isAudioEnabled, setIsAudioEnabled] = useState(false);
  const [hoveredCell, setHoveredCell] = useState<HoveredCellInfo | null>(null);
  const [flyRequest, setFlyRequest] = useState<FlyRequest | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(
    () => initialUrl.district !== null || window.innerWidth > 900,
  );
  const [explorerTab, setExplorerTab] = useState<ExplorerTab>(
    initialUrl.district !== null ? 'district' : 'hotspots',
  );
  const [focusState, setFocusState] = useState<StateFocus>(
    initialUrl.state ?? settings.defaultFocus,
  );
  const [notice, setNotice] = useState<string | null>(null);
  const noticeTimerRef = useRef<number | null>(null);
  const [showWelcome, setShowWelcome] = useState(settings.showWelcome);
  const [showHowTo, setShowHowTo] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [landscape, setLandscape] = useState(settings.startLandscape);
  const [cleanView, setCleanView] = useState(false);
  const [pillVisible, setPillVisible] = useState(false);
  const pillTimerRef = useRef<number | null>(null);

  // Clean view: hide every panel and label so only the 3D map shows
  useEffect(() => {
    document.documentElement.classList.toggle('clean', cleanView);
    if (!cleanView) return;
    const wake = () => {
      setPillVisible(true);
      if (pillTimerRef.current !== null) window.clearTimeout(pillTimerRef.current);
      pillTimerRef.current = window.setTimeout(() => setPillVisible(false), 2500);
    };
    wake();
    window.addEventListener('pointermove', wake);
    window.addEventListener('touchstart', wake);
    return () => {
      window.removeEventListener('pointermove', wake);
      window.removeEventListener('touchstart', wake);
      if (pillTimerRef.current !== null) window.clearTimeout(pillTimerRef.current);
    };
  }, [cleanView]);

  const toggleFullscreen = useCallback(() => {
    const doc = document as Document & { webkitFullscreenElement?: Element; webkitExitFullscreen?: () => void };
    const el = document.documentElement as HTMLElement & { webkitRequestFullscreen?: () => void };
    try {
      if (document.fullscreenElement || doc.webkitFullscreenElement) {
        void (document.exitFullscreen?.() ?? doc.webkitExitFullscreen?.());
      } else if (el.requestFullscreen) {
        void el.requestFullscreen().catch(() => undefined);
      } else {
        el.webkitRequestFullscreen?.();
      }
    } catch {
      /* full screen not allowed here (e.g. inside a frame) */
    }
  }, []);
  const initialFlyDone = useRef(false);

  const [shadowsEnabled, setShadowsEnabled] = useState(() => window.innerWidth > 800);
  const [reducedMotion, setReducedMotion] = useState(
    () => window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  );

  const tourTimerRef = useRef<number | null>(null);
  const flyCounterRef = useRef(0);

  const maxHour = useMemo(() => {
    if (!data) return 47;
    return Math.min(47, data[0].hourly.time.length - startIndex - 1);
  }, [data, startIndex]);

  const loadWeather = useCallback(async () => {
    setStatusText(`Fetching live weather for ${DISTRICTS.length} districts…`);
    let nextData: DistrictWeatherResponse[];
    let nextMode: WeatherMode;
    let stamp = new Date();

    try {
      nextData = await fetchLiveWeather();
      nextMode = 'live';
      saveWeatherCache(nextData);
    } catch {
      const cached = loadWeatherCache();
      if (cached) {
        nextData = cached.data;
        nextMode = 'cached';
        stamp = cached.savedAt;
      } else {
        nextData = generateSampleWeather();
        nextMode = 'sample';
      }
    }

    // Sample data starts at the browser's current hour; live and cached data are matched to India time
    const idx =
      nextMode === 'sample'
        ? 0
        : Math.max(
            0,
            nextData[0].hourly.time.findIndex((t) => t.startsWith(nowIstHourPrefix())),
          );

    setData(nextData);
    setStartIndex(idx);
    setMode(nextMode);
    setFetchedAt(stamp);
    setStatusText(
      nextMode === 'live'
        ? 'Live · Open-Meteo'
        : nextMode === 'cached'
          ? 'Offline · last saved live data'
          : 'Sample data · live feed unreachable',
    );
  }, []);

  useEffect(() => {
    void loadWeather();
  }, [loadWeather]);

  // Auto-refresh every 15 minutes when viewing current hour and not playing
  useEffect(() => {
    if (!settings.refreshMinutes) return;
    const id = window.setInterval(() => {
      if (hour === 0 && !isPlaying) {
        void loadWeather();
      }
    }, settings.refreshMinutes * 60 * 1000);
    return () => window.clearInterval(id);
  }, [hour, isPlaying, loadWeather, settings.refreshMinutes]);

  // Sync key view state to URL query parameters for shareable deep links
  useEffect(() => {
    const params = new URLSearchParams();
    if (selectedDistrict !== null) params.set('district', DISTRICTS[selectedDistrict].name);
    if (layer !== 'feels') params.set('layer', layer);
    if (hour > 0) params.set('hour', String(hour));
    if (wave > 0) params.set('wave', String(wave));
    if (focusState !== 'all') params.set('state', focusState);

    const qs = params.toString();
    const nextUrl = `${window.location.pathname}${qs ? `?${qs}` : ''}${window.location.hash}`;
    window.history.replaceState(null, '', nextUrl);
  }, [selectedDistrict, layer, hour, wave, focusState]);

  // If the saved start-up view or URL targets a district or state, fly there once data arrives
  useEffect(() => {
    if (!data || initialFlyDone.current) return;
    initialFlyDone.current = true;
    if (selectedDistrict !== null) {
      const district = DISTRICTS[selectedDistrict];
      const cell = DISTRICT_CENTER_CELLS.get(selectedDistrict);
      flyCounterRef.current += 1;
      setFlyRequest({
        id: flyCounterRef.current,
        x: cell ? cell.x : district.x,
        z: cell ? cell.z : district.z,
        distance: 36,
      });
    } else if (focusState !== 'all') {
      flyCounterRef.current += 1;
      const stateDistance =
        focusState === 'Kerala'
          ? 48
          : focusState === 'Telangana'
            ? 54
            : focusState === 'Tamil Nadu'
              ? 56
              : 64;
      setFlyRequest({
        id: flyCounterRef.current,
        ...STATE_CENTERS[focusState],
        distance: stateDistance,
      });
    }
  }, [data, focusState, selectedDistrict]);

  // Track viewport size & reduced-motion media query
  useEffect(() => {
    const updateLayout = () => {
      setShadowsEnabled(window.innerWidth > 800);
    };
    updateLayout();
    window.addEventListener('resize', updateLayout);

    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onMqChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', onMqChange);

    return () => {
      window.removeEventListener('resize', updateLayout);
      mq.removeEventListener('change', onMqChange);
    };
  }, []);

  // Timeline playback interval
  useEffect(() => {
    if (!isPlaying) return;
    const id = window.setInterval(() => {
      setHour((prev) => (prev + 1) % (maxHour + 1));
    }, 700);
    return () => window.clearInterval(id);
  }, [isPlaying, maxHour]);

  const stopTour = useCallback(() => {
    if (tourTimerRef.current !== null) {
      window.clearTimeout(tourTimerRef.current);
      tourTimerRef.current = null;
    }
    setIsTourActive(false);
  }, []);

  useEffect(() => () => stopTour(), [stopTour]);

  const flyToDistrict = useCallback((districtIndex: number, distance = 36) => {
    const district = DISTRICTS[districtIndex];
    const cell = DISTRICT_CENTER_CELLS.get(districtIndex);
    flyCounterRef.current += 1;
    setFlyRequest({
      id: flyCounterRef.current,
      x: cell ? cell.x : district.x,
      z: cell ? cell.z : district.z,
      distance,
    });
  }, []);

  // Derived weather metrics for current hour & layer
  const derived = useMemo(() => {
    if (!data) {
      return {
        headline: 'Loading live heat map…',
        whenText: '–',
        timeLabel: 'Now',
        bandCounts: BANDS.map(() => 0),
        ranked: [] as RankedDistrict[],
        hourOfDay: 12,
        cloudCover: 40,
        isRaining: false,
        rainByDistrict: [] as number[],
        rainLine: '',
        avgWind: 9,
        peakFeelsLike: 30,
        focusCount: DISTRICTS.length,
        stateSummaries: [] as StateSummary[],
      };
    }
    const inFocus = (state: string) => focusState === 'all' || state === focusState;

    const isoTime = getTimeAtHour(data, startIndex, hour);
    const hr = Number(isoTime.slice(11, 13)) + Number(isoTime.slice(14, 16)) / 60;
    const formattedTime = formatHourLabel(isoTime);

    const feelsList = DISTRICTS.map((district) => ({
      district,
      v:
        getHourlyValue(
          data,
          district.index,
          'apparent_temperature',
          startIndex,
          hour,
        ) + wave,
    }));

    const focusList = feelsList.filter((item) => inFocus(item.district.state));
    const hottest = focusList.reduce((a, b) => (b.v > a.v ? b : a));
    const scope = focusState === 'all' ? '' : ` in ${focusState}`;
    const headline = `${hottest.district.name} ${Math.round(
      hottest.v,
    )} °C feels like — peak${scope}${hour ? ` at ${formattedTime}` : ''}`;

    const bandCounts = BANDS.map(
      (b) => focusList.filter((item) => getBand(item.v) === b).length,
    );

    const stateSummaries: StateSummary[] = STATE_NAMES.map((state) => {
      const list = feelsList.filter((item) => item.district.state === state);
      const top = list.reduce((a, b) => (b.v > a.v ? b : a));
      return {
        state,
        hottestName: top.district.label ?? top.district.name,
        hottestValue: top.v,
        average: list.reduce((sum, item) => sum + item.v, 0) / list.length,
        hotCount: list.filter((item) => item.v >= 32).length,
        total: list.length,
      };
    });

    const whenText =
      (fetchedAt
        ? `${mode === 'live' ? 'Updated ' : mode === 'cached' ? 'Saved ' : 'Built '}${fetchedAt.toLocaleString(
            'en-IN',
            mode === 'cached'
              ? { weekday: 'short', hour: 'numeric', minute: '2-digit' }
              : { hour: 'numeric', minute: '2-digit' },
          )}`
        : '–') + (wave ? ` · what-if +${wave} °C` : '');

    const timeLabel = hour
      ? `${formattedTime} (+${hour} h)`
      : `Now · ${formattedTime}`;

    const ranked: RankedDistrict[] = DISTRICTS.filter((d) => inFocus(d.state)).map((district) => ({
      district,
      value: getDistrictLayerValue(
        data,
        district.index,
        layer,
        startIndex,
        hour,
        wave,
      ),
    }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 10);

    const cloudCover = getAverageMetric(data, 'cloud_cover', startIndex, hour);
    const rainByDistrict = DISTRICTS.map(
      (d) => getHourlyValue(data, d.index, 'precipitation', startIndex, hour) || 0,
    );
    const wet = DISTRICTS.filter((d) => inFocus(d.state) && rainByDistrict[d.index] >= 0.1);
    const isRaining = wet.length > 0;
    const wettest = wet.reduce<(typeof DISTRICTS)[number] | null>(
      (a, d) => (!a || rainByDistrict[d.index] > rainByDistrict[a.index] ? d : a),
      null,
    );
    const rainLine = wettest
      ? `Rain ${hour ? 'at this hour' : 'now'} in ${wet.length} district${wet.length > 1 ? 's' : ''} · heaviest ${
          wettest.name
        } ${rainByDistrict[wettest.index].toFixed(1)} mm/h`
      : `No rain ${hour ? 'forecast at this hour' : 'right now'}`;
    const avgWind = getAverageMetric(data, 'wind_speed_10m', startIndex, hour);

    return {
      headline,
      whenText,
      timeLabel,
      bandCounts,
      ranked,
      hourOfDay: hr,
      cloudCover,
      isRaining,
      rainByDistrict,
      rainLine,
      avgWind,
      peakFeelsLike: hottest.v,
      focusCount: focusList.length,
      stateSummaries,
    };
  }, [data, startIndex, hour, wave, layer, mode, fetchedAt, focusState]);

  // Sync procedural audio ambience with current weather state
  useEffect(() => {
    if (!isAudioEnabled) return;
    heatAudio.updateAmbience({
      windKmh: derived.avgWind,
      isRaining: derived.isRaining,
      peakFeelsLike: derived.peakFeelsLike,
    });
  }, [isAudioEnabled, derived.avgWind, derived.isRaining, derived.peakFeelsLike]);

  const selectDistrictWithChime = useCallback(
    (districtIndex: number, shouldFly: boolean) => {
      stopTour();
      setSelectedDistrict(districtIndex);
      setExplorerTab('district');
      setDrawerOpen(true);
      if (shouldFly) {
        flyToDistrict(districtIndex);
      }
      if (data) {
        const feels =
          getHourlyValue(
            data,
            districtIndex,
            'apparent_temperature',
            startIndex,
            hour,
          ) + wave;
        heatAudio.playDistrictChime((feels - 20) / 30);
      }
    },
    [stopTour, flyToDistrict, data, startIndex, hour, wave],
  );

  const handleToggleTour = useCallback(() => {
    if (isTourActive) {
      stopTour();
      return;
    }
    if (!data) return;

    const order = DISTRICTS.filter(
      (d) => focusState === 'all' || d.state === focusState,
    ).map((d) => ({
      index: d.index,
      value: getDistrictLayerValue(data, d.index, layer, startIndex, hour, wave),
    }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 5);

    setIsTourActive(true);
    let stepIdx = 0;

    const runStep = () => {
      if (stepIdx >= order.length) {
        stopTour();
        return;
      }
      const nextIdx = order[stepIdx++].index;
      flyToDistrict(nextIdx);
      setSelectedDistrict(nextIdx);
      setExplorerTab('district');
      setDrawerOpen(true);
      const feels =
        getHourlyValue(data, nextIdx, 'apparent_temperature', startIndex, hour) + wave;
      heatAudio.playDistrictChime((feels - 20) / 30);
      tourTimerRef.current = window.setTimeout(runStep, 4200);
    };

    runStep();
  }, [isTourActive, stopTour, data, layer, startIndex, hour, wave, flyToDistrict, focusState]);

  const handleToggleAudio = useCallback(async () => {
    const next = await heatAudio.setEnabled(!isAudioEnabled);
    setIsAudioEnabled(next);
    if (next) {
      heatAudio.updateAmbience({
        windKmh: derived.avgWind,
        isRaining: derived.isRaining,
        peakFeelsLike: derived.peakFeelsLike,
      });
      heatAudio.playUiTick();
    }
  }, [isAudioEnabled, derived.avgWind, derived.isRaining, derived.peakFeelsLike]);

  const showNotice = useCallback((text: string) => {
    setNotice(text);
    if (noticeTimerRef.current !== null) window.clearTimeout(noticeTimerRef.current);
    noticeTimerRef.current = window.setTimeout(() => setNotice(null), 4500);
  }, []);

  const handleFocusState = useCallback(
    (next: StateFocus) => {
      stopTour();
      setFocusState(next);
      heatAudio.playUiTick();
      if (selectedDistrict !== null && next !== 'all' && DISTRICTS[selectedDistrict].state !== next) {
        setSelectedDistrict(null);
        setExplorerTab('hotspots');
      }
      flyCounterRef.current += 1;
      const stateDistance =
        next === 'Kerala'
          ? 48
          : next === 'Telangana'
            ? 54
            : next === 'Tamil Nadu'
              ? 56
              : 64;
      const target =
        next === 'all'
          ? { x: 2, z: 0, distance: 92 }
          : { ...STATE_CENTERS[next], distance: stateDistance };
      setFlyRequest({ id: flyCounterRef.current, ...target });
    },
    [stopTour, selectedDistrict],
  );

  const focusDistrict = useCallback(
    (idx: number) => {
      if (focusState !== 'all' && DISTRICTS[idx].state !== focusState) setFocusState('all');
      selectDistrictWithChime(idx, true);
    },
    [focusState, selectDistrictWithChime],
  );

  const handleFind = useCallback(
    (query: string) => {
      const idx = findDistrict(query);
      if (idx === null) {
        if (query.trim()) showNotice(`No district matches "${query.trim()}"`);
        return false;
      }
      focusDistrict(idx);
      return true;
    },
    [focusDistrict, showNotice],
  );

  const handleLocate = useCallback(() => {
    if (!('geolocation' in navigator)) {
      showNotice('This browser cannot share your location.');
      return;
    }
    showNotice('Finding your location…');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { index, deg } = nearestDistrict(pos.coords.latitude, pos.coords.longitude);
        if (deg > 1.5) {
          showNotice('You seem to be outside South India.');
          return;
        }
        showNotice(`You are near ${DISTRICTS[index].name}`);
        focusDistrict(index);
      },
      () => showNotice('Location permission was refused or unavailable.'),
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 600000 },
    );
  }, [focusDistrict, showNotice]);

  const alerts = useMemo(() => {
    if (!data) return [];
    const idx = DISTRICTS.filter((d) => focusState === 'all' || d.state === focusState).map((d) => d.index);
    return computeAlerts(data, idx, startIndex, maxHour, wave, settings.wbgtPause);
  }, [data, startIndex, maxHour, wave, focusState, settings.wbgtPause]);

  const rainOutlook = useMemo(() => {
    if (!data) return [];
    const idx = DISTRICTS.filter((d) => focusState === 'all' || d.state === focusState).map((d) => d.index);
    return computeRainOutlook(data, idx, startIndex, maxHour);
  }, [data, startIndex, maxHour, focusState]);

  const hourLabel = useCallback(
    (h: number) => (data ? formatHourLabel(getTimeAtHour(data, startIndex, h)) : ''),
    [data, startIndex],
  );

  const handleExport = useCallback(
    (format: 'csv' | 'geojson') => {
      if (!data) return;
      const when = getTimeAtHour(data, startIndex, hour);
      const rows = DISTRICTS.filter((d) => focusState === 'all' || d.state === focusState).map((d) => {
        const v = (k: Parameters<typeof getHourlyValue>[2]) => getHourlyValue(data, d.index, k, startIndex, hour);
        const alert = alerts.find((a) => a.index === d.index);
        return {
          district: d.name,
          state: d.state,
          lat: d.lat,
          lon: d.lon,
          time_ist: when,
          air_temp_c: +(v('temperature_2m') + wave).toFixed(1),
          feels_like_c: +(v('apparent_temperature') + wave).toFixed(1),
          wbgt_est_c: +getDistrictLayerValue(data, d.index, 'wbgt', startIndex, hour, wave).toFixed(1),
          humidity_pct: v('relative_humidity_2m'),
          uv_index: v('uv_index'),
          band: getBand(v('apparent_temperature') + wave).name,
          peak_air_temp_48h_c: alert ? +alert.peakTemp.toFixed(1) : null,
          wbgt_pause_hours_48h: alert ? alert.pauseHours : null,
          data_mode: mode,
          what_if_offset_c: wave,
        };
      });
      let text: string;
      let type: string;
      if (format === 'csv') {
        const cols = Object.keys(rows[0]);
        const esc = (x: unknown) => {
          const s = x == null ? '' : String(x);
          return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
        };
        text = [cols.join(','), ...rows.map((r) => cols.map((c) => esc(r[c as keyof typeof r])).join(','))].join('\n');
        type = 'text/csv';
      } else {
        text = JSON.stringify(
          {
            type: 'FeatureCollection',
            features: rows.map((r) => ({
              type: 'Feature',
              geometry: { type: 'Point', coordinates: [r.lon, r.lat] },
              properties: r,
            })),
          },
          null,
          2,
        );
        type = 'application/geo+json';
      }
      const url = URL.createObjectURL(new Blob([text], { type }));
      const a = document.createElement('a');
      a.href = url;
      a.download = `hyperlocalheat-atlas-${focusState === 'all' ? 'south-india' : focusState.toLowerCase().replace(/\s+/g, '-')}-${when.replace(':', '')}.${format === 'csv' ? 'csv' : 'geojson'}`;
      document.body.append(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 2000);
    },
    [data, startIndex, hour, wave, focusState, alerts, mode],
  );

  const handleCopyLink = useCallback(() => {
    const url = window.location.href;
    if (navigator.clipboard?.writeText) {
      void navigator.clipboard.writeText(url).then(
        () => showNotice('Shareable link copied to clipboard'),
        () => showNotice('Could not access clipboard'),
      );
    } else {
      showNotice('Copy the URL from your browser address bar');
    }
  }, [showNotice]);

  const handleShareWhatsApp = useCallback(() => {
    if (!data) return;
    const scope = focusState === 'all' ? 'South India' : focusState;
    const whenText = hour ? formatHourLabel(getTimeAtHour(data, startIndex, hour)) : 'Right now';
    const waveNote = wave > 0 ? ` (Heatwave what-if: +${wave} °C)` : '';
    const url = window.location.href;

    let message: string;
    if (selectedDistrict !== null && explorerTab === 'district') {
      const d = DISTRICTS[selectedDistrict];
      const feels = Math.round(
        getHourlyValue(data, selectedDistrict, 'apparent_temperature', startIndex, hour) + wave,
      );
      const temp = Math.round(
        getHourlyValue(data, selectedDistrict, 'temperature_2m', startIndex, hour) + wave,
      );
      const rh = Math.round(
        getHourlyValue(data, selectedDistrict, 'relative_humidity_2m', startIndex, hour),
      );
      const band = getBand(feels);
      message = [
        `*HyperlocalHeat Atlas · ${d.name}, ${d.state}*`,
        `${whenText}${waveNote}`,
        `Feels like: *${feels} °C* (${band.name}) · Air: ${temp} °C · Humidity: ${rh}%`,
        `Guidance: ${band.advice}`,
        url,
      ].join('\n');
    } else {
      const top3 = derived.ranked
        .slice(0, 3)
        .map((r, i) => `${i + 1}. ${r.district.name}: ${Math.round(r.value)}°`)
        .join(' | ');
      message = [
        `*HyperlocalHeat Atlas · ${scope}*`,
        `${whenText}${waveNote}`,
        derived.headline,
        top3 ? `Top hotspots: ${top3}` : '',
        url,
      ]
        .filter(Boolean)
        .join('\n');
    }

    const waUrl = `https://wa.me/?text=${encodeURIComponent(message)}`;
    window.open(waUrl, '_blank', 'noopener,noreferrer');
  }, [data, focusState, hour, startIndex, wave, selectedDistrict, explorerTab, derived.ranked, derived.headline]);

  const handleSelectLayer = useCallback((nextLayer: LayerKey) => {
    setLayer(nextLayer);
    heatAudio.playUiTick();
  }, []);

  const anyModal = showHowTo || showSettings;

  // Keyboard shortcuts (ignored while typing in a field or when a dialog is open)
  useEffect(() => {
    const keys: LayerKey[] = ['feels', 'temp', 'wbgt', 'rain', 'rh', 'uv'];
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      const typing = !!el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable);
      if (e.key === 'Escape') {
        if (showWelcome) setShowWelcome(false);
        else if (cleanView) setCleanView(false);
        else if (selectedDistrict !== null) {
          setSelectedDistrict(null);
          setExplorerTab('hotspots');
        } else if (drawerOpen && window.innerWidth <= 900) {
          setDrawerOpen(false);
        }
        return;
      }
      if (typing || anyModal || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === '?') {
        e.preventDefault();
        setShowHowTo(true);
      } else if (e.key >= '1' && e.key <= '6') {
        handleSelectLayer(keys[Number(e.key) - 1]);
      } else if (e.key === ' ') {
        if (el && el.tagName === 'BUTTON') return;
        e.preventDefault();
        setIsPlaying((p) => !p);
      } else if (e.key === 'ArrowRight') {
        setHour((h) => Math.min(maxHour, h + 1));
      } else if (e.key === 'ArrowLeft') {
        setHour((h) => Math.max(0, h - 1));
      } else if (e.key === 'h' || e.key === 'H') {
        setCleanView((v) => !v);
      } else if (e.key === 'f' || e.key === 'F') {
        toggleFullscreen();
      } else if (e.key === 'l' || e.key === 'L') {
        setLandscape((v) => !v);
      } else if (e.key === '/') {
        e.preventDefault();
        document.getElementById('find')?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [anyModal, showWelcome, handleSelectLayer, maxHour, cleanView, toggleFullscreen, selectedDistrict, drawerOpen]);

  const activeAlertCount = useMemo(() => {
    const tempCount = alerts.filter((a) => a.level > 0).length;
    const pauseCount = alerts.filter((a) => a.pauseHours > 0).length;
    const heavyRainCount = rainOutlook.filter((r) => r.max24 >= 64.5).length;
    return tempCount + pauseCount + heavyRainCount;
  }, [alerts, rainOutlook]);

  const effectiveShadows = settings.shadows === 'auto' ? shadowsEnabled : settings.shadows === 'on';
  const effectiveReducedMotion = reducedMotion || settings.motion === 'reduced';

  return (
    <>
      <HeatScene
        data={data}
        startIndex={startIndex}
        layer={layer}
        hour={hour}
        wave={wave}
        hourOfDay={derived.hourOfDay}
        cloudCover={derived.cloudCover}
        isRaining={derived.isRaining}
        rainByDistrict={derived.rainByDistrict}
        peakFeelsLike={derived.peakFeelsLike}
        shadowsEnabled={effectiveShadows}
        reducedMotion={effectiveReducedMotion}
        focusState={focusState}
        showSeaLife={settings.seaLife}
        showCityLabels={settings.cityLabels}
        showStateLabels={settings.stateLabels}
        landscape={landscape}
        landscapeColors={settings.landscapeColors}
        showRivers={settings.rivers}
        flyRequest={flyRequest}
        onSelectDistrict={(idx) => selectDistrictWithChime(idx, false)}
        onHoverChange={setHoveredCell}
      />

      <div className="hud-shell">
        <TitleCard
          headline={derived.headline}
          statusMode={mode}
          statusText={statusText}
          whenText={derived.whenText}
          bandCounts={derived.bandCounts}
          totalDistricts={derived.focusCount}
          focusState={focusState}
          onFocusState={handleFocusState}
          drawerOpen={drawerOpen}
          onToggleDrawer={() => setDrawerOpen((o) => !o)}
          alertCount={activeAlertCount}
        />

        <Toolbar
          activeLayer={layer}
          isTourActive={isTourActive}
          isAudioEnabled={isAudioEnabled}
          onSelectLayer={handleSelectLayer}
          onToggleTour={handleToggleTour}
          onToggleAudio={() => void handleToggleAudio()}
          onRefresh={() => {
            heatAudio.playUiTick();
            void loadWeather();
          }}
          onFind={handleFind}
          onSelectDistrictIndex={focusDistrict}
          onLocate={handleLocate}
          onHowTo={() => setShowHowTo(true)}
          onSettings={() => setShowSettings(true)}
          landscape={landscape}
          onHidePanels={() => setCleanView(true)}
          onFullscreen={toggleFullscreen}
          onToggleLandscape={() => {
            heatAudio.playUiTick();
            setLandscape((v) => !v);
          }}
        />

        <ExplorerDrawer
          open={drawerOpen}
          activeTab={explorerTab}
          onTabChange={setExplorerTab}
          onClose={() => setDrawerOpen(false)}
          layer={layer}
          ranked={derived.ranked}
          bandCounts={derived.bandCounts}
          stateSummaries={derived.stateSummaries}
          focusState={focusState}
          onFocusState={handleFocusState}
          rainLine={derived.rainLine}
          alerts={alerts}
          maxHour={maxHour}
          wbgtPause={settings.wbgtPause}
          rainOutlook={rainOutlook}
          hourLabel={hourLabel}
          selectedDistrict={selectedDistrict}
          data={data}
          startIndex={startIndex}
          hour={hour}
          wave={wave}
          onSelectDistrict={(idx) => selectDistrictWithChime(idx, true)}
          onExport={handleExport}
          onCopyLink={handleCopyLink}
          onShareWhatsApp={handleShareWhatsApp}
        />

        <TimelineBar
          layer={layer}
          hour={hour}
          maxHour={maxHour}
          timeLabel={derived.timeLabel}
          wave={wave}
          isPlaying={isPlaying}
          onTogglePlay={() => {
            heatAudio.playUiTick();
            setIsPlaying((p) => !p);
          }}
          onHourChange={setHour}
          onWaveChange={setWave}
        />
      </div>

      {notice && (
        <div id="notice" className="card" role="status">
          {notice}
        </div>
      )}

      {hoveredCell && (
        <div
          id="tip"
          className="card"
          style={{
            left: hoveredCell.clientX + 14,
            top: hoveredCell.clientY + 14,
          }}
        >
          <strong>{hoveredCell.districtName}</strong>
          <br />
          {hoveredCell.valueLabel}
        </div>
      )}

      <LoadingScreen ready={data !== null} statusText={statusText} />

      {showWelcome && (
        <WelcomePopup
          onClose={() => setShowWelcome(false)}
          onHowTo={() => setShowHowTo(true)}
          onLocate={handleLocate}
          onNeverShow={(never) => updateSetting('showWelcome', !never)}
        />
      )}

      {showHowTo && <HowToModal wbgtPause={settings.wbgtPause} onClose={() => setShowHowTo(false)} />}

      {showSettings && (
        <SettingsModal
          settings={settings}
          update={updateSetting}
          reset={resetSettings}
          lastUpdated={`${statusText} · ${derived.whenText}`}
          onRefresh={() => void loadWeather()}
          onExport={handleExport}
          onShareWhatsApp={handleShareWhatsApp}
          onClose={() => setShowSettings(false)}
        />
      )}

      {cleanView && (
        <button
          id="showui"
          type="button"
          className={`card${pillVisible ? ' on' : ''}`}
          onClick={() => setCleanView(false)}
          onFocus={() => setPillVisible(true)}
          aria-keyshortcuts="H Escape"
        >
          Show controls <kbd>H</kbd>
        </button>
      )}

      <p id="credit">
        Weather: Open-Meteo.com (CC BY 4.0) · District points are approximate centres ·
        Within-district shading is a simple urban-heat-island model
      </p>
    </>
  );
}

export default App;
