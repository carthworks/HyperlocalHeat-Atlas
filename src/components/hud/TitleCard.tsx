import { forwardRef, type CSSProperties } from 'react';
import { STATE_COLORS } from '../../data/districts';
import { BANDS } from '../../data/layers';
import type { StateFocus, StateName, WeatherMode } from '../../types/weather';

export interface StateSummary {
  state: StateName;
  hottestName: string;
  hottestValue: number;
  average: number;
  hotCount: number;
  total: number;
}

interface TitleCardProps {
  headline: string;
  statusMode: WeatherMode | null;
  statusText: string;
  whenText: string;
  bandCounts: readonly number[];
  totalDistricts: number;
  stateSummaries: readonly StateSummary[];
  focusState: StateFocus;
  onFocusState: (focus: StateFocus) => void;
  rainLine: string;
}

export const TitleCard = forwardRef<HTMLElement, TitleCardProps>(function TitleCard(
  {
    headline,
    statusMode,
    statusText,
    whenText,
    bandCounts,
    totalDistricts,
    stateSummaries,
    focusState,
    onFocusState,
    rainLine,
  },
  ref,
) {
  return (
    <section id="title" className="card" ref={ref}>
      <h1 id="headline">{headline}</h1>
      <p className="sub small">
        <span id="status" className={statusMode ?? ''}>
          <b />
          <span id="stxt">{statusText}</span>
        </span>{' '}
        · <span id="when">{whenText}</span>
      </p>
      <div id="bands">
        {BANDS.map((band, idx) => {
          const count = bandCounts[idx] ?? 0;
          if (!count) return null;
          return (
            <i
              key={band.name}
              style={{
                width: `${(count / totalDistricts) * 100}%`,
                background: band.color,
              }}
              title={`${band.name}: ${count}`}
            />
          );
        })}
      </div>
      <div id="bandkey">
        {BANDS.map((band, idx) => (
          <span key={band.name}>
            <b style={{ background: band.color }} />
            {band.name} {bandCounts[idx] ?? 0}
          </span>
        ))}
      </div>
      <p id="rainline" className="small">
        <i aria-hidden="true" />
        {rainLine}
      </p>
      <div id="states" role="group" aria-label="Compare or focus a state">
        <button
          type="button"
          className="st both"
          aria-pressed={focusState === 'all'}
          onClick={() => onFocusState('all')}
        >
          Both
        </button>
        {stateSummaries.map((s) => (
          <button
            key={s.state}
            type="button"
            className="st"
            aria-pressed={focusState === s.state}
            onClick={() => onFocusState(s.state)}
            style={{ '--stc': STATE_COLORS[s.state].chip } as CSSProperties}
          >
            <span className="stn">
              <b />
              {s.state}
              <span className="stv">{Math.round(s.hottestValue)}°</span>
            </span>
            <span className="small">
              Hottest {s.hottestName} · avg {Math.round(s.average)}° · {s.hotCount}/{s.total} at
              32°+
            </span>
          </button>
        ))}
      </div>
    </section>
  );
});
