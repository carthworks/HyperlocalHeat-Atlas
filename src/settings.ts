import { useCallback, useEffect, useState } from 'react';
import { STATE_NAMES } from './data/districts';
import type { LayerKey, StateFocus } from './types/weather';

export interface Settings {
  showWelcome: boolean;
  defaultLayer: LayerKey;
  defaultFocus: StateFocus;
  refreshMinutes: 0 | 15 | 30 | 60;
  seaLife: boolean;
  motion: 'auto' | 'reduced';
  shadows: 'auto' | 'on' | 'off';
  cityLabels: boolean;
  stateLabels: boolean;
  wbgtPause: number;
  startLandscape: boolean;
  landscapeColors: 'heat' | 'natural';
  rivers: boolean;
}

export const DEFAULT_SETTINGS: Settings = {
  showWelcome: true,
  defaultLayer: 'feels',
  defaultFocus: 'all',
  refreshMinutes: 15,
  seaLife: true,
  motion: 'auto',
  shadows: 'auto',
  cityLabels: true,
  stateLabels: true,
  wbgtPause: 31,
  startLandscape: false,
  landscapeColors: 'heat',
  rivers: true,
};

const KEY = 'hyperlocalheat3d:settings';

export function loadSettings(): Settings {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const saved = JSON.parse(raw) as Partial<Settings>;
    const merged = { ...DEFAULT_SETTINGS, ...saved };
    // guard against stale or hand-edited values
    if (!['feels', 'temp', 'wbgt', 'rain', 'rh', 'uv'].includes(merged.defaultLayer)) merged.defaultLayer = 'feels';
    if (!['all', ...STATE_NAMES].includes(merged.defaultFocus)) merged.defaultFocus = 'all';
    if (![0, 15, 30, 60].includes(merged.refreshMinutes)) merged.refreshMinutes = 15;
    if (!['heat', 'natural'].includes(merged.landscapeColors)) merged.landscapeColors = 'heat';
    if (!(merged.wbgtPause >= 26 && merged.wbgtPause <= 35)) merged.wbgtPause = 31;
    return merged;
  } catch {
    return DEFAULT_SETTINGS;
  }
}

/** Settings kept in this browser (localStorage); every change saves at once. */
export function useSettings() {
  const [settings, setSettings] = useState<Settings>(loadSettings);

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(settings));
    } catch {
      /* storage unavailable: settings last for this visit only */
    }
  }, [settings]);

  const update = useCallback(<K extends keyof Settings>(key: K, value: Settings[K]) => {
    setSettings((prev) => ({ ...prev, [key]: value }));
  }, []);

  const reset = useCallback(() => setSettings(DEFAULT_SETTINGS), []);

  return { settings, update, reset };
}
