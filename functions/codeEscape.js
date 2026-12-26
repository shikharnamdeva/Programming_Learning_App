/**
 * CODEQUEST 2.0 — Authoritative Firebase Cloud Functions for CODE ESCAPE
 *
 * Collections Managed (all write-locked from direct client writes in `firestore.rules`):
 * - `codeEscapeRooms/{roomId}`
 * - `codeEscapePlayerProgress/{roomId}_{uid}`
 * - `codeEscapePuzzleSecrets/{puzzleId}` (admin/server-only, never readable by clients)
 * - `codeEscapeResults/{roomId}_{uid}`
 * - `codeEscapeStats/{uid}`
 *
 * Uses Firestore atomic transactions (`db.runTransaction`) for key collection,
 * first-commit `openExit` winner selection, and deterministic timeout tie-breakers.
 */

import crypto from 'node:crypto';
import { onCall, HttpsError } from 'firebase-functions/v2/https';
import admin from 'firebase-admin';
import {
  selectPuzzleSequenceForMatch,
  getServerPuzzleById,
  toPublicPuzzle,
  verifyServerPuzzleSubmission,
} from '../server/codeEscapePuzzleSecrets.js';
import { computeEscapeScore } from '../server/codeEscapeAuthoritativeEngine.js';

const MAX_KEYS = 5;
const ROOM_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function requireUid(request) {
  if (!request.auth?.uid) {
    throw new HttpsError('unauthenticated', 'Authentication required.');
  }
  return request.auth.uid;
}

function makeCode() {
  let code = '';
  for (let i = 0; i < 6; i += 1) {
    code += ROOM_ALPHABET[crypto.randomInt(0, ROOM_ALPHABET.length)];
  }
  return code;
}

export const codeEscapeAction = onCall(async (request) => {
  const uid = requireUid(request);
  const db = admin.firestore();
  const { action, roomId, roomCode, stage, answer, languageId = 'c', difficulty = 'medium', durationMinutes = 10, isReady, playerProfile = {} } =
    request.data || {};
  const nowMs = Date.now();

  if (action === 'createRoom' || action === 'startSingle') {
    const mode = action === 'startSingle' ? 'single' : 'multiplayer';
    const newRoomId = `esc_${mode === 'single' ? 'sp' : 'mp'}_${nowMs}_${crypto.randomUUID().slice(0, 8)}`;
    const code = makeCode();
    const safeMins = [5, 10, 15].includes(Number(durationMinutes)) ? Number(durationMinutes) : 10;
    const safeDiff = ['easy', 'medium', 'hard'].includes(difficulty) ? difficulty : 'medium';
    const safeLang = ['c', 'python', 'javascript', 'cpp', 'java'].includes(languageId) ? languageId : 'c';
    const puzzles = mode === 'single' ? selectPuzzleSequenceForMatch({ languageId: safeLang, difficulty: safeDiff }) : [];

    const member = {
      uid,
      username: String(playerProfile.username || `coder_${uid.slice(0, 6)}`).slice(0, 32),
      avatarType: playerProfile.avatarType === 'custom' ? 'custom' : 'preset',
      avatarId: playerProfile.avatarId || 'cyber-fox',
      avatarEmoji: playerProfile.avatarEmoji || '🦊',
      avatarPhotoUrl: playerProfile.avatarPhotoUrl || null,
      isHost: true,
      isReady: true,
      joinedAtMs: nowMs,
    };

    const roomDoc = {
      roomId: newRoomId,
      roomCode: code,
      mode,
      status: mode === 'single' ? 'active' : 'waiting',
      hostUid: uid,
      languageId: safeLang,
      difficulty: safeDiff,
      durationMinutes: safeMins,
      maxPlayers: mode === 'single' ? 1 : 4,
      memberUids: [uid],
      members: { [uid]: member },
      puzzleIds: puzzles.map((p) => p.id),
      publicPuzzles: puzzles.map((p) => toPublicPuzzle(p)),
      createdAtMs: nowMs,
      startedAtMs: mode === 'single' ? nowMs : null,
      endsAtMs: mode === 'single' ? nowMs + safeMins * 60 * 1000 : null,
      completedAtMs: null,
      winnerUid: null,
      isTie: false,
      tiedWinnerUids: [],
      winReason: null,
      feedEvents: [],
    };

    const progDoc = {
      roomId: newRoomId,
      uid,
      keysCollected: 0,
      collectedStages: [],
      currentStage: 1,
      finalExitAvailable: false,
      totalAttempts: 0,
      wrongAttempts: 0,
      lastKeyCollectedAtMs: null,
      escapedAtMs: null,
      finalScore: 0,
    };

    const batch = db.batch();
    batch.set(db.collection('codeEscapeRooms').doc(newRoomId), roomDoc);
    batch.set(db.collection('codeEscapePlayerProgress').doc(`${newRoomId}_${uid}`), progDoc);
    await batch.commit();
    return { roomId: newRoomId, roomCode: code, serverNowMs: nowMs };
  }

  if (action === 'joinRoom') {
    const cleanCode = String(roomCode || '').trim().toUpperCase();
    const qSnap = await db.collection('codeEscapeRooms').where('roomCode', '==', cleanCode).limit(1).get();
    if (qSnap.empty) throw new HttpsError('not-found', `Room "${cleanCode}" not found.`);
    const targetRef = qSnap.docs[0].ref;

    return db.runTransaction(async (tx) => {
      const snap = await tx.get(targetRef);
      const room = snap.data();
      if (room.memberUids.includes(uid)) {
        return { roomId: room.roomId, roomCode: room.roomCode, serverNowMs: nowMs };
      }
      if (room.status !== 'waiting') {
        throw new HttpsError('failed-precondition', 'Match has already started.');
      }
      if (room.memberUids.length >= room.maxPlayers) {
        throw new HttpsError('resource-exhausted', 'Room is full (4/4 players).');
      }
      const member = {
        uid,
        username: String(playerProfile.username || `coder_${uid.slice(0, 6)}`).slice(0, 32),
        avatarType: playerProfile.avatarType === 'custom' ? 'custom' : 'preset',
        avatarId: playerProfile.avatarId || 'cyber-fox',
        avatarEmoji: playerProfile.avatarEmoji || '🦊',
        avatarPhotoUrl: playerProfile.avatarPhotoUrl || null,
        isHost: false,
        isReady: true,
        joinedAtMs: nowMs,
      };
      tx.update(targetRef, {
        memberUids: [...room.memberUids, uid],
        [`members.${uid}`]: member,
      });
      tx.set(db.collection('codeEscapePlayerProgress').doc(`${room.roomId}_${uid}`), {
        roomId: room.roomId,
        uid,
        keysCollected: 0,
        collectedStages: [],
        currentStage: 1,
        finalExitAvailable: false,
        totalAttempts: 0,
        wrongAttempts: 0,
        lastKeyCollectedAtMs: null,
        escapedAtMs: null,
        finalScore: 0,
      });
      return { roomId: room.roomId, roomCode: room.roomCode, serverNowMs: nowMs };
    });
  }

  if (!roomId) throw new HttpsError('invalid-argument', 'Missing roomId.');
  const roomRef = db.collection('codeEscapeRooms').doc(roomId);
  const progRef = db.collection('codeEscapePlayerProgress').doc(`${roomId}_${uid}`);

  if (action === 'configureLobby') {
    return db.runTransaction(async (tx) => {
      const snap = await tx.get(roomRef);
      if (!snap.exists) throw new HttpsError('not-found', 'Room not found.');
      const room = snap.data();
      if (!room.memberUids.includes(uid)) throw new HttpsError('permission-denied', 'Not a room member.');
      if (room.status !== 'waiting') throw new HttpsError('failed-precondition', 'Lobby frozen.');
      const updates = {};
      if (typeof isReady === 'boolean') updates[`members.${uid}.isReady`] = room.hostUid === uid ? true : isReady;
      if (room.hostUid === uid) {
        if (['c', 'python', 'javascript', 'cpp', 'java'].includes(languageId)) updates.languageId = languageId;
        if (['easy', 'medium', 'hard'].includes(difficulty)) updates.difficulty = difficulty;
        if ([5, 10, 15].includes(Number(durationMinutes))) updates.durationMinutes = Number(durationMinutes);
      }
      tx.update(roomRef, updates);
      return { ok: true, serverNowMs: nowMs };
    });
  }

  if (action === 'startMatch') {
    return db.runTransaction(async (tx) => {
      const snap = await tx.get(roomRef);
      if (!snap.exists) throw new HttpsError('not-found', 'Room not found.');
      const room = snap.data();
      if (room.hostUid !== uid) throw new HttpsError('permission-denied', 'Only host can start.');
      if (room.status !== 'waiting') throw new HttpsError('failed-precondition', 'Already started.');
      if (room.memberUids.length < 2) throw new HttpsError('failed-precondition', 'Need 2–4 players.');
      const puzzles = selectPuzzleSequenceForMatch({ languageId: room.languageId, difficulty: room.difficulty });
      tx.update(roomRef, {
        status: 'active',
        puzzleIds: puzzles.map((p) => p.id),
        publicPuzzles: puzzles.map((p) => toPublicPuzzle(p)),
        startedAtMs: nowMs,
        endsAtMs: nowMs + room.durationMinutes * 60 * 1000,
      });
      return { ok: true, serverNowMs: nowMs };
    });
  }

  if (action === 'submitAnswer') {
    return db.runTransaction(async (tx) => {
      const [rSnap, pSnap] = await Promise.all([tx.get(roomRef), tx.get(progRef)]);
      if (!rSnap.exists) throw new HttpsError('not-found', 'Room not found.');
      const room = rSnap.data();
      if (!room.memberUids.includes(uid)) throw new HttpsError('permission-denied', 'Forbidden.');
      if (room.status !== 'active' || nowMs >= room.endsAtMs) {
        throw new HttpsError('failed-precondition', 'Match timer has expired.');
      }
      const prog = pSnap.data();
      const stageNum = Number(stage);
      if (prog.collectedStages.includes(stageNum)) {
        return { correct: false, duplicateStage: true };
      }
      if (stageNum !== prog.currentStage || prog.keysCollected >= MAX_KEYS) {
        throw new HttpsError('failed-precondition', 'Stage is locked.');
      }
      const puzzleId = room.puzzleIds[stageNum - 1];
      const check = verifyServerPuzzleSubmission(puzzleId, answer);
      if (!check.isCorrect) {
        tx.update(progRef, {
          totalAttempts: (prog.totalAttempts || 0) + 1,
          wrongAttempts: (prog.wrongAttempts || 0) + 1,
        });
        return { correct: false };
      }
      const nextCollected = [...prog.collectedStages, stageNum];
      const nextKeys = Math.min(MAX_KEYS, nextCollected.length);
      tx.update(progRef, {
        collectedStages: nextCollected,
        keysCollected: nextKeys,
        currentStage: nextKeys >= MAX_KEYS ? MAX_KEYS : stageNum + 1,
        finalExitAvailable: nextKeys >= MAX_KEYS,
        totalAttempts: (prog.totalAttempts || 0) + 1,
        lastKeyCollectedAtMs: nowMs,
      });
      return {
        correct: true,
        keyAwarded: stageNum,
        keysCollected: nextKeys,
        finalExitAvailable: nextKeys >= MAX_KEYS,
        explanation: check.explanation,
      };
    });
  }

  if (action === 'openExit') {
    return db.runTransaction(async (tx) => {
      const [rSnap, pSnap, statsSnap] = await Promise.all([
        tx.get(roomRef),
        tx.get(progRef),
        tx.get(db.collection('codeEscapeStats').doc(uid)),
      ]);
      if (!rSnap.exists) throw new HttpsError('not-found', 'Room not found.');
      const room = rSnap.data();
      if (!room.memberUids.includes(uid)) throw new HttpsError('permission-denied', 'Forbidden.');
      if (room.status === 'escaped') {
        return { escaped: room.winnerUid === uid, alreadyResolved: true, winnerUid: room.winnerUid };
      }
      if (room.status !== 'active' || nowMs >= room.endsAtMs) {
        throw new HttpsError('failed-precondition', 'Match expired.');
      }
      const prog = pSnap.data();
      if (!prog || prog.keysCollected < MAX_KEYS) {
        throw new HttpsError('permission-denied', 'All 5 keys required to open Final Exit.');
      }

      const { score, elapsedMs } = computeEscapeScore({
        difficulty: room.difficulty,
        keysCollected: MAX_KEYS,
        didEscape: true,
        wrongAttempts: prog.wrongAttempts || 0,
        startedAtMs: room.startedAtMs,
        endsAtMs: room.endsAtMs,
        completedAtMs: nowMs,
      });

      tx.update(roomRef, {
        status: 'escaped',
        winnerUid: uid,
        winReason: 'door_opened',
        completedAtMs: nowMs,
      });
      tx.update(progRef, { escapedAtMs: nowMs, finalScore: score });

      const prevStats = statsSnap.exists ? statsSnap.data() : { gamesPlayed: 0, successfulEscapes: 0, bestCompletionTimeMs: null, totalKeysCollected: 0 };
      const bestTime =
        prevStats.bestCompletionTimeMs == null
          ? elapsedMs
          : Math.min(prevStats.bestCompletionTimeMs, elapsedMs);
      tx.set(
        db.collection('codeEscapeStats').doc(uid),
        {
          uid,
          gamesPlayed: (prevStats.gamesPlayed || 0) + 1,
          successfulEscapes: (prevStats.successfulEscapes || 0) + 1,
          bestCompletionTimeMs: bestTime,
          totalKeysCollected: (prevStats.totalKeysCollected || 0) + MAX_KEYS,
          updatedAtMs: nowMs,
        },
        { merge: true }
      );
      tx.set(db.collection('codeEscapeResults').doc(`${roomId}_${uid}`), {
        roomId,
        uid,
        mode: room.mode,
        didEscape: true,
        isWinner: true,
        keysCollected: MAX_KEYS,
        completionTimeMs: elapsedMs,
        finalScore: score,
        completedAtMs: nowMs,
      });

      return { escaped: true, winnerUid: uid, finalScore: score, completionTimeMs: elapsedMs };
    });
  }

  throw new HttpsError('invalid-argument', `Unsupported action: ${action}`);
});
