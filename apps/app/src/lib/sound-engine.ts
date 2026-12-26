/**
 * CaseQuill Web Audio Notification Sound Engine (Stage 16).
 *
 * Synthesizes 6 pleasant, subtle harmonic tones using the standard Web Audio API
 * (zero external audio files, zero autoplay violations, zero sound loops).
 *
 * Truthfulness Policy:
 * - Custom audio cues run ONLY inside the active app tab when permitted and unmuted.
 * - OS / browser lock-screen push notification sounds are controlled exclusively by the OS
 *   (Android / iOS / Windows / macOS) and device silent/DND switches.
 */

import type { NotificationCategory, SoundCueKey } from '@casequill/ui';

export interface SoundCueDefinition {
  key: SoundCueKey;
  label: string;
  description: string;
  /** Frequency sequence in Hz with per-note duration (ms) & gain envelope */
  notes: ReadonlyArray<{ freqHz: number; durationMs: number; delayMs: number; wave: OscillatorType }>;
}

export const SOUND_LIBRARY: Record<SoundCueKey, SoundCueDefinition> = {
  success_confirm: {
    key: 'success_confirm',
    label: 'Success Confirmation',
    description: 'Warm rising two-note fifth (C5 → G5), soft and brief.',
    notes: [
      { freqHz: 523.25, durationMs: 95, delayMs: 0, wave: 'sine' },
      { freqHz: 783.99, durationMs: 145, delayMs: 75, wave: 'sine' },
    ],
  },
  important_warning: {
    key: 'important_warning',
    label: 'Important Warning',
    description: 'Calm double chime (A4 → F4) signaling attention without harshness.',
    notes: [
      { freqHz: 440, durationMs: 110, delayMs: 0, wave: 'triangle' },
      { freqHz: 349.23, durationMs: 150, delayMs: 115, wave: 'triangle' },
    ],
  },
  error_alert: {
    key: 'error_alert',
    label: 'Error / Blocked Action',
    description: 'Distinct low double pulse (E4 → C4) to prompt user check.',
    notes: [
      { freqHz: 329.63, durationMs: 115, delayMs: 0, wave: 'triangle' },
      { freqHz: 261.63, durationMs: 165, delayMs: 115, wave: 'triangle' },
    ],
  },
  new_notification: {
    key: 'new_notification',
    label: 'New Notification',
    description: 'Gentle single crystal chime (E5).',
    notes: [{ freqHz: 659.25, durationMs: 130, delayMs: 0, wave: 'sine' }],
  },
  sync_complete: {
    key: 'sync_complete',
    label: 'Sync Completed',
    description: 'Clean uplifting triad shimmer (D5 → F#5 → A5).',
    notes: [
      { freqHz: 587.33, durationMs: 80, delayMs: 0, wave: 'sine' },
      { freqHz: 739.99, durationMs: 85, delayMs: 65, wave: 'sine' },
      { freqHz: 880.0, durationMs: 135, delayMs: 130, wave: 'sine' },
    ],
  },
  action_complete: {
    key: 'action_complete',
    label: 'Action Completed',
    description: 'Subtle crisp click-chime (G5).',
    notes: [{ freqHz: 783.99, durationMs: 90, delayMs: 0, wave: 'sine' }],
  },
};

export interface SoundPreferences {
  soundsEnabled: boolean;
  masterMuted: boolean;
  volume: number; // 0.0 to 1.0
  disabledCategories: NotificationCategory[];
}

export const DEFAULT_SOUND_PREFERENCES: SoundPreferences = {
  soundsEnabled: false,
  masterMuted: false,
  volume: 0.35,
  disabledCategories: [],
};

export interface SoundCapabilityReport {
  supported: boolean;
  label: string;
  osPushSoundNote: string;
}

export function detectSoundCapabilities(): SoundCapabilityReport {
  if (typeof window === 'undefined') {
    return {
      supported: false,
      label: 'Audio unavailable outside browser',
      osPushSoundNote: 'Operating-system push sounds are platform-controlled.',
    };
  }
  const win = window as Window & {
    AudioContext?: typeof AudioContext;
    webkitAudioContext?: typeof AudioContext;
  };
  const hasAudio = typeof (win.AudioContext ?? win.webkitAudioContext) === 'function';
  return {
    supported: hasAudio,
    label: hasAudio
      ? 'In-App Web Audio Ready (requires user gesture & respects mute/DND)'
      : 'Web Audio API unavailable on this browser',
    osPushSoundNote:
      'OS & lock-screen push notification sounds are controlled by your device settings (iOS / Android / OS). CaseQuill plays custom tones strictly inside the active app.',
  };
}

export interface EvaluateSoundPlaybackInput {
  cue: SoundCueKey;
  category: NotificationCategory;
  prefs: SoundPreferences;
  doNotDisturb: boolean;
  inQuietHours: boolean;
  prefersReducedMotion: boolean;
  audioSupported: boolean;
  nowMs: number;
  lastPlayedMs: number;
  minIntervalMs?: number;
}

export type SoundPlaybackReason =
  | 'play'
  | 'sound_disabled'
  | 'master_muted'
  | 'dnd_active'
  | 'quiet_hours'
  | 'category_muted'
  | 'throttled'
  | 'audio_unsupported'
  | 'autoplay_blocked';

export function evaluateSoundPlayback(
  input: EvaluateSoundPlaybackInput,
): { shouldPlay: boolean; reason: SoundPlaybackReason; effectiveVolume: number } {
  if (!input.prefs.soundsEnabled) {
    return { shouldPlay: false, reason: 'sound_disabled', effectiveVolume: 0 };
  }
  if (input.prefs.masterMuted || input.prefs.volume <= 0.01) {
    return { shouldPlay: false, reason: 'master_muted', effectiveVolume: 0 };
  }
  if (input.doNotDisturb) {
    return { shouldPlay: false, reason: 'dnd_active', effectiveVolume: 0 };
  }
  if (input.inQuietHours) {
    return { shouldPlay: false, reason: 'quiet_hours', effectiveVolume: 0 };
  }
  if (input.prefs.disabledCategories.includes(input.category)) {
    return { shouldPlay: false, reason: 'category_muted', effectiveVolume: 0 };
  }
  const minInterval = input.minIntervalMs ?? 240;
  if (input.nowMs - input.lastPlayedMs < minInterval) {
    return { shouldPlay: false, reason: 'throttled', effectiveVolume: 0 };
  }
  if (!input.audioSupported) {
    return { shouldPlay: false, reason: 'audio_unsupported', effectiveVolume: 0 };
  }
  const baseVol = Math.min(1, Math.max(0, input.prefs.volume));
  // Subtle softening under reduced-motion preference
  const effectiveVolume = input.prefersReducedMotion ? Math.min(0.2, baseVol * 0.5) : baseVol;
  return { shouldPlay: true, reason: 'play', effectiveVolume };
}

let sharedAudioCtx: AudioContext | null = null;
let lastAudioPlayedMs = 0;

export function resetSoundThrottleForTests(): void {
  lastAudioPlayedMs = 0;
}

export function playInAppNotificationSound(
  cue: SoundCueKey,
  options: {
    category: NotificationCategory;
    prefs: SoundPreferences;
    doNotDisturb: boolean;
    inQuietHours: boolean;
    isPreview?: boolean;
  },
): { played: boolean; reason: SoundPlaybackReason } {
  const cap = detectSoundCapabilities();
  const prefersReducedMotion =
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const nowMs = Date.now();

  const decision = evaluateSoundPlayback({
    cue,
    category: options.category,
    prefs: options.prefs,
    doNotDisturb: options.isPreview ? false : options.doNotDisturb,
    inQuietHours: options.isPreview ? false : options.inQuietHours,
    prefersReducedMotion,
    audioSupported: cap.supported,
    nowMs,
    lastPlayedMs: options.isPreview ? 0 : lastAudioPlayedMs,
  });

  if (!decision.shouldPlay) {
    return { played: false, reason: decision.reason };
  }

  try {
    const win = window as Window & {
      AudioContext?: typeof AudioContext;
      webkitAudioContext?: typeof AudioContext;
    };
    const AudioCtor = win.AudioContext ?? win.webkitAudioContext;
    if (!AudioCtor) return { played: false, reason: 'audio_unsupported' };

    if (!sharedAudioCtx || sharedAudioCtx.state === 'closed') {
      sharedAudioCtx = new AudioCtor();
    }
    if (sharedAudioCtx.state === 'suspended') {
      void sharedAudioCtx.resume().catch(() => {});
      // If still suspended (browser blocked autoplay prior to user gesture), report truthfully
      if (sharedAudioCtx.state === 'suspended' && !options.isPreview) {
        return { played: false, reason: 'autoplay_blocked' };
      }
    }

    const def = SOUND_LIBRARY[cue];
    const baseTime = sharedAudioCtx.currentTime + 0.01;
    const peakGain = Math.max(0.02, Math.min(0.18, decision.effectiveVolume * 0.16));

    for (const note of def.notes) {
      const osc = sharedAudioCtx.createOscillator();
      const gain = sharedAudioCtx.createGain();
      osc.type = note.wave;
      osc.frequency.setValueAtTime(note.freqHz, baseTime + note.delayMs / 1000);

      const startSec = baseTime + note.delayMs / 1000;
      const endSec = startSec + note.durationMs / 1000;
      gain.gain.setValueAtTime(0.0001, startSec);
      gain.gain.exponentialRampToValueAtTime(peakGain, startSec + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.0001, endSec);

      osc.connect(gain);
      gain.connect(sharedAudioCtx.destination);
      osc.start(startSec);
      osc.stop(endSec + 0.02);
    }

    lastAudioPlayedMs = nowMs;
    return { played: true, reason: 'play' };
  } catch {
    return { played: false, reason: 'autoplay_blocked' };
  }
}
