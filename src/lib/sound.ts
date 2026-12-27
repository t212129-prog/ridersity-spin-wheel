// Zero-asset Web Audio API synthesizer with 8 theme-adaptive acoustic profiles
import type { ThemeId } from './types';

type AcousticFamily =
  | 'motorsport' // classic: crisp CNC mechanical ratchet + brass podium chord
  | 'oriental'   // lunar-gold, mid-autumn: warm temple-wood & golden chime pentatonic bells
  | 'cyber'      // cyber-neon: futuristic FM synth blip + synthwave arcade power-up
  | 'celesta'    // winter-alpine, valentine-rose: crystal music-box pin + celesta sleigh bells
  | 'tropical'   // summer-apex: woody marimba mallet + sunny island major-6th fanfare
  | 'enchanted'; // phantom-halloween: clockwork fifth-pop + magical castle vibraphone

function resolveAcousticFamily(themeId: ThemeId): AcousticFamily {
  switch (themeId) {
    case 'lunar-gold':
    case 'mid-autumn':
      return 'oriental';
    case 'cyber-neon':
      return 'cyber';
    case 'winter-alpine':
    case 'valentine-rose':
      return 'celesta';
    case 'summer-apex':
      return 'tropical';
    case 'phantom-halloween':
      return 'enchanted';
    case 'classic':
    default:
      return 'motorsport';
  }
}

class WheelSoundEngine {
  private ctx: AudioContext | null = null;
  private activeThemeId: ThemeId = 'classic';
  public muted = false;

  public setTheme(themeId: ThemeId) {
    this.activeThemeId = themeId;
  }

  private ensureContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => undefined);
    }
    return this.ctx;
  }

  public unlock() {
    this.ensureContext();
  }

  private triggerTone(
    ctx: AudioContext,
    opts: {
      freq: number;
      endFreq?: number;
      type: OscillatorType;
      start: number;
      duration: number;
      peakGain: number;
      attack?: number;
      overtoneRatio?: number;
      overtoneGain?: number;
    }
  ) {
    const {
      freq,
      endFreq,
      type,
      start,
      duration,
      peakGain,
      attack = 0.008,
      overtoneRatio,
      overtoneGain = 0.35,
    } = opts;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(
        Math.max(20, endFreq),
        start + duration
      );
    }

    gain.gain.setValueAtTime(0.0008, start);
    gain.gain.linearRampToValueAtTime(peakGain, start + attack);
    gain.gain.exponentialRampToValueAtTime(0.0008, start + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + duration + 0.015);

    if (overtoneRatio && overtoneRatio > 0) {
      const hOsc = ctx.createOscillator();
      const hGain = ctx.createGain();
      hOsc.type = 'sine';
      hOsc.frequency.setValueAtTime(freq * overtoneRatio, start);
      const hDur = duration * 0.65;
      hGain.gain.setValueAtTime(0.0008, start);
      hGain.gain.linearRampToValueAtTime(
        peakGain * overtoneGain,
        start + Math.min(0.005, attack)
      );
      hGain.gain.exponentialRampToValueAtTime(0.0008, start + hDur);
      hOsc.connect(hGain);
      hGain.connect(ctx.destination);
      hOsc.start(start);
      hOsc.stop(start + hDur + 0.015);
    }
  }

  public playTick(velocityRatio = 0.6, themeOverride?: ThemeId) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const v = Math.min(1, Math.max(0, velocityRatio));
    const now = ctx.currentTime;
    const family = resolveAcousticFamily(themeOverride ?? this.activeThemeId);

    switch (family) {
      case 'oriental': {
        // Warm porcelain-gold coin chime & wooden temple block tap
        const base = 620 + v * 280;
        this.triggerTone(ctx, {
          freq: base,
          endFreq: base * 0.72,
          type: 'sine',
          start: now,
          duration: 0.046,
          peakGain: 0.16,
          attack: 0.003,
          overtoneRatio: 2.76,
          overtoneGain: 0.28,
        });
        break;
      }
      case 'cyber': {
        // Crisp neon arcade synth laser-blip peg
        const base = 860 + v * 460;
        this.triggerTone(ctx, {
          freq: base,
          endFreq: 260,
          type: 'sawtooth',
          start: now,
          duration: 0.032,
          peakGain: 0.095,
          attack: 0.002,
          overtoneRatio: 1.5,
          overtoneGain: 0.3,
        });
        break;
      }
      case 'celesta': {
        // Delicate crystal music-box / sleigh chime pin pluck
        const base = 780 + v * 360;
        this.triggerTone(ctx, {
          freq: base,
          endFreq: base * 0.94,
          type: 'sine',
          start: now,
          duration: 0.052,
          peakGain: 0.14,
          attack: 0.003,
          overtoneRatio: 3.0,
          overtoneGain: 0.24,
        });
        break;
      }
      case 'tropical': {
        // Crisp sunny marimba / bamboo mallet tap
        const base = 470 + v * 300;
        this.triggerTone(ctx, {
          freq: base,
          endFreq: base * 0.62,
          type: 'sine',
          start: now,
          duration: 0.042,
          peakGain: 0.18,
          attack: 0.002,
          overtoneRatio: 3.98,
          overtoneGain: 0.2,
        });
        break;
      }
      case 'enchanted': {
        // Playful enchanted clockwork fifth-harmonic pop
        const base = 450 + v * 310;
        this.triggerTone(ctx, {
          freq: base,
          endFreq: 195,
          type: 'triangle',
          start: now,
          duration: 0.04,
          peakGain: 0.16,
          attack: 0.003,
          overtoneRatio: 1.5,
          overtoneGain: 0.35,
        });
        break;
      }
      case 'motorsport':
      default: {
        // Original precision CNC mechanical ratchet click
        const baseFreq = 520 + v * 380;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(baseFreq, now);
        osc.frequency.exponentialRampToValueAtTime(140, now + 0.032);
        gain.gain.setValueAtTime(0.18, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.035);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.038);
        break;
      }
    }
  }

  public playWinFanfare(themeOverride?: ThemeId) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const family = resolveAcousticFamily(themeOverride ?? this.activeThemeId);

    if (family === 'oriental') {
      // Auspicious Pentatonic Golden Bell Cascade (C5 - D5 - E5 - G5 - A5 - C6)
      const notes = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];
      notes.forEach((freq, idx) => {
        const isLast = idx === notes.length - 1;
        this.triggerTone(ctx, {
          freq,
          type: 'sine',
          start: now + idx * 0.072,
          duration: isLast ? 0.72 : 0.28,
          peakGain: isLast ? 0.17 : 0.14,
          attack: 0.008,
          overtoneRatio: 2.0,
          overtoneGain: 0.32,
        });
      });
      return;
    }

    if (family === 'cyber') {
      // Neon Arcade Synthwave Power-Up Arpeggio
      const notes = [523.25, 659.25, 783.99, 987.77, 1046.5, 1318.51];
      notes.forEach((freq, idx) => {
        const isLast = idx === notes.length - 1;
        this.triggerTone(ctx, {
          freq,
          type: 'sawtooth',
          start: now + idx * 0.062,
          duration: isLast ? 0.58 : 0.19,
          peakGain: isLast ? 0.11 : 0.09,
          attack: 0.006,
          overtoneRatio: 2.0,
          overtoneGain: 0.22,
        });
      });
      return;
    }

    if (family === 'celesta') {
      // Sparkling Holiday / Boutique Music-Box Celesta Bells (F5 - A5 - C6 - E6 - F6)
      const notes = [698.46, 880.0, 1046.5, 1318.51, 1396.91];
      notes.forEach((freq, idx) => {
        const isLast = idx === notes.length - 1;
        this.triggerTone(ctx, {
          freq,
          type: 'sine',
          start: now + idx * 0.088,
          duration: isLast ? 0.8 : 0.34,
          peakGain: isLast ? 0.15 : 0.13,
          attack: 0.006,
          overtoneRatio: 3.0,
          overtoneGain: 0.2,
        });
      });
      return;
    }

    if (family === 'tropical') {
      // Upbeat Sunny Marimba Major-6th Arpeggio (D5 - F#5 - A5 - B5 - D6)
      const notes = [587.33, 739.99, 880.0, 987.77, 1174.66];
      notes.forEach((freq, idx) => {
        const isLast = idx === notes.length - 1;
        this.triggerTone(ctx, {
          freq,
          type: 'triangle',
          start: now + idx * 0.076,
          duration: isLast ? 0.6 : 0.24,
          peakGain: isLast ? 0.17 : 0.15,
          attack: 0.006,
          overtoneRatio: 2.0,
          overtoneGain: 0.25,
        });
      });
      return;
    }

    if (family === 'enchanted') {
      // Whimsical Enchanted Castle Mystery Vibraphone Chime (A4 - C5 - E5 - G#5 - A5 - C6)
      const notes = [440.0, 523.25, 659.25, 830.61, 880.0, 1046.5];
      notes.forEach((freq, idx) => {
        const isLast = idx === notes.length - 1;
        this.triggerTone(ctx, {
          freq,
          type: 'triangle',
          start: now + idx * 0.075,
          duration: isLast ? 0.68 : 0.26,
          peakGain: isLast ? 0.16 : 0.13,
          attack: 0.008,
          overtoneRatio: 2.0,
          overtoneGain: 0.3,
        });
      });
      return;
    }

    // Classic Motorsport Brass Fanfare (C5 - E5 - G5 - C6)
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      const start = now + idx * 0.085;
      const isLast = idx === notes.length - 1;
      this.triggerTone(ctx, {
        freq,
        type: isLast ? 'sawtooth' : 'triangle',
        start,
        duration: isLast ? 0.55 : 0.22,
        peakGain: isLast ? 0.15 : 0.14,
        attack: 0.014,
      });
    });
  }

  public playJackpotFanfare(themeOverride?: ThemeId) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const family = resolveAcousticFamily(themeOverride ?? this.activeThemeId);

    // 1. Sub-bass podium impact
    this.triggerTone(ctx, {
      freq: 130.81,
      endFreq: 55,
      type: 'sine',
      start: now,
      duration: 0.5,
      peakGain: 0.24,
      attack: 0.006,
    });

    const leadNotes =
      family === 'oriental'
        ? [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1318.51, 1567.98]
        : family === 'celesta'
          ? [523.25, 698.46, 880.0, 1046.5, 1318.51, 1396.91, 1760.0]
          : family === 'tropical'
            ? [587.33, 739.99, 880.0, 987.77, 1174.66, 1479.98, 1760.0]
            : [523.25, 659.25, 783.99, 987.77, 1046.5, 1318.51, 1567.98];

    const waveA: OscillatorType =
      family === 'oriental' || family === 'celesta' ? 'sine' : 'sawtooth';

    leadNotes.forEach((freq, idx) => {
      const start = now + idx * 0.072;
      const isFinal = idx >= leadNotes.length - 2;
      const duration = isFinal ? 0.98 : 0.28;

      this.triggerTone(ctx, {
        freq,
        type: waveA,
        start,
        duration,
        peakGain: isFinal ? 0.14 : 0.11,
        attack: 0.015,
        overtoneRatio: family === 'oriental' || family === 'celesta' ? 2.0 : 1.004,
        overtoneGain: 0.5,
      });
    });

    // 3. Sustained triumphant major chord shimmer
    const chordStart = now + 0.44;
    const chordNotes =
      family === 'tropical'
        ? [587.33, 739.99, 880.0, 1174.66]
        : family === 'celesta'
          ? [523.25, 698.46, 880.0, 1046.5]
          : [523.25, 659.25, 783.99, 1046.5];

    chordNotes.forEach((freq) => {
      this.triggerTone(ctx, {
        freq,
        type: family === 'celesta' || family === 'oriental' ? 'sine' : 'triangle',
        start: chordStart,
        duration: 1.05,
        peakGain: 0.08,
        attack: 0.045,
      });
    });
  }

  public playRetryChime(themeOverride?: ThemeId) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const family = resolveAcousticFamily(themeOverride ?? this.activeThemeId);
    const notes =
      family === 'oriental'
        ? [659.25, 880.0, 1318.51]
        : family === 'cyber'
          ? [659.25, 987.77, 1318.51]
          : [587.33, 880, 1174.66];

    notes.forEach((freq, idx) => {
      this.triggerTone(ctx, {
        freq,
        type: family === 'cyber' ? 'sawtooth' : family === 'oriental' || family === 'celesta' ? 'sine' : 'triangle',
        start: now + idx * 0.068,
        duration: 0.28,
        peakGain: family === 'cyber' ? 0.095 : 0.14,
        attack: 0.01,
        overtoneRatio: family === 'oriental' || family === 'celesta' ? 2.0 : undefined,
        overtoneGain: 0.25,
      });
    });
  }
}

export const soundEngine = new WheelSoundEngine();
