/**
 * CODE TANKS – Battle of Brains
 * AUTHORITATIVE 1v1 MULTIPLAYER MATCHMAKING, COMBAT, RECONNECTION & LEAGUE ENGINE
 *
 * Game Rules Enforced Server-Side:
 * - Modes: `quick_match`, `ranked`, `private_room`, `practice`.
 * - Both tanks start at 100 HP.
 * - Both players receive the EXACT SAME coding challenge simultaneously.
 * - Only when 100% of public + hidden test cases pass (`evaluateTankChallengeOnServer`) does the
 *   player's tank automatically fire a plasma projectile dealing 25 HP damage!
 * - Serialized per-match atomic lock + trusted server timestamps (`nowMs`) determine who solved
 *   the current round first — client timestamps and client "I won" claims are never trusted.
 * - Enforces a 4.0s weapon reload cooldown after each successful attack.
 * - First tank to reduce opponent HP to 0 wins (`100 -> 75 -> 50 -> 25 -> 0`).
 * - Ranked League system: Bronze, Silver, Gold, Platinum, Diamond with ELO rating updates,
 *   global leaderboard, reconnection tracking, and rematch negotiation.
 */

import crypto from 'node:crypto';
import {
  SERVER_TANK_CHALLENGES,
  getServerTankChallengeById,
  selectTankBattleChallengeSequence,
  toPublicTankChallenge,
} from './codeTanksChallenges.js';
import {
  getSandboxCapabilities,
  runIsolatedProgram,
  evaluateTankChallengeOnServer,
} from './codeTanksSandboxEvaluator.js';

export const TANK_INITIAL_HP = 100;
export const TANK_ATTACK_DAMAGE = 25;
export const TANK_ATTACK_COOLDOWN_MS = 4000;
export const TANK_COUNTDOWN_DURATION_MS = 3200; // 3..2..1..FIGHT!
export const TANK_MATCH_DURATION_MS = 12 * 60 * 1000; // 12-minute arena timer
export const TANK_DISCONNECT_STALE_MS = 25_000;

export const TANK_LEAGUES = Object.freeze([
  { id: 'diamond', name: 'Diamond', minRp: 1750, icon: '💎', color: 'cyan' },
  { id: 'platinum', name: 'Platinum', minRp: 1500, icon: '💠', color: 'blue' },
  { id: 'gold', name: 'Gold', minRp: 1300, icon: '🥇', color: 'amber' },
  { id: 'silver', name: 'Silver', minRp: 1100, icon: '🥈', color: 'slate' },
  { id: 'bronze', name: 'Bronze', minRp: 0, icon: '🥉', color: 'orange' },
]);

const ROOM_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function getTankLeagueForRp(rp = 1000) {
  const score = Math.max(0, Number(rp) || 0);
  return TANK_LEAGUES.find((l) => score >= l.minRp) || TANK_LEAGUES[TANK_LEAGUES.length - 1];
}

export function computeEloDelta(ratingA = 1000, ratingB = 1000, scoreA = 1, kFactor = 32) {
  const expectedA = 1 / (1 + Math.pow(10, (ratingB - ratingA) / 400));
  return Math.round(kFactor * (scoreA - expectedA));
}

export function createEmptyCodeTanksStore() {
  return {
    matches: new Map(), // matchId -> match
    matchIdByCode: new Map(), // roomCode -> matchId
    activeMatchByUid: new Map(), // uid -> matchId
    queues: {
      quick_match: [], // [{ player, difficulty, queuedAtMs }]
      ranked: [], // [{ player, difficulty, queuedAtMs }]
    },
    profiles: new Map(), // uid -> { uid, username, avatarType, avatarId, avatarEmoji, avatarPhotoUrl, wins, losses, draws, rankingPoints, problemsSolved, shotsFired, damageDealt }
    locks: new Map(), // matchId -> Promise
    subscribers: new Map(), // matchId -> Set<(match, ts) => void>
  };
}

export const defaultCodeTanksStore = createEmptyCodeTanksStore();

function withMatchLock(store, matchId, task) {
  const prev = store.locks.get(matchId) || Promise.resolve();
  let release;
  const curr = new Promise((resolve) => {
    release = resolve;
  });
  const chained = prev.then(() => curr);
  store.locks.set(matchId, chained);

  return prev
    .then(() => task())
    .finally(() => {
      release();
      if (store.locks.get(matchId) === chained) {
        store.locks.delete(matchId);
      }
    });
}

function generateBattleRoomCode(store) {
  for (let i = 0; i < 40; i += 1) {
    let code = '';
    for (let j = 0; j < 6; j += 1) {
      code += ROOM_ALPHABET[crypto.randomInt(0, ROOM_ALPHABET.length)];
    }
    if (!store.matchIdByCode.has(code)) return code;
  }
  return `TK${Date.now().toString(36).toUpperCase().slice(-4)}`;
}

function sanitizeCommander(user = {}) {
  const uid = String(user.uid || user.userId || '').trim();
  if (!uid) {
    const err = new Error('Authentication required.');
    err.statusCode = 401;
    throw err;
  }
  const username =
    String(user.username || user.displayName || `cmdr_${uid.slice(0, 6)}`)
      .trim()
      .slice(0, 32) || 'commander';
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

export function getOrInitCommanderProfile(store, user) {
  const cmdr = typeof user === 'string' ? { uid: user, username: `cmdr_${user.slice(0, 6)}` } : sanitizeCommander(user);
  if (!store.profiles.has(cmdr.uid)) {
    const initial = {
      ...cmdr,
      wins: 0,
      losses: 0,
      draws: 0,
      rankingPoints: 1000,
      league: getTankLeagueForRp(1000),
      problemsSolved: 0,
      shotsFired: 0,
      damageDealt: 0,
      updatedAtMs: Date.now(),
    };
    store.profiles.set(cmdr.uid, initial);
    return { ...initial };
  }
  const existing = store.profiles.get(cmdr.uid);
  const merged = {
    ...existing,
    username: cmdr.username || existing.username,
    displayName: cmdr.displayName || existing.displayName,
    avatarType: cmdr.avatarType || existing.avatarType,
    avatarId: cmdr.avatarId || existing.avatarId,
    avatarEmoji: cmdr.avatarEmoji || existing.avatarEmoji,
    avatarPhotoUrl: cmdr.avatarPhotoUrl ?? existing.avatarPhotoUrl,
    league: getTankLeagueForRp(existing.rankingPoints),
  };
  store.profiles.set(cmdr.uid, merged);
  return { ...merged };
}

export function getCodeTanksLeaderboard(store, limit = 50) {
  const entries = Array.from(store.profiles.values())
    .map((p) => {
      const totalMatches = (p.wins || 0) + (p.losses || 0) + (p.draws || 0);
      const winRate = totalMatches > 0 ? Math.round(((p.wins || 0) / totalMatches) * 100) : 0;
      const league = getTankLeagueForRp(p.rankingPoints);
      return {
        uid: p.uid,
        username: p.username,
        displayName: p.displayName,
        avatarType: p.avatarType,
        avatarId: p.avatarId,
        avatarEmoji: p.avatarEmoji,
        avatarPhotoUrl: p.avatarPhotoUrl,
        wins: p.wins || 0,
        losses: p.losses || 0,
        draws: p.draws || 0,
        totalMatches,
        winRate,
        rankingPoints: p.rankingPoints ?? 1000,
        leagueId: league.id,
        leagueName: league.name,
        leagueIcon: league.icon,
        problemsSolved: p.problemsSolved || 0,
        damageDealt: p.damageDealt || 0,
      };
    })
    .sort((a, b) => {
      if (b.rankingPoints !== a.rankingPoints) return b.rankingPoints - a.rankingPoints;
      if (b.wins !== a.wins) return b.wins - a.wins;
      return b.damageDealt - a.damageDealt;
    })
    .slice(0, limit)
    .map((entry, idx) => ({ ...entry, rank: idx + 1 }));

  return entries;
}

function createTankCombatant(commander, slot, nowMs) {
  return {
    ...commander,
    slot, // 1 (Left Neon Cyan/Blue) or 2 (Right Neon Red/Orange)
    hp: TANK_INITIAL_HP,
    maxHp: TANK_INITIAL_HP,
    shotsHit: 0,
    wrongSubmissions: 0,
    cooldownUntilMs: 0,
    lastHitAtMs: null,
    lastSeenAtMs: nowMs,
    connected: true,
    rematchRequested: false,
  };
}

function commitMatchCompletion(store, match, { winnerUid, loserUid, isDraw = false, winReason, nowMs }) {
  if (match.resultsCommitted) return;
  match.resultsCommitted = true;
  match.status = 'completed';
  match.completedAtMs = nowMs;
  match.winnerUid = winnerUid || null;
  match.loserUid = loserUid || null;
  match.isDraw = Boolean(isDraw);
  match.winReason = winReason;

  // Clear active match pointers so players can queue freely next match
  for (const uid of match.memberUids) {
    if (store.activeMatchByUid.get(uid) === match.matchId) {
      store.activeMatchByUid.delete(uid);
    }
  }

  // Practice mode updates problemsSolved/shotsFired without inflating PvP win/loss/RP rankings
  if (match.mode === 'practice') {
    const p1 = match.tanks[1];
    const prof = getOrInitCommanderProfile(store, p1);
    prof.problemsSolved += p1.shotsHit;
    prof.shotsFired += p1.shotsHit;
    prof.damageDealt += p1.shotsHit * TANK_ATTACK_DAMAGE;
    prof.updatedAtMs = nowMs;
    store.profiles.set(p1.uid, prof);
    match.ratingChanges = { [p1.uid]: 0 };
    return;
  }

  const t1 = match.tanks[1];
  const t2 = match.tanks[2];
  if (!t1 || !t2) return;

  const prof1 = getOrInitCommanderProfile(store, t1);
  const prof2 = getOrInitCommanderProfile(store, t2);

  let delta1 = 0;
  let delta2 = 0;

  if (isDraw) {
    prof1.draws += 1;
    prof2.draws += 1;
    if (match.mode === 'ranked') {
      delta1 = computeEloDelta(prof1.rankingPoints, prof2.rankingPoints, 0.5);
      delta2 = -delta1;
    }
  } else if (winnerUid === t1.uid) {
    prof1.wins += 1;
    prof2.losses += 1;
    const k = match.mode === 'ranked' ? 32 : 14;
    delta1 = Math.max(8, computeEloDelta(prof1.rankingPoints, prof2.rankingPoints, 1, k));
    delta2 = -Math.min(prof2.rankingPoints, Math.max(6, Math.round(delta1 * 0.85)));
  } else if (winnerUid === t2.uid) {
    prof2.wins += 1;
    prof1.losses += 1;
    const k = match.mode === 'ranked' ? 32 : 14;
    delta2 = Math.max(8, computeEloDelta(prof2.rankingPoints, prof1.rankingPoints, 1, k));
    delta1 = -Math.min(prof1.rankingPoints, Math.max(6, Math.round(delta2 * 0.85)));
  }

  prof1.rankingPoints = Math.max(0, prof1.rankingPoints + delta1);
  prof2.rankingPoints = Math.max(0, prof2.rankingPoints + delta2);
  prof1.league = getTankLeagueForRp(prof1.rankingPoints);
  prof2.league = getTankLeagueForRp(prof2.rankingPoints);

  prof1.problemsSolved += t1.shotsHit;
  prof1.shotsFired += t1.shotsHit;
  prof1.damageDealt += t1.shotsHit * TANK_ATTACK_DAMAGE;

  prof2.problemsSolved += t2.shotsHit;
  prof2.shotsFired += t2.shotsHit;
  prof2.damageDealt += t2.shotsHit * TANK_ATTACK_DAMAGE;

  store.profiles.set(t1.uid, prof1);
  store.profiles.set(t2.uid, prof2);

  match.ratingChanges = {
    [t1.uid]: delta1,
    [t2.uid]: delta2,
  };
}

function evaluateLifecycleTransitions(store, match, nowMs = Date.now()) {
  let changed = false;

  // Transition 3..2..1 countdown -> active battle
  if (match.status === 'countdown' && match.battleStartsAtMs && nowMs >= match.battleStartsAtMs) {
    match.status = 'active';
    changed = true;
  }

  // Update player connection heartbeat status
  for (const slot of [1, 2]) {
    const tank = match.tanks[slot];
    if (tank && !tank.isPracticeDrone) {
      const isOnline = nowMs - (tank.lastSeenAtMs || nowMs) < TANK_DISCONNECT_STALE_MS;
      if (tank.connected !== isOnline) {
        tank.connected = isOnline;
        changed = true;
      }
    }
  }

  // Authoritative Match Timer Expiration
  if (
    (match.status === 'active' || match.status === 'countdown') &&
    match.endsAtMs &&
    nowMs >= match.endsAtMs
  ) {
    const t1 = match.tanks[1];
    const t2 = match.tanks[2];
    if (t1.hp > t2.hp) {
      commitMatchCompletion(store, match, {
        winnerUid: t1.uid,
        loserUid: t2.uid,
        winReason: 'timeout_higher_hp',
        nowMs: match.endsAtMs,
      });
    } else if (t2.hp > t1.hp && !t2.isPracticeDrone) {
      commitMatchCompletion(store, match, {
        winnerUid: t2.uid,
        loserUid: t1.uid,
        winReason: 'timeout_higher_hp',
        nowMs: match.endsAtMs,
      });
    } else if (match.mode === 'practice') {
      commitMatchCompletion(store, match, {
        winnerUid: null,
        loserUid: t1.uid,
        winReason: 'practice_timeout',
        nowMs: match.endsAtMs,
      });
    } else {
      const ts1 = t1.lastHitAtMs ?? Number.MAX_SAFE_INTEGER;
      const ts2 = t2.lastHitAtMs ?? Number.MAX_SAFE_INTEGER;
      if (ts1 < ts2) {
        commitMatchCompletion(store, match, {
          winnerUid: t1.uid,
          loserUid: t2.uid,
          winReason: 'timeout_faster_strike',
          nowMs: match.endsAtMs,
        });
      } else if (ts2 < ts1) {
        commitMatchCompletion(store, match, {
          winnerUid: t2.uid,
          loserUid: t1.uid,
          winReason: 'timeout_faster_strike',
          nowMs: match.endsAtMs,
        });
      } else {
        commitMatchCompletion(store, match, {
          winnerUid: null,
          loserUid: null,
          isDraw: true,
          winReason: 'timeout_draw',
          nowMs: match.endsAtMs,
        });
      }
    }
    changed = true;
  }

  return changed;
}

function broadcastMatch(store, match, nowMs = Date.now()) {
  const subs = store.subscribers.get(match.matchId);
  if (!subs || subs.size === 0) return;
  for (const fn of subs) {
    try {
      fn(match, nowMs);
    } catch {
      // ignore subscriber failure
    }
  }
}

function assertBattleParticipant(match, callerUid) {
  if (!match) {
    const err = new Error('Battle match not found.');
    err.statusCode = 404;
    throw err;
  }
  if (!callerUid || !match.memberUids.includes(callerUid)) {
    const err = new Error('Forbidden: You are not a combatant in this 1v1 battle.');
    err.statusCode = 403;
    throw err;
  }
}

export function buildAuthorizedTankMatchView(store, match, callerUid, nowMs = Date.now(), env = process.env) {
  assertBattleParticipant(match, callerUid);
  evaluateLifecycleTransitions(store, match, nowMs);

  // Refresh caller heartbeat
  for (const slot of [1, 2]) {
    if (match.tanks[slot]?.uid === callerUid) {
      match.tanks[slot].lastSeenAtMs = nowMs;
      match.tanks[slot].connected = true;
    }
  }

  const activeChallengeId = match.challengeIds[match.currentRound] || match.challengeIds[0];
  const challengeSecret = activeChallengeId ? getServerTankChallengeById(activeChallengeId) : null;
  const callerSlot = match.tanks[1]?.uid === callerUid ? 1 : 2;

  return {
    serverNowMs: nowMs,
    sandbox: getSandboxCapabilities(env),
    match: {
      matchId: match.matchId,
      roomCode: match.roomCode,
      mode: match.mode,
      status: match.status, // 'waiting' | 'countdown' | 'active' | 'completed'
      difficulty: match.difficulty,
      currentRound: match.currentRound + 1,
      createdAtMs: match.createdAtMs,
      battleStartsAtMs: match.battleStartsAtMs,
      endsAtMs: match.endsAtMs,
      completedAtMs: match.completedAtMs,
      winnerUid: match.winnerUid,
      loserUid: match.loserUid,
      isDraw: Boolean(match.isDraw),
      winReason: match.winReason,
      ratingChanges: match.ratingChanges || {},
      rematchMatchId: match.rematchMatchId || null,
      lastAttack: match.lastAttack || null,
      combatLog: (match.combatLog || []).slice(0, 12),
    },
    callerSlot,
    tanks: {
      1: match.tanks[1] ? { ...match.tanks[1] } : null,
      2: match.tanks[2] ? { ...match.tanks[2] } : null,
    },
    challenge:
      match.status === 'waiting' ? null : toPublicTankChallenge(challengeSecret),
    commanderProfile: getOrInitCommanderProfile(store, callerUid),
  };
}

export function subscribeToTankMatch(store, matchId, callerUid, onView, env = process.env) {
  const match = store.matches.get(matchId);
  assertBattleParticipant(match, callerUid);

  if (!store.subscribers.has(matchId)) {
    store.subscribers.set(matchId, new Set());
  }
  const listener = (updatedMatch, ts) => {
    onView(buildAuthorizedTankMatchView(store, updatedMatch, callerUid, ts, env));
  };
  store.subscribers.get(matchId).add(listener);
  return () => {
    const set = store.subscribers.get(matchId);
    if (set) {
      set.delete(listener);
      if (set.size === 0) store.subscribers.delete(matchId);
    }
  };
}

function initializeTwoPlayerArena(store, { mode, difficulty, player1, player2, existingCode = null, nowMs = Date.now() }) {
  const safeDiff = ['easy', 'medium', 'hard'].includes(difficulty) ? difficulty : 'easy';
  const matchId = `ct_${mode}_${nowMs}_${crypto.randomUUID().slice(0, 8)}`;
  const roomCode = existingCode || generateBattleRoomCode(store);
  const challenges = selectTankBattleChallengeSequence(safeDiff, 8);

  const battleStartsAtMs = nowMs + TANK_COUNTDOWN_DURATION_MS;
  const endsAtMs = battleStartsAtMs + TANK_MATCH_DURATION_MS;

  const match = {
    matchId,
    roomCode,
    mode,
    status: 'countdown',
    difficulty: safeDiff,
    memberUids: [player1.uid, player2.uid].filter(Boolean),
    tanks: {
      1: createTankCombatant(player1, 1, nowMs),
      2: player2.isPracticeDrone
        ? {
            uid: 'cyber_target_drone',
            username: 'ARMORED_DRONE_MK4',
            displayName: 'Target Range Drone Mk-IV',
            avatarType: 'preset',
            avatarId: 'astro-bot',
            avatarEmoji: '🤖',
            slot: 2,
            hp: TANK_INITIAL_HP,
            maxHp: TANK_INITIAL_HP,
            shotsHit: 0,
            wrongSubmissions: 0,
            cooldownUntilMs: 0,
            lastHitAtMs: null,
            lastSeenAtMs: nowMs,
            connected: true,
            isPracticeDrone: true,
          }
        : createTankCombatant(player2, 2, nowMs),
    },
    challengeIds: challenges.map((c) => c.id),
    currentRound: 0,
    createdAtMs: nowMs,
    battleStartsAtMs,
    endsAtMs,
    completedAtMs: null,
    winnerUid: null,
    loserUid: null,
    isDraw: false,
    winReason: null,
    resultsCommitted: false,
    ratingChanges: {},
    rematchMatchId: null,
    lastAttack: null,
    combatLog: [
      {
        id: `log_${nowMs}_init`,
        type: 'opponent_found',
        message: player2.isPracticeDrone
          ? 'PRACTICE RANGE ENGAGED — Solve coding targets to fire 25-HP plasma rounds!'
          : `OPPONENT FOUND — @${player1.username} vs @${player2.username}! Battle begins in 3... 2... 1...`,
        timestampMs: nowMs,
      },
    ],
  };

  store.matches.set(matchId, match);
  store.matchIdByCode.set(roomCode, matchId);
  store.activeMatchByUid.set(player1.uid, matchId);
  if (!player2.isPracticeDrone) {
    store.activeMatchByUid.set(player2.uid, matchId);
  }
  return match;
}

/**
 * 1. Quick Match & Ranked Battle Real-Time Matchmaking Queue
 */
export function enqueueOrPollMatchmaking(
  store,
  { user, mode = 'quick_match', difficulty = 'easy', nowMs = Date.now(), env = process.env }
) {
  const queueMode = mode === 'ranked' ? 'ranked' : 'quick_match';
  const commander = sanitizeCommander(user);
  getOrInitCommanderProfile(store, commander);

  // Check if player was already paired into an active match by another queued opponent!
  const existingMatchId = store.activeMatchByUid.get(commander.uid);
  if (existingMatchId && store.matches.has(existingMatchId)) {
    const existingMatch = store.matches.get(existingMatchId);
    if (existingMatch.status !== 'completed') {
      return {
        status: 'matched',
        view: buildAuthorizedTankMatchView(store, existingMatch, commander.uid, nowMs, env),
      };
    }
  }

  const queue = store.queues[queueMode];
  // Prune stale queue entries (> 45s without poll)
  store.queues[queueMode] = queue.filter(
    (entry) => nowMs - entry.lastPolledAtMs < 45_000
  );

  // Look for a waiting real opponent
  const opponentIdx = store.queues[queueMode].findIndex(
    (entry) => entry.player.uid !== commander.uid
  );

  if (opponentIdx >= 0) {
    const [opponentEntry] = store.queues[queueMode].splice(opponentIdx, 1);
    // Remove caller if also queued
    store.queues[queueMode] = store.queues[queueMode].filter(
      (e) => e.player.uid !== commander.uid
    );

    const chosenDifficulty = queueMode === 'ranked' ? 'medium' : opponentEntry.difficulty || difficulty;
    const match = initializeTwoPlayerArena(store, {
      mode: queueMode,
      difficulty: chosenDifficulty,
      player1: opponentEntry.player,
      player2: commander,
      nowMs,
    });

    broadcastMatch(store, match, nowMs);
    return {
      status: 'matched',
      view: buildAuthorizedTankMatchView(store, match, commander.uid, nowMs, env),
    };
  }

  // Otherwise enqueue / refresh caller in matchmaking queue
  const selfEntry = store.queues[queueMode].find((e) => e.player.uid === commander.uid);
  if (selfEntry) {
    selfEntry.lastPolledAtMs = nowMs;
  } else {
    store.queues[queueMode].push({
      player: commander,
      difficulty,
      queuedAtMs: nowMs,
      lastPolledAtMs: nowMs,
    });
  }

  return {
    status: 'searching',
    mode: queueMode,
    queueSize: store.queues[queueMode].length,
    serverNowMs: nowMs,
  };
}

export function cancelMatchmakingQueue(store, uid) {
  store.queues.quick_match = store.queues.quick_match.filter((e) => e.player.uid !== uid);
  store.queues.ranked = store.queues.ranked.filter((e) => e.player.uid !== uid);
  return { cancelled: true };
}

/**
 * 2. Practice Mode (Solo Coding Tank Target Range — 0 fake multiplayer claims)
 */
export function startPracticeTankMatch(
  store,
  { user, difficulty = 'easy', nowMs = Date.now(), env = process.env }
) {
  const commander = sanitizeCommander(user);
  getOrInitCommanderProfile(store, commander);
  cancelMatchmakingQueue(store, commander.uid);

  const match = initializeTwoPlayerArena(store, {
    mode: 'practice',
    difficulty,
    player1: commander,
    player2: { uid: 'cyber_target_drone', isPracticeDrone: true },
    nowMs,
  });
  // Practice skips 3s matchmaking wait so player can code immediately after short intro
  match.battleStartsAtMs = nowMs;
  match.status = 'active';

  return buildAuthorizedTankMatchView(store, match, commander.uid, nowMs, env);
}

/**
 * 3. Create & Join Private 1v1 Battle Room
 */
export function createPrivateTankRoom(
  store,
  { user, difficulty = 'easy', nowMs = Date.now(), env = process.env }
) {
  const host = sanitizeCommander(user);
  getOrInitCommanderProfile(store, host);
  cancelMatchmakingQueue(store, host.uid);

  const safeDiff = ['easy', 'medium', 'hard'].includes(difficulty) ? difficulty : 'easy';
  const matchId = `ct_priv_${nowMs}_${crypto.randomUUID().slice(0, 8)}`;
  const roomCode = generateBattleRoomCode(store);
  const challenges = selectTankBattleChallengeSequence(safeDiff, 8);

  const match = {
    matchId,
    roomCode,
    mode: 'private_room',
    status: 'waiting',
    difficulty: safeDiff,
    memberUids: [host.uid],
    tanks: {
      1: createTankCombatant(host, 1, nowMs),
      2: null,
    },
    challengeIds: challenges.map((c) => c.id),
    currentRound: 0,
    createdAtMs: nowMs,
    battleStartsAtMs: null,
    endsAtMs: null,
    completedAtMs: null,
    winnerUid: null,
    loserUid: null,
    isDraw: false,
    winReason: null,
    resultsCommitted: false,
    ratingChanges: {},
    rematchMatchId: null,
    lastAttack: null,
    combatLog: [
      {
        id: `log_${nowMs}_priv`,
        type: 'room_created',
        message: `Private Battle Room ${roomCode} created by @${host.username}. Waiting for challenger...`,
        timestampMs: nowMs,
      },
    ],
  };

  store.matches.set(matchId, match);
  store.matchIdByCode.set(roomCode, matchId);
  store.activeMatchByUid.set(host.uid, matchId);

  return buildAuthorizedTankMatchView(store, match, host.uid, nowMs, env);
}

export async function joinPrivateTankRoom(
  store,
  { user, roomCode, nowMs = Date.now(), env = process.env }
) {
  const challenger = sanitizeCommander(user);
  getOrInitCommanderProfile(store, challenger);
  const cleanCode = String(roomCode || '').trim().toUpperCase();
  const matchId = store.matchIdByCode.get(cleanCode);
  if (!matchId || !store.matches.has(matchId)) {
    const err = new Error(`Private battle room "${cleanCode}" was not found.`);
    err.statusCode = 404;
    throw err;
  }

  return withMatchLock(store, matchId, async () => {
    const match = store.matches.get(matchId);
    if (match.memberUids.includes(challenger.uid)) {
      return buildAuthorizedTankMatchView(store, match, challenger.uid, nowMs, env);
    }
    if (match.status !== 'waiting' || match.tanks[2]) {
      const err = new Error(`Room ${cleanCode} already has two commanders locked in battle.`);
      err.statusCode = 409;
      throw err;
    }

    match.memberUids.push(challenger.uid);
    match.tanks[2] = createTankCombatant(challenger, 2, nowMs);
    match.status = 'countdown';
    match.battleStartsAtMs = nowMs + TANK_COUNTDOWN_DURATION_MS;
    match.endsAtMs = match.battleStartsAtMs + TANK_MATCH_DURATION_MS;
    store.activeMatchByUid.set(challenger.uid, matchId);

    match.combatLog.unshift({
      id: `log_${nowMs}_joined`,
      type: 'opponent_found',
      message: `OPPONENT FOUND — @${challenger.username} entered the arena! Countdown engaged (3... 2... 1...)!`,
      timestampMs: nowMs,
    });

    broadcastMatch(store, match, nowMs);
    return buildAuthorizedTankMatchView(store, match, challenger.uid, nowMs, env);
  });
}

/**
 * 4. Run Code Against Sample / Custom Input (Does NOT fire tank or reveal hidden tests)
 */
export async function runTankEditorCode(
  store,
  { callerUid, matchId, language, sourceCode, stdin, env = process.env, fetchImpl = fetch }
) {
  const match = store.matches.get(matchId);
  assertBattleParticipant(match, callerUid);

  const challengeId = match.challengeIds[match.currentRound];
  const challenge = getServerTankChallengeById(challengeId);
  const inputToUse = stdin !== undefined && stdin !== null ? String(stdin) : challenge?.sampleInput || '';

  return runIsolatedProgram(
    { language, sourceCode, stdin: inputToUse },
    { env, fetchImpl }
  );
}

/**
 * 5. Authoritative Solution Submission & Automatic Tank Cannon Attack
 *
 * - Evaluates ALL public + hidden test cases in the isolated sandbox.
 * - Uses serialized per-match lock + trusted server timestamps (`nowMs`) to determine
 *   who solved the current round first.
 * - Enforces 4s reload cooldown, deals 25 HP damage, advances both tanks to the next
 *   coding problem simultaneously, and declares Victory at 0 HP!
 */
export async function submitTankSolutionAndAttack(
  store,
  { callerUid, matchId, challengeId, language, sourceCode, nowMs = undefined, env = process.env, fetchImpl = fetch }
) {
  const match = store.matches.get(matchId);
  assertBattleParticipant(match, callerUid);

  const preCheckNow = typeof nowMs === 'number' ? nowMs : Date.now();
  evaluateLifecycleTransitions(store, match, preCheckNow);
  if (match.status === 'countdown' && preCheckNow < match.battleStartsAtMs) {
    const err = new Error('Weapons locked during 3..2..1 arena countdown!');
    err.statusCode = 409;
    throw err;
  }
  if (match.status !== 'active') {
    const err = new Error('Battle match has already concluded.');
    err.statusCode = 409;
    throw err;
  }

  const attackerSlot = match.tanks[1]?.uid === callerUid ? 1 : 2;
  const attackerPre = match.tanks[attackerSlot];
  if (attackerPre.cooldownUntilMs && preCheckNow < attackerPre.cooldownUntilMs) {
    const remSec = ((attackerPre.cooldownUntilMs - preCheckNow) / 1000).toFixed(1);
    const err = new Error(`Plasma cannon reloading (${remSec}s cooldown remaining).`);
    err.statusCode = 429;
    throw err;
  }

  const expectedChallengeId = match.challengeIds[match.currentRound];
  const challenge = getServerTankChallengeById(expectedChallengeId);
  if (challengeId && challengeId !== expectedChallengeId) {
    return {
      attackFired: false,
      roundAlreadyClaimed: true,
      message: 'Opponent solved that round moments earlier! Target updated to the next coding problem.',
      evaluation: null,
      view: buildAuthorizedTankMatchView(store, match, callerUid, preCheckNow, env),
    };
  }

  // Execute code in isolated sandbox outside the match mutex so the event loop stays non-blocking,
  // then acquire atomic match lock to verify round ownership & commit damage with trusted server timestamp!
  const evaluation = await evaluateTankChallengeOnServer(
    { challenge, language, sourceCode },
    { env, fetchImpl }
  );

  if (evaluation.statusCode !== 200) {
    const err = new Error(evaluation.error || 'Code sandbox unavailable.');
    err.statusCode = evaluation.statusCode || 503;
    throw err;
  }

  const effectiveNow = typeof nowMs === 'number' ? nowMs : Date.now();

  return withMatchLock(store, matchId, async () => {
    evaluateLifecycleTransitions(store, match, effectiveNow);

    if (match.status !== 'active') {
      return {
        attackFired: false,
        matchEnded: true,
        evaluation,
        view: buildAuthorizedTankMatchView(store, match, callerUid, effectiveNow, env),
      };
    }

    const attacker = match.tanks[attackerSlot];
    const defenderSlot = attackerSlot === 1 ? 2 : 1;
    const defender = match.tanks[defenderSlot];

    // Check if the opponent already claimed this round while our sandbox was running!
    if (match.challengeIds[match.currentRound] !== challenge.id) {
      return {
        attackFired: false,
        roundAlreadyClaimed: true,
        message: `@${defender.username} solved "${challenge.title}" split-seconds earlier! Next problem loaded.`,
        evaluation,
        view: buildAuthorizedTankMatchView(store, match, callerUid, effectiveNow, env),
      };
    }

    // Wrong answer / failed test cases -> NO attack fired, 0 damage!
    if (!evaluation.allPassed) {
      attacker.wrongSubmissions += 1;
      broadcastMatch(store, match, effectiveNow);
      return {
        attackFired: false,
        damageDealt: 0,
        message: evaluation.compileError
          ? 'Compilation Error — Weapon failed to charge. Fix syntax and resubmit!'
          : `Test Cases Failed (${evaluation.passedCount}/${evaluation.totalCount}) — All public & hidden tests must pass to fire!`,
        evaluation,
        view: buildAuthorizedTankMatchView(store, match, callerUid, effectiveNow, env),
      };
    }

    // ALL PUBLIC & HIDDEN TEST CASES PASSED! Fire automatic 25-HP plasma projectile!
    const hpBefore = defender.hp;
    const hpAfter = Math.max(0, defender.hp - TANK_ATTACK_DAMAGE);
    defender.hp = hpAfter;

    attacker.shotsHit += 1;
    attacker.lastHitAtMs = effectiveNow;
    attacker.cooldownUntilMs = effectiveNow + TANK_ATTACK_COOLDOWN_MS;

    const attackEvent = {
      attackId: `atk_${effectiveNow}_${attackerSlot}_${match.currentRound + 1}`,
      roundNumber: match.currentRound + 1,
      challengeId: challenge.id,
      challengeTitle: challenge.title,
      attackerUid: attacker.uid,
      attackerUsername: attacker.username,
      attackerSlot,
      defenderUid: defender.uid,
      defenderUsername: defender.username,
      defenderSlot,
      damage: TANK_ATTACK_DAMAGE,
      defenderHpBefore: hpBefore,
      defenderHpAfter: hpAfter,
      destroyed: hpAfter === 0,
      language,
      firedAtMs: effectiveNow,
    };

    match.lastAttack = attackEvent;
    match.combatLog.unshift({
      id: attackEvent.attackId,
      type: hpAfter === 0 ? 'tank_destroyed' : 'direct_hit',
      message:
        hpAfter === 0
          ? `CRITICAL HIT! @${attacker.username} solved "${challenge.title}" (-${TANK_ATTACK_DAMAGE} HP) and DESTROYED @${defender.username}'s tank!`
          : `DIRECT HIT! @${attacker.username} solved "${challenge.title}" and blasted @${defender.username} for -${TANK_ATTACK_DAMAGE} HP (${hpAfter} HP left)!`,
      timestampMs: effectiveNow,
    });

    if (hpAfter === 0) {
      commitMatchCompletion(store, match, {
        winnerUid: attacker.uid,
        loserUid: defender.uid,
        winReason: 'tank_destroyed',
        nowMs: effectiveNow,
      });
    } else {
      // Advance BOTH commanders simultaneously to the next challenge!
      const nextRoundIdx = match.currentRound + 1;
      if (nextRoundIdx >= match.challengeIds.length) {
        match.challengeIds.push(
          SERVER_TANK_CHALLENGES[nextRoundIdx % SERVER_TANK_CHALLENGES.length].id
        );
      }
      match.currentRound = nextRoundIdx;
    }

    broadcastMatch(store, match, effectiveNow);

    return {
      attackFired: true,
      damageDealt: TANK_ATTACK_DAMAGE,
      attackEvent,
      evaluation,
      view: buildAuthorizedTankMatchView(store, match, callerUid, effectiveNow, env),
    };
  });
}

/**
 * 6. Forfeit / Rematch & Snapshot Sync
 */
export async function forfeitTankMatch(store, { callerUid, matchId, nowMs = Date.now(), env = process.env }) {
  const match = store.matches.get(matchId);
  assertBattleParticipant(match, callerUid);

  return withMatchLock(store, matchId, async () => {
    if (match.status === 'waiting') {
      match.status = 'completed';
      match.winReason = 'cancelled';
      store.activeMatchByUid.delete(callerUid);
      return { forfeited: true };
    }
    if (match.status !== 'completed') {
      const otherSlot = match.tanks[1]?.uid === callerUid ? 2 : 1;
      const other = match.tanks[otherSlot];
      commitMatchCompletion(store, match, {
        winnerUid: other && !other.isPracticeDrone ? other.uid : null,
        loserUid: callerUid,
        winReason: 'opponent_forfeit',
        nowMs,
      });
      match.combatLog.unshift({
        id: `log_${nowMs}_forfeit`,
        type: 'forfeit',
        message: `@${match.tanks[otherSlot === 1 ? 2 : 1]?.username || 'Commander'} retreated from the arena.`,
        timestampMs: nowMs,
      });
      broadcastMatch(store, match, nowMs);
    }
    return buildAuthorizedTankMatchView(store, match, callerUid, nowMs, env);
  });
}

export async function requestTankRematch(store, { callerUid, matchId, nowMs = Date.now(), env = process.env }) {
  const match = store.matches.get(matchId);
  assertBattleParticipant(match, callerUid);

  return withMatchLock(store, matchId, async () => {
    if (match.mode === 'practice') {
      return startPracticeTankMatch(store, {
        user: match.tanks[1],
        difficulty: match.difficulty,
        nowMs,
        env,
      });
    }

    if (match.rematchMatchId && store.matches.has(match.rematchMatchId)) {
      const nextMatch = store.matches.get(match.rematchMatchId);
      return buildAuthorizedTankMatchView(store, nextMatch, callerUid, nowMs, env);
    }

    const slot = match.tanks[1]?.uid === callerUid ? 1 : 2;
    match.tanks[slot].rematchRequested = true;

    if (match.tanks[1]?.rematchRequested && match.tanks[2]?.rematchRequested) {
      const rematch = initializeTwoPlayerArena(store, {
        mode: match.mode,
        difficulty: match.difficulty,
        player1: match.tanks[1],
        player2: match.tanks[2],
        nowMs,
      });
      match.rematchMatchId = rematch.matchId;
      broadcastMatch(store, match, nowMs);
      return buildAuthorizedTankMatchView(store, rematch, callerUid, nowMs, env);
    }

    broadcastMatch(store, match, nowMs);
    return buildAuthorizedTankMatchView(store, match, callerUid, nowMs, env);
  });
}

export async function getAuthorizedTankMatchSnapshot(
  store,
  { callerUid, matchId, nowMs = Date.now(), env = process.env }
) {
  const match = store.matches.get(matchId);
  assertBattleParticipant(match, callerUid);
  return withMatchLock(store, matchId, async () => {
    const changed = evaluateLifecycleTransitions(store, match, nowMs);
    if (changed) broadcastMatch(store, match, nowMs);
    return buildAuthorizedTankMatchView(store, match, callerUid, nowMs, env);
  });
}
