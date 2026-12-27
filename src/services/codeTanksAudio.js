/**
 * CODE TANKS – Battle of Brains
 * Procedural Web Audio Combat Sound Effects & Mute Controller
 */

const TANKS_MUTE_KEY = 'codequest_tanks_muted_v1';

let audioCtx = null;

function getCtx() {
  if (typeof window === 'undefined') return null;
  const Ctor = window.AudioContext || window.webkitAudioContext;
  if (!Ctor) return null;
  if (!audioCtx) {
    try {
      audioCtx = new Ctor();
    } catch {
      return null;
    }
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function isTanksAudioMuted() {
  try {
    return localStorage.getItem(TANKS_MUTE_KEY) === 'true';
  } catch {
    return false;
  }
}

export function setTanksAudioMuted(muted) {
  try {
    localStorage.setItem(TANKS_MUTE_KEY, muted ? 'true' : 'false');
  } catch {
    // ignore
  }
  return Boolean(muted);
}

function playSynth(steps = []) {
  if (isTanksAudioMuted()) return;
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;

  steps.forEach(({ freq, endFreq, offset = 0, duration = 0.14, type = 'sine', gain = 0.055 }) => {
    try {
      const osc = ctx.createOscillator();
      const amp = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now + offset);
      if (endFreq) {
        osc.frequency.exponentialRampToValueAtTime(endFreq, now + offset + duration);
      }
      amp.gain.setValueAtTime(0.0001, now + offset);
      amp.gain.exponentialRampToValueAtTime(gain, now + offset + 0.012);
      amp.gain.exponentialRampToValueAtTime(0.0001, now + offset + duration);
      osc.connect(amp);
      amp.connect(ctx.destination);
      osc.start(now + offset);
      osc.stop(now + offset + duration + 0.02);
    } catch {
      // ignore
    }
  });
}

export const tankSoundEffects = {
  opponentFound() {
    playSynth([
      { freq: 440, offset: 0, duration: 0.1, type: 'triangle', gain: 0.05 },
      { freq: 587.33, offset: 0.09, duration: 0.12, type: 'triangle', gain: 0.055 },
      { freq: 880, offset: 0.2, duration: 0.2, type: 'sine', gain: 0.06 },
    ]);
  },
  countdownBeep(finalGo = false) {
    playSynth([
      {
        freq: finalGo ? 880 : 440,
        offset: 0,
        duration: finalGo ? 0.22 : 0.09,
        type: 'square',
        gain: 0.035,
      },
    ]);
  },
  cannonFire() {
    playSynth([
      { freq: 720, endFreq: 180, offset: 0, duration: 0.24, type: 'sawtooth', gain: 0.06 },
      { freq: 360, endFreq: 90, offset: 0.04, duration: 0.26, type: 'triangle', gain: 0.05 },
    ]);
  },
  projectileExplosion() {
    playSynth([
      { freq: 145, endFreq: 42, offset: 0, duration: 0.34, type: 'sawtooth', gain: 0.065 },
      { freq: 92, endFreq: 35, offset: 0.05, duration: 0.38, type: 'square', gain: 0.04 },
    ]);
  },
  wrongSolution() {
    playSynth([
      { freq: 190, offset: 0, duration: 0.1, type: 'sawtooth', gain: 0.035 },
      { freq: 145, offset: 0.09, duration: 0.14, type: 'sawtooth', gain: 0.035 },
    ]);
  },
  victory() {
    playSynth([
      { freq: 523.25, offset: 0, duration: 0.1, type: 'triangle', gain: 0.05 },
      { freq: 659.25, offset: 0.1, duration: 0.1, type: 'triangle', gain: 0.055 },
      { freq: 783.99, offset: 0.2, duration: 0.12, type: 'triangle', gain: 0.055 },
      { freq: 1046.5, offset: 0.32, duration: 0.32, type: 'sine', gain: 0.065 },
    ]);
  },
  defeat() {
    playSynth([
      { freq: 349.23, offset: 0, duration: 0.16, type: 'sawtooth', gain: 0.04 },
      { freq: 293.66, offset: 0.16, duration: 0.18, type: 'sawtooth', gain: 0.04 },
      { freq: 220, offset: 0.34, duration: 0.3, type: 'triangle', gain: 0.045 },
    ]);
  },
};
