import { useEffect, useState } from 'react';
import { STATE_COLORS, STATE_NAMES } from '../../data/districts';

interface LoadingScreenProps {
  ready: boolean;
  statusText: string;
}

/** Editorial cartographic hex-cluster loading overlay with smooth exit transition. */
export function LoadingScreen({ ready, statusText }: LoadingScreenProps) {
  const [mounted, setMounted] = useState(true);

  useEffect(() => {
    if (!ready) return;
    const id = window.setTimeout(() => setMounted(false), 450);
    return () => window.clearTimeout(id);
  }, [ready]);

  if (!mounted) return null;

  return (
    <div
      id="load"
      className={ready ? 'leaving' : ''}
      role="status"
      aria-live="polite"
      aria-label="Loading HyperlocalHeat Atlas"
    >
      <div className="load-inner">
        <div className="load-emblem" aria-hidden="true">
          <svg viewBox="0 0 120 120" width="96" height="96">
            {/* Subtle compass/radar ring */}
            <circle className="load-ring" cx="60" cy="60" r="52" />
            <circle className="load-ring-sweep" cx="60" cy="60" r="52" />

            {/* 7-hexagon thermal diorama cluster */}
            <g className="load-hexes">
              <polygon className="lhex h0" points="60,46 72,53 72,67 60,74 48,67 48,53" />
              <polygon className="lhex h1" points="60,18 72,25 72,39 60,46 48,39 48,25" />
              <polygon className="lhex h2" points="84,32 96,39 96,53 84,60 72,53 72,39" />
              <polygon className="lhex h3" points="84,60 96,67 96,81 84,88 72,81 72,67" />
              <polygon className="lhex h4" points="60,74 72,81 72,95 60,102 48,95 48,81" />
              <polygon className="lhex h5" points="36,60 48,67 48,81 36,88 24,81 24,67" />
              <polygon className="lhex h6" points="36,32 48,39 48,53 36,60 24,53 24,39" />
            </g>
          </svg>
        </div>

        <span className="kicker">HyperlocalHeat Atlas</span>
        <h2>South India · 141 Districts</h2>

        <div className="load-states" aria-hidden="true">
          {STATE_NAMES.map((state, idx) => (
            <span
              key={state}
              className="load-st"
              style={{ animationDelay: `${idx * 120}ms` }}
            >
              <b style={{ background: STATE_COLORS[state].chip }} />
              {STATE_COLORS[state].short}
            </span>
          ))}
        </div>

        <div className="load-bar" aria-hidden="true">
          <i />
        </div>

        <p className="small load-status">{ready ? 'Map ready' : statusText}</p>
      </div>
    </div>
  );
}
