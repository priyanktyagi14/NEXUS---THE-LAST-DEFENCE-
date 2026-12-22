// Pure Web Audio API cyberpunk sound & ambience synthesizer — no external assets required.
// Strictly respects browser autoplay policy: AudioContext is created/resumed ONLY after a user gesture.

export interface AudioConfig {
  enabled: boolean; // Master mute switch (false = all audio silenced)
  sfxVolume: number; // 0..1 independent interface/game SFX volume
  ambientEnabled: boolean; // Optional subtle background ambience toggle
  ambientVolume: number; // 0..1 independent ambience volume
}

export type AmbientMood = 'nominal' | 'danger' | 'victory';

interface AmbientGraph {
  masterGain: GainNode;
  filter: BiquadFilterNode;
  oscLow: OscillatorNode;
  oscMid: OscillatorNode;
  oscSub: OscillatorNode;
  lfo: OscillatorNode;
  lfoGain: GainNode;
}

class CyberAudioEngine {
  private ctx: AudioContext | null = null;
  private enabled = true;
  private sfxVolume = 0.55;
  private ambientEnabled = false;
  private ambientVolume = 0.3;
  private ambientMood: AmbientMood = 'nominal';
  private userUnlocked = false;
  private pageHidden = false;
  private ambient: AmbientGraph | null = null;
  private lastHoverAt = 0;
  private lastTickAt = 0;

  constructor() {
    if (typeof window !== 'undefined') {
      // Unlock audio strictly on first real user gesture — never autoplay on page load.
      const unlock = () => {
        if (this.userUnlocked) return;
        this.userUnlocked = true;
        if (this.enabled && this.ambientEnabled && this.ambientVolume > 0.01) {
          this.syncAmbience();
        }
        window.removeEventListener('pointerdown', unlock);
        window.removeEventListener('keydown', unlock);
        window.removeEventListener('touchstart', unlock);
      };
      window.addEventListener('pointerdown', unlock, { passive: true });
      window.addEventListener('keydown', unlock, { passive: true });
      window.addEventListener('touchstart', unlock, { passive: true });

      document.addEventListener('visibilitychange', () => {
        this.pageHidden = document.hidden;
        this.syncAmbience();
      });
    }
  }

  configure(
    enabledOrConfig: boolean | AudioConfig,
    legacyVolume?: number,
  ): void {
    if (typeof enabledOrConfig === 'boolean') {
      this.enabled = enabledOrConfig;
      if (legacyVolume !== undefined) {
        this.sfxVolume = this.clamp(legacyVolume);
      }
    } else {
      this.enabled = enabledOrConfig.enabled;
      this.sfxVolume = this.clamp(enabledOrConfig.sfxVolume);
      this.ambientEnabled = enabledOrConfig.ambientEnabled;
      this.ambientVolume = this.clamp(enabledOrConfig.ambientVolume);
    }
    this.syncAmbience();
  }

  setAmbientMood(mood: AmbientMood): void {
    if (this.ambientMood === mood) return;
    this.ambientMood = mood;
    this.applyMoodToGraph();
  }

  /** Explicit user-gesture hook (e.g. toggling ambience ON or clicking Start). */
  unlockFromGesture(): void {
    this.userUnlocked = true;
    this.syncAmbience();
  }

  private clamp(v: number): number {
    return Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : 0;
  }

  private ensureContext(): AudioContext | null {
    if (!this.userUnlocked) return null;
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private ensureSfxContext(): AudioContext | null {
    if (!this.enabled || this.sfxVolume <= 0.01) return null;
    return this.ensureContext();
  }

  private createAmbientGraph(ctx: AudioContext): AmbientGraph {
    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(0.0001, ctx.currentTime);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(260, ctx.currentTime);
    filter.Q.setValueAtTime(1.8, ctx.currentTime);

    const oscSub = ctx.createOscillator();
    oscSub.type = 'sine';
    oscSub.frequency.setValueAtTime(55, ctx.currentTime); // A1 sub foundation

    const oscLow = ctx.createOscillator();
    oscLow.type = 'triangle';
    oscLow.frequency.setValueAtTime(110, ctx.currentTime); // A2 warm drone

    const oscMid = ctx.createOscillator();
    oscMid.type = 'sawtooth';
    oscMid.frequency.setValueAtTime(164.81, ctx.currentTime); // E3 fifth shimmer
    oscMid.detune.setValueAtTime(6, ctx.currentTime);

    const subGain = ctx.createGain();
    subGain.gain.value = 0.24;
    const lowGain = ctx.createGain();
    lowGain.gain.value = 0.14;
    const midGain = ctx.createGain();
    midGain.gain.value = 0.035;

    // Gentle LFO breathing on the filter cutoff
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(0.14, ctx.currentTime);
    lfoGain.gain.setValueAtTime(95, ctx.currentTime);
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);

    oscSub.connect(subGain);
    oscLow.connect(lowGain);
    oscMid.connect(midGain);
    subGain.connect(filter);
    lowGain.connect(filter);
    midGain.connect(filter);
    filter.connect(masterGain);
    masterGain.connect(ctx.destination);

    oscSub.start();
    oscLow.start();
    oscMid.start();
    lfo.start();

    return { masterGain, filter, oscLow, oscMid, oscSub, lfo, lfoGain };
  }

  private applyMoodToGraph(): void {
    if (!this.ctx || !this.ambient) return;
    const now = this.ctx.currentTime;
    const { filter, oscSub, oscLow, oscMid, lfo } = this.ambient;

    if (this.ambientMood === 'danger') {
      // Darker, tenser minor-second / tritone pulse for Final Boss
      oscSub.frequency.setTargetAtTime(49, now, 0.8); // G1
      oscLow.frequency.setTargetAtTime(98, now, 0.8); // G2
      oscMid.frequency.setTargetAtTime(138.59, now, 0.8); // C#3 tension
      filter.frequency.setTargetAtTime(340, now, 0.7);
      lfo.frequency.setTargetAtTime(0.32, now, 0.7);
    } else if (this.ambientMood === 'victory') {
      // Warm major-fifth calm resolution
      oscSub.frequency.setTargetAtTime(65.41, now, 0.9); // C2
      oscLow.frequency.setTargetAtTime(130.81, now, 0.9); // C3
      oscMid.frequency.setTargetAtTime(196, now, 0.9); // G3
      filter.frequency.setTargetAtTime(320, now, 0.9);
      lfo.frequency.setTargetAtTime(0.11, now, 0.9);
    } else {
      // Calm cyberpunk command-center pulse
      oscSub.frequency.setTargetAtTime(55, now, 0.8); // A1
      oscLow.frequency.setTargetAtTime(110, now, 0.8); // A2
      oscMid.frequency.setTargetAtTime(164.81, now, 0.8); // E3
      filter.frequency.setTargetAtTime(240, now, 0.8);
      lfo.frequency.setTargetAtTime(0.14, now, 0.8);
    }
  }

  private syncAmbience(): void {
    const shouldPlay =
      this.userUnlocked &&
      !this.pageHidden &&
      this.enabled &&
      this.ambientEnabled &&
      this.ambientVolume > 0.01;

    if (!shouldPlay) {
      if (this.ctx && this.ambient) {
        try {
          const now = this.ctx.currentTime;
          this.ambient.masterGain.gain.cancelScheduledValues(now);
          this.ambient.masterGain.gain.setTargetAtTime(0.0001, now, 0.18);
        } catch {
          // Ignore AudioContext state errors
        }
      }
      return;
    }

    const ctx = this.ensureContext();
    if (!ctx) return;

    try {
      if (!this.ambient) {
        this.ambient = this.createAmbientGraph(ctx);
        this.applyMoodToGraph();
      }
      const now = ctx.currentTime;
      const target = Math.max(0.0001, this.ambientVolume * 0.16);
      this.ambient.masterGain.gain.cancelScheduledValues(now);
      this.ambient.masterGain.gain.setTargetAtTime(target, now, 0.45);
    } catch {
      // Ignore restricted Web Audio errors
    }
  }

  private tone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    gainLevel = 0.14,
    slideTo?: number,
    delay = 0,
  ): void {
    const ctx = this.ensureSfxContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (slideTo !== undefined) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + duration);
      }
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(gainLevel * this.sfxVolume, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.025);
    } catch {
      // Ignore Web Audio errors on restricted devices
    }
  }

  playHover(): void {
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (now - this.lastHoverAt < 90) return;
    this.lastHoverAt = now;
    this.tone(980, 0.032, 'sine', 0.022, 1140);
  }

  playTick(): void {
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (now - this.lastTickAt < 65) return;
    this.lastTickAt = now;
    this.tone(860, 0.028, 'triangle', 0.026, 940);
  }

  playClick(): void {
    this.tone(700, 0.055, 'triangle', 0.075, 940);
    this.tone(1180, 0.03, 'sine', 0.03, undefined, 0.01);
  }

  playToggle(on: boolean): void {
    if (on) {
      this.tone(420, 0.075, 'sine', 0.095, 700);
      this.tone(840, 0.06, 'triangle', 0.04, undefined, 0.035);
    } else {
      this.tone(540, 0.075, 'sine', 0.075, 310);
    }
  }

  playScan(): void {
    this.tone(240, 0.18, 'sawtooth', 0.048, 880);
    this.tone(480, 0.22, 'sine', 0.06, 1280, 0.04);
  }

  playCorrect(): void {
    this.tone(523.25, 0.12, 'triangle', 0.13);
    this.tone(659.25, 0.14, 'triangle', 0.13, undefined, 0.065);
    this.tone(1046.5, 0.26, 'sine', 0.115, undefined, 0.13);
  }

  playWrong(): void {
    this.tone(210, 0.18, 'sawtooth', 0.12, 145);
    this.tone(155, 0.26, 'square', 0.07, 92, 0.085);
  }

  playLevelUp(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((n, idx) => {
      this.tone(n, idx === notes.length - 1 ? 0.5 : 0.12, 'triangle', 0.11, undefined, idx * 0.065);
    });
  }

  playAchievement(): void {
    this.tone(587.33, 0.14, 'triangle', 0.115);
    this.tone(783.99, 0.14, 'triangle', 0.115, undefined, 0.075);
    this.tone(987.77, 0.16, 'triangle', 0.125, undefined, 0.15);
    this.tone(1174.66, 0.36, 'sine', 0.14, undefined, 0.225);
  }

  playMissionTransition(): void {
    this.tone(180, 0.22, 'sine', 0.065, 520);
    this.tone(360, 0.18, 'triangle', 0.04, 720, 0.04);
  }

  playMissionComplete(): void {
    const notes = [392, 523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.tone(
        n,
        idx === notes.length - 1 ? 0.58 : 0.16,
        idx === notes.length - 1 ? 'sine' : 'triangle',
        0.12,
        undefined,
        idx * 0.085,
      );
    });
  }

  playMissionFail(): void {
    const notes = [311.13, 277.18, 220, 146.83];
    notes.forEach((n, idx) => {
      this.tone(n, 0.28, 'sawtooth', 0.085, n * 0.88, idx * 0.13);
    });
    this.tone(92.5, 0.48, 'sine', 0.11, 65, 0.38);
  }

  playBossHit(): void {
    this.tone(180, 0.22, 'sawtooth', 0.12, 58);
    this.tone(720, 0.16, 'square', 0.055, 220, 0.03);
  }

  playBossAlert(): void {
    this.tone(440, 0.15, 'sawtooth', 0.075, 360);
    this.tone(440, 0.15, 'sawtooth', 0.075, 360, 0.18);
  }

  playThreatAlert(): void {
    this.tone(660, 0.09, 'triangle', 0.06, 520);
    this.tone(660, 0.09, 'triangle', 0.06, 520, 0.14);
  }

  playStart(): void {
    this.tone(220, 0.19, 'sawtooth', 0.065, 440);
    this.tone(440, 0.24, 'triangle', 0.095, 880, 0.1);
    this.tone(659.25, 0.22, 'sine', 0.055, undefined, 0.18);
  }

  playStageTransition(): void {
    this.tone(150, 0.28, 'sawtooth', 0.075, 320);
    this.tone(320, 0.22, 'triangle', 0.085, 640, 0.12);
    this.tone(90, 0.3, 'sine', 0.105, 55, 0.05);
  }

  playRepair(): void {
    this.tone(392, 0.12, 'sine', 0.105, 523.25);
    this.tone(523.25, 0.14, 'triangle', 0.115, 783.99, 0.08);
    this.tone(1046.5, 0.26, 'sine', 0.105, undefined, 0.16);
  }

  playTimeFreeze(): void {
    this.tone(1200, 0.1, 'sine', 0.085, 600);
    this.tone(960, 0.18, 'triangle', 0.085, 480, 0.07);
    this.tone(1440, 0.24, 'sine', 0.075, 1280, 0.14);
  }

  playCriticalAlarm(): void {
    this.tone(280, 0.16, 'sawtooth', 0.08, 190);
    this.tone(280, 0.16, 'sawtooth', 0.08, 190, 0.22);
  }

  playVictoryPurge(): void {
    const chord = [261.63, 329.63, 392, 523.25, 659.25, 783.99, 1046.5, 1318.5];
    chord.forEach((n, idx) => {
      this.tone(
        n,
        idx === chord.length - 1 ? 0.9 : 0.24,
        idx % 2 === 0 ? 'triangle' : 'sine',
        0.105,
        undefined,
        idx * 0.085,
      );
    });
  }
}

export const audio = new CyberAudioEngine();
