/**
 * CODE ESCAPE — Unified Client Service (Authoritative Server + Real-Time Sync + Offline Practice Fallback)
 *
 * Capabilities:
 * - Connects to the authoritative Code Escape backend (`/api/code-escape` in Vite Dev / Vercel,
 *   or Neon Function `/code-escape/*` when deployed).
 * - Calibrates server clock offset (`serverNowMs - Date.now()`) on every authoritative response
 *   so countdown timers never trust the local browser clock.
 * - Subscribes to live match updates via Server-Sent Events (`EventSource`) + resilient polling
 *   fallback so 2–4 real players see synchronized key counts, progress bars, and exit unlocks in real time.
 * - Persists active `roomId` per user so browser refreshes seamlessly restore an active escape session!
 * - In pure offline Local Sandbox Mode (when no server endpoint responds), enables full Single-Player
 *   offline practice while honestly reporting that Cloud Multiplayer requires an active backend server.
 */

import { getNeonBearerToken, isNeonBackendActive } from '../lib/neonAuth';
import {
  loadOfflinePersonalStats,
  loadSavedOfflineSingleSession,
  clearSavedOfflineSingleSession,
  createOfflineSinglePlayerSession,
  expireOfflineSingleSessionIfNeeded,
  submitOfflineSingleStageAnswer,
  openOfflineSingleFinalExit,
} from './codeEscapeEngine';

const ACTIVE_ROOM_KEY_PREFIX = 'codequest_escape_active_room_v1_';

let serverClockOffsetMs = 0;

export function getCalibratedServerNowMs() {
  return Date.now() + serverClockOffsetMs;
}

function updateClockCalibration(serverNowMs) {
  if (typeof serverNowMs === 'number' && Number.isFinite(serverNowMs)) {
    serverClockOffsetMs = serverNowMs - Date.now();
  }
}

export function saveActiveEscapeRoomPointer(uid, pointer) {
  if (!uid) return;
  try {
    if (!pointer) {
      localStorage.removeItem(`${ACTIVE_ROOM_KEY_PREFIX}${uid}`);
    } else {
      localStorage.setItem(`${ACTIVE_ROOM_KEY_PREFIX}${uid}`, JSON.stringify(pointer));
    }
  } catch {
    // ignore storage errors
  }
}

export function loadActiveEscapeRoomPointer(uid) {
  if (!uid) return null;
  try {
    const raw = localStorage.getItem(`${ACTIVE_ROOM_KEY_PREFIX}${uid}`);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

async function buildAuthBearer(uid) {
  if (isNeonBackendActive()) {
    const jwt = await getNeonBearerToken();
    if (jwt) return jwt;
  }
  return uid ? `cq_session_${uid}` : '';
}

async function callEscapeServer({ uid, method = 'POST', query = '', body = undefined }) {
  const token = await buildAuthBearer(uid);
  if (!token) {
    throw new Error('Sign in required to play Code Escape.');
  }

  const headers = {
    Authorization: `Bearer ${token}`,
  };
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  const url = `/api/code-escape${query ? `?${query}` : ''}`;
  const res = await fetch(url, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const contentType = res.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    const netErr = new Error('Code Escape server endpoint unreachable');
    netErr.isServerUnavailable = true;
    throw netErr;
  }

  const data = await res.json();
  if (!res.ok) {
    const err = new Error(data?.error || `Code Escape request failed (${res.status})`);
    err.status = res.status;
    throw err;
  }

  if (data?.serverNowMs) updateClockCalibration(data.serverNowMs);
  if (data?.view?.serverNowMs) updateClockCalibration(data.view.serverNowMs);
  return data;
}

/**
 * Probes whether the authoritative Code Escape backend is reachable and returns the user's real stats.
 */
export async function fetchCodeEscapeHubBootstrap(user) {
  if (!user?.uid) {
    return {
      multiplayerAvailable: false,
      backendMode: 'offline_sandbox',
      stats: loadOfflinePersonalStats(null),
      restorableRoom: null,
    };
  }

  try {
    const data = await callEscapeServer({
      uid: user.uid,
      method: 'GET',
      query: 'action=stats',
    });

    let restorableRoom = null;
    const savedPtr = loadActiveEscapeRoomPointer(user.uid);
    if (savedPtr?.roomId && !savedPtr.isOfflineSandbox) {
      try {
        const snap = await callEscapeServer({
          uid: user.uid,
          method: 'GET',
          query: `action=getRoom&roomId=${encodeURIComponent(savedPtr.roomId)}`,
        });
        if (snap?.room && (snap.room.status === 'active' || snap.room.status === 'waiting')) {
          restorableRoom = snap;
        } else {
          saveActiveEscapeRoomPointer(user.uid, null);
        }
      } catch {
        saveActiveEscapeRoomPointer(user.uid, null);
      }
    }

    return {
      multiplayerAvailable: true,
      backendMode: 'authoritative_server',
      stats: data.stats,
      restorableRoom,
    };
  } catch (err) {
    // Offline Local Sandbox fallback: single-player practice available, cloud multiplayer honestly disabled
    let offlineSession = loadSavedOfflineSingleSession(user.uid);
    if (offlineSession) {
      offlineSession = expireOfflineSingleSessionIfNeeded(user.uid, offlineSession);
      if (offlineSession.room.status !== 'active') {
        offlineSession = null;
      }
    }

    return {
      multiplayerAvailable: false,
      backendMode: 'offline_sandbox',
      offlineReason:
        err?.isServerUnavailable || err instanceof TypeError
          ? 'Local Sandbox Mode active: Single-Player Escape practice is ready offline. Start the server/cloud backend to host live Multiplayer rooms.'
          : null,
      stats: loadOfflinePersonalStats(user.uid),
      restorableRoom: offlineSession,
    };
  }
}

export async function startSinglePlayerGame({ user, languageId, difficulty, durationMinutes }) {
  try {
    const view = await callEscapeServer({
      uid: user.uid,
      method: 'POST',
      body: {
        action: 'startSingle',
        languageId,
        difficulty,
        durationMinutes,
        playerProfile: user,
      },
    });
    saveActiveEscapeRoomPointer(user.uid, { roomId: view.room.roomId, mode: 'single' });
    return view;
  } catch (err) {
    if (err?.status && err.status < 500) throw err;
    // Offline Single-Player Sandbox Practice Fallback
    const offlineView = createOfflineSinglePlayerSession({
      user,
      languageId,
      difficulty,
      durationMinutes,
    });
    saveActiveEscapeRoomPointer(user.uid, {
      roomId: offlineView.room.roomId,
      mode: 'single',
      isOfflineSandbox: true,
    });
    return offlineView;
  }
}

export async function createMultiplayerEscapeLobby({ user, languageId, difficulty, durationMinutes }) {
  const view = await callEscapeServer({
    uid: user.uid,
    method: 'POST',
    body: {
      action: 'createRoom',
      languageId,
      difficulty,
      durationMinutes,
      playerProfile: user,
    },
  });
  saveActiveEscapeRoomPointer(user.uid, { roomId: view.room.roomId, mode: 'multiplayer' });
  return view;
}

export async function joinMultiplayerEscapeLobby({ user, roomCode }) {
  const view = await callEscapeServer({
    uid: user.uid,
    method: 'POST',
    body: {
      action: 'joinRoom',
      roomCode,
      playerProfile: user,
    },
  });
  saveActiveEscapeRoomPointer(user.uid, { roomId: view.room.roomId, mode: 'multiplayer' });
  return view;
}

export async function updateMultiplayerEscapeLobby({ user, roomId, isReady, languageId, difficulty, durationMinutes }) {
  return callEscapeServer({
    uid: user.uid,
    method: 'POST',
    body: {
      action: 'configureLobby',
      roomId,
      isReady,
      languageId,
      difficulty,
      durationMinutes,
    },
  });
}

export async function launchMultiplayerEscapeMatch({ user, roomId }) {
  return callEscapeServer({
    uid: user.uid,
    method: 'POST',
    body: {
      action: 'startMatch',
      roomId,
    },
  });
}

export async function submitStageCodeAttempt({ user, sessionView, stage, answer }) {
  if (sessionView?.isOfflineSandbox) {
    return submitOfflineSingleStageAnswer(user.uid, sessionView, { stage, answer });
  }
  return callEscapeServer({
    uid: user.uid,
    method: 'POST',
    body: {
      action: 'submitAnswer',
      roomId: sessionView.room.roomId,
      stage,
      answer,
    },
  });
}

export async function triggerOpenFinalExit({ user, sessionView }) {
  if (sessionView?.isOfflineSandbox) {
    const out = openOfflineSingleFinalExit(user.uid, sessionView);
    saveActiveEscapeRoomPointer(user.uid, null);
    return out;
  }
  const out = await callEscapeServer({
    uid: user.uid,
    method: 'POST',
    body: {
      action: 'openExit',
      roomId: sessionView.room.roomId,
    },
  });
  if (out?.escaped || out?.view?.room?.status !== 'active') {
    saveActiveEscapeRoomPointer(user.uid, null);
  }
  return out;
}

export async function refreshEscapeRoomView({ user, sessionView }) {
  if (!sessionView?.room?.roomId) return null;
  if (sessionView.isOfflineSandbox) {
    return expireOfflineSingleSessionIfNeeded(user.uid, sessionView);
  }
  const view = await callEscapeServer({
    uid: user.uid,
    method: 'GET',
    query: `action=getRoom&roomId=${encodeURIComponent(sessionView.room.roomId)}`,
  });
  if (view?.room?.status === 'escaped' || view?.room?.status === 'expired') {
    saveActiveEscapeRoomPointer(user.uid, null);
  }
  return view;
}

export function leaveEscapeSessionLocally(uid) {
  saveActiveEscapeRoomPointer(uid, null);
  clearSavedOfflineSingleSession(uid);
}

/**
 * Real-Time Multiplayer Synchronization Subscription:
 * Connects to Server-Sent Events (`EventSource`) for instant push updates when any player
 * joins, toggles ready, collects a key, unlocks the exit, or wins — backed by resilient
 * 1.8s polling fallback and live connection status reporting (`connected` | `syncing` | `offline`).
 */
export function subscribeToLiveEscapeRoom({ user, roomId, isOfflineSandbox = false, onUpdate, onConnectionChange }) {
  if (isOfflineSandbox || !user?.uid || !roomId) {
    if (onConnectionChange) onConnectionChange('local');
    return () => {};
  }

  let disposed = false;
  let eventSource = null;
  let pollTimer = null;

  const startPollingFallback = (intervalMs = 1800) => {
    if (pollTimer || disposed) return;
    pollTimer = setInterval(async () => {
      if (disposed) return;
      try {
        const view = await callEscapeServer({
          uid: user.uid,
          method: 'GET',
          query: `action=getRoom&roomId=${encodeURIComponent(roomId)}`,
        });
        if (!disposed && view) {
          if (onConnectionChange) onConnectionChange('live');
          onUpdate(view);
        }
      } catch {
        if (!disposed && onConnectionChange) onConnectionChange('reconnecting');
      }
    }, intervalMs);
  };

  (async () => {
    const token = await buildAuthBearer(user.uid);
    if (disposed) return;

    if (typeof EventSource !== 'undefined') {
      try {
        const sseUrl = `/api/code-escape?stream=1&roomId=${encodeURIComponent(roomId)}&authToken=${encodeURIComponent(token)}`;
        eventSource = new EventSource(sseUrl);

        eventSource.onopen = () => {
          if (!disposed && onConnectionChange) onConnectionChange('live');
        };

        eventSource.onmessage = (evt) => {
          if (disposed || !evt?.data) return;
          try {
            const parsed = JSON.parse(evt.data);
            if (parsed?.serverNowMs) updateClockCalibration(parsed.serverNowMs);
            if (onConnectionChange) onConnectionChange('live');
            onUpdate(parsed);
          } catch {
            // ignore malformed event frame
          }
        };

        eventSource.onerror = () => {
          if (!disposed) {
            if (onConnectionChange) onConnectionChange('syncing');
            startPollingFallback(1800);
          }
        };
      } catch {
        startPollingFallback(1800);
      }
    } else {
      startPollingFallback(1500);
    }

    // Gentle 3.5s safety heartbeat sync to resolve exact server timeout transitions deterministically
    startPollingFallback(3500);
  })();

  return () => {
    disposed = true;
    if (eventSource) {
      try {
        eventSource.close();
      } catch {
        // ignore
      }
    }
    if (pollTimer) {
      clearInterval(pollTimer);
    }
  };
}
