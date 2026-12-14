interface TimelineBarProps {
  hour: number;
  maxHour: number;
  timeLabel: string;
  wave: number;
  isPlaying: boolean;
  onTogglePlay: () => void;
  onHourChange: (hour: number) => void;
  onWaveChange: (wave: number) => void;
}

export function TimelineBar({
  hour,
  maxHour,
  timeLabel,
  wave,
  isPlaying,
  onTogglePlay,
  onHourChange,
  onWaveChange,
}: TimelineBarProps) {
  return (
    <section id="time" className="card" aria-label="Timeline">
      <button
        id="playBtn"
        type="button"
        aria-pressed={isPlaying}
        onClick={onTogglePlay}
      >
        {isPlaying ? 'Pause' : 'Play'}
      </button>
      <div>
        <div id="trow">
          <span id="tlabel">{timeLabel}</span>
          <span className="small">48-hour forecast</span>
        </div>
        <input
          id="hour"
          type="range"
          min={0}
          max={maxHour}
          value={hour}
          aria-label="Hour ahead"
          onChange={(e) => onHourChange(Number(e.target.value))}
        />
      </div>
      <div id="hw">
        <label htmlFor="wave">Heatwave what-if</label>
        <input
          id="wave"
          type="range"
          min={0}
          max={6}
          step={0.5}
          value={wave}
          onChange={(e) => onWaveChange(Number(e.target.value))}
        />
        <span id="waveV" className="small">
          +{wave} °C
        </span>
      </div>
    </section>
  );
}
