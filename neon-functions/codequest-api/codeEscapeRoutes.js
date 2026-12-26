/**
 * CODE ESCAPE — Neon Function Hono Sub-Router (`/code-escape/*`)
 *
 * Mounts onto `neon-functions/codequest-api/index.js` using the same JWKS Ed25519
 * verification middleware and authoritative `server/codeEscapeAuthoritativeEngine.js`.
 */

import { Hono } from 'hono';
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
} from '../../server/codeEscapeAuthoritativeEngine.js';

export function createCodeEscapeHonoRouter(requireAuth) {
  const router = new Hono();

  router.get('/stats', requireAuth, (c) => {
    const { userId } = c.get('auth');
    return c.json({
      serverNowMs: Date.now(),
      stats: getOrInitUserStats(defaultEscapeStore, userId),
    });
  });

  router.get('/rooms/:roomId', requireAuth, async (c) => {
    const { userId } = c.get('auth');
    try {
      const view = await getAuthorizedEscapeRoomSnapshot(defaultEscapeStore, {
        callerUid: userId,
        roomId: c.req.param('roomId'),
      });
      return c.json(view);
    } catch (err) {
      return c.json({ error: err?.message || 'Room fetch failed.' }, err?.statusCode || 500);
    }
  });

  // Real-time Server-Sent Events (SSE) stream on Neon Functions (15-min window + 25s heartbeat)
  router.get('/rooms/:roomId/stream', requireAuth, async (c) => {
    const { userId } = c.get('auth');
    const roomId = c.req.param('roomId');
    let initialView;
    try {
      initialView = await getAuthorizedEscapeRoomSnapshot(defaultEscapeStore, {
        callerUid: userId,
        roomId,
      });
    } catch (err) {
      return c.json({ error: err?.message || 'Forbidden.' }, err?.statusCode || 403);
    }

    const encoder = new TextEncoder();
    let cleanup = null;

    const stream = new ReadableStream({
      start(controller) {
        const push = (payload) => {
          controller.enqueue(encoder.encode(`data: ${JSON.stringify(payload)}\n\n`));
        };
        push(initialView);

        const unsub = subscribeToRoomUpdates(defaultEscapeStore, roomId, userId, (view) => {
          push(view);
        });
        const hb = setInterval(() => {
          controller.enqueue(encoder.encode(': ping\n\n'));
        }, 25000);

        cleanup = () => {
          clearInterval(hb);
          unsub();
        };
      },
      cancel() {
        if (cleanup) cleanup();
      },
    });

    return new Response(stream, {
      status: 200,
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache, no-transform',
        Connection: 'keep-alive',
      },
    });
  });

  router.post('/action', requireAuth, async (c) => {
    const { userId } = c.get('auth');
    const body = await c.req.json().catch(() => ({}));
    const userIdentity = { ...(body.playerProfile || {}), uid: userId };

    try {
      switch (body.action) {
        case 'startSingle':
          return c.json(
            await startSinglePlayerEscape(defaultEscapeStore, {
              user: userIdentity,
              languageId: body.languageId,
              difficulty: body.difficulty,
              durationMinutes: body.durationMinutes,
            }),
            201
          );
        case 'createRoom':
          return c.json(
            await createMultiplayerRoom(defaultEscapeStore, {
              user: userIdentity,
              languageId: body.languageId,
              difficulty: body.difficulty,
              durationMinutes: body.durationMinutes,
            }),
            201
          );
        case 'joinRoom':
          return c.json(
            await joinMultiplayerRoom(defaultEscapeStore, {
              user: userIdentity,
              roomCode: body.roomCode,
            })
          );
        case 'configureLobby':
          return c.json(
            await configureMultiplayerLobby(defaultEscapeStore, {
              callerUid: userId,
              roomId: body.roomId,
              isReady: body.isReady,
              languageId: body.languageId,
              difficulty: body.difficulty,
              durationMinutes: body.durationMinutes,
            })
          );
        case 'startMatch':
          return c.json(
            await startMultiplayerMatch(defaultEscapeStore, {
              callerUid: userId,
              roomId: body.roomId,
            })
          );
        case 'submitAnswer':
          return c.json(
            await submitEscapePuzzleAnswer(defaultEscapeStore, {
              callerUid: userId,
              roomId: body.roomId,
              stage: body.stage,
              answer: body.answer,
            })
          );
        case 'openExit':
          return c.json(
            await attemptOpenFinalExit(defaultEscapeStore, {
              callerUid: userId,
              roomId: body.roomId,
            })
          );
        default:
          return c.json({ error: 'Unknown Code Escape action.' }, 400);
      }
    } catch (err) {
      return c.json({ error: err?.message || 'Action failed.' }, err?.statusCode || 500);
    }
  });

  return router;
}
