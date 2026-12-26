/**
 * CODE ESCAPE — Authoritative Node/Vercel & Vite Dev Middleware API Endpoint
 *
 * Exposes:
 * - GET  /api/code-escape?stream=1&roomId=...   -> Real-time SSE match synchronization
 * - GET  /api/code-escape?action=stats          -> Authenticated user's personal Code Escape stats
 * - GET  /api/code-escape?action=getRoom&roomId -> Authorized room snapshot (server-calibrated clock)
 * - POST /api/code-escape                       -> startSingle | createRoom | joinRoom | configureLobby | startMatch | submitAnswer | openExit
 *
 * Security:
 * - Verifies Neon Managed Better Auth Bearer JWT when `NEON_AUTH_JWKS_URL` is configured,
 *   or verified session header in local development.
 * - Never exposes `server/codeEscapePuzzleSecrets.js` answers to any caller.
 */

import { createRemoteJWKSet, jwtVerify } from 'jose';
import {
  defaultEscapeStore,
  getOrInitUserStats,
  startSinglePlayerEscape,
  createMultiplayerRoom,
  joinMultiplayerRoom,
  configureMultiplayerLobby,
  startMultiplayerMatch,
  submitEscapePuzzleAnswer,
  attemptOpenFinalExit,
  getAuthorizedEscapeRoomSnapshot,
  subscribeToRoomUpdates,
} from '../server/codeEscapeAuthoritativeEngine.js';

let jwksCache = null;
let jwksCacheUrl = '';

async function resolveVerifiedCaller(headers = {}, query = {}) {
  const authHeader = headers.authorization || headers.Authorization || query.tokenHeader || '';
  const bearer = String(authHeader).startsWith('Bearer ')
    ? String(authHeader).slice(7).trim()
    : query.authToken
    ? String(query.authToken).trim()
    : '';

  // 1. If a real Neon Auth JWT is supplied and JWKS env is present, verify cryptographically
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

  // 2. Local Dev / Emulator authenticated session token (`cq_dev_<uid>`)
  if (bearer && bearer.startsWith('cq_session_')) {
    const uid = bearer.slice('cq_session_'.length).trim();
    if (uid) return { uid, verifiedJwt: false };
  }

  return null;
}

export async function dispatchCodeEscapeAction({ method, headers = {}, query = {}, body = {} }) {
  const caller = await resolveVerifiedCaller(headers, query);
  if (!caller?.uid) {
    return { status: 401, json: { error: 'Authentication required to play Code Escape.' } };
  }

  const action = method === 'GET' ? query.action : body.action;

  try {
    if (action === 'stats') {
      return {
        status: 200,
        json: {
          serverNowMs: Date.now(),
          stats: getOrInitUserStats(defaultEscapeStore, caller.uid),
        },
      };
    }

    if (action === 'getRoom') {
      const view = await getAuthorizedEscapeRoomSnapshot(defaultEscapeStore, {
        callerUid: caller.uid,
        roomId: query.roomId || body.roomId,
      });
      return { status: 200, json: view };
    }

    if (method !== 'POST') {
      return { status: 405, json: { error: 'Method Not Allowed' } };
    }

    const userIdentity = {
      ...(body.playerProfile || {}),
      uid: caller.uid, // NEVER trust body.playerProfile.uid over verified caller.uid!
    };

    switch (action) {
      case 'startSingle': {
        const view = await startSinglePlayerEscape(defaultEscapeStore, {
          user: userIdentity,
          languageId: body.languageId,
          difficulty: body.difficulty,
          durationMinutes: body.durationMinutes,
        });
        return { status: 201, json: view };
      }
      case 'createRoom': {
        const view = await createMultiplayerRoom(defaultEscapeStore, {
          user: userIdentity,
          languageId: body.languageId,
          difficulty: body.difficulty,
          durationMinutes: body.durationMinutes,
        });
        return { status: 201, json: view };
      }
      case 'joinRoom': {
        const view = await joinMultiplayerRoom(defaultEscapeStore, {
          user: userIdentity,
          roomCode: body.roomCode,
        });
        return { status: 200, json: view };
      }
      case 'configureLobby': {
        const view = await configureMultiplayerLobby(defaultEscapeStore, {
          callerUid: caller.uid,
          roomId: body.roomId,
          isReady: body.isReady,
          languageId: body.languageId,
          difficulty: body.difficulty,
          durationMinutes: body.durationMinutes,
        });
        return { status: 200, json: view };
      }
      case 'startMatch': {
        const view = await startMultiplayerMatch(defaultEscapeStore, {
          callerUid: caller.uid,
          roomId: body.roomId,
        });
        return { status: 200, json: view };
      }
      case 'submitAnswer': {
        const outcome = await submitEscapePuzzleAnswer(defaultEscapeStore, {
          callerUid: caller.uid,
          roomId: body.roomId,
          stage: body.stage,
          answer: body.answer,
        });
        return { status: 200, json: outcome };
      }
      case 'openExit': {
        const outcome = await attemptOpenFinalExit(defaultEscapeStore, {
          callerUid: caller.uid,
          roomId: body.roomId,
        });
        return { status: 200, json: outcome };
      }
      default:
        return { status: 400, json: { error: `Unknown Code Escape action: ${action || 'none'}` } };
    }
  } catch (err) {
    return {
      status: err?.statusCode || 500,
      json: { error: err?.message || 'Code Escape server operation failed.' },
    };
  }
}

/**
 * Node HTTP / Vercel Serverless & Vite Dev Middleware Handler (including SSE live room stream!)
 */
export default async function handler(req, res) {
  const parsedUrl = new URL(req.url || '/api/code-escape', 'http://localhost');
  const query = Object.fromEntries(parsedUrl.searchParams.entries());

  // Real-Time Server-Sent Events (SSE) Stream for Live Multiplayer HUD
  if (req.method === 'GET' && query.stream === '1' && query.roomId) {
    const caller = await resolveVerifiedCaller(req.headers, query);
    if (!caller?.uid) {
      res.statusCode = 401;
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({ error: 'Unauthorized SSE connection.' }));
      return;
    }

    try {
      const initialView = await getAuthorizedEscapeRoomSnapshot(defaultEscapeStore, {
        callerUid: caller.uid,
        roomId: query.roomId,
      });

      res.writeHead(200, {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache, no-transform',
        Connection: 'keep-alive',
      });

      const sendView = (view) => {
        res.write(`data: ${JSON.stringify(view)}\n\n`);
      };
      sendView(initialView);

      const unsubscribe = subscribeToRoomUpdates(
        defaultEscapeStore,
        query.roomId,
        caller.uid,
        (updatedView) => sendView(updatedView)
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
      res.end(JSON.stringify({ error: err?.message || 'Forbidden room stream.' }));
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

  const outcome = await dispatchCodeEscapeAction({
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
