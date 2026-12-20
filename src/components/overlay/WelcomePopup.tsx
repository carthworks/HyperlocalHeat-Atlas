interface WelcomePopupProps {
  onClose: () => void;
  onHowTo: () => void;
  onLocate: () => void;
  onNeverShow: (never: boolean) => void;
}

/** Non-blocking first-visit cue so the 3D diorama is immediately unobstructed. */
export function WelcomePopup({
  onClose,
  onHowTo,
  onLocate,
  onNeverShow,
}: WelcomePopupProps) {
  const dismissForever = () => {
    onNeverShow(true);
    onClose();
  };

  return (
    <aside
      id="welcome"
      className="card welcome-cue"
      role="region"
      aria-label="Quick start guide"
    >
      <div className="welcome-copy">
        <strong>Explore 52 districts across Tamil Nadu &amp; Kerala</strong>
        <span className="small">
          Taller, redder columns mark higher heat stress · Click any hex for its 48-hour outlook · Press <kbd>?</kbd> for guide
        </span>
      </div>

      <div className="welcome-actions">
        <button
          type="button"
          className="primary"
          onClick={() => {
            onLocate();
            dismissForever();
          }}
        >
          Check my district
        </button>
        <button
          type="button"
          onClick={() => {
            onHowTo();
            dismissForever();
          }}
        >
          Guide
        </button>
        <button
          type="button"
          className="cue-close"
          aria-label="Dismiss tip"
          title="Dismiss"
          onClick={dismissForever}
        >
          <svg
            viewBox="0 0 24 24"
            width="16"
            height="16"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <path d="M18 6L6 18M6 6l12 12" />
          </svg>
        </button>
      </div>
    </aside>
  );
}
