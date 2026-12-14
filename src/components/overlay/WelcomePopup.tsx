import { useEffect, useRef, useState } from 'react';

interface WelcomePopupProps {
  durationMs?: number;
  onClose: () => void;
  onHowTo: () => void;
  onNeverShow: (never: boolean) => void;
}

/** Greeting that fades out by itself; hovering or focusing it pauses the countdown. */
export function WelcomePopup({ durationMs = 9000, onClose, onHowTo, onNeverShow }: WelcomePopupProps) {
  const [left, setLeft] = useState(durationMs);
  const [leaving, setLeaving] = useState(false);
  const [paused, setPaused] = useState(false);
  const [never, setNever] = useState(false);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  const dismiss = () => {
    if (leaving) return;
    setLeaving(true);
    window.setTimeout(() => closeRef.current(), 280);
  };

  // Count down by the clock, not by timer ticks, which run late while the 3D scene is busy
  const remainingRef = useRef(durationMs);
  useEffect(() => {
    if (paused || leaving) return;
    const endAt = performance.now() + remainingRef.current;
    const tick = () => {
      remainingRef.current = Math.max(0, endAt - performance.now());
      setLeft(remainingRef.current);
    };
    const id = window.setInterval(tick, 100);
    return () => {
      tick();
      window.clearInterval(id);
    };
  }, [paused, leaving]);

  useEffect(() => {
    if (left === 0) dismiss();
  }); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <section
      id="welcome"
      className={`card${leaving ? ' leaving' : ''}`}
      role="dialog"
      aria-labelledby="welcome-title"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <h2 id="welcome-title">Welcome to HyperlocalHeat Atlas</h2>
      <p>Live heat risk for all 52 districts of Tamil Nadu and Kerala, hour by hour for the next 48 hours.</p>
      <ul>
        <li>
          <b>Taller, redder columns</b> mean more heat stress.
        </li>
        <li>
          <b>Click a district</b> for its 48-hour outlook and what to do.
        </li>
        <li>
          <b>Drag</b> to turn the map, <b>scroll</b> to zoom, press <kbd>?</kbd> for help.
        </li>
      </ul>
      <div className="row">
        <label className="check">
          <input
            type="checkbox"
            checked={never}
            onChange={(e) => {
              setNever(e.target.checked);
              onNeverShow(e.target.checked);
            }}
          />
          Don't show this again
        </label>
        <span className="grow" />
        <button
          type="button"
          onClick={() => {
            onHowTo();
            dismiss();
          }}
        >
          How to use
        </button>
        <button type="button" className="primary" onClick={dismiss}>
          Start exploring
        </button>
      </div>
      <div className="timer" aria-hidden="true">
        <i style={{ width: `${(left / durationMs) * 100}%` }} />
      </div>
      <p className="small hint">{paused ? 'Paused while you read' : `Closes in ${Math.ceil(left / 1000)} s`}</p>
    </section>
  );
}
