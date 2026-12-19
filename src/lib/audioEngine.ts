/**
 * Procedural Web Audio synthesizer for HADAL // 10,984.
 * Zero external audio assets; lazy-initialized strictly on user interaction.
 */

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

class HadalAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;

  private noiseSource: AudioBufferSourceNode | null = null;
  private noiseFilter: BiquadFilterNode | null = null;
  private noiseGain: GainNode | null = null;

  private humOscA: OscillatorNode | null = null;
  private humOscB: OscillatorNode | null = null;
  private humFilter: BiquadFilterNode | null = null;
  private humGain: GainNode | null = null;

  private surfaceWashFilter: BiquadFilterNode | null = null;
  private surfaceWashGain: GainNode | null = null;
  private surfaceLfo: OscillatorNode | null = null;
  private surfaceLfoGain: GainNode | null = null;

  private volcanicOsc: OscillatorNode | null = null;
  private volcanicNoiseFilter: BiquadFilterNode | null = null;
  private volcanicGain: GainNode | null = null;

  private enabled = false;
  private currentDepth = 0;
  private creakTimer: number | null = null;
  private suspendTimer: number | null = null;
  private sonarBound = false;
  private stateListeners = new Set<(enabled: boolean) => void>();

  private readonly onSonarPingEvent = () => {
    if (!this.enabled) return;
    this.playSonarPing();
  };

  public isEnabled(): boolean {
    return this.enabled;
  }

  public subscribe(listener: (enabled: boolean) => void): () => void {
    this.stateListeners.add(listener);
    listener(this.enabled);
    return () => {
      this.stateListeners.delete(listener);
    };
  }

  private notifyListeners(): void {
    this.stateListeners.forEach((fn) => fn(this.enabled));
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === "undefined") return null;
    if (this.ctx) return this.ctx;

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return null;

    const ctx = new AudioCtx();
    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -16;
    compressor.knee.value = 18;
    compressor.ratio.value = 4;
    compressor.attack.value = 0.005;
    compressor.release.value = 0.2;

    const masterGain = ctx.createGain();
    masterGain.gain.value = 0.0001;

    compressor.connect(masterGain);
    masterGain.connect(ctx.destination);

    // 1. Seamless procedural Brownian/pinkish ocean current buffer (4 seconds stereo)
    const sampleRate = ctx.sampleRate;
    const length = sampleRate * 4;
    const noiseBuffer = ctx.createBuffer(2, length, sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = noiseBuffer.getChannelData(ch);
      let lastOut = 0;
      let b0 = 0;
      let b1 = 0;
      let b2 = 0;
      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        // Blend pink + brown noise for rich underwater current texture
        b0 = 0.99765 * b0 + white * 0.099046;
        b1 = 0.963 * b1 + white * 0.2965164;
        b2 = 0.57 * b2 + white * 1.0526913;
        const pink = (b0 + b1 + b2 + white * 0.1848) * 0.11;
        lastOut = (lastOut + 0.024 * white) / 1.024;
        data[i] = lastOut * 2.1 + pink * 0.45;
      }
      // Crossfade loop ends (first/last 2048 samples) so looping is click-free
      const fade = Math.min(2048, Math.floor(length / 8));
      for (let i = 0; i < fade; i++) {
        const k = i / fade;
        const endIdx = length - fade + i;
        const blended = data[endIdx] * (1 - k) + data[i] * k;
        data[i] = blended;
      }
    }

    const noiseSource = ctx.createBufferSource();
    noiseSource.buffer = noiseBuffer;
    noiseSource.loop = true;

    const noiseFilter = ctx.createBiquadFilter();
    noiseFilter.type = "lowpass";
    noiseFilter.frequency.value = 650;
    noiseFilter.Q.value = 0.9;

    const noiseGain = ctx.createGain();
    noiseGain.gain.value = 0.18;

    noiseSource.connect(noiseFilter);
    noiseFilter.connect(noiseGain);
    noiseGain.connect(compressor);
    noiseSource.start();

    // 2. Deep Sub-Bass Pressure Hum (dual detuned low oscillators)
    const humOscA = ctx.createOscillator();
    humOscA.type = "sine";
    humOscA.frequency.value = 42;

    const humOscB = ctx.createOscillator();
    humOscB.type = "triangle";
    humOscB.frequency.value = 43.3;

    const humFilter = ctx.createBiquadFilter();
    humFilter.type = "lowpass";
    humFilter.frequency.value = 110;
    humFilter.Q.value = 1.2;

    const humGain = ctx.createGain();
    humGain.gain.value = 0.02;

    humOscA.connect(humFilter);
    humOscB.connect(humFilter);
    humFilter.connect(humGain);
    humGain.connect(compressor);

    humOscA.start();
    humOscB.start();

    // 3. Surface Wave Wash & Plunge Low-Pass Sweep (0m -> 80m)
    const surfaceWashFilter = ctx.createBiquadFilter();
    surfaceWashFilter.type = "lowpass";
    surfaceWashFilter.frequency.value = 3600;
    surfaceWashFilter.Q.value = 1.35;

    const surfaceWashGain = ctx.createGain();
    surfaceWashGain.gain.value = 0.14;

    const surfaceLfo = ctx.createOscillator();
    surfaceLfo.type = "sine";
    surfaceLfo.frequency.value = 0.22;
    const surfaceLfoGain = ctx.createGain();
    surfaceLfoGain.gain.value = 0.045;
    surfaceLfo.connect(surfaceLfoGain);
    surfaceLfoGain.connect(surfaceWashGain.gain);
    surfaceLfo.start();

    noiseSource.connect(surfaceWashFilter);
    surfaceWashFilter.connect(surfaceWashGain);
    surfaceWashGain.connect(compressor);

    // 4. Subterranean Volcanic Hydrothermal Rumble (> 9,500m)
    const volcanicOsc = ctx.createOscillator();
    volcanicOsc.type = "sawtooth";
    volcanicOsc.frequency.value = 28;

    const volcanicNoiseFilter = ctx.createBiquadFilter();
    volcanicNoiseFilter.type = "bandpass";
    volcanicNoiseFilter.frequency.value = 56;
    volcanicNoiseFilter.Q.value = 2.2;

    const volcanicGain = ctx.createGain();
    volcanicGain.gain.value = 0.0001;

    volcanicOsc.connect(volcanicNoiseFilter);
    noiseSource.connect(volcanicNoiseFilter);
    volcanicNoiseFilter.connect(volcanicGain);
    volcanicGain.connect(compressor);
    volcanicOsc.start();

    this.ctx = ctx;
    this.compressor = compressor;
    this.masterGain = masterGain;
    this.noiseSource = noiseSource;
    this.noiseFilter = noiseFilter;
    this.noiseGain = noiseGain;
    this.humOscA = humOscA;
    this.humOscB = humOscB;
    this.humFilter = humFilter;
    this.humGain = humGain;
    this.surfaceWashFilter = surfaceWashFilter;
    this.surfaceWashGain = surfaceWashGain;
    this.surfaceLfo = surfaceLfo;
    this.surfaceLfoGain = surfaceLfoGain;
    this.volcanicOsc = volcanicOsc;
    this.volcanicNoiseFilter = volcanicNoiseFilter;
    this.volcanicGain = volcanicGain;

    return ctx;
  }

  public async enable(): Promise<boolean> {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return false;

    if (this.suspendTimer !== null) {
      window.clearTimeout(this.suspendTimer);
      this.suspendTimer = null;
    }

    if (ctx.state === "suspended") {
      await ctx.resume();
    }

    this.enabled = true;
    this.notifyListeners();
    if (!this.sonarBound) {
      window.addEventListener("hadal:sonar-ping", this.onSonarPingEvent);
      this.sonarBound = true;
    }

    const now = ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setValueAtTime(Math.max(0.0001, this.masterGain.gain.value), now);
    this.masterGain.gain.exponentialRampToValueAtTime(0.75, now + 0.35);

    this.applyDepthParameters(this.currentDepth);
    this.scheduleNextCreak();
    return true;
  }

  public disable(): void {
    this.enabled = false;
    this.notifyListeners();
    if (this.creakTimer !== null) {
      window.clearTimeout(this.creakTimer);
      this.creakTimer = null;
    }
    if (this.sonarBound) {
      window.removeEventListener("hadal:sonar-ping", this.onSonarPingEvent);
      this.sonarBound = false;
    }

    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setValueAtTime(Math.max(0.0001, this.masterGain.gain.value), now);
    this.masterGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);

    const ctxRef = this.ctx;
    this.suspendTimer = window.setTimeout(() => {
      if (!this.enabled && ctxRef.state === "running") {
        void ctxRef.suspend();
      }
      this.suspendTimer = null;
    }, 220);
  }

  public async toggle(): Promise<boolean> {
    if (this.enabled) {
      this.disable();
      return false;
    }
    return this.enable();
  }

  public setDepth(depthMeters: number): void {
    this.currentDepth = Math.max(0, Math.min(10984, depthMeters));
    if (!this.enabled || !this.ctx) return;
    this.applyDepthParameters(this.currentDepth);
  }

  private applyDepthParameters(depth: number): void {
    if (!this.ctx || !this.noiseFilter || !this.noiseGain || !this.humGain || !this.humOscA || !this.humOscB) {
      return;
    }

    const norm = clamp01(depth / 10984);
    const now = this.ctx.currentTime;

    // Surface current ~680Hz -> Hadal muffled rumble ~78Hz (exponential feel)
    const cutoff = 680 * Math.pow(78 / 680, Math.pow(norm, 0.78));
    this.noiseFilter.frequency.setTargetAtTime(cutoff, now, 0.16);
    this.noiseFilter.Q.setTargetAtTime(0.85 + norm * 1.1, now, 0.16);
    this.noiseGain.gain.setTargetAtTime(0.15 + norm * 0.14, now, 0.16);

    // Sub-bass pressure hum deepens and swells with hydrostatic load
    const humBaseFreq = 44 - norm * 11;
    this.humOscA.frequency.setTargetAtTime(humBaseFreq, now, 0.2);
    this.humOscB.frequency.setTargetAtTime(humBaseFreq * 1.032, now, 0.2);
    this.humGain.gain.setTargetAtTime(0.015 + Math.pow(norm, 1.35) * 0.18, now, 0.2);

    // Surface wave wash (above 10m) & aggressive plunge filter sweep (10m -> 80m)
    if (this.surfaceWashFilter && this.surfaceWashGain) {
      const plungeT = clamp01((depth - 8) / 72);
      const washCutoff = 4000 * Math.pow(180 / 4000, Math.pow(plungeT, 0.72));
      const washLevel = (1 - plungeT) * 0.14;
      this.surfaceWashFilter.frequency.setTargetAtTime(washCutoff, now, 0.08);
      this.surfaceWashGain.gain.setTargetAtTime(washLevel, now, 0.09);
    }

    // Subterranean volcanic rumble past 9,500m
    if (this.volcanicGain && this.volcanicOsc && this.volcanicNoiseFilter) {
      const volcanicT = clamp01((depth - 9500) / 1484);
      this.volcanicGain.gain.setTargetAtTime(volcanicT * 0.2, now, 0.18);
      this.volcanicOsc.frequency.setTargetAtTime(28 - volcanicT * 4, now, 0.2);
      this.volcanicNoiseFilter.frequency.setTargetAtTime(52 + volcanicT * 18, now, 0.2);
    }
  }

  private scheduleNextCreak(): void {
    if (!this.enabled) return;
    if (this.creakTimer !== null) {
      window.clearTimeout(this.creakTimer);
    }
    const delayMs = 4800 + Math.random() * 5800;
    this.creakTimer = window.setTimeout(() => {
      if (!this.enabled) return;
      if (this.currentDepth >= 7000) {
        this.playHullCreak();
      }
      this.scheduleNextCreak();
    }, delayMs);
  }

  private playHullCreak(): void {
    if (!this.ctx || !this.compressor || this.ctx.state !== "running") return;

    const ctx = this.ctx;
    const now = ctx.currentTime;
    const intensity = clamp01((this.currentDepth - 7000) / 3984);
    const duration = 0.55 + Math.random() * 0.45;

    // Resonant metallic stress groan via narrow bandpass + subtle FM
    const carrier = ctx.createOscillator();
    carrier.type = "sawtooth";
    const startFreq = 125 + Math.random() * 140;
    carrier.frequency.setValueAtTime(startFreq, now);
    carrier.frequency.exponentialRampToValueAtTime(startFreq * (0.72 + Math.random() * 0.18), now + duration);

    const mod = ctx.createOscillator();
    mod.type = "sine";
    mod.frequency.value = 18 + Math.random() * 26;
    const modGain = ctx.createGain();
    modGain.gain.value = 18;
    mod.connect(modGain);
    modGain.connect(carrier.frequency);

    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.setValueAtTime(220 + Math.random() * 180, now);
    bp.Q.value = 14;

    const env = ctx.createGain();
    const peak = 0.025 + intensity * 0.045;
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(peak, now + duration * 0.28);
    env.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    const panner = ctx.createStereoPanner();
    panner.pan.value = (Math.random() - 0.5) * 1.1;

    carrier.connect(bp);
    bp.connect(env);
    env.connect(panner);
    panner.connect(this.compressor);

    carrier.start(now);
    mod.start(now);
    carrier.stop(now + duration + 0.05);
    mod.stop(now + duration + 0.05);
  }

  public playSonarPing(): void {
    if (!this.enabled || !this.ctx || !this.compressor || this.ctx.state !== "running") {
      return;
    }

    const ctx = this.ctx;
    const now = ctx.currentTime;

    const fireTone = (
      startTime: number,
      freq: number,
      peakGain: number,
      decaySec: number,
      lowpassHz?: number,
    ) => {
      const osc = ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, startTime);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.985, startTime + decaySec);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, startTime);
      gain.gain.linearRampToValueAtTime(peakGain, startTime + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, startTime + decaySec);

      if (lowpassHz) {
        const lp = ctx.createBiquadFilter();
        lp.type = "lowpass";
        lp.frequency.value = lowpassHz;
        osc.connect(lp);
        lp.connect(gain);
      } else {
        osc.connect(gain);
      }

      gain.connect(this.compressor!);
      osc.start(startTime);
      osc.stop(startTime + decaySec + 0.05);
    };

    // Crisp primary sonar ping + subtle harmonic + deep trench echo
    fireTone(now, 1420, 0.2, 1.35);
    fireTone(now, 2840, 0.045, 0.52);
    fireTone(now + 0.26, 1390, 0.065, 1.15, 1100);
    fireTone(now + 0.54, 1365, 0.024, 0.85, 800);
  }

  public dispose(): void {
    this.disable();
    if (this.ctx) {
      try {
        this.noiseSource?.stop();
        this.humOscA?.stop();
        this.humOscB?.stop();
        this.surfaceLfo?.stop();
        this.volcanicOsc?.stop();
        void this.ctx.close();
      } catch {
        // Ignore already-closed AudioContext errors
      }
      this.ctx = null;
      this.masterGain = null;
      this.compressor = null;
      this.noiseSource = null;
      this.noiseFilter = null;
      this.noiseGain = null;
      this.humOscA = null;
      this.humOscB = null;
      this.humFilter = null;
      this.humGain = null;
      this.surfaceWashFilter = null;
      this.surfaceWashGain = null;
      this.surfaceLfo = null;
      this.surfaceLfoGain = null;
      this.volcanicOsc = null;
      this.volcanicNoiseFilter = null;
      this.volcanicGain = null;
    }
  }
}

export const audioEngine = new HadalAudioEngine();
