/**
 * CODE TANKS – Battle of Brains
 * Neon Function Hono Sub-Router (`/code-tanks/*`)
 */

import { Hono } from 'hono';
import { dispatchCodeTanksAction } from '../../api/code-tanks.js';
import {
  defaultCodeTanksStore,
  getAuthorizedTankMatchSnapshot,
  subscribeToTankMatch,
} from '../../server/codeTanksAuthoritativeEngine.js';

export function createCodeTanksHonoRouter(requireAuth) {
  const router = new Hono();

  router.get('/bootstrap', requireAuth, async (c) => {
    const { userId } = c.get('auth');
    const out = await dispatchCodeTanksAction({
      method: 'GET',
      headers: { authorization: `Bearer cq_session_${userId}` },
      query: { action: 'bootstrap', username: c.req.query('username') || '' },
    });
    return c.json(out.json, out.status);
  });

  router.get('/matches/:matchId', requireAuth, async (c) => {
    const { userId } = c.get('auth');
    const out = await dispatchCodeTanksAction({
      method: 'GET',
      headers: { authorization: `Bearer cq_session_${userId}` },
      query: { action: 'getMatch', matchId: c.req.param('matchId') },
    });
    return c.json(out.json, out.status);
  });

  router.get('/matches/:matchId/stream', requireAuth, async (c) => {
    const { userId } = c.get('auth');
    const matchId = c.req.param('matchId');
    let initialView;
    try {
      initialView = await getAuthorizedTankMatchSnapshot(defaultCodeTanksStore, {
        callerUid: userId,
        matchId,
      });
    } catch (err) {
      return c.json({ error: err?.message || 'Forbidden.' }, err?.statusCode || 403);
    }

    const encoder = new TextEncoder();
    let cleanup = null;

    const stream = new ReadableStream({
      start(controller) {
        const push = (payload) =>
          controller.enqueue(encoder.encode(`data: ${JSON.stringify(payload)}\n\n`));
        push(initialView);
        const unsub = subscribeToTankMatch(defaultCodeTanksStore, matchId, userId, push);
        const hb = setInterval(() => controller.enqueue(encoder.encode(': ping\n\n')), 20000);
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
    const out = await dispatchCodeTanksAction({
      method: 'POST',
      headers: { authorization: `Bearer cq_session_${userId}` },
      body,
    });
    return c.json(out.json, out.status);
  });

  return router;
}
