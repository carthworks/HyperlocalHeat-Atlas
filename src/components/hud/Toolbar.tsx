import { useEffect, useState, type ReactNode } from 'react';
import { DISTRICTS } from '../../data/districts';
import { LAYER_BUTTONS } from '../../data/layers';
import type { LayerKey } from '../../types/weather';

interface ToolbarProps {
  activeLayer: LayerKey;
  isTourActive: boolean;
  isAudioEnabled: boolean;
  onSelectLayer: (layer: LayerKey) => void;
  onToggleTour: () => void;
  onToggleAudio: () => void;
  onRefresh: () => void;
  onFind: (query: string) => boolean;
  onLocate: () => void;
  onHowTo: () => void;
  onSettings: () => void;
  landscape: boolean;
  onToggleLandscape: () => void;
  onHidePanels: () => void;
  onFullscreen: () => void;
}

/** Simple stroked 24×24 icons, drawn inline so nothing extra loads. */
function Icon({ children }: { children: ReactNode }) {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {children}
    </svg>
  );
}

function IconButton({
  label,
  onClick,
  pressed,
  id,
  shortcut,
  children,
}: {
  label: string;
  onClick: () => void;
  pressed?: boolean;
  id?: string;
  shortcut?: string;
  children: ReactNode;
}) {
  return (
    <button
      id={id}
      type="button"
      className="icon"
      aria-label={label}
      title={shortcut ? `${label} (${shortcut})` : label}
      aria-pressed={pressed}
      aria-keyshortcuts={shortcut}
      onClick={onClick}
    >
      <Icon>{children}</Icon>
    </button>
  );
}

/** The viewer's own current time, ticking each second (kept here so the rest of the app doesn't re-render). */
function LiveClock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);
  const time = now.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', second: '2-digit', hour12: true });
  const day = now.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
  const zone =
    new Intl.DateTimeFormat('en-IN', { timeZoneName: 'short' }).formatToParts(now).find((p) => p.type === 'timeZoneName')?.value ?? '';
  return (
    <div className="tgroup clock" role="timer" aria-live="off" aria-label={`Your time: ${day}, ${time} ${zone}`} title="Your current local time">
      <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3 2" />
      </svg>
      <span className="cday">{day}</span>
      <time dateTime={now.toISOString()}>{time}</time>
      <span className="czone">{zone}</span>
    </div>
  );
}

export function Toolbar({
  activeLayer,
  isTourActive,
  isAudioEnabled,
  onSelectLayer,
  onToggleTour,
  onToggleAudio,
  onRefresh,
  onFind,
  onLocate,
  onHowTo,
  onSettings,
  landscape,
  onToggleLandscape,
  onHidePanels,
  onFullscreen,
}: ToolbarProps) {
  return (
    <nav id="tools" aria-label="Map controls">
      <LiveClock />
      <div className="tgroup search">
        <form
          id="findForm"
          role="search"
          onSubmit={(e) => {
            e.preventDefault();
            const input = e.currentTarget.elements.namedItem('find') as HTMLInputElement;
            if (onFind(input.value)) input.value = '';
          }}
        >
          <Icon>
            <circle cx="11" cy="11" r="7" />
            <path d="M20 20l-4-4" />
          </Icon>
          <input
            id="find"
            name="find"
            list="districtList"
            placeholder="District or city"
            aria-label="Find a district or city"
            aria-keyshortcuts="/"
            autoComplete="off"
            onChange={(e) => {
              const v = e.target.value;
              if (DISTRICTS.some((d) => d.name === v) && onFind(v)) e.target.value = '';
            }}
          />
          <datalist id="districtList">
            {DISTRICTS.map((d) => (
              <option key={d.index} value={d.name}>
                {d.state}
              </option>
            ))}
          </datalist>
        </form>
        <IconButton id="locBtn" label="Go to my location" onClick={onLocate}>
          <circle cx="12" cy="12" r="7" />
          <circle cx="12" cy="12" r="2.5" />
          <path d="M12 2v3M12 19v3M2 12h3M19 12h3" />
        </IconButton>
      </div>

      <div className="tgroup layers" role="group" aria-label="Map layer">
        {LAYER_BUTTONS.map(({ key, label, short }, i) => (
          <button
            key={key}
            type="button"
            title={`${label} (${i + 1})`}
            aria-pressed={activeLayer === key}
            onClick={() => onSelectLayer(key)}
          >
            {short}
          </button>
        ))}
      </div>

      <div className="tgroup actions">
        <IconButton id="landBtn" label={landscape ? 'Landscape view on' : 'Landscape view'} shortcut="L" pressed={landscape} onClick={onToggleLandscape}>
          <path d="M2 20l6.5-11 4 6.5L15.5 11 22 20z" />
          <path d="M6.6 12.2l1.9 1.6 1.8-1.4" />
        </IconButton>
        <IconButton id="tourBtn" label={isTourActive ? 'Stop hotspot tour' : 'Hotspot tour'} pressed={isTourActive} onClick={onToggleTour}>
          {isTourActive ? <rect x="7" y="7" width="10" height="10" rx="1" /> : <path d="M8 5l11 7-11 7z" />}
        </IconButton>
        <IconButton id="audioBtn" label={isAudioEnabled ? 'Sound on' : 'Sound off'} pressed={isAudioEnabled} onClick={onToggleAudio}>
          <path d="M4 9h4l5-4v14l-5-4H4z" />
          {isAudioEnabled ? <path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12" /> : <path d="M17 9l5 6M22 9l-5 6" />}
        </IconButton>
        <IconButton id="refreshBtn" label="Refresh live data" onClick={onRefresh}>
          <path d="M20 12a8 8 0 1 1-2.34-5.66" />
          <path d="M20 4v5h-5" />
        </IconButton>
        <IconButton id="howtoBtn" label="How to use" shortcut="?" onClick={onHowTo}>
          <circle cx="12" cy="12" r="9" />
          <path d="M9.6 9.2a2.5 2.5 0 1 1 3.4 2.3c-.7.3-1 .9-1 1.6v.4" />
          <path d="M12 17h.01" />
        </IconButton>
        <IconButton id="hideBtn" label="Hide panels for a clean view" shortcut="H" onClick={onHidePanels}>
          <path d="M3 3l18 18" />
          <path d="M10.6 5.1A9.6 9.6 0 0 1 12 5c5 0 9 4.5 10 7-.4 1-1.2 2.3-2.4 3.5M6.6 6.6C4.4 7.9 2.8 10 2 12c1 2.5 5 7 10 7 1.9 0 3.6-.6 5-1.5" />
          <path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" />
        </IconButton>
        <IconButton id="fsBtn" label="Full screen" shortcut="F" onClick={onFullscreen}>
          <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />
        </IconButton>
        <IconButton id="settingsBtn" label="Settings" onClick={onSettings}>
          <circle cx="12" cy="12" r="3" />
          <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" />
        </IconButton>
      </div>
    </nav>
  );
}
