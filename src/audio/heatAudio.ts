/**
 * Procedural Web Audio API soundscape & interaction chimes.
 * Generates wind, rain, and subtle heat-shimmer harmonics with zero external audio assets.
 */
class HeatAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private windGain: GainNode | null = null;
  private windFilter: BiquadFilterNode | null = null;
  private rainGain: GainNode | null = null;
  private heatGain: GainNode | null = null;
  private heatOsc: OscillatorNode | null = null;
  private enabled = false;

  public isEnabled(): boolean {
    return this.enabled;
  }

  private ensureContext(): AudioContext {
    if (this.ctx) return this.ctx;

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    const ctx = new AudioCtx();
    this.ctx = ctx;

    const master = ctx.createGain();
    master.gain.value = 0.0001;
    master.connect(ctx.destination);
    this.masterGain = master;

    // Shared 2-second noise buffer for wind & rain synthesis
    const sampleRate = ctx.sampleRate;
    const length = sampleRate * 2;
    const noiseBuffer = ctx.createBuffer(1, length, sampleRate);
    const channel = noiseBuffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      // Soft pink/brownish noise
      channel[i] = (lastOut + 0.05 * white) / 1.05;
      lastOut = channel[i];
      channel[i] *= 2.4;
    }

    // Coastal wind bed
    const windSrc = ctx.createBufferSource();
    windSrc.buffer = noiseBuffer;
    windSrc.loop = true;

    const windFilter = ctx.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.frequency.value = 320;
    windFilter.Q.value = 1.6;

    const windGain = ctx.createGain();
    windGain.gain.value = 0.08;

    windSrc.connect(windFilter);
    windFilter.connect(windGain);
    windGain.connect(master);
    windSrc.start();

    this.windFilter = windFilter;
    this.windGain = windGain;

    // Rain bed (higher-frequency filtered noise)
    const rainSrc = ctx.createBufferSource();
    rainSrc.buffer = noiseBuffer;
    rainSrc.loop = true;

    const rainFilter = ctx.createBiquadFilter();
    rainFilter.type = 'highpass';
    rainFilter.frequency.value = 1800;

    const rainGain = ctx.createGain();
    rainGain.gain.value = 0.0001;

    rainSrc.connect(rainFilter);
    rainFilter.connect(rainGain);
    rainGain.connect(master);
    rainSrc.start();

    this.rainGain = rainGain;

    // Warm heat shimmer drone
    const heatOsc = ctx.createOscillator();
    heatOsc.type = 'sine';
    heatOsc.frequency.value = 146.83; // D3

    const heatFilter = ctx.createBiquadFilter();
    heatFilter.type = 'lowpass';
    heatFilter.frequency.value = 420;

    const heatGain = ctx.createGain();
    heatGain.gain.value = 0.0001;

    heatOsc.connect(heatFilter);
    heatFilter.connect(heatGain);
    heatGain.connect(master);
    heatOsc.start();

    this.heatOsc = heatOsc;
    this.heatGain = heatGain;

    return ctx;
  }

  public async setEnabled(next: boolean): Promise<boolean> {
    if (next) {
      const ctx = this.ensureContext();
      if (ctx.state === 'suspended') {
        await ctx.resume();
      }
      this.enabled = true;
      this.masterGain?.gain.setTargetAtTime(0.35, ctx.currentTime, 0.25);
    } else {
      this.enabled = false;
      if (this.ctx && this.masterGain) {
        this.masterGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.18);
      }
    }
    return this.enabled;
  }

  public updateAmbience(params: {
    windKmh: number;
    isRaining: boolean;
    peakFeelsLike: number;
  }): void {
    if (!this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime;

    const windNorm = Math.max(0, Math.min(1, params.windKmh / 35));
    this.windFilter?.frequency.setTargetAtTime(220 + windNorm * 420, now, 0.4);
    this.windGain?.gain.setTargetAtTime(0.05 + windNorm * 0.14, now, 0.4);

    this.rainGain?.gain.setTargetAtTime(params.isRaining ? 0.18 : 0.0001, now, 0.5);

    const heatNorm = Math.max(0, Math.min(1, (params.peakFeelsLike - 32) / 18));
    this.heatOsc?.frequency.setTargetAtTime(146.83 + heatNorm * 36, now, 0.5);
    this.heatGain?.gain.setTargetAtTime(heatNorm * 0.045, now, 0.5);
  }

  public playDistrictChime(normalizedHeat: number): void {
    if (!this.ctx || !this.enabled || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    const clamped = Math.max(0, Math.min(1, normalizedHeat));
    const freq = 330 + clamped * 330;

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.02, now + 0.18);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.14, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.3);
  }

  public playUiTick(): void {
    if (!this.ctx || !this.enabled || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(660, now + 0.06);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.08, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.08);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.09);
  }
}

export const heatAudio = new HeatAudioEngine();
