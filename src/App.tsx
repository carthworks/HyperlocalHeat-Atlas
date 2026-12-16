import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { heatAudio } from './audio/heatAudio';
import { DistrictPanel } from './components/hud/DistrictPanel';
import { HotspotList, type RankedDistrict } from './components/hud/HotspotList';
import { TimelineBar } from './components/hud/TimelineBar';
import { TitleCard, type StateSummary } from './components/hud/TitleCard';
import { Toolbar } from './components/hud/Toolbar';
import type { FlyRequest } from './components/scene/CameraRig';
import { HeatScene } from './components/scene/HeatScene';
import { HowToModal } from './components/overlay/HowToModal';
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

export function App() {
  const { settings, update: updateSetting, reset: resetSettings } = useSettings();
  const [data, setData] = useState<DistrictWeatherResponse[] | null>(null);
  const [startIndex, setStartIndex] = useState(0);
  const [mode, setMode] = useState<WeatherMode | null>(null);
  const [statusText, setStatusText] = useState('Connecting to Open-Meteo');
  const [fetchedAt, setFetchedAt] = useState<Date | null>(null);
  const [layer, setLayer] = useState<LayerKey>(settings.defaultLayer);
  const [hour, setHour] = useState(0);
  const [wave, setWave] = useState(0);
  const [selectedDistrict, setSelectedDistrict] = useState<number | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isTourActive, setIsTourActive] = useState(false);
  const [isAudioEnabled, setIsAudioEnabled] = useState(false);
  const [hoveredCell, setHoveredCell] = useState<HoveredCellInfo | null>(null);
  const [flyRequest, setFlyRequest] = useState<FlyRequest | null>(null);
  const [hotspotTop, setHotspotTop] = useState(230);
  const [focusState, setFocusState] = useState<StateFocus>(settings.defaultFocus);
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

  const titleRef = useRef<HTMLElement>(null);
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

  // If the saved start-up view is one state, fly there once the data arrives
  useEffect(() => {
    if (!data || initialFlyDone.current) return;
    initialFlyDone.current = true;
    if (focusState !== 'all') {
      flyCounterRef.current += 1;
      setFlyRequest({
        id: flyCounterRef.current,
        ...STATE_CENTERS[focusState],
        distance: focusState === 'Kerala' ? 56 : 66,
      });
    }
  }, [data, focusState]);

  // Track viewport size & reduced-motion media query
  useEffect(() => {
    const updateLayout = () => {
      setShadowsEnabled(window.innerWidth > 800);
      if (titleRef.current) {
        setHotspotTop(Math.round(titleRef.current.getBoundingClientRect().bottom + 10));
      }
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
  }, [data, hour, wave]);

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
    const scope = focusState === 'all' ? '' : `${focusState} `;
    const headline = `${hottest.district.name} feels ${Math.round(
      hottest.v,
    )} °C — hottest of ${focusList.length} ${scope}districts${
      hour ? ` at ${formattedTime}` : ' right now'
    }`;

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
      }
      flyCounterRef.current += 1;
      const target =
        next === 'all' ? { x: 2, z: 0, distance: 80 } : { ...STATE_CENTERS[next], distance: next === 'Kerala' ? 56 : 66 };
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
        if (deg > 1.2) {
          showNotice('You seem to be outside Tamil Nadu and Kerala.');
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
      a.download = `hyperlocalheat-atlas-${focusState === 'all' ? 'tn-kl' : focusState.toLowerCase().replace(' ', '-')}-${when.replace(':', '')}.${format === 'csv' ? 'csv' : 'geojson'}`;
      document.body.append(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 2000);
    },
    [data, startIndex, hour, wave, focusState, alerts, mode],
  );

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
        else setSelectedDistrict(null);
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
  }, [anyModal, showWelcome, handleSelectLayer, maxHour, cleanView, toggleFullscreen]);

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

      <TitleCard
        ref={titleRef}
        headline={derived.headline}
        statusMode={mode}
        statusText={statusText}
        whenText={derived.whenText}
        bandCounts={derived.bandCounts}
        totalDistricts={derived.focusCount}
        stateSummaries={derived.stateSummaries}
        focusState={focusState}
        onFocusState={handleFocusState}
        rainLine={derived.rainLine}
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

      <HotspotList
        layer={layer}
        ranked={derived.ranked}
        topOffset={hotspotTop}
        alerts={alerts}
        maxHour={maxHour}
        wbgtPause={settings.wbgtPause}
        rainOutlook={rainOutlook}
        hourLabel={hourLabel}
        onSelectDistrict={(idx) => selectDistrictWithChime(idx, true)}
      />

      {notice && (
        <div id="notice" className="card" role="status">
          {notice}
        </div>
      )}

      <DistrictPanel
        districtIndex={selectedDistrict}
        data={data}
        startIndex={startIndex}
        hour={hour}
        wave={wave}
        onClose={() => setSelectedDistrict(null)}
      />

      <TimelineBar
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

      {!data && <div id="load">Fetching live weather…</div>}

      {showWelcome && (
        <WelcomePopup
          onClose={() => setShowWelcome(false)}
          onHowTo={() => setShowHowTo(true)}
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
