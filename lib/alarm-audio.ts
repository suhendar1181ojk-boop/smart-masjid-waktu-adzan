import type { AlarmToneId, MandatoryPrayer } from './types';

export interface AlarmToneOption {
  id: AlarmToneId;
  label: string;
  shortLabel: string;
  description: string;
  previewSec: number;
  category: string;
}

export const ALARM_TONES: AlarmToneOption[] = [
  {
    id: 'bedug_masjid',
    label: 'Bedug & Gong Masjid',
    shortLabel: 'Bedug Masjid',
    description: 'Tabuhan bedug dalam dipadu denting lonceng emas khas masjid Indonesia.',
    previewSec: 4.5,
    category: 'Tradisional',
  },
  {
    id: 'chime_harmoni',
    label: 'Lonceng Harmoni Emas',
    shortLabel: 'Lonceng Emas',
    description: 'Arpeggio akor mayor hangat beresonansi panjang, tenang namun jelas terdengar.',
    previewSec: 4.5,
    category: 'Harmoni',
  },
  {
    id: 'sirine_lembut',
    label: 'Alarm Sirene Halus',
    shortLabel: 'Sirene Halus',
    description: 'Gelombang nada naik-turun lembut ala jam digital masjid dengan jangkauan jelas.',
    previewSec: 4.5,
    category: 'Digital',
  },
  {
    id: 'beep_klasik',
    label: 'Beep Digital Klasik',
    shortLabel: 'Beep Klasik',
    description: 'Pola beep tiga kali berirama tegas seperti jam dinding digital masjid.',
    previewSec: 4.2,
    category: 'Klasik',
  },
  {
    id: 'nasyid_lonceng',
    label: 'Melodi Hijaz Lonceng',
    shortLabel: 'Melodi Hijaz',
    description: 'Alunan tangga nada Hijaz Islami bernuansa khusyuk dan menenangkan.',
    previewSec: 4.8,
    category: 'Islami',
  },
];

export const ALARM_TONE_IDS: AlarmToneId[] = ALARM_TONES.map((t) => t.id);

export function getAlarmTone(id?: string | null): AlarmToneOption {
  return ALARM_TONES.find((t) => t.id === id) || ALARM_TONES[0];
}

export function clampAlarmVolume(val: unknown, fallback = 85): number {
  const num = typeof val === 'number' ? val : Number(val);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(0, Math.min(100, Math.round(num)));
}

export function clampAlarmDuration(val: unknown, min: number, max: number, fallback: number): number {
  const num = typeof val === 'number' ? val : Number(val);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(min, Math.min(max, Math.round(num)));
}

export function resolveAlarmEventKey(
  dateIso: string,
  prayer: MandatoryPrayer,
  phase: 'pre_azan' | 'azan' | 'iqomah_countdown' | 'iqomah_now' | 'sholat',
  manualOverrideEndsAt: number | null
): string | null {
  if (phase !== 'azan' && phase !== 'iqomah_now') return null;
  if (manualOverrideEndsAt && manualOverrideEndsAt > 0) {
    return `manual:${prayer}:${phase}:${manualOverrideEndsAt}`;
  }
  return `auto:${dateIso}:${prayer}:${phase}`;
}

export function shouldTriggerCountdownBeep(
  phase: 'pre_azan' | 'azan' | 'iqomah_countdown' | 'iqomah_now' | 'sholat',
  iqomahRemainingSec: number,
  lastBeepSec: number | null,
  enabled: boolean
): boolean {
  if (!enabled) return false;
  if (phase !== 'iqomah_countdown') return false;
  const sec = Math.floor(iqomahRemainingSec);
  if (sec < 1 || sec > 10) return false;
  return lastBeepSec !== sec;
}

// ---------------------------------------------------------------------------
// Browser Web Audio API Engine (Offline-ready, zero external audio assets)
// ---------------------------------------------------------------------------

interface ActivePlayback {
  stop: () => void;
}

let sharedAudioCtx: AudioContext | null = null;
let activePlayback: ActivePlayback | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!sharedAudioCtx || sharedAudioCtx.state === 'closed') {
    sharedAudioCtx = new Ctx();
  }
  return sharedAudioCtx;
}

export function getAlarmAudioState(): 'running' | 'suspended' | 'unavailable' {
  if (typeof window === 'undefined') return 'unavailable';
  const ctx = getAudioContext();
  if (!ctx) return 'unavailable';
  return ctx.state === 'running' ? 'running' : 'suspended';
}

export async function unlockAlarmAudio(): Promise<boolean> {
  const ctx = getAudioContext();
  if (!ctx) return false;
  try {
    if (ctx.state !== 'running') {
      await ctx.resume();
    }
    // Silent tiny pulse to satisfy strict mobile/TV autoplay unlock
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    gain.gain.value = 0.0001;
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(ctx.currentTime);
    osc.stop(ctx.currentTime + 0.03);
    return ctx.state === 'running';
  } catch {
    return false;
  }
}

export function stopActiveAlarm(): void {
  if (activePlayback) {
    activePlayback.stop();
    activePlayback = null;
  }
}

function scheduleToneNote(
  ctx: AudioContext,
  masterGain: GainNode,
  freq: number,
  startAt: number,
  duration: number,
  type: OscillatorType,
  level = 0.35,
  freqEnd?: number
): void {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, startAt);
  if (freqEnd && freqEnd !== freq) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(25, freqEnd), startAt + duration);
  }
  const attack = Math.min(0.03, duration * 0.15);
  gain.gain.setValueAtTime(0.0001, startAt);
  gain.gain.linearRampToValueAtTime(level, startAt + attack);
  gain.gain.exponentialRampToValueAtTime(0.0001, startAt + Math.max(attack + 0.04, duration));
  osc.connect(gain);
  gain.connect(masterGain);
  osc.start(startAt);
  osc.stop(startAt + duration + 0.04);
}

function scheduleDrumStrike(
  ctx: AudioContext,
  masterGain: GainNode,
  startAt: number,
  baseFreq: number,
  dur: number,
  level = 0.65
): void {
  // Low membrane thump
  scheduleToneNote(ctx, masterGain, baseFreq * 1.45, startAt, dur, 'sine', level, baseFreq * 0.62);
  // Subtle harmonic body
  scheduleToneNote(ctx, masterGain, baseFreq * 2.1, startAt, dur * 0.45, 'triangle', level * 0.25, baseFreq);
}

function scheduleCycle(
  ctx: AudioContext,
  masterGain: GainNode,
  toneId: AlarmToneId,
  cycleStart: number,
  isIqomah: boolean
): number {
  if (toneId === 'bedug_masjid') {
    const tempo = isIqomah ? 0.42 : 0.52;
    scheduleDrumStrike(ctx, masterGain, cycleStart, 88, 0.55, 0.72);
    scheduleDrumStrike(ctx, masterGain, cycleStart + tempo, 82, 0.48, 0.64);
    scheduleDrumStrike(ctx, masterGain, cycleStart + tempo * 2, 92, 0.6, 0.78);
    // Warm golden mosque bell chime over resonant drum decay
    scheduleToneNote(ctx, masterGain, 523.25, cycleStart + tempo * 2.6, 1.1, 'sine', 0.34);
    scheduleToneNote(ctx, masterGain, 659.25, cycleStart + tempo * 3.1, 1.0, 'triangle', 0.26);
    scheduleToneNote(ctx, masterGain, 783.99, cycleStart + tempo * 3.6, 1.35, 'sine', 0.28);
    return isIqomah ? 2.8 : 3.2;
  }

  if (toneId === 'chime_harmoni') {
    const notes = isIqomah
      ? [523.25, 659.25, 783.99, 1046.5]
      : [392.0, 493.88, 587.33, 783.99, 987.77];
    const step = isIqomah ? 0.28 : 0.36;
    notes.forEach((f, idx) => {
      const t = cycleStart + idx * step;
      scheduleToneNote(ctx, masterGain, f, t, 1.25, 'sine', 0.34);
      scheduleToneNote(ctx, masterGain, f * 2, t, 0.65, 'sine', 0.1);
    });
    return notes.length * step + 1.05;
  }

  if (toneId === 'sirine_lembut') {
    const dur = isIqomah ? 1.1 : 1.45;
    // Smooth rising-falling dual sweep
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(500, cycleStart);
    osc.frequency.linearRampToValueAtTime(840, cycleStart + dur * 0.5);
    osc.frequency.linearRampToValueAtTime(500, cycleStart + dur);
    gain.gain.setValueAtTime(0.0001, cycleStart);
    gain.gain.linearRampToValueAtTime(0.38, cycleStart + 0.08);
    gain.gain.linearRampToValueAtTime(0.38, cycleStart + dur - 0.12);
    gain.gain.exponentialRampToValueAtTime(0.0001, cycleStart + dur);
    osc.connect(gain);
    gain.connect(masterGain);
    osc.start(cycleStart);
    osc.stop(cycleStart + dur + 0.05);

    scheduleToneNote(ctx, masterGain, 1000, cycleStart + dur * 0.45, 0.32, 'sine', 0.12);
    return dur + 0.42;
  }

  if (toneId === 'beep_klasik') {
    const beepFreq = isIqomah ? 1174.66 : 1046.5;
    const offsets = isIqomah ? [0, 0.18, 0.36, 0.54] : [0, 0.2, 0.4];
    offsets.forEach((off) => {
      scheduleToneNote(ctx, masterGain, beepFreq, cycleStart + off, 0.13, 'square', 0.2);
      scheduleToneNote(ctx, masterGain, beepFreq / 2, cycleStart + off, 0.13, 'sine', 0.22);
    });
    return isIqomah ? 1.25 : 1.35;
  }

  // nasyid_lonceng (Hijaz scale inspired: D5, Eb5, F#5, G5, A5)
  const hijaz = isIqomah
    ? [587.33, 622.25, 739.99, 880.0, 739.99]
    : [587.33, 622.25, 739.99, 783.99, 880.0, 739.99, 622.25, 587.33];
  const step = isIqomah ? 0.34 : 0.38;
  hijaz.forEach((f, idx) => {
    const t = cycleStart + idx * step;
    scheduleToneNote(ctx, masterGain, f, t, 0.95, 'sine', 0.33);
    scheduleToneNote(ctx, masterGain, f * 1.5, t, 0.32, 'triangle', 0.08);
  });
  return hijaz.length * step + 0.7;
}

export async function playAlarmSequence(options: {
  toneId: AlarmToneId;
  durationSec: number;
  volumePercent: number;
  kind: 'azan' | 'iqomah' | 'preview';
  onEnded?: () => void;
}): Promise<boolean> {
  const ctx = getAudioContext();
  if (!ctx) return false;

  const vol = clampAlarmVolume(options.volumePercent, 85) / 100;
  if (vol <= 0) {
    options.onEnded?.();
    return true;
  }

  try {
    if (ctx.state !== 'running') {
      await ctx.resume();
    }
  } catch {
    return false;
  }

  if (ctx.state !== 'running') {
    return false;
  }

  stopActiveAlarm();

  const masterGain = ctx.createGain();
  masterGain.gain.setValueAtTime(vol * 0.9, ctx.currentTime);
  masterGain.connect(ctx.destination);

  const safeDur = clampAlarmDuration(
    options.durationSec,
    1.5,
    35,
    options.kind === 'azan' ? 12 : options.kind === 'iqomah' ? 6 : 4.5
  );

  let cursor = ctx.currentTime + 0.05;
  const endAt = cursor + safeDur;
  let guard = 0;
  while (cursor < endAt && guard < 24) {
    const cycleLen = scheduleCycle(ctx, masterGain, options.toneId, cursor, options.kind === 'iqomah');
    cursor += Math.max(0.9, cycleLen);
    guard += 1;
  }

  // Smooth tail fade out at end of requested duration
  const totalMs = Math.ceil((Math.min(cursor, endAt + 1.2) - ctx.currentTime) * 1000);
  const fadeStart = ctx.currentTime + Math.max(0.4, safeDur - 0.5);
  try {
    masterGain.gain.setValueAtTime(vol * 0.9, fadeStart);
    masterGain.gain.linearRampToValueAtTime(0.0001, fadeStart + 0.55);
  } catch {
    // ignore envelope errors on stopped nodes
  }

  let stopped = false;
  const timeoutId = window.setTimeout(() => {
    if (stopped) return;
    stopped = true;
    try {
      masterGain.disconnect();
    } catch {
      // ignore
    }
    if (activePlayback) activePlayback = null;
    options.onEnded?.();
  }, Math.max(400, totalMs));

  activePlayback = {
    stop: () => {
      if (stopped) return;
      stopped = true;
      window.clearTimeout(timeoutId);
      try {
        masterGain.gain.cancelScheduledValues(ctx.currentTime);
        masterGain.gain.setValueAtTime(0.0001, ctx.currentTime);
        masterGain.disconnect();
      } catch {
        // ignore
      }
      options.onEnded?.();
    },
  };

  return true;
}

export async function playCountdownBeep(volumePercent: number, secondsLeft: number): Promise<boolean> {
  const ctx = getAudioContext();
  if (!ctx) return false;
  const vol = clampAlarmVolume(volumePercent, 85) / 100;
  if (vol <= 0) return true;
  if (ctx.state !== 'running') {
    try {
      await ctx.resume();
    } catch {
      return false;
    }
  }
  if (ctx.state !== 'running') return false;

  const masterGain = ctx.createGain();
  masterGain.gain.setValueAtTime(vol * 0.45, ctx.currentTime);
  masterGain.connect(ctx.destination);

  // Higher pitch for final 3 seconds
  const freq = secondsLeft <= 3 ? 1174.66 : 880;
  scheduleToneNote(ctx, masterGain, freq, ctx.currentTime + 0.01, 0.14, 'sine', 0.4);
  window.setTimeout(() => {
    try {
      masterGain.disconnect();
    } catch {
      // ignore
    }
  }, 260);
  return true;
}
