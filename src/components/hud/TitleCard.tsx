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
  focusState: StateFocus;
  onFocusState: (focus: StateFocus) => void;
  drawerOpen: boolean;
  onToggleDrawer: () => void;
  alertCount: number;
}

export function TitleCard({
  headline,
  statusMode,
  statusText,
  whenText,
  bandCounts,
  totalDistricts,
  focusState,
  onFocusState,
  drawerOpen,
  onToggleDrawer,
  alertCount,
}: TitleCardProps) {
  return (
    <section id="title" className="card" aria-label="Atlas overview">
      <div className="masthead-top">
        <span className="masthead-brand">
          <span className="kicker">HyperlocalHeat · TN &amp; KL</span>
        </span>
        <span className="masthead-meta small">
          <span id="status" className={statusMode ?? ''}>
            <b />
            <span id="stxt">{statusText}</span>
          </span>
          <span className="when-text"> · {whenText}</span>
        </span>
      </div>

      <h1 id="headline">{headline}</h1>

      <div id="bands" role="img" aria-label="Districts by heat risk band">
        {BANDS.map((band, idx) => {
          const count = bandCounts[idx] ?? 0;
          if (!count) return null;
          return (
            <i
              key={band.name}
              style={{
                width: `${(count / Math.max(1, totalDistricts)) * 100}%`,
                background: band.color,
              }}
              title={`${band.name}: ${count} districts`}
            />
          );
        })}
      </div>

      <div className="masthead-controls">
        <div className="state-seg" role="group" aria-label="Focus a state">
          <button
            type="button"
            aria-pressed={focusState === 'all'}
            onClick={() => onFocusState('all')}
          >
            All
          </button>
          <button
            type="button"
            aria-pressed={focusState === 'Tamil Nadu'}
            onClick={() => onFocusState('Tamil Nadu')}
          >
            <span
              className="state-dot"
              style={{ background: STATE_COLORS['Tamil Nadu'].chip }}
              aria-hidden="true"
            />
            TN
          </button>
          <button
            type="button"
            aria-pressed={focusState === 'Kerala'}
            onClick={() => onFocusState('Kerala')}
          >
            <span
              className="state-dot"
              style={{ background: STATE_COLORS['Kerala'].chip }}
              aria-hidden="true"
            />
            KL
          </button>
        </div>

        <button
          type="button"
          className="drawer-toggle"
          aria-expanded={drawerOpen}
          aria-controls="explorer"
          onClick={onToggleDrawer}
        >
          <span>{drawerOpen ? 'Hide explorer' : 'Explore'}</span>
          {!drawerOpen && alertCount > 0 && (
            <span className="alert-pill tnum" title={`${alertCount} active alerts`}>
              {alertCount}
            </span>
          )}
        </button>
      </div>
    </section>
  );
}
