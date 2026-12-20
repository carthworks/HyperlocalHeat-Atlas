import { LAYERS } from '../../data/layers';
import type { LayerKey } from '../../types/weather';

interface TimelineBarProps {
  layer: LayerKey;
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
  layer,
  hour,
  maxHour,
  timeLabel,
  wave,
  isPlaying,
  onTogglePlay,
  onHourChange,
  onWaveChange,
}: TimelineBarProps) {
  const layerCfg = LAYERS[layer];
  const stops = layerCfg.stops;
  const minStop = stops[0][0];
  const maxStop = stops[stops.length - 1][0];
  const midStop = stops[Math.floor(stops.length / 2)][0];
  const gradient = `linear-gradient(90deg, ${stops.map(([, c]) => c).join(', ')})`;
  const unit = layerCfg.unit ? ` ${layerCfg.unit}` : '';

  return (
    <div className="bottom-dock">
      <div className="layer-legend" aria-label={`Color scale for ${layerCfg.label}`}>
        <span className="legend-label">{layerCfg.label}</span>
        <span className="legend-ticks">
          <span>
            {minStop}
            {unit}
          </span>
        </span>
        <span className="legend-ramp" style={{ background: gradient }} aria-hidden="true" />
        <span className="legend-ticks">
          <span>
            {midStop}
            {unit}
          </span>
          <span>
            {maxStop}+{unit}
          </span>
        </span>
      </div>

      <section id="time" className="card" aria-label="Timeline">
        <button
          id="playBtn"
          type="button"
          aria-pressed={isPlaying}
          onClick={onTogglePlay}
        >
          {isPlaying ? 'Pause' : 'Play'}
        </button>

        <div className="time-track">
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
          <div className="hw-head">
            <label htmlFor="wave">Heatwave what-if</label>
            <span id="waveV" className="small">
              +{wave} °C
            </span>
          </div>
          <input
            id="wave"
            type="range"
            min={0}
            max={6}
            step={0.5}
            value={wave}
            onChange={(e) => onWaveChange(Number(e.target.value))}
          />
        </div>
      </section>
    </div>
  );
}
