import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { DISTRICTS, STATE_COLORS } from '../../data/districts';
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
  onSelectDistrictIndex: (index: number) => void;
  onLocate: () => void;
  onHowTo: () => void;
  onSettings: () => void;
  landscape: boolean;
  onToggleLandscape: () => void;
  onHidePanels: () => void;
  onFullscreen: () => void;
}

function Icon({ children }: { children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="17"
      height="17"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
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
  onSelectDistrictIndex,
  onLocate,
  onHowTo,
  onSettings,
  landscape,
  onToggleLandscape,
  onHidePanels,
  onFullscreen,
}: ToolbarProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [comboOpen, setComboOpen] = useState(false);
  const [activeIdx, setActiveIdx] = useState(0);

  const menuRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLDivElement>(null);

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return DISTRICTS.slice(0, 8);
    return DISTRICTS.filter(
      (d) =>
        d.name.toLowerCase().includes(q) ||
        (d.label && d.label.toLowerCase().includes(q)) ||
        d.state.toLowerCase().includes(q),
    ).slice(0, 8);
  }, [query]);

  useEffect(() => {
    setActiveIdx(0);
  }, [query]);

  useEffect(() => {
    if (!menuOpen && !comboOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (menuOpen && menuRef.current && !menuRef.current.contains(target)) {
        setMenuOpen(false);
      }
      if (comboOpen && searchRef.current && !searchRef.current.contains(target)) {
        setComboOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMenuOpen(false);
        setComboOpen(false);
      }
    };
    window.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [menuOpen, comboOpen]);

  const commitSelection = (districtIndex: number) => {
    onSelectDistrictIndex(districtIndex);
    setQuery('');
    setComboOpen(false);
  };

  return (
    <nav id="tools" aria-label="Map controls">
      <div className="tgroup search combo-wrap" ref={searchRef}>
        <form
          id="findForm"
          role="search"
          onSubmit={(e) => {
            e.preventDefault();
            if (comboOpen && matches[activeIdx]) {
              commitSelection(matches[activeIdx].index);
            } else if (onFind(query)) {
              setQuery('');
              setComboOpen(false);
            }
          }}
        >
          <Icon>
            <circle cx="11" cy="11" r="7" />
            <path d="M20 20l-4-4" />
          </Icon>
          <input
            id="find"
            name="find"
            role="combobox"
            aria-autocomplete="list"
            aria-expanded={comboOpen && matches.length > 0}
            aria-controls="district-listbox"
            aria-activedescendant={
              comboOpen && matches[activeIdx]
                ? `district-opt-${matches[activeIdx].index}`
                : undefined
            }
            placeholder="Find district…"
            aria-label="Find a district or city"
            aria-keyshortcuts="/"
            autoComplete="off"
            value={query}
            onFocus={() => setComboOpen(true)}
            onChange={(e) => {
              setQuery(e.target.value);
              setComboOpen(true);
            }}
            onKeyDown={(e) => {
              if (!matches.length) return;
              if (e.key === 'ArrowDown') {
                e.preventDefault();
                setComboOpen(true);
                setActiveIdx((i) => (i + 1) % matches.length);
              } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                setComboOpen(true);
                setActiveIdx((i) => (i - 1 + matches.length) % matches.length);
              }
            }}
          />
        </form>

        <button
          id="locBtn"
          type="button"
          className="icon"
          aria-label="Go to my location"
          title="Go to my location"
          onClick={onLocate}
        >
          <Icon>
            <circle cx="12" cy="12" r="7" />
            <circle cx="12" cy="12" r="2.5" />
            <path d="M12 2v3M12 19v3M2 12h3M19 12h3" />
          </Icon>
        </button>

        {comboOpen && (
          <ul
            id="district-listbox"
            className="combo-list card"
            role="listbox"
            aria-label="Matching districts"
          >
            {matches.length === 0 ? (
              <li className="combo-empty small">No matching district</li>
            ) : (
              matches.map((d, idx) => (
                <li
                  key={d.index}
                  id={`district-opt-${d.index}`}
                  role="option"
                  aria-selected={idx === activeIdx}
                  className={idx === activeIdx ? 'active' : ''}
                  onMouseEnter={() => setActiveIdx(idx)}
                  onMouseDown={(e) => {
                    e.preventDefault();
                    commitSelection(d.index);
                  }}
                >
                  <span>
                    {d.name}
                    {d.label && d.label !== d.name ? (
                      <span className="small"> ({d.label})</span>
                    ) : null}
                  </span>
                  <span className="small">{STATE_COLORS[d.state].short}</span>
                </li>
              ))
            )}
          </ul>
        )}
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

      <div className="tgroup actions menu-wrap" ref={menuRef}>
        <button
          type="button"
          aria-expanded={menuOpen}
          aria-haspopup="menu"
          onClick={() => setMenuOpen((o) => !o)}
          title="View options and tools"
        >
          <Icon>
            <circle cx="12" cy="5" r="1.5" fill="currentColor" />
            <circle cx="12" cy="12" r="1.5" fill="currentColor" />
            <circle cx="12" cy="19" r="1.5" fill="currentColor" />
          </Icon>
          <span>Tools</span>
        </button>

        <button
          id="settingsBtn"
          type="button"
          className="icon"
          aria-label="Settings"
          title="Settings"
          onClick={onSettings}
        >
          <Icon>
            <circle cx="12" cy="12" r="3" />
            <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" />
          </Icon>
        </button>

        {menuOpen && (
          <div className="more-menu card" role="menu" aria-label="Additional tools">
            <button
              type="button"
              role="menuitem"
              aria-pressed={landscape}
              onClick={onToggleLandscape}
            >
              <Icon>
                <path d="M2 20l6.5-11 4 6.5L15.5 11 22 20z" />
              </Icon>
              <span>Landscape terrain</span>
              <span className="menu-state">{landscape ? 'On' : 'L'}</span>
            </button>

            <button
              type="button"
              role="menuitem"
              aria-pressed={isTourActive}
              onClick={() => {
                onToggleTour();
                setMenuOpen(false);
              }}
            >
              <Icon>
                {isTourActive ? (
                  <rect x="7" y="7" width="10" height="10" rx="1" />
                ) : (
                  <path d="M8 5l11 7-11 7z" />
                )}
              </Icon>
              <span>{isTourActive ? 'Stop hotspot tour' : 'Hotspot tour'}</span>
              <span className="menu-state">{isTourActive ? 'Running' : ''}</span>
            </button>

            <button
              type="button"
              role="menuitem"
              aria-pressed={isAudioEnabled}
              onClick={onToggleAudio}
            >
              <Icon>
                <path d="M4 9h4l5-4v14l-5-4H4z" />
                {isAudioEnabled ? (
                  <path d="M16.5 8.5a5 5 0 0 1 0 7" />
                ) : (
                  <path d="M17 9l5 6M22 9l-5 6" />
                )}
              </Icon>
              <span>Ambient sound</span>
              <span className="menu-state">{isAudioEnabled ? 'On' : 'Off'}</span>
            </button>

            <hr />

            <button
              type="button"
              role="menuitem"
              onClick={() => {
                onRefresh();
                setMenuOpen(false);
              }}
            >
              <Icon>
                <path d="M20 12a8 8 0 1 1-2.34-5.66" />
                <path d="M20 4v5h-5" />
              </Icon>
              <span>Refresh live data</span>
            </button>

            <button
              type="button"
              role="menuitem"
              onClick={() => {
                onHidePanels();
                setMenuOpen(false);
              }}
            >
              <Icon>
                <path d="M3 3l18 18" />
                <path d="M10.6 5.1A9.6 9.6 0 0 1 12 5c5 0 9 4.5 10 7-.4 1-1.2 2.3-2.4 3.5" />
              </Icon>
              <span>Clean view</span>
              <span className="menu-state">H</span>
            </button>

            <button
              type="button"
              role="menuitem"
              onClick={() => {
                onFullscreen();
                setMenuOpen(false);
              }}
            >
              <Icon>
                <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />
              </Icon>
              <span>Full screen</span>
              <span className="menu-state">F</span>
            </button>

            <button
              type="button"
              role="menuitem"
              onClick={() => {
                onHowTo();
                setMenuOpen(false);
              }}
            >
              <Icon>
                <circle cx="12" cy="12" r="9" />
                <path d="M9.6 9.2a2.5 2.5 0 1 1 3.4 2.3c-.7.3-1 .9-1 1.6v.4" />
                <path d="M12 17h.01" />
              </Icon>
              <span>How to use</span>
              <span className="menu-state">?</span>
            </button>
          </div>
        )}
      </div>
    </nav>
  );
}
