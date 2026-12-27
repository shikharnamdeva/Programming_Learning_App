/**
 * CODE TANKS – Battle of Brains
 * Frontend Real-Time Multiplayer, Matchmaking, Code Execution & Reconnection Client
 */

import { getNeonBearerToken, isNeonBackendActive } from '../lib/neonAuth';

let serverOffsetMs = 0;

export function getTanksCalibratedNowMs() {
  return Date.now() + serverOffsetMs;
}

function calibrateClock(serverNowMs) {
  if (typeof serverNowMs === 'number' && Number.isFinite(serverNowMs)) {
    serverOffsetMs = serverNowMs - Date.now();
  }
}

async function getBearer(uid) {
  if (isNeonBackendActive()) {
    const jwt = await getNeonBearerToken();
    if (jwt) return jwt;
  }
  return uid ? `cq_session_${uid}` : '';
}

async function tanksApiFetch({ uid, method = 'POST', query = '', body = undefined }) {
  const token = await getBearer(uid);
  if (!token) throw new Error('Sign in required to play CODE TANKS.');

  const headers = { Authorization: `Bearer ${token}` };
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  const res = await fetch(`/api/code-tanks${query ? `?${query}` : ''}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const contentType = res.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    const err = new Error(
      'CODE TANKS multiplayer backend (/api/code-tanks) is unreachable. Start the server (`npm run dev` or deploy `/api/code-tanks`) for live 1v1 combat.'
    );
    err.isBackendOffline = true;
    throw err;
  }

  const data = await res.json();
  if (!res.ok) {
    const err = new Error(data?.error || `CODE TANKS request failed (${res.status})`);
    err.status = res.status;
    throw err;
  }

  if (data?.serverNowMs) calibrateClock(data.serverNowMs);
  if (data?.view?.serverNowMs) calibrateClock(data.view.serverNowMs);
  return data;
}

export async function fetchCodeTanksBootstrap(user) {
  return tanksApiFetch({
    uid: user.uid,
    method: 'GET',
    query: `action=bootstrap&username=${encodeURIComponent(user.username || '')}`,
  });
}

export async function fetchCodeTanksLeaderboard(user) {
  return tanksApiFetch({
    uid: user.uid,
    method: 'GET',
    query: 'action=leaderboard',
  });
}

export async function pollOrEnqueueMatchmaking({ user, mode = 'quick_match', difficulty = 'easy' }) {
  return tanksApiFetch({
    uid: user.uid,
    method: 'POST',
    body: {
      action: 'queueMatch',
      mode,
      difficulty,
      playerProfile: user,
    },
  });
}

export async function leaveMatchmakingQueue(user) {
  return tanksApiFetch({
    uid: user.uid,
    method: 'POST',
    body: { action: 'cancelQueue' },
  });
}

export async function launchPracticeBattle({ user, difficulty = 'easy' }) {
  return tanksApiFetch({
    uid: user.uid,
    method: 'POST',
    body: {
      action: 'startPractice',
      difficulty,
      playerProfile: user,
    },
  });
}

export async function createPrivateBattleRoom({ user, difficulty = 'easy' }) {
  return tanksApiFetch({
    uid: user.uid,
    method: 'POST',
    body: {
      action: 'createRoom',
      difficulty,
      playerProfile: user,
    },
  });
}

export async function joinPrivateBattleRoom({ user, roomCode }) {
  return tanksApiFetch({
    uid: user.uid,
    method: 'POST',
    body: {
      action: 'joinRoom',
      roomCode,
      playerProfile: user,
    },
  });
}

export async function runBattleCodeSample({ user, matchId, language, sourceCode, stdin }) {
  return tanksApiFetch({
    uid: user.uid,
    method: 'POST',
    body: {
      action: 'runCode',
      matchId,
      language,
      sourceCode,
      stdin,
    },
  });
}

export async function submitBattleSolution({ user, matchId, challengeId, language, sourceCode }) {
  return tanksApiFetch({
    uid: user.uid,
    method: 'POST',
    body: {
      action: 'submitSolution',
      matchId,
      challengeId,
      language,
      sourceCode,
    },
  });
}

export async function forfeitBattleMatch({ user, matchId }) {
  return tanksApiFetch({
    uid: user.uid,
    method: 'POST',
    body: {
      action: 'forfeit',
      matchId,
    },
  });
}

export async function requestBattleRematch({ user, matchId }) {
  return tanksApiFetch({
    uid: user.uid,
    method: 'POST',
    body: {
      action: 'requestRematch',
      matchId,
    },
  });
}

export async function fetchBattleMatchSnapshot({ user, matchId }) {
  return tanksApiFetch({
    uid: user.uid,
    method: 'GET',
    query: `action=getMatch&matchId=${encodeURIComponent(matchId)}`,
  });
}

/**
 * Subscribes to live 1v1 arena state updates via SSE (`EventSource`) + 1.5s heartbeat sync
 * with automatic reconnection notification handling.
 */
export function subscribeToBattleMatch({ user, matchId, onUpdate, onConnectionStatus }) {
  if (!user?.uid || !matchId) return () => {};

  let disposed = false;
  let es = null;
  let heartbeatTimer = null;

  const startHeartbeatPoll = (ms = 1600) => {
    if (heartbeatTimer || disposed) return;
    heartbeatTimer = setInterval(async () => {
      if (disposed) return;
      try {
        const view = await fetchBattleMatchSnapshot({ user, matchId });
        if (!disposed && view) {
          if (onConnectionStatus) onConnectionStatus('connected');
          onUpdate(view);
        }
      } catch {
        if (!disposed && onConnectionStatus) onConnectionStatus('reconnecting');
      }
    }, ms);
  };

  (async () => {
    const token = await getBearer(user.uid);
    if (disposed) return;

    if (typeof EventSource !== 'undefined') {
      try {
        es = new EventSource(
          `/api/code-tanks?stream=1&matchId=${encodeURIComponent(matchId)}&authToken=${encodeURIComponent(token)}`
        );
        es.onopen = () => {
          if (!disposed && onConnectionStatus) onConnectionStatus('connected');
        };
        es.onmessage = (evt) => {
          if (disposed || !evt?.data) return;
          try {
            const parsed = JSON.parse(evt.data);
            if (parsed?.serverNowMs) calibrateClock(parsed.serverNowMs);
            if (onConnectionStatus) onConnectionStatus('connected');
            onUpdate(parsed);
          } catch {
            // ignore
          }
        };
        es.onerror = () => {
          if (!disposed) {
            if (onConnectionStatus) onConnectionStatus('reconnecting');
            startHeartbeatPoll(1400);
          }
        };
      } catch {
        startHeartbeatPoll(1400);
      }
    }

    // 2.2s authoritative heartbeat keeps connection indicator & countdown/timer transitions crisp
    startHeartbeatPoll(2200);
  })();

  return () => {
    disposed = true;
    if (es) {
      try {
        es.close();
      } catch {
        // ignore
      }
    }
    if (heartbeatTimer) clearInterval(heartbeatTimer);
  };
}
