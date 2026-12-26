/**
 * CODE ESCAPE — Client Game Helpers & Answer-Free Offline Sandbox Practice Engine
 *
 * Security & Honesty Rules:
 * - Zero plaintext puzzle answers exist in this module or `codeEscapePublicCatalog.js`.
 * - Offline Local Sandbox Mode supports Single-Player escape practice only (verified via
 *   WebCrypto SHA-256 against salted `offlineAnswerDigests`) and NEVER simulates fake
 *   multiplayer opponents or pretends cloud multiplayer is available offline.
 */

import {
  CODE_ESCAPE_KEYS,
  CODE_ESCAPE_DIFFICULTIES,
  PUBLIC_ESCAPE_PUZZLES,
  ESCAPE_OFFLINE_SALT_PREFIX,
} from '../data/codeEscapePublicCatalog';

const OFFLINE_STATS_KEY_PREFIX = 'codequest_escape_stats_v1_';
const OFFLINE_SESSION_KEY_PREFIX = 'codequest_escape_offline_session_v1_';
const MAX_KEYS = 5;

export function normalizeClientEscapeInput(raw, mode = 'exact_trim') {
  const str = String(raw ?? '').trim();
  if (!str) return '';
  if (mode === 'code_compact') {
    return str.replace(/;+$/g, '').trim().replace(/\s+/g, '');
  }
  if (mode === 'case_insensitive_trim') {
    return str.toLowerCase().replace(/\s+/g, ' ');
  }
  return str.replace(/\s+/g, ' ');
}

export async function sha256HexBrowser(text) {
  const bytes = new TextEncoder().encode(text);
  if (typeof crypto !== 'undefined' && crypto.subtle && typeof crypto.subtle.digest === 'function') {
    const hashBuf = await crypto.subtle.digest('SHA-256', bytes);
    return Array.from(new Uint8Array(hashBuf))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  throw new Error('WebCrypto SHA-256 unavailable in this browser environment.');
}

export async function verifyOfflineDigest(puzzle, rawAnswer) {
  if (!puzzle || !Array.isArray(puzzle.offlineAnswerDigests)) return false;
  const normalized = normalizeClientEscapeInput(rawAnswer, puzzle.normalizationMode);
  if (!normalized) return false;
  const candidateDigest = await sha256HexBrowser(
    `${ESCAPE_OFFLINE_SALT_PREFIX}::${puzzle.id}::${normalized}`
  );
  return puzzle.offlineAnswerDigests.includes(candidateDigest);
}

export function formatEscapeCountdown(remainingMs) {
  const clampedSec = Math.max(0, Math.ceil((Number(remainingMs) || 0) / 1000));
  const mins = Math.floor(clampedSec / 60);
  const secs = clampedSec % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatDurationCompact(durationMs) {
  if (durationMs === null || durationMs === undefined || Number.isNaN(Number(durationMs))) {
    return '—';
  }
  const totalSec = Math.max(0, Math.round(Number(durationMs) / 1000));
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${String(mins).padStart(2, '0')}m ${String(secs).padStart(2, '0')}s`;
}

export function getKeyMetadataForStage(stage) {
  return CODE_ESCAPE_KEYS.find((k) => k.stage === Number(stage)) || CODE_ESCAPE_KEYS[0];
}

export function computeKeySlotStates(collectedStages = [], currentStage = 1, roomStatus = 'active') {
  const collectedSet = new Set((collectedStages || []).map(Number));
  return CODE_ESCAPE_KEYS.map((keyMeta) => {
    let slotState = 'LOCKED';
    if (collectedSet.has(keyMeta.stage)) {
      slotState = 'COLLECTED';
    } else if (roomStatus === 'active' && Number(currentStage) === keyMeta.stage) {
      slotState = 'AVAILABLE';
    }
    return {
      ...keyMeta,
      state: slotState,
    };
  });
}

export function loadOfflinePersonalStats(uid) {
  const empty = {
    uid: uid || 'guest',
    gamesPlayed: 0,
    successfulEscapes: 0,
    bestCompletionTimeMs: null,
    totalKeysCollected: 0,
    multiplayerWins: 0,
    highestScore: 0,
  };
  if (!uid) return empty;
  try {
    const raw = localStorage.getItem(`${OFFLINE_STATS_KEY_PREFIX}${uid}`);
    if (!raw) return empty;
    const parsed = JSON.parse(raw);
    return { ...empty, ...parsed };
  } catch {
    return empty;
  }
}

function saveOfflinePersonalStats(uid, stats) {
  if (!uid) return;
  try {
    localStorage.setItem(`${OFFLINE_STATS_KEY_PREFIX}${uid}`, JSON.stringify(stats));
  } catch {
    // ignore storage errors
  }
}

export function loadSavedOfflineSingleSession(uid) {
  if (!uid) return null;
  try {
    const raw = localStorage.getItem(`${OFFLINE_SESSION_KEY_PREFIX}${uid}`);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function clearSavedOfflineSingleSession(uid) {
  if (!uid) return;
  try {
    localStorage.removeItem(`${OFFLINE_SESSION_KEY_PREFIX}${uid}`);
  } catch {
    // ignore
  }
}

function persistOfflineSingleSession(uid, state) {
  if (!uid) return;
  try {
    localStorage.setItem(`${OFFLINE_SESSION_KEY_PREFIX}${uid}`, JSON.stringify(state));
  } catch {
    // ignore
  }
}

function computeClientScore({ difficulty, keysCollected, didEscape, wrongAttempts, startedAtMs, endsAtMs, completedAtMs }) {
  const diffMeta = CODE_ESCAPE_DIFFICULTIES.find((d) => d.id === difficulty) || CODE_ESCAPE_DIFFICULTIES[1];
  const base = didEscape ? diffMeta.baseScore : 0;
  const keyPts = Math.min(MAX_KEYS, keysCollected) * 120;
  const remSec = didEscape && endsAtMs > completedAtMs ? Math.floor((endsAtMs - completedAtMs) / 1000) : 0;
  const speedBonus = didEscape ? remSec * 2 : 0;
  const accBonus = keysCollected > 0 ? Math.max(0, 200 - wrongAttempts * 35) : 0;
  return base + keyPts + speedBonus + accBonus;
}

export function createOfflineSinglePlayerSession({
  user,
  languageId = 'c',
  difficulty = 'medium',
  durationMinutes = 10,
  nowMs = Date.now(),
}) {
  const safeLang = ['c', 'python', 'javascript', 'cpp', 'java'].includes(languageId) ? languageId : 'c';
  const safeDiff = ['easy', 'medium', 'hard'].includes(difficulty) ? difficulty : 'medium';
  const safeMins = [5, 10, 15].includes(Number(durationMinutes)) ? Number(durationMinutes) : 10;

  const puzzles = [1, 2, 3, 4, 5].map(
    (stage) =>
      PUBLIC_ESCAPE_PUZZLES.find(
        (p) => p.languageId === safeLang && p.difficulty === safeDiff && p.stage === stage
      ) ||
      PUBLIC_ESCAPE_PUZZLES.find(
        (p) => p.languageId === 'c' && p.difficulty === safeDiff && p.stage === stage
      )
  );

  const session = {
    isOfflineSandbox: true,
    serverNowMs: nowMs,
    room: {
      roomId: `offline_sp_${nowMs}`,
      roomCode: 'SOLO',
      mode: 'single',
      status: 'active',
      hostUid: user.uid,
      languageId: safeLang,
      difficulty: safeDiff,
      durationMinutes: safeMins,
      maxPlayers: 1,
      createdAtMs: nowMs,
      startedAtMs: nowMs,
      endsAtMs: nowMs + safeMins * 60 * 1000,
      completedAtMs: null,
      winnerUid: null,
      isTie: false,
      tiedWinnerUids: [],
      winReason: null,
      feedEvents: [
        {
          id: `evt_${nowMs}_offline`,
          type: 'match_started',
          message: 'CHAMBER SEALED (Offline Practice) — Collect all 5 keys and open the Final Exit!',
          timestampMs: nowMs,
        },
      ],
    },
    players: [
      {
        uid: user.uid,
        username: user.username || 'coder',
        displayName: user.displayName || user.username || 'Coder',
        avatarType: user.avatarType || 'preset',
        avatarId: user.avatarId || 'cyber-fox',
        avatarEmoji: user.avatarEmoji || '🦊',
        avatarPhotoUrl: user.avatarPhotoUrl || null,
        isHost: true,
        isReady: true,
        keysCollected: 0,
        collectedStages: [],
        currentStage: 1,
        finalExitAvailable: false,
        totalAttempts: 0,
        wrongAttempts: 0,
      },
    ],
    selfProgress: {
      roomId: `offline_sp_${nowMs}`,
      uid: user.uid,
      keysCollected: 0,
      collectedStages: [],
      currentStage: 1,
      finalExitAvailable: false,
      totalAttempts: 0,
      wrongAttempts: 0,
      attemptsByStage: {},
      lastKeyCollectedAtMs: null,
      escapedAtMs: null,
      finalScore: 0,
    },
    allStageIds: puzzles.map((p) => p.id),
    puzzles: puzzles.map((p, idx) =>
      idx === 0 ? { ...p, locked: false } : { id: p.id, stage: p.stage, locked: true, title: `Stage 0${p.stage} — Encrypted Lock` }
    ),
    result: null,
    personalStats: loadOfflinePersonalStats(user.uid),
  };

  persistOfflineSingleSession(user.uid, session);
  return session;
}

export function expireOfflineSingleSessionIfNeeded(uid, session, nowMs = Date.now()) {
  if (!session || session.room.status !== 'active' || nowMs < session.room.endsAtMs) {
    return session;
  }
  const prog = session.selfProgress;
  const finalScore = computeClientScore({
    difficulty: session.room.difficulty,
    keysCollected: prog.keysCollected,
    didEscape: false,
    wrongAttempts: prog.wrongAttempts,
    startedAtMs: session.room.startedAtMs,
    endsAtMs: session.room.endsAtMs,
    completedAtMs: session.room.endsAtMs,
  });

  const prevStats = loadOfflinePersonalStats(uid);
  const nextStats = {
    ...prevStats,
    gamesPlayed: prevStats.gamesPlayed + 1,
    totalKeysCollected: prevStats.totalKeysCollected + prog.keysCollected,
    highestScore: Math.max(prevStats.highestScore || 0, finalScore),
  };
  saveOfflinePersonalStats(uid, nextStats);
  clearSavedOfflineSingleSession(uid);

  return {
    ...session,
    serverNowMs: nowMs,
    room: {
      ...session.room,
      status: 'expired',
      completedAtMs: session.room.endsAtMs,
      winReason: 'single_timeout',
    },
    selfProgress: { ...prog, finalScore },
    result: {
      roomId: session.room.roomId,
      mode: 'single',
      uid,
      didEscape: false,
      isWinner: false,
      keysCollected: prog.keysCollected,
      totalAttempts: prog.totalAttempts,
      wrongAttempts: prog.wrongAttempts,
      difficulty: session.room.difficulty,
      languageId: session.room.languageId,
      durationMinutes: session.room.durationMinutes,
      completionTimeMs: session.room.durationMinutes * 60 * 1000,
      finalScore,
      isPersonalBest: false,
      completedAtMs: session.room.endsAtMs,
    },
    personalStats: nextStats,
  };
}

export async function submitOfflineSingleStageAnswer(uid, session, { stage, answer, nowMs = Date.now() }) {
  const checked = expireOfflineSingleSessionIfNeeded(uid, session, nowMs);
  if (checked.room.status !== 'active') {
    return { correct: false, expired: true, view: checked };
  }

  const stageNum = Number(stage);
  const prog = { ...checked.selfProgress };
  if (prog.collectedStages.includes(stageNum)) {
    return { correct: false, duplicateStage: true, view: checked };
  }
  if (stageNum !== prog.currentStage || prog.keysCollected >= MAX_KEYS) {
    throw new Error(`Stage 0${stageNum} is locked. Solve Stage 0${prog.currentStage} first.`);
  }

  const puzzleId = checked.allStageIds[stageNum - 1];
  const fullPubPuzzle = PUBLIC_ESCAPE_PUZZLES.find((p) => p.id === puzzleId);
  const isCorrect = await verifyOfflineDigest(fullPubPuzzle, answer);

  prog.totalAttempts += 1;
  prog.attemptsByStage = {
    ...(prog.attemptsByStage || {}),
    [stageNum]: ((prog.attemptsByStage || {})[stageNum] || 0) + 1,
  };

  if (!isCorrect) {
    prog.wrongAttempts += 1;
    const failedView = {
      ...checked,
      serverNowMs: nowMs,
      selfProgress: prog,
      players: [{ ...checked.players[0], totalAttempts: prog.totalAttempts, wrongAttempts: prog.wrongAttempts }],
    };
    persistOfflineSingleSession(uid, failedView);
    return {
      correct: false,
      message: 'INCORRECT CODE — Security lock rejected the input. Re-analyze and try again.',
      view: failedView,
    };
  }

  const collectedStages = [...prog.collectedStages, stageNum];
  const keysCollected = Math.min(MAX_KEYS, collectedStages.length);
  const finalExitAvailable = keysCollected >= MAX_KEYS;
  const nextStage = finalExitAvailable ? MAX_KEYS : stageNum + 1;

  prog.collectedStages = collectedStages;
  prog.keysCollected = keysCollected;
  prog.currentStage = nextStage;
  prog.finalExitAvailable = finalExitAvailable;
  prog.lastKeyCollectedAtMs = nowMs;

  const unlockedPuzzles = checked.allStageIds.map((pid, idx) => {
    const s = idx + 1;
    if (s <= nextStage || collectedStages.includes(s)) {
      const pub = PUBLIC_ESCAPE_PUZZLES.find((p) => p.id === pid);
      return { ...pub, locked: false };
    }
    return { id: pid, stage: s, locked: true, title: `Stage 0${s} — Encrypted Lock` };
  });

  const keyMeta = getKeyMetadataForStage(stageNum);
  const updatedView = {
    ...checked,
    serverNowMs: nowMs,
    selfProgress: prog,
    puzzles: unlockedPuzzles,
    players: [
      {
        ...checked.players[0],
        keysCollected,
        collectedStages,
        currentStage: nextStage,
        finalExitAvailable,
        totalAttempts: prog.totalAttempts,
        wrongAttempts: prog.wrongAttempts,
      },
    ],
  };

  persistOfflineSingleSession(uid, updatedView);

  return {
    correct: true,
    stageCleared: stageNum,
    keyAwarded: stageNum,
    keyLabel: `KEY ACQUIRED — 0${keysCollected}/05`,
    keyName: `${keyMeta.codeLabel} — ${keyMeta.name}`,
    finalExitAvailable,
    view: updatedView,
  };
}

export function openOfflineSingleFinalExit(uid, session, nowMs = Date.now()) {
  const checked = expireOfflineSingleSessionIfNeeded(uid, session, nowMs);
  if (checked.room.status !== 'active') {
    return { escaped: false, expired: true, view: checked };
  }
  const prog = checked.selfProgress;
  if (prog.keysCollected < MAX_KEYS || prog.collectedStages.length < MAX_KEYS) {
    throw new Error('Final Exit Locked: Collect all 5 keys before opening the exit door.');
  }

  const elapsedMs = Math.max(1000, nowMs - checked.room.startedAtMs);
  const finalScore = computeClientScore({
    difficulty: checked.room.difficulty,
    keysCollected: MAX_KEYS,
    didEscape: true,
    wrongAttempts: prog.wrongAttempts,
    startedAtMs: checked.room.startedAtMs,
    endsAtMs: checked.room.endsAtMs,
    completedAtMs: nowMs,
  });

  const prevStats = loadOfflinePersonalStats(uid);
  const isPersonalBest =
    prevStats.bestCompletionTimeMs === null || elapsedMs < prevStats.bestCompletionTimeMs;

  const nextStats = {
    ...prevStats,
    gamesPlayed: prevStats.gamesPlayed + 1,
    successfulEscapes: prevStats.successfulEscapes + 1,
    bestCompletionTimeMs: isPersonalBest ? elapsedMs : prevStats.bestCompletionTimeMs,
    totalKeysCollected: prevStats.totalKeysCollected + MAX_KEYS,
    highestScore: Math.max(prevStats.highestScore || 0, finalScore),
  };
  saveOfflinePersonalStats(uid, nextStats);
  clearSavedOfflineSingleSession(uid);

  const escapedView = {
    ...checked,
    serverNowMs: nowMs,
    room: {
      ...checked.room,
      status: 'escaped',
      winnerUid: uid,
      winReason: 'door_opened',
      completedAtMs: nowMs,
    },
    selfProgress: {
      ...prog,
      escapedAtMs: nowMs,
      finalScore,
    },
    result: {
      roomId: checked.room.roomId,
      mode: 'single',
      uid,
      didEscape: true,
      isWinner: true,
      keysCollected: MAX_KEYS,
      totalAttempts: prog.totalAttempts,
      wrongAttempts: prog.wrongAttempts,
      difficulty: checked.room.difficulty,
      languageId: checked.room.languageId,
      durationMinutes: checked.room.durationMinutes,
      completionTimeMs: elapsedMs,
      finalScore,
      isPersonalBest,
      completedAtMs: nowMs,
    },
    personalStats: nextStats,
  };

  return {
    escaped: true,
    winnerUid: uid,
    view: escapedView,
  };
}
