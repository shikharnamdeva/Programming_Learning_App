/**
 * CODE ESCAPE — Procedural Web Audio Sound Effects & Mute Controller
 *
 * Uses lightweight Web Audio API synthesis (zero external audio asset bloat,
 * restrained volume envelope, persistent mute preference, and headless-safe no-op fallback).
 */

const MUTE_STORAGE_KEY = 'codequest_escape_muted_v1';

let sharedAudioCtx = null;

function getAudioContext() {
  if (typeof window === 'undefined') return null;
  const Ctor = window.AudioContext || window.webkitAudioContext;
  if (!Ctor) return null;
  if (!sharedAudioCtx) {
    try {
      sharedAudioCtx = new Ctor();
    } catch {
      return null;
    }
  }
  if (sharedAudioCtx.state === 'suspended') {
    sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

export function isEscapeAudioMuted() {
  try {
    return localStorage.getItem(MUTE_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

export function setEscapeAudioMuted(muted) {
  try {
    localStorage.setItem(MUTE_STORAGE_KEY, muted ? 'true' : 'false');
  } catch {
    // ignore storage errors
  }
  return Boolean(muted);
}

function playToneSequence(notes = []) {
  if (isEscapeAudioMuted()) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const baseTime = ctx.currentTime;
  notes.forEach(({ freq, startOffset = 0, duration = 0.12, type = 'sine', gain = 0.055 }) => {
    try {
      const osc = ctx.createOscillator();
      const amp = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, baseTime + startOffset);

      amp.gain.setValueAtTime(0.0001, baseTime + startOffset);
      amp.gain.exponentialRampToValueAtTime(gain, baseTime + startOffset + 0.015);
      amp.gain.exponentialRampToValueAtTime(0.0001, baseTime + startOffset + duration);

      osc.connect(amp);
      amp.connect(ctx.destination);
      osc.start(baseTime + startOffset);
      osc.stop(baseTime + startOffset + duration + 0.02);
    } catch {
      // ignore audio node errors
    }
  });
}

export const escapeSoundEffects = {
  correctCode() {
    playToneSequence([
      { freq: 523.25, startOffset: 0, duration: 0.09, type: 'triangle', gain: 0.05 },
      { freq: 659.25, startOffset: 0.07, duration: 0.12, type: 'triangle', gain: 0.055 },
    ]);
  },
  keyCollected() {
    playToneSequence([
      { freq: 587.33, startOffset: 0, duration: 0.08, type: 'sine', gain: 0.05 },
      { freq: 783.99, startOffset: 0.07, duration: 0.09, type: 'sine', gain: 0.055 },
      { freq: 1046.5, startOffset: 0.14, duration: 0.18, type: 'triangle', gain: 0.06 },
    ]);
  },
  stageUnlocked() {
    playToneSequence([
      { freq: 440, startOffset: 0, duration: 0.08, type: 'sine', gain: 0.04 },
      { freq: 660, startOffset: 0.08, duration: 0.14, type: 'sine', gain: 0.045 },
    ]);
  },
  finalDoorUnlock() {
    playToneSequence([
      { freq: 220, startOffset: 0, duration: 0.18, type: 'sawtooth', gain: 0.035 },
      { freq: 329.63, startOffset: 0.12, duration: 0.18, type: 'triangle', gain: 0.045 },
      { freq: 440, startOffset: 0.24, duration: 0.2, type: 'triangle', gain: 0.05 },
      { freq: 659.25, startOffset: 0.36, duration: 0.28, type: 'sine', gain: 0.06 },
    ]);
  },
  victory() {
    playToneSequence([
      { freq: 523.25, startOffset: 0, duration: 0.11, type: 'triangle', gain: 0.05 },
      { freq: 659.25, startOffset: 0.1, duration: 0.11, type: 'triangle', gain: 0.055 },
      { freq: 783.99, startOffset: 0.2, duration: 0.12, type: 'triangle', gain: 0.055 },
      { freq: 1046.5, startOffset: 0.32, duration: 0.32, type: 'sine', gain: 0.065 },
    ]);
  },
  wrongCode() {
    playToneSequence([
      { freq: 185, startOffset: 0, duration: 0.11, type: 'sawtooth', gain: 0.035 },
      { freq: 146.83, startOffset: 0.09, duration: 0.15, type: 'sawtooth', gain: 0.035 },
    ]);
  },
};
