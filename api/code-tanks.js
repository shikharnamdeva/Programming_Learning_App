/**
 * CODE TANKS – Battle of Brains
 * Real-Time 1v1 Multiplayer Battle & Isolated Execution API (`/api/code-tanks`)
 *
 * Exposes:
 * - GET  /api/code-tanks?stream=1&matchId=...      -> Live SSE arena synchronization
 * - GET  /api/code-tanks?action=bootstrap          -> Commander profile, League, Leaderboard & Sandbox capabilities
 * - GET  /api/code-tanks?action=getMatch&matchId   -> Server-authoritative match state + heartbeat
 * - POST /api/code-tanks                           -> queueMatch | cancelQueue | startPractice | createRoom | joinRoom | runCode | submitSolution | forfeit | requestRematch
 */

import { createRemoteJWKSet, jwtVerify } from 'jose';
import {
  defaultCodeTanksStore,
  getOrInitCommanderProfile,
  getCodeTanksLeaderboard,
  enqueueOrPollMatchmaking,
  cancelMatchmakingQueue,
  startPracticeTankMatch,
  createPrivateTankRoom,
  joinPrivateTankRoom,
  runTankEditorCode,
  submitTankSolutionAndAttack,
  forfeitTankMatch,
  requestTankRematch,
  getAuthorizedTankMatchSnapshot,
  subscribeToTankMatch,
} from '../server/codeTanksAuthoritativeEngine.js';
import { getSandboxCapabilities } from '../server/codeTanksSandboxEvaluator.js';

let jwksCache = null;
let jwksCacheUrl = '';

async function verifyTanksCaller(headers = {}, query = {}) {
  const authHeader = headers.authorization || headers.Authorization || '';
  const bearer = String(authHeader).startsWith('Bearer ')
    ? String(authHeader).slice(7).trim()
    : query.authToken
    ? String(query.authToken).trim()
    : '';

  if (bearer && bearer.split('.').length === 3 && process.env.NEON_AUTH_JWKS_URL && process.env.NEON_AUTH_BASE_URL) {
    try {
      if (!jwksCache || jwksCacheUrl !== process.env.NEON_AUTH_JWKS_URL) {
        jwksCache = createRemoteJWKSet(new URL(process.env.NEON_AUTH_JWKS_URL));
        jwksCacheUrl = process.env.NEON_AUTH_JWKS_URL;
      }
      const issuer = new URL(process.env.NEON_AUTH_BASE_URL).origin;
      const { payload } = await jwtVerify(bearer, jwksCache, { issuer });
      if (payload?.sub) {
        return { uid: String(payload.sub), verifiedJwt: true };
      }
    } catch {
      return null;
    }
  }

  if (bearer && bearer.startsWith('cq_session_')) {
    const uid = bearer.slice('cq_session_'.length).trim();
    if (uid) return { uid, verifiedJwt: false };
  }

  return null;
}

export async function dispatchCodeTanksAction(
  { method, headers = {}, query = {}, body = {} },
  { store = defaultCodeTanksStore, env = process.env, fetchImpl = fetch } = {}
) {
  const caller = await verifyTanksCaller(headers, query);
  if (!caller?.uid) {
    return { status: 401, json: { error: 'Authentication required to enter CODE TANKS.' } };
  }

  const action = method === 'GET' ? query.action : body.action;

  try {
    if (action === 'bootstrap') {
      const commanderProfile = getOrInitCommanderProfile(store, {
        ...(body.playerProfile || {}),
        uid: caller.uid,
        username: query.username || body.playerProfile?.username,
      });
      const activeMatchId = store.activeMatchByUid.get(caller.uid);
      let activeMatchView = null;
      if (activeMatchId && store.matches.has(activeMatchId)) {
        const m = store.matches.get(activeMatchId);
        if (m.status !== 'completed') {
          activeMatchView = await getAuthorizedTankMatchSnapshot(store, {
            callerUid: caller.uid,
            matchId: activeMatchId,
            env,
          });
        }
      }

      return {
        status: 200,
        json: {
          serverNowMs: Date.now(),
          sandbox: getSandboxCapabilities(env),
          commanderProfile,
          leaderboard: getCodeTanksLeaderboard(store, 50),
          activeMatchView,
        },
      };
    }

    if (action === 'leaderboard') {
      return {
        status: 200,
        json: {
          serverNowMs: Date.now(),
          leaderboard: getCodeTanksLeaderboard(store, 50),
        },
      };
    }

    if (action === 'getMatch') {
      const view = await getAuthorizedTankMatchSnapshot(store, {
        callerUid: caller.uid,
        matchId: query.matchId || body.matchId,
        env,
      });
      return { status: 200, json: view };
    }

    if (method !== 'POST') {
      return { status: 405, json: { error: 'Method Not Allowed' } };
    }

    const identity = {
      ...(body.playerProfile || {}),
      uid: caller.uid,
    };

    switch (action) {
      case 'queueMatch': {
        const out = enqueueOrPollMatchmaking(store, {
          user: identity,
          mode: body.mode,
          difficulty: body.difficulty,
          env,
        });
        return { status: 200, json: out };
      }
      case 'cancelQueue': {
        return { status: 200, json: cancelMatchmakingQueue(store, caller.uid) };
      }
      case 'startPractice': {
        const view = startPracticeTankMatch(store, {
          user: identity,
          difficulty: body.difficulty,
          env,
        });
        return { status: 201, json: view };
      }
      case 'createRoom': {
        const view = createPrivateTankRoom(store, {
          user: identity,
          difficulty: body.difficulty,
          env,
        });
        return { status: 201, json: view };
      }
      case 'joinRoom': {
        const view = await joinPrivateTankRoom(store, {
          user: identity,
          roomCode: body.roomCode,
          env,
        });
        return { status: 200, json: view };
      }
      case 'runCode': {
        const out = await runTankEditorCode(store, {
          callerUid: caller.uid,
          matchId: body.matchId,
          language: body.language,
          sourceCode: body.sourceCode,
          stdin: body.stdin,
          env,
          fetchImpl,
        });
        return { status: out.statusCode || 200, json: out };
      }
      case 'submitSolution': {
        const out = await submitTankSolutionAndAttack(store, {
          callerUid: caller.uid,
          matchId: body.matchId,
          challengeId: body.challengeId,
          language: body.language,
          sourceCode: body.sourceCode,
          env,
          fetchImpl,
        });
        return { status: 200, json: out };
      }
      case 'forfeit': {
        const out = await forfeitTankMatch(store, {
          callerUid: caller.uid,
          matchId: body.matchId,
          env,
        });
        return { status: 200, json: out };
      }
      case 'requestRematch': {
        const view = await requestTankRematch(store, {
          callerUid: caller.uid,
          matchId: body.matchId,
          env,
        });
        return { status: 200, json: view };
      }
      default:
        return { status: 400, json: { error: `Unknown Code Tanks action: ${action}` } };
    }
  } catch (err) {
    return {
      status: err?.statusCode || 500,
      json: { error: err?.message || 'Code Tanks backend operation failed.' },
    };
  }
}

export default async function handler(req, res) {
  const parsedUrl = new URL(req.url || '/api/code-tanks', 'http://localhost');
  const query = Object.fromEntries(parsedUrl.searchParams.entries());

  // Real-Time Server-Sent Events (SSE) Arena Stream
  if (req.method === 'GET' && query.stream === '1' && query.matchId) {
    const caller = await verifyTanksCaller(req.headers, query);
    if (!caller?.uid) {
      res.statusCode = 401;
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({ error: 'Unauthorized SSE arena stream.' }));
      return;
    }

    try {
      const initialView = await getAuthorizedTankMatchSnapshot(defaultCodeTanksStore, {
        callerUid: caller.uid,
        matchId: query.matchId,
      });

      res.writeHead(200, {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache, no-transform',
        Connection: 'keep-alive',
      });

      const writeFrame = (payload) => {
        res.write(`data: ${JSON.stringify(payload)}\n\n`);
      };
      writeFrame(initialView);

      const unsubscribe = subscribeToTankMatch(
        defaultCodeTanksStore,
        query.matchId,
        caller.uid,
        (updatedView) => writeFrame(updatedView)
      );

      const heartbeat = setInterval(() => {
        res.write(': ping\n\n');
      }, 20000);

      req.on('close', () => {
        clearInterval(heartbeat);
        unsubscribe();
      });
      return;
    } catch (err) {
      res.statusCode = err?.statusCode || 403;
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({ error: err?.message || 'Forbidden battle stream.' }));
      return;
    }
  }

  let body = req.body;
  if (!body && req.method === 'POST') {
    const chunks = [];
    for await (const chunk of req) {
      chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk);
    }
    const rawStr = Buffer.concat(chunks).toString('utf8');
    try {
      body = rawStr ? JSON.parse(rawStr) : {};
    } catch {
      body = {};
    }
  }

  const outcome = await dispatchCodeTanksAction({
    method: req.method,
    headers: req.headers,
    query,
    body: body || {},
  });

  if (typeof res.status === 'function' && typeof res.json === 'function') {
    return res.status(outcome.status).json(outcome.json);
  }
  res.statusCode = outcome.status;
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify(outcome.json));
}
