/**
 * CODE ESCAPE — Authoritative Server Game Engine & Atomic Match Coordinator
 *
 * Enforces all competitive & security invariants on the backend:
 * - Strict authentication & room-membership checks (`401` / `403`).
 * - Answer validation exclusively against `server/codeEscapePuzzleSecrets.js` (never exposed to clients).
 * - Per-player submission rate limiting (max 6 submissions per 5-second window).
 * - Sequential stage progression (1 -> 2 -> 3 -> 4 -> 5), hard cap of 5 keys, zero duplicate key awards.
 * - Door locked strictly until `keysCollected === 5`.
 * - Serialized atomic room lock so simultaneous `openFinalExit` requests NEVER produce multiple winners.
 * - Server-authoritative countdown & deterministic multiplayer timeout tie-breakers:
 *   1. Highest `keysCollected` (> 0)
 *   2. Earliest `lastKeyCollectedAtMs` server timestamp
 *   3. Exact timestamp tie -> `isTie: true`, `tiedWinnerUids`
 */

import crypto from 'node:crypto';
import {
  selectPuzzleSequenceForMatch,
  getServerPuzzleById,
  toPublicPuzzle,
  verifyServerPuzzleSubmission,
} from './codeEscapePuzzleSecrets.js';

const MAX_KEYS = 5;
const VALID_TIMERS = new Set([5, 10, 15]);
const VALID_DIFFICULTIES = new Set(['easy', 'medium', 'hard']);
const VALID_LANGUAGES = new Set(['c', 'python', 'javascript', 'cpp', 'java']);
const RATE_WINDOW_MS = 5000;
const MAX_SUBMISSIONS_PER_WINDOW = 6;

const DIFFICULTY_BASE_SCORE = {
  easy: 500,
  medium: 850,
  hard: 1250,
};

const KEY_CODE_NAMES = {
  1: 'KEY 01 — CYBER KEY',
  2: 'KEY 02 — QUANTUM KEY',
  3: 'KEY 03 — FIREWALL KEY',
  4: 'KEY 04 — NEURAL KEY',
  5: 'KEY 05 — MASTER KEY',
};

const ROOM_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function createEmptyEscapeStore() {
  return {
    rooms: new Map(), // roomId -> room
    roomIdByCode: new Map(), // roomCode -> roomId
    playerProgress: new Map(), // `${roomId}_${uid}` -> progress
    results: new Map(), // `${roomId}_${uid}` -> result
    stats: new Map(), // uid -> stats
    locks: new Map(), // roomId -> Promise
    subscribers: new Map(), // roomId -> Set<(snapshot) => void>
  };
}

// Singleton store for Vite Dev / Node server runtime (tests can also instantiate isolated stores)
export const defaultEscapeStore = createEmptyEscapeStore();

function withRoomLock(store, roomId, task) {
  const previous = store.locks.get(roomId) || Promise.resolve();
  let release;
  const current = new Promise((resolve) => {
    release = resolve;
  });
  const chained = previous.then(() => current);
  store.locks.set(roomId, chained);

  return previous
    .then(() => task())
    .finally(() => {
      release();
      if (store.locks.get(roomId) === chained) {
        store.locks.delete(roomId);
      }
    });
}

function generateRoomCode(store) {
  for (let attempt = 0; attempt < 40; attempt += 1) {
    let code = '';
    for (let i = 0; i < 6; i += 1) {
      code += ROOM_CODE_ALPHABET[crypto.randomInt(0, ROOM_CODE_ALPHABET.length)];
    }
    if (!store.roomIdByCode.has(code)) return code;
  }
  return `CE${Date.now().toString(36).toUpperCase().slice(-4)}`;
}

function sanitizePlayerIdentity(user = {}) {
  const uid = String(user.uid || user.userId || '').trim();
  if (!uid) {
    const err = new Error('Authentication required.');
    err.statusCode = 401;
    throw err;
  }
  const username =
    String(user.username || user.displayName || `coder_${uid.slice(0, 6)}`)
      .trim()
      .slice(0, 32) || 'coder';
  return {
    uid,
    username,
    displayName: String(user.displayName || username).trim().slice(0, 60),
    avatarType: user.avatarType === 'custom' ? 'custom' : 'preset',
    avatarId: String(user.avatarId || 'cyber-fox'),
    avatarEmoji: String(user.avatarEmoji || '🦊'),
    avatarPhotoId: user.avatarPhotoId || null,
    avatarPhotoVersion: Number(user.avatarPhotoVersion) || 0,
    avatarPhotoUrl: user.avatarPhotoUrl || null,
  };
}

function createInitialProgress(roomId, uid) {
  return {
    roomId,
    uid,
    keysCollected: 0,
    collectedStages: [],
    currentStage: 1,
    finalExitAvailable: false,
    totalAttempts: 0,
    wrongAttempts: 0,
    attemptsByStage: {},
    stageTimestampsMs: {},
    lastKeyCollectedAtMs: null,
    submissionTimestampsMs: [],
    escapedAtMs: null,
    finalScore: 0,
  };
}

export function getOrInitUserStats(store, uid) {
  if (!uid) {
    const err = new Error('Authentication required.');
    err.statusCode = 401;
    throw err;
  }
  if (!store.stats.has(uid)) {
    return {
      uid,
      gamesPlayed: 0,
      successfulEscapes: 0,
      bestCompletionTimeMs: null,
      totalKeysCollected: 0,
      multiplayerWins: 0,
      highestScore: 0,
      updatedAtMs: null,
    };
  }
  return { ...store.stats.get(uid) };
}

export function computeEscapeScore({
  difficulty = 'medium',
  keysCollected = 0,
  didEscape = false,
  wrongAttempts = 0,
  startedAtMs = 0,
  endsAtMs = 0,
  completedAtMs = 0,
}) {
  const base = didEscape ? DIFFICULTY_BASE_SCORE[difficulty] || 850 : 0;
  const keyPoints = Math.min(MAX_KEYS, Math.max(0, keysCollected)) * 120;
  const remainingSec =
    didEscape && endsAtMs > completedAtMs
      ? Math.floor((endsAtMs - completedAtMs) / 1000)
      : 0;
  const speedBonus = didEscape ? remainingSec * 2 : 0;
  const accuracyBonus = keysCollected > 0 ? Math.max(0, 200 - wrongAttempts * 35) : 0;
  const elapsedMs = startedAtMs > 0 && completedAtMs >= startedAtMs ? completedAtMs - startedAtMs : 0;
  return {
    score: base + keyPoints + speedBonus + accuracyBonus,
    elapsedMs,
  };
}

function recordFinalMatchResultsAndStats(store, room, nowMs) {
  if (room.resultsCommitted) return;
  room.resultsCommitted = true;

  for (const uid of room.memberUids) {
    const prog = store.playerProgress.get(`${room.roomId}_${uid}`) || createInitialProgress(room.roomId, uid);
    const didEscape = room.status === 'escaped' && room.winnerUid === uid;
    const isWinner =
      room.winnerUid === uid ||
      (Array.isArray(room.tiedWinnerUids) && room.tiedWinnerUids.includes(uid));

    const completedTs = prog.escapedAtMs || room.completedAtMs || nowMs;
    const { score, elapsedMs } = computeEscapeScore({
      difficulty: room.difficulty,
      keysCollected: prog.keysCollected,
      didEscape,
      wrongAttempts: prog.wrongAttempts,
      startedAtMs: room.startedAtMs,
      endsAtMs: room.endsAtMs,
      completedAtMs: completedTs,
    });
    prog.finalScore = score;
    store.playerProgress.set(`${room.roomId}_${uid}`, prog);

    const prevStats = getOrInitUserStats(store, uid);
    const isPersonalBest =
      didEscape &&
      (prevStats.bestCompletionTimeMs === null || elapsedMs < prevStats.bestCompletionTimeMs);

    const nextStats = {
      uid,
      gamesPlayed: prevStats.gamesPlayed + 1,
      successfulEscapes: prevStats.successfulEscapes + (didEscape ? 1 : 0),
      bestCompletionTimeMs: didEscape
        ? prevStats.bestCompletionTimeMs === null
          ? elapsedMs
          : Math.min(prevStats.bestCompletionTimeMs, elapsedMs)
        : prevStats.bestCompletionTimeMs,
      totalKeysCollected: prevStats.totalKeysCollected + prog.keysCollected,
      multiplayerWins:
        prevStats.multiplayerWins + (room.mode === 'multiplayer' && isWinner ? 1 : 0),
      highestScore: Math.max(prevStats.highestScore || 0, score),
      updatedAtMs: nowMs,
    };
    store.stats.set(uid, nextStats);

    store.results.set(`${room.roomId}_${uid}`, {
      resultId: `res_${room.roomId}_${uid}`,
      roomId: room.roomId,
      mode: room.mode,
      uid,
      didEscape,
      isWinner,
      isTie: Boolean(room.isTie && isWinner),
      winReason: room.winReason,
      keysCollected: prog.keysCollected,
      totalAttempts: prog.totalAttempts,
      wrongAttempts: prog.wrongAttempts,
      difficulty: room.difficulty,
      languageId: room.languageId,
      durationMinutes: room.durationMinutes,
      completionTimeMs: didEscape ? elapsedMs : room.durationMinutes * 60 * 1000,
      finalScore: score,
      isPersonalBest,
      completedAtMs: completedTs,
    });
  }
}

/**
 * Authoritative Timeout Resolver:
 * Evaluates server `nowMs >= room.endsAtMs` and applies exact multiplayer tie-breakers.
 */
function evaluateTimeoutIfNeeded(store, room, nowMs = Date.now()) {
  if (room.status !== 'active' || !room.endsAtMs || nowMs < room.endsAtMs) {
    return false;
  }

  room.status = 'expired';
  room.completedAtMs = room.endsAtMs;

  if (room.mode === 'single') {
    room.winnerUid = null;
    room.isTie = false;
    room.tiedWinnerUids = [];
    room.winReason = 'single_timeout';
    recordFinalMatchResultsAndStats(store, room, room.endsAtMs);
    return true;
  }

  // Multiplayer Timeout Winner Selection:
  // 1. Highest collected key count (> 0)
  // 2. Earliest `lastKeyCollectedAtMs` server timestamp
  // 3. Identical key count & timestamp -> Tie
  const contenders = room.memberUids.map((uid) => {
    const p = store.playerProgress.get(`${room.roomId}_${uid}`) || createInitialProgress(room.roomId, uid);
    return {
      uid,
      keysCollected: p.keysCollected || 0,
      lastKeyCollectedAtMs: p.lastKeyCollectedAtMs ?? Number.MAX_SAFE_INTEGER,
    };
  });

  const maxKeys = Math.max(0, ...contenders.map((c) => c.keysCollected));
  if (maxKeys === 0) {
    room.winnerUid = null;
    room.isTie = true;
    room.tiedWinnerUids = [...room.memberUids];
    room.winReason = 'timeout_no_keys';
    room.feedEvents.unshift({
      id: `evt_${nowMs}_timeout`,
      type: 'timeout',
      message: 'TIME EXPIRED — No keys collected. Match ended in a draw.',
      timestampMs: room.endsAtMs,
    });
    recordFinalMatchResultsAndStats(store, room, room.endsAtMs);
    return true;
  }

  const topByKeys = contenders.filter((c) => c.keysCollected === maxKeys);
  if (topByKeys.length === 1) {
    const winner = topByKeys[0];
    room.winnerUid = winner.uid;
    room.isTie = false;
    room.tiedWinnerUids = [];
    room.winReason = 'timeout_highest_keys';
    const uname = room.members[winner.uid]?.username || winner.uid;
    room.feedEvents.unshift({
      id: `evt_${nowMs}_timeout_win`,
      type: 'timeout_winner',
      message: `TIME EXPIRED — @${uname} wins with ${winner.keysCollected}/5 keys!`,
      timestampMs: room.endsAtMs,
    });
  } else {
    const earliestTs = Math.min(...topByKeys.map((c) => c.lastKeyCollectedAtMs));
    const fastestTied = topByKeys.filter((c) => c.lastKeyCollectedAtMs === earliestTs);
    if (fastestTied.length === 1) {
      const winner = fastestTied[0];
      room.winnerUid = winner.uid;
      room.isTie = false;
      room.tiedWinnerUids = [];
      room.winReason = 'timeout_tiebreaker_speed';
      const uname = room.members[winner.uid]?.username || winner.uid;
      room.feedEvents.unshift({
        id: `evt_${nowMs}_timeout_tb`,
        type: 'timeout_winner',
        message: `TIME EXPIRED — @${uname} wins on fastest key tie-breaker (${winner.keysCollected}/5 keys)!`,
        timestampMs: room.endsAtMs,
      });
    } else {
      room.winnerUid = null;
      room.isTie = true;
      room.tiedWinnerUids = fastestTied.map((c) => c.uid);
      room.winReason = 'timeout_exact_tie';
      room.feedEvents.unshift({
        id: `evt_${nowMs}_timeout_tie`,
        type: 'timeout_tie',
        message: `TIME EXPIRED — Exact tie at ${maxKeys}/5 keys!`,
        timestampMs: room.endsAtMs,
      });
    }
  }

  recordFinalMatchResultsAndStats(store, room, room.endsAtMs);
  return true;
}

function assertMemberAccess(room, callerUid) {
  if (!room) {
    const err = new Error('Escape room session not found.');
    err.statusCode = 404;
    throw err;
  }
  if (!callerUid || !room.memberUids.includes(callerUid)) {
    const err = new Error('Forbidden: You are not an authorized member of this private match.');
    err.statusCode = 403;
    throw err;
  }
}

/**
 * Projects a safe, answer-free snapshot of a room for an authorized member.
 * Only exposes puzzles up to the player's unlocked `currentStage` (and NEVER any answers!).
 */
export function buildAuthorizedRoomView(store, room, callerUid, nowMs = Date.now()) {
  assertMemberAccess(room, callerUid);
  evaluateTimeoutIfNeeded(store, room, nowMs);

  const callerProg =
    store.playerProgress.get(`${room.roomId}_${callerUid}`) ||
    createInitialProgress(room.roomId, callerUid);

  // Build ranked player progress rows for Multiplayer HUD
  const players = room.memberUids
    .map((uid) => {
      const m = room.members[uid];
      const p =
        store.playerProgress.get(`${room.roomId}_${uid}`) ||
        createInitialProgress(room.roomId, uid);
      return {
        ...m,
        keysCollected: p.keysCollected,
        collectedStages: [...p.collectedStages],
        currentStage: p.currentStage,
        finalExitAvailable: p.finalExitAvailable,
        totalAttempts: p.totalAttempts,
        wrongAttempts: p.wrongAttempts,
        lastKeyCollectedAtMs: p.lastKeyCollectedAtMs,
        escapedAtMs: p.escapedAtMs,
        finalScore: p.finalScore,
      };
    })
    .sort((a, b) => {
      if (room.winnerUid === a.uid) return -1;
      if (room.winnerUid === b.uid) return 1;
      if (b.keysCollected !== a.keysCollected) return b.keysCollected - a.keysCollected;
      const aTs = a.lastKeyCollectedAtMs ?? Number.MAX_SAFE_INTEGER;
      const bTs = b.lastKeyCollectedAtMs ?? Number.MAX_SAFE_INTEGER;
      if (aTs !== bTs) return aTs - bTs;
      return (a.joinedAtMs || 0) - (b.joinedAtMs || 0);
    });

  // Only reveal public puzzle prompt for stages <= callerProg.currentStage once active (never answers!)
  const visiblePuzzles =
    room.status === 'waiting'
      ? []
      : room.puzzleIds.map((pid, idx) => {
          const stageNum = idx + 1;
          if (stageNum > callerProg.currentStage && !callerProg.collectedStages.includes(stageNum)) {
            return {
              id: pid,
              stage: stageNum,
              locked: true,
              title: `Stage 0${stageNum} — Encrypted Lock`,
            };
          }
          const secret = getServerPuzzleById(pid);
          return {
            ...toPublicPuzzle(secret),
            locked: false,
          };
        });

  const callerResult = store.results.get(`${room.roomId}_${callerUid}`) || null;

  return {
    serverNowMs: nowMs,
    room: {
      roomId: room.roomId,
      roomCode: room.roomCode,
      mode: room.mode,
      status: room.status,
      hostUid: room.hostUid,
      languageId: room.languageId,
      difficulty: room.difficulty,
      durationMinutes: room.durationMinutes,
      maxPlayers: room.maxPlayers,
      createdAtMs: room.createdAtMs,
      startedAtMs: room.startedAtMs,
      endsAtMs: room.endsAtMs,
      completedAtMs: room.completedAtMs,
      winnerUid: room.winnerUid,
      winnerUsername: room.winnerUid ? room.members[room.winnerUid]?.username || null : null,
      isTie: Boolean(room.isTie),
      tiedWinnerUids: room.tiedWinnerUids || [],
      winReason: room.winReason || null,
      feedEvents: (room.feedEvents || []).slice(0, 12),
    },
    players,
    selfProgress: {
      ...callerProg,
      submissionTimestampsMs: undefined, // internal rate-limiter state omitted
    },
    puzzles: visiblePuzzles,
    result: callerResult,
    personalStats: getOrInitUserStats(store, callerUid),
  };
}

function broadcastRoomUpdate(store, room, nowMs = Date.now()) {
  const subs = store.subscribers.get(room.roomId);
  if (!subs || subs.size === 0) return;
  for (const listener of subs) {
    try {
      listener(room, nowMs);
    } catch {
      // ignore subscriber failure
    }
  }
}

export function subscribeToRoomUpdates(store, roomId, callerUid, onView) {
  const room = store.rooms.get(roomId);
  assertMemberAccess(room, callerUid);

  if (!store.subscribers.has(roomId)) {
    store.subscribers.set(roomId, new Set());
  }
  const wrapped = (updatedRoom, ts) => {
    onView(buildAuthorizedRoomView(store, updatedRoom, callerUid, ts));
  };
  store.subscribers.get(roomId).add(wrapped);
  return () => {
    const set = store.subscribers.get(roomId);
    if (set) {
      set.delete(wrapped);
      if (set.size === 0) store.subscribers.delete(roomId);
    }
  };
}

/**
 * Start an immediate Single-Player Escape Room session.
 */
export async function startSinglePlayerEscape(
  store,
  { user, languageId = 'c', difficulty = 'medium', durationMinutes = 10, nowMs = Date.now() }
) {
  const player = sanitizePlayerIdentity(user);
  const safeLang = VALID_LANGUAGES.has(languageId) ? languageId : 'c';
  const safeDiff = VALID_DIFFICULTIES.has(difficulty) ? difficulty : 'medium';
  const safeMins = VALID_TIMERS.has(Number(durationMinutes)) ? Number(durationMinutes) : 10;

  const roomId = `esc_sp_${nowMs}_${crypto.randomUUID().slice(0, 8)}`;
  const roomCode = generateRoomCode(store);
  const puzzles = selectPuzzleSequenceForMatch({ languageId: safeLang, difficulty: safeDiff });

  const room = {
    roomId,
    roomCode,
    mode: 'single',
    status: 'active',
    hostUid: player.uid,
    languageId: safeLang,
    difficulty: safeDiff,
    durationMinutes: safeMins,
    maxPlayers: 1,
    memberUids: [player.uid],
    members: {
      [player.uid]: {
        ...player,
        isHost: true,
        isReady: true,
        joinedAtMs: nowMs,
      },
    },
    puzzleIds: puzzles.map((p) => p.id),
    createdAtMs: nowMs,
    startedAtMs: nowMs,
    endsAtMs: nowMs + safeMins * 60 * 1000,
    completedAtMs: null,
    winnerUid: null,
    isTie: false,
    tiedWinnerUids: [],
    winReason: null,
    resultsCommitted: false,
    feedEvents: [
      {
        id: `evt_${nowMs}_start`,
        type: 'match_started',
        message: 'CHAMBER SEALED — Collect all 5 keys and open the Final Exit before countdown expires.',
        timestampMs: nowMs,
      },
    ],
  };

  store.rooms.set(roomId, room);
  store.roomIdByCode.set(roomCode, roomId);
  store.playerProgress.set(`${roomId}_${player.uid}`, createInitialProgress(roomId, player.uid));

  return buildAuthorizedRoomView(store, room, player.uid, nowMs);
}

/**
 * Create a Multiplayer Escape Room Lobby (2–4 real authenticated players).
 */
export async function createMultiplayerRoom(
  store,
  { user, languageId = 'c', difficulty = 'medium', durationMinutes = 10, nowMs = Date.now() }
) {
  const host = sanitizePlayerIdentity(user);
  const safeLang = VALID_LANGUAGES.has(languageId) ? languageId : 'c';
  const safeDiff = VALID_DIFFICULTIES.has(difficulty) ? difficulty : 'medium';
  const safeMins = VALID_TIMERS.has(Number(durationMinutes)) ? Number(durationMinutes) : 10;

  const roomId = `esc_mp_${nowMs}_${crypto.randomUUID().slice(0, 8)}`;
  const roomCode = generateRoomCode(store);

  const room = {
    roomId,
    roomCode,
    mode: 'multiplayer',
    status: 'waiting',
    hostUid: host.uid,
    languageId: safeLang,
    difficulty: safeDiff,
    durationMinutes: safeMins,
    maxPlayers: 4,
    memberUids: [host.uid],
    members: {
      [host.uid]: {
        ...host,
        isHost: true,
        isReady: true,
        joinedAtMs: nowMs,
      },
    },
    puzzleIds: [],
    createdAtMs: nowMs,
    startedAtMs: null,
    endsAtMs: null,
    completedAtMs: null,
    winnerUid: null,
    isTie: false,
    tiedWinnerUids: [],
    winReason: null,
    resultsCommitted: false,
    feedEvents: [
      {
        id: `evt_${nowMs}_lobby`,
        type: 'lobby_created',
        message: `@${host.username} opened multiplayer lobby ${roomCode}.`,
        timestampMs: nowMs,
      },
    ],
  };

  store.rooms.set(roomId, room);
  store.roomIdByCode.set(roomCode, roomId);
  store.playerProgress.set(`${roomId}_${host.uid}`, createInitialProgress(roomId, host.uid));

  return buildAuthorizedRoomView(store, room, host.uid, nowMs);
}

/**
 * Join an existing Multiplayer Lobby using the 6-character shareable roomCode.
 */
export async function joinMultiplayerRoom(
  store,
  { user, roomCode, nowMs = Date.now() }
) {
  const player = sanitizePlayerIdentity(user);
  const cleanCode = String(roomCode || '').trim().toUpperCase();
  const roomId = store.roomIdByCode.get(cleanCode);
  if (!roomId || !store.rooms.has(roomId)) {
    const err = new Error(`No active escape room found for code "${cleanCode}".`);
    err.statusCode = 404;
    throw err;
  }

  return withRoomLock(store, roomId, async () => {
    const room = store.rooms.get(roomId);
    if (room.memberUids.includes(player.uid)) {
      // Re-joining an already joined room (supports page refresh / reconnect!)
      room.members[player.uid] = {
        ...room.members[player.uid],
        ...player,
        isHost: room.hostUid === player.uid,
      };
      broadcastRoomUpdate(store, room, nowMs);
      return buildAuthorizedRoomView(store, room, player.uid, nowMs);
    }

    if (room.status !== 'waiting') {
      const err = new Error('This match has already started and room membership is locked.');
      err.statusCode = 409;
      throw err;
    }

    if (room.memberUids.length >= room.maxPlayers) {
      const err = new Error(`Room ${cleanCode} is full (maximum ${room.maxPlayers} players).`);
      err.statusCode = 409;
      throw err;
    }

    room.memberUids.push(player.uid);
    room.members[player.uid] = {
      ...player,
      isHost: false,
      isReady: true,
      joinedAtMs: nowMs,
    };
    store.playerProgress.set(`${roomId}_${player.uid}`, createInitialProgress(roomId, player.uid));

    room.feedEvents.unshift({
      id: `evt_${nowMs}_join_${player.uid.slice(0, 5)}`,
      type: 'player_joined',
      message: `@${player.username} joined the escape crew (${room.memberUids.length}/${room.maxPlayers}).`,
      timestampMs: nowMs,
    });

    broadcastRoomUpdate(store, room, nowMs);
    return buildAuthorizedRoomView(store, room, player.uid, nowMs);
  });
}

/**
 * Toggle player Ready status or allow Host to update Difficulty / Language / Timer in Lobby.
 */
export async function configureMultiplayerLobby(
  store,
  { callerUid, roomId, isReady, languageId, difficulty, durationMinutes, nowMs = Date.now() }
) {
  const room = store.rooms.get(roomId);
  assertMemberAccess(room, callerUid);

  return withRoomLock(store, roomId, async () => {
    if (room.status !== 'waiting') {
      const err = new Error('Lobby configuration is frozen once the match has started.');
      err.statusCode = 409;
      throw err;
    }

    if (typeof isReady === 'boolean') {
      room.members[callerUid].isReady = room.hostUid === callerUid ? true : isReady;
    }

    if (languageId !== undefined || difficulty !== undefined || durationMinutes !== undefined) {
      if (room.hostUid !== callerUid) {
        const err = new Error('Only the room host can modify match settings.');
        err.statusCode = 403;
        throw err;
      }
      if (languageId && VALID_LANGUAGES.has(languageId)) room.languageId = languageId;
      if (difficulty && VALID_DIFFICULTIES.has(difficulty)) room.difficulty = difficulty;
      if (durationMinutes && VALID_TIMERS.has(Number(durationMinutes))) {
        room.durationMinutes = Number(durationMinutes);
      }
    }

    broadcastRoomUpdate(store, room, nowMs);
    return buildAuthorizedRoomView(store, room, callerUid, nowMs);
  });
}

/**
 * Host starts Multiplayer Match (requires 2–4 players, freezes lobby, sets authoritative server deadline).
 */
export async function startMultiplayerMatch(
  store,
  { callerUid, roomId, nowMs = Date.now() }
) {
  const room = store.rooms.get(roomId);
  assertMemberAccess(room, callerUid);

  return withRoomLock(store, roomId, async () => {
    if (room.hostUid !== callerUid) {
      const err = new Error('Only the room host can start the multiplayer match.');
      err.statusCode = 403;
      throw err;
    }
    if (room.status !== 'waiting') {
      const err = new Error('Match has already started.');
      err.statusCode = 409;
      throw err;
    }
    if (room.memberUids.length < 2 || room.memberUids.length > 4) {
      const err = new Error('Multiplayer matches require 2 to 4 players in the lobby.');
      err.statusCode = 400;
      throw err;
    }

    const puzzles = selectPuzzleSequenceForMatch({
      languageId: room.languageId,
      difficulty: room.difficulty,
    });

    room.puzzleIds = puzzles.map((p) => p.id);
    room.status = 'active';
    room.startedAtMs = nowMs;
    room.endsAtMs = nowMs + room.durationMinutes * 60 * 1000;

    for (const uid of room.memberUids) {
      store.playerProgress.set(`${roomId}_${uid}`, createInitialProgress(roomId, uid));
    }

    room.feedEvents.unshift({
      id: `evt_${nowMs}_mpstart`,
      type: 'match_started',
      message: 'ESCAPE ROOM LIVE — Race through 5 keys and open the Final Exit first!',
      timestampMs: nowMs,
    });

    broadcastRoomUpdate(store, room, nowMs);
    return buildAuthorizedRoomView(store, room, callerUid, nowMs);
  });
}

/**
 * Authoritative Stage Puzzle Submission & Atomic Key Collection.
 */
export async function submitEscapePuzzleAnswer(
  store,
  { callerUid, roomId, stage, answer, nowMs = Date.now() }
) {
  const room = store.rooms.get(roomId);
  assertMemberAccess(room, callerUid);

  return withRoomLock(store, roomId, async () => {
    if (evaluateTimeoutIfNeeded(store, room, nowMs)) {
      broadcastRoomUpdate(store, room, nowMs);
      return {
        correct: false,
        expired: true,
        error: 'Time expired before your submission could be processed.',
        view: buildAuthorizedRoomView(store, room, callerUid, nowMs),
      };
    }

    if (room.status !== 'active') {
      const err = new Error('This escape match is no longer active.');
      err.statusCode = 409;
      throw err;
    }

    const stageNum = Number(stage);
    if (!Number.isInteger(stageNum) || stageNum < 1 || stageNum > MAX_KEYS) {
      const err = new Error('Invalid puzzle stage number.');
      err.statusCode = 400;
      throw err;
    }

    const progKey = `${roomId}_${callerUid}`;
    const prog = store.playerProgress.get(progKey) || createInitialProgress(roomId, callerUid);

    // Duplicate key collection guard
    if (prog.collectedStages.includes(stageNum)) {
      return {
        correct: false,
        duplicateStage: true,
        error: `Stage 0${stageNum} key has already been collected.`,
        view: buildAuthorizedRoomView(store, room, callerUid, nowMs),
      };
    }

    // Strict sequential unlock guard
    if (stageNum !== prog.currentStage || prog.keysCollected >= MAX_KEYS) {
      const err = new Error(`Stage 0${stageNum} is locked. Solve Stage 0${prog.currentStage} first.`);
      err.statusCode = 403;
      throw err;
    }

    // Per-player burst rate limit
    prog.submissionTimestampsMs = (prog.submissionTimestampsMs || []).filter(
      (ts) => nowMs - ts < RATE_WINDOW_MS
    );
    if (prog.submissionTimestampsMs.length >= MAX_SUBMISSIONS_PER_WINDOW) {
      const err = new Error('Cooldown active: Too many rapid code attempts. Wait a few seconds.');
      err.statusCode = 429;
      throw err;
    }
    prog.submissionTimestampsMs.push(nowMs);

    const puzzleId = room.puzzleIds[stageNum - 1];
    const check = verifyServerPuzzleSubmission(puzzleId, answer);
    if (!check.valid) {
      const err = new Error(check.error || 'Invalid puzzle reference.');
      err.statusCode = 400;
      throw err;
    }

    prog.totalAttempts += 1;
    prog.attemptsByStage[stageNum] = (prog.attemptsByStage[stageNum] || 0) + 1;

    if (!check.isCorrect) {
      prog.wrongAttempts += 1;
      store.playerProgress.set(progKey, prog);
      broadcastRoomUpdate(store, room, nowMs);
      return {
        correct: false,
        keyAwarded: null,
        message: check.error || 'INCORRECT CODE — Security lock rejected the input. Re-analyze and try again.',
        view: buildAuthorizedRoomView(store, room, callerUid, nowMs),
      };
    }

    // Atomic Key Collection (Hard capped at 5 keys)
    prog.collectedStages.push(stageNum);
    prog.keysCollected = Math.min(MAX_KEYS, prog.collectedStages.length);
    prog.stageTimestampsMs[stageNum] = nowMs;
    prog.lastKeyCollectedAtMs = nowMs;

    if (prog.keysCollected >= MAX_KEYS) {
      prog.finalExitAvailable = true;
      prog.currentStage = MAX_KEYS;
    } else {
      prog.currentStage = stageNum + 1;
    }

    store.playerProgress.set(progKey, prog);

    const uname = room.members[callerUid]?.username || 'Player';
    const keyTitle = KEY_CODE_NAMES[stageNum];

    room.feedEvents.unshift({
      id: `evt_${nowMs}_k${stageNum}_${callerUid.slice(0, 5)}`,
      type: 'key_collected',
      actorUid: callerUid,
      actorUsername: uname,
      stage: stageNum,
      keysCollected: prog.keysCollected,
      message: `@${uname} FOUND KEY 0${stageNum}`,
      timestampMs: nowMs,
    });

    if (prog.keysCollected === MAX_KEYS) {
      room.feedEvents.unshift({
        id: `evt_${nowMs}_exit_${callerUid.slice(0, 5)}`,
        type: 'exit_available',
        actorUid: callerUid,
        actorUsername: uname,
        message: `FINAL EXIT AVAILABLE — @${uname} unlocked all 5 keyholes!`,
        timestampMs: nowMs,
      });
    }

    broadcastRoomUpdate(store, room, nowMs);

    return {
      correct: true,
      stageCleared: stageNum,
      keyAwarded: stageNum,
      keyLabel: `KEY ACQUIRED — 0${prog.keysCollected}/05`,
      keyName: keyTitle,
      explanation: check.explanation,
      finalExitAvailable: prog.finalExitAvailable,
      view: buildAuthorizedRoomView(store, room, callerUid, nowMs),
    };
  });
}

/**
 * Atomic Final Exit Door Interaction (`OPEN EXIT`).
 * First valid 5-key commit wins; simultaneous requests are serialized and cannot produce two winners.
 */
export async function attemptOpenFinalExit(
  store,
  { callerUid, roomId, nowMs = Date.now() }
) {
  const room = store.rooms.get(roomId);
  assertMemberAccess(room, callerUid);

  return withRoomLock(store, roomId, async () => {
    if (evaluateTimeoutIfNeeded(store, room, nowMs)) {
      broadcastRoomUpdate(store, room, nowMs);
      return {
        escaped: false,
        expired: true,
        error: 'Time expired right before the exit door could open.',
        view: buildAuthorizedRoomView(store, room, callerUid, nowMs),
      };
    }

    if (room.status === 'escaped') {
      return {
        escaped: room.winnerUid === callerUid,
        alreadyResolved: true,
        winnerUid: room.winnerUid,
        error:
          room.winnerUid === callerUid
            ? null
            : `@${room.members[room.winnerUid]?.username || 'Another player'} opened the Final Exit split-seconds earlier!`,
        view: buildAuthorizedRoomView(store, room, callerUid, nowMs),
      };
    }

    if (room.status !== 'active') {
      const err = new Error('Match is not active.');
      err.statusCode = 409;
      throw err;
    }

    const progKey = `${roomId}_${callerUid}`;
    const prog = store.playerProgress.get(progKey);
    if (!prog || prog.keysCollected < MAX_KEYS || prog.collectedStages.length < MAX_KEYS) {
      const err = new Error(
        `Final Exit Locked: ${prog?.keysCollected || 0}/5 keys collected. Collect all 5 keys first.`
      );
      err.statusCode = 403;
      throw err;
    }

    // Commit sole winner atomically
    prog.escapedAtMs = nowMs;
    store.playerProgress.set(progKey, prog);

    room.status = 'escaped';
    room.winnerUid = callerUid;
    room.isTie = false;
    room.tiedWinnerUids = [];
    room.winReason = 'door_opened';
    room.completedAtMs = nowMs;

    const uname = room.members[callerUid]?.username || 'Player';
    room.feedEvents.unshift({
      id: `evt_${nowMs}_escaped_${callerUid.slice(0, 5)}`,
      type: 'match_won',
      actorUid: callerUid,
      actorUsername: uname,
      message: `ESCAPED! @${uname} opened the Final Exit and broke free!`,
      timestampMs: nowMs,
    });

    recordFinalMatchResultsAndStats(store, room, nowMs);
    broadcastRoomUpdate(store, room, nowMs);

    return {
      escaped: true,
      winnerUid: callerUid,
      view: buildAuthorizedRoomView(store, room, callerUid, nowMs),
    };
  });
}

export async function getAuthorizedEscapeRoomSnapshot(
  store,
  { callerUid, roomId, nowMs = Date.now() }
) {
  const room = store.rooms.get(roomId);
  assertMemberAccess(room, callerUid);
  return withRoomLock(store, roomId, async () => {
    const expiredChanged = evaluateTimeoutIfNeeded(store, room, nowMs);
    if (expiredChanged) {
      broadcastRoomUpdate(store, room, nowMs);
    }
    return buildAuthorizedRoomView(store, room, callerUid, nowMs);
  });
}
