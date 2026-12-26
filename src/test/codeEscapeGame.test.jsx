import React from 'react';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { ThemeProvider } from '../contexts/ThemeContext';
import { AuthProvider } from '../contexts/AuthContext';
import App from '../App';
import { resetSandboxDBForTests, registerAccount } from '../services/backendService';
import { PUBLIC_ESCAPE_PUZZLES } from '../data/codeEscapePublicCatalog';
import { SERVER_PUZZLE_SECRETS } from '../../server/codeEscapePuzzleSecrets.js';
import {
  createEmptyEscapeStore,
  startSinglePlayerEscape,
  createMultiplayerRoom,
  joinMultiplayerRoom,
  startMultiplayerMatch,
  submitEscapePuzzleAnswer,
  attemptOpenFinalExit,
  getAuthorizedEscapeRoomSnapshot,
  subscribeToRoomUpdates,
} from '../../server/codeEscapeAuthoritativeEngine.js';
import { dispatchCodeEscapeAction } from '../../api/code-escape.js';

function getValidAnswerForStage(languageId, difficulty, stage) {
  const secret = SERVER_PUZZLE_SECRETS.find(
    (p) => p.languageId === languageId && p.difficulty === difficulty && p.stage === stage
  );
  return secret.acceptedAnswers[0];
}

describe('CODEQUEST 2.0 — CODE ESCAPE (Complete 16-Requirement Gameplay, Multiplayer & Security Suite)', () => {
  let store;
  const player1 = { uid: 'uid_alpha', username: 'alpha_escape', avatarId: 'cyber-fox' };
  const player2 = { uid: 'uid_bravo', username: 'bravo_escape', avatarId: 'pixel-dragon' };
  const player3 = { uid: 'uid_charlie', username: 'charlie_escape', avatarId: 'quantum-owl' };
  const intruder = { uid: 'uid_intruder', username: 'mallory_x', avatarId: 'astro-bot' };

  beforeEach(() => {
    store = createEmptyEscapeStore();
    localStorage.clear();
    resetSandboxDBForTests(Date.UTC(2026, 11, 27, 3, 0, 0));
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('Cases 1, 2, 3, 4 & 5: enforces wrong-answer rejection, exact 1-key awards, sequential stage answers, 5-key ceiling, and locked door before 5 keys', async () => {
    const t0 = 1_700_000_000_000;
    const view0 = await startSinglePlayerEscape(store, {
      user: player1,
      languageId: 'c',
      difficulty: 'easy',
      durationMinutes: 10,
      nowMs: t0,
    });
    const roomId = view0.room.roomId;

    // Case 1: Wrong answer cannot produce a key
    const wrongOut = await submitEscapePuzzleAnswer(store, {
      callerUid: player1.uid,
      roomId,
      stage: 1,
      answer: '__WRONG_CODE_999__',
      nowMs: t0 + 1000,
    });
    expect(wrongOut.correct).toBe(false);
    expect(wrongOut.view.selfProgress.keysCollected).toBe(0);
    expect(wrongOut.view.selfProgress.currentStage).toBe(1);

    // Case 3a: Cannot skip ahead to Stage 2 while Stage 1 is unsolved
    await expect(
      submitEscapePuzzleAnswer(store, {
        callerUid: player1.uid,
        roomId,
        stage: 2,
        answer: getValidAnswerForStage('c', 'easy', 2),
        nowMs: t0 + 1500,
      })
    ).rejects.toThrow(/locked/i);

    // Case 2: Correct Stage 1 answer awards EXACTLY 1 key & unlocks Stage 2
    const s1Out = await submitEscapePuzzleAnswer(store, {
      callerUid: player1.uid,
      roomId,
      stage: 1,
      answer: getValidAnswerForStage('c', 'easy', 1),
      nowMs: t0 + 2000,
    });
    expect(s1Out.correct).toBe(true);
    expect(s1Out.keyAwarded).toBe(1);
    expect(s1Out.view.selfProgress.keysCollected).toBe(1);
    expect(s1Out.view.selfProgress.currentStage).toBe(2);

    // Duplicate Stage 1 submission cannot award another key
    const dupOut = await submitEscapePuzzleAnswer(store, {
      callerUid: player1.uid,
      roomId,
      stage: 1,
      answer: getValidAnswerForStage('c', 'easy', 1),
      nowMs: t0 + 2500,
    });
    expect(dupOut.correct).toBe(false);
    expect(dupOut.duplicateStage).toBe(true);
    expect(dupOut.view.selfProgress.keysCollected).toBe(1);

    // Case 3b: Submitting Stage 1's valid answer into Stage 2 must fail
    const wrongStageAns = await submitEscapePuzzleAnswer(store, {
      callerUid: player1.uid,
      roomId,
      stage: 2,
      answer: getValidAnswerForStage('c', 'easy', 1),
      nowMs: t0 + 3000,
    });
    expect(wrongStageAns.correct).toBe(false);
    expect(wrongStageAns.view.selfProgress.keysCollected).toBe(1);

    // Case 5: Final Exit Door stays strictly locked before all 5 keys (at 1, 2, 3, and 4 keys)
    for (const st of [2, 3, 4]) {
      await expect(
        attemptOpenFinalExit(store, { callerUid: player1.uid, roomId, nowMs: t0 + st * 2000 })
      ).rejects.toThrow(/Locked/i);

      const ok = await submitEscapePuzzleAnswer(store, {
        callerUid: player1.uid,
        roomId,
        stage: st,
        answer: getValidAnswerForStage('c', 'easy', st),
        nowMs: t0 + st * 2000 + 500,
      });
      expect(ok.correct).toBe(true);
      expect(ok.view.selfProgress.keysCollected).toBe(st);
    }

    // Still locked at 4/5 keys!
    await expect(
      attemptOpenFinalExit(store, { callerUid: player1.uid, roomId, nowMs: t0 + 12_000 })
    ).rejects.toThrow(/4\/5 keys/i);

    // Collect 5th key -> unlocks Final Exit, capped strictly at 5 keys (Case 4)
    const s5Out = await submitEscapePuzzleAnswer(store, {
      callerUid: player1.uid,
      roomId,
      stage: 5,
      answer: getValidAnswerForStage('c', 'easy', 5),
      nowMs: t0 + 14_000,
    });
    expect(s5Out.correct).toBe(true);
    expect(s5Out.finalExitAvailable).toBe(true);
    expect(s5Out.view.selfProgress.keysCollected).toBe(5);

    // Stage 6 does not exist; keys can never exceed 5
    await expect(
      submitEscapePuzzleAnswer(store, {
        callerUid: player1.uid,
        roomId,
        stage: 6,
        answer: 'anything',
        nowMs: t0 + 15_000,
      })
    ).rejects.toThrow(/Invalid puzzle stage/i);
  });

  it('Cases 7 & 8: completes Single-Player Victory with Personal Best tracking AND handles Single-Player Timeout cleanly', async () => {
    const t0 = 1_700_100_000_000;
    const sp = await startSinglePlayerEscape(store, {
      user: player1,
      languageId: 'python',
      difficulty: 'medium',
      durationMinutes: 5,
      nowMs: t0,
    });

    for (let st = 1; st <= 5; st += 1) {
      const res = await submitEscapePuzzleAnswer(store, {
        callerUid: player1.uid,
        roomId: sp.room.roomId,
        stage: st,
        answer: getValidAnswerForStage('python', 'medium', st),
        nowMs: t0 + st * 10_000,
      });
      expect(res.correct).toBe(true);
    }

    // Case 7: Open Final Exit at 65s -> Escaped Victory!
    const exitRes = await attemptOpenFinalExit(store, {
      callerUid: player1.uid,
      roomId: sp.room.roomId,
      nowMs: t0 + 65_000,
    });
    expect(exitRes.escaped).toBe(true);
    expect(exitRes.view.room.status).toBe('escaped');
    expect(exitRes.view.result.didEscape).toBe(true);
    expect(exitRes.view.result.completionTimeMs).toBe(65_000);
    expect(exitRes.view.result.isPersonalBest).toBe(true);
    expect(exitRes.view.personalStats.gamesPlayed).toBe(1);
    expect(exitRes.view.personalStats.successfulEscapes).toBe(1);
    expect(exitRes.view.personalStats.bestCompletionTimeMs).toBe(65_000);
    expect(exitRes.view.personalStats.totalKeysCollected).toBe(5);

    // Case 8: Single-Player Timeout after 5 minutes (300_000 ms) with 2 keys collected
    const spTimeout = await startSinglePlayerEscape(store, {
      user: player1,
      languageId: 'python',
      difficulty: 'medium',
      durationMinutes: 5,
      nowMs: t0 + 100_000,
    });
    await submitEscapePuzzleAnswer(store, {
      callerUid: player1.uid,
      roomId: spTimeout.room.roomId,
      stage: 1,
      answer: getValidAnswerForStage('python', 'medium', 1),
      nowMs: t0 + 115_000,
    });
    await submitEscapePuzzleAnswer(store, {
      callerUid: player1.uid,
      roomId: spTimeout.room.roomId,
      stage: 2,
      answer: getValidAnswerForStage('python', 'medium', 2),
      nowMs: t0 + 130_000,
    });

    // Query after deadline -> room transitions to 'expired', escape unsuccessful
    const expiredSnap = await getAuthorizedEscapeRoomSnapshot(store, {
      callerUid: player1.uid,
      roomId: spTimeout.room.roomId,
      nowMs: t0 + 100_000 + 5 * 60 * 1000 + 1,
    });
    expect(expiredSnap.room.status).toBe('expired');
    expect(expiredSnap.room.winnerUid).toBeNull();
    expect(expiredSnap.result.didEscape).toBe(false);
    expect(expiredSnap.result.keysCollected).toBe(2);
    expect(expiredSnap.personalStats.gamesPlayed).toBe(2);
    expect(expiredSnap.personalStats.successfulEscapes).toBe(1); // unchanged on timeout
    expect(expiredSnap.personalStats.totalKeysCollected).toBe(7); // 5 + 2
  });

  it('Cases 9, 10, 11 & 14: synchronizes real multiplayer progress, prevents simultaneous dual winners atomically, and blocks unauthorized outsiders', async () => {
    const t0 = 1_700_200_000_000;
    const lobby = await createMultiplayerRoom(store, {
      user: player1,
      languageId: 'javascript',
      difficulty: 'easy',
      durationMinutes: 10,
      nowMs: t0,
    });

    await joinMultiplayerRoom(store, {
      user: player2,
      roomCode: lobby.room.roomCode,
      nowMs: t0 + 1000,
    });
    await joinMultiplayerRoom(store, {
      user: player3,
      roomCode: lobby.room.roomCode,
      nowMs: t0 + 2000,
    });

    // Case 14: Unauthorized outsider cannot view, submit, or open exit on private room
    await expect(
      getAuthorizedEscapeRoomSnapshot(store, {
        callerUid: intruder.uid,
        roomId: lobby.room.roomId,
        nowMs: t0 + 2500,
      })
    ).rejects.toThrow(/Forbidden/i);

    // Non-host cannot start the match
    await expect(
      startMultiplayerMatch(store, {
        callerUid: player2.uid,
        roomId: lobby.room.roomId,
        nowMs: t0 + 2800,
      })
    ).rejects.toThrow(/Only the room host/i);

    // Case 9: Subscribe Player 1 and Player 3 to live broadcasts before Host starts
    const p3LiveSnapshots = [];
    const unsubP3 = subscribeToRoomUpdates(store, lobby.room.roomId, player3.uid, (snap) => {
      p3LiveSnapshots.push(snap);
    });

    await startMultiplayerMatch(store, {
      callerUid: player1.uid,
      roomId: lobby.room.roomId,
      nowMs: t0 + 3000,
    });

    // Both Player 1 and Player 2 race to collect all 5 keys
    for (let st = 1; st <= 5; st += 1) {
      const ans = getValidAnswerForStage('javascript', 'easy', st);
      await submitEscapePuzzleAnswer(store, {
        callerUid: player1.uid,
        roomId: lobby.room.roomId,
        stage: st,
        answer: ans,
        nowMs: t0 + 3000 + st * 4000,
      });
      await submitEscapePuzzleAnswer(store, {
        callerUid: player2.uid,
        roomId: lobby.room.roomId,
        stage: st,
        answer: ans,
        nowMs: t0 + 3200 + st * 4000,
      });
    }

    unsubP3();
    // Player 3 received real-time broadcasts showing Player 1 & Player 2 reaching 5/5 keys ("FINAL EXIT AVAILABLE") WITHOUT auto-declaring winner yet!
    const latestLiveForP3 = p3LiveSnapshots[p3LiveSnapshots.length - 1];
    expect(latestLiveForP3.room.status).toBe('active');
    expect(latestLiveForP3.room.winnerUid).toBeNull();
    const p1InHud = latestLiveForP3.players.find((p) => p.uid === player1.uid);
    const p2InHud = latestLiveForP3.players.find((p) => p.uid === player2.uid);
    expect(p1InHud.keysCollected).toBe(5);
    expect(p1InHud.finalExitAvailable).toBe(true);
    expect(p2InHud.keysCollected).toBe(5);

    // Cases 10 & 11: Simultaneous `OPEN EXIT` requests from Player 2 and Player 1!
    const [p2Open, p1Open] = await Promise.all([
      attemptOpenFinalExit(store, {
        callerUid: player2.uid,
        roomId: lobby.room.roomId,
        nowMs: t0 + 30_000,
      }),
      attemptOpenFinalExit(store, {
        callerUid: player1.uid,
        roomId: lobby.room.roomId,
        nowMs: t0 + 30_000,
      }),
    ]);

    // Exactly ONE player wins; simultaneous commit cannot produce two escaped=true winners
    const winnersCount = [p2Open, p1Open].filter((r) => r.escaped && !r.alreadyResolved).length;
    expect(winnersCount).toBe(1);
    expect(p2Open.escaped).toBe(true);
    expect(p1Open.escaped).toBe(false);
    expect(p1Open.alreadyResolved).toBe(true);
    expect(p1Open.winnerUid).toBe(player2.uid);
  });

  it('Cases 12 & 13: resolves Multiplayer Timeout winner by highest key count, earliest last-key timestamp tie-breaker, and exact timestamp tie', async () => {
    const t0 = 1_700_300_000_000;

    // 12: Highest key count wins on timeout (Player 2 has 3 keys, Player 1 has 2 keys)
    const rA = await createMultiplayerRoom(store, { user: player1, languageId: 'c', difficulty: 'medium', durationMinutes: 5, nowMs: t0 });
    await joinMultiplayerRoom(store, { user: player2, roomCode: rA.room.roomCode, nowMs: t0 + 500 });
    await startMultiplayerMatch(store, { callerUid: player1.uid, roomId: rA.room.roomId, nowMs: t0 + 1000 });

    for (const st of [1, 2]) {
      const ans = getValidAnswerForStage('c', 'medium', st);
      await submitEscapePuzzleAnswer(store, { callerUid: player1.uid, roomId: rA.room.roomId, stage: st, answer: ans, nowMs: t0 + 5000 * st });
      await submitEscapePuzzleAnswer(store, { callerUid: player2.uid, roomId: rA.room.roomId, stage: st, answer: ans, nowMs: t0 + 6000 * st });
    }
    await submitEscapePuzzleAnswer(store, {
      callerUid: player2.uid,
      roomId: rA.room.roomId,
      stage: 3,
      answer: getValidAnswerForStage('c', 'medium', 3),
      nowMs: t0 + 20_000,
    });

    const snapA = await getAuthorizedEscapeRoomSnapshot(store, {
      callerUid: player1.uid,
      roomId: rA.room.roomId,
      nowMs: t0 + 1000 + 5 * 60 * 1000 + 10,
    });
    expect(snapA.room.status).toBe('expired');
    expect(snapA.room.winnerUid).toBe(player2.uid);
    expect(snapA.room.winReason).toBe('timeout_highest_keys');

    // 13a: Equal key counts (2 vs 2) -> Player who collected 2nd key EARLIER wins!
    const rB = await createMultiplayerRoom(store, { user: player1, languageId: 'c', difficulty: 'easy', durationMinutes: 5, nowMs: t0 });
    await joinMultiplayerRoom(store, { user: player2, roomCode: rB.room.roomCode, nowMs: t0 + 500 });
    await startMultiplayerMatch(store, { callerUid: player1.uid, roomId: rB.room.roomId, nowMs: t0 + 1000 });

    await submitEscapePuzzleAnswer(store, { callerUid: player1.uid, roomId: rB.room.roomId, stage: 1, answer: getValidAnswerForStage('c', 'easy', 1), nowMs: t0 + 4000 });
    await submitEscapePuzzleAnswer(store, { callerUid: player2.uid, roomId: rB.room.roomId, stage: 1, answer: getValidAnswerForStage('c', 'easy', 1), nowMs: t0 + 3000 });
    // Player 1 gets Key 2 at +9000, Player 2 gets Key 2 earlier at +7500
    await submitEscapePuzzleAnswer(store, { callerUid: player1.uid, roomId: rB.room.roomId, stage: 2, answer: getValidAnswerForStage('c', 'easy', 2), nowMs: t0 + 9000 });
    await submitEscapePuzzleAnswer(store, { callerUid: player2.uid, roomId: rB.room.roomId, stage: 2, answer: getValidAnswerForStage('c', 'easy', 2), nowMs: t0 + 7500 });

    const snapB = await getAuthorizedEscapeRoomSnapshot(store, {
      callerUid: player1.uid,
      roomId: rB.room.roomId,
      nowMs: t0 + 1000 + 5 * 60 * 1000 + 10,
    });
    expect(snapB.room.winnerUid).toBe(player2.uid);
    expect(snapB.room.winReason).toBe('timeout_tiebreaker_speed');

    // 13b: Equal key counts AND identical `lastKeyCollectedAtMs` -> Official Tie!
    const rC = await createMultiplayerRoom(store, { user: player1, languageId: 'c', difficulty: 'easy', durationMinutes: 5, nowMs: t0 });
    await joinMultiplayerRoom(store, { user: player2, roomCode: rC.room.roomCode, nowMs: t0 + 500 });
    await startMultiplayerMatch(store, { callerUid: player1.uid, roomId: rC.room.roomId, nowMs: t0 + 1000 });

    await submitEscapePuzzleAnswer(store, { callerUid: player1.uid, roomId: rC.room.roomId, stage: 1, answer: getValidAnswerForStage('c', 'easy', 1), nowMs: t0 + 5000 });
    await submitEscapePuzzleAnswer(store, { callerUid: player2.uid, roomId: rC.room.roomId, stage: 1, answer: getValidAnswerForStage('c', 'easy', 1), nowMs: t0 + 5000 });

    const snapC = await getAuthorizedEscapeRoomSnapshot(store, {
      callerUid: player1.uid,
      roomId: rC.room.roomId,
      nowMs: t0 + 1000 + 5 * 60 * 1000 + 10,
    });
    expect(snapC.room.isTie).toBe(true);
    expect(snapC.room.winnerUid).toBeNull();
    expect(snapC.room.tiedWinnerUids).toEqual(expect.arrayContaining([player1.uid, player2.uid]));
    expect(snapC.room.winReason).toBe('timeout_exact_tie');
  });

  it('Case 15: never exposes private puzzle answers in public catalogs, room API payloads, or client source files', async () => {
    // 1. Public puzzle catalog contains 75 puzzles and ZERO plaintext answer keys
    expect(PUBLIC_ESCAPE_PUZZLES.length).toBe(75);
    for (const pub of PUBLIC_ESCAPE_PUZZLES) {
      expect(pub.acceptedAnswers).toBeUndefined();
      expect(pub.correctAnswer).toBeUndefined();
      expect(pub.explanation).toBeUndefined();
      expect(Array.isArray(pub.offlineAnswerDigests)).toBe(true);
      expect(pub.offlineAnswerDigests[0]).toMatch(/^[0-9a-f]{64}$/);
    }

    // 2. Server room snapshot never leaks `acceptedAnswers` or locked future stage prompts
    const sp = await startSinglePlayerEscape(store, {
      user: player1,
      languageId: 'cpp',
      difficulty: 'hard',
      durationMinutes: 10,
    });
    const rawJson = JSON.stringify(sp);
    expect(rawJson).not.toContain('acceptedAnswers');
    expect(sp.puzzles[0].locked).toBe(false);
    expect(sp.puzzles[1].locked).toBe(true);
    expect(sp.puzzles[1].codeSnippet).toBeUndefined();

    // 3. No file under `src/` imports `server/codeEscapePuzzleSecrets`
    const gamingFiles = [
      path.resolve(process.cwd(), 'src/data/codeEscapePublicCatalog.js'),
      path.resolve(process.cwd(), 'src/services/codeEscapeEngine.js'),
      path.resolve(process.cwd(), 'src/services/codeEscapeService.js'),
      path.resolve(process.cwd(), 'src/pages/GamingPage.jsx'),
    ];
    for (const f of gamingFiles) {
      const src = fs.readFileSync(f, 'utf8');
      expect(src).not.toContain('codeEscapePuzzleSecrets.js\'');
      expect(src).not.toMatch(/from\s+['"][^'"]*codeEscapePuzzleSecrets/);
    }
  });

  it('Cases 6 & 16: renders Gaming nav in AppShell, plays Code Escape through React UI, illuminates key slots & door keyholes, and reaches ESCAPED! victory', async () => {
    const user = await registerAccount({
      email: 'escapist@codequest.dev',
      password: 'EscapePassword!26',
      username: 'cyber_escapist',
      avatarId: 'cyber-fox',
    });

    // Route `/api/code-escape` fetches directly into our authoritative Node dispatcher
    const origFetch = global.fetch;
    global.fetch = vi.fn(async (input, init = {}) => {
      const urlStr = typeof input === 'string' ? input : input.url;
      if (urlStr.startsWith('/api/code-escape')) {
        const parsed = new URL(urlStr, 'http://localhost');
        const query = Object.fromEntries(parsed.searchParams.entries());
        const body = init.body ? JSON.parse(init.body) : {};
        const out = await dispatchCodeEscapeAction({
          method: init.method || 'GET',
          headers: init.headers || {},
          query,
          body,
        });
        return new Response(JSON.stringify(out.json), {
          status: out.status,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      return origFetch ? origFetch(input, init) : new Response('{}', { status: 200 });
    });

    render(
      <MemoryRouter initialEntries={['/gaming']}>
        <ThemeProvider>
          <AuthProvider>
            <App />
          </AuthProvider>
        </ThemeProvider>
      </MemoryRouter>
    );

    // Verify Gaming navigation item & Code Escape Hub load inside AppShell
    await waitFor(() => {
      expect(screen.getByTestId('code-escape-hub')).toBeInTheDocument();
    });
    expect(screen.getAllByText(/^Gaming$/i).length).toBeGreaterThan(0);
    expect(screen.getByText(/5 KEYS\. 1 EXIT\. BEAT THE CLOCK\./i)).toBeInTheDocument();

    // Start Single-Player (default C, Medium, 10 Min)
    fireEvent.click(screen.getByTestId('start-single-player-btn'));

    await waitFor(() => {
      expect(screen.getByTestId('escape-room-active-scene')).toBeInTheDocument();
    });

    // Verify initial 5-slot inventory & locked Final Exit Door
    expect(screen.getByTestId('key-slot-1')).toHaveAttribute('data-slot-state', 'AVAILABLE');
    expect(screen.getByTestId('key-slot-2')).toHaveAttribute('data-slot-state', 'LOCKED');
    expect(screen.getByTestId('final-exit-door')).toHaveAttribute('data-door-state', 'LOCKED');
    expect(screen.getByTestId('open-final-exit-btn')).toBeDisabled();

    // Solve all 5 stages sequentially through the actual React UI console!
    for (let stage = 1; stage <= 5; stage += 1) {
      const input = await screen.findByTestId('escape-code-input');
      fireEvent.change(input, {
        target: { value: getValidAnswerForStage(user.selectedLanguage || 'c', 'medium', stage) },
      });
      fireEvent.click(screen.getByTestId('submit-escape-code-btn'));

      // Verify Key Collection Animation materializes!
      const overlay = await screen.findByTestId('key-collection-overlay');
      expect(overlay).toHaveTextContent(new RegExp(`KEY ACQUIRED — 0${stage}/05`, 'i'));
      expect(screen.getByTestId(`key-slot-${stage}`)).toHaveAttribute('data-slot-state', 'COLLECTED');
      expect(screen.getByTestId(`door-keyhole-${stage}`)).toHaveAttribute('data-engaged', 'true');

      // Advance past key celebration overlay
      const continueBtn = overlay.querySelector('button');
      fireEvent.click(continueBtn);
    }

    // After 5th key: Final Exit Door unlocks & OPEN EXIT button becomes active!
    await waitFor(() => {
      expect(screen.getByTestId('final-exit-door')).toHaveAttribute('data-door-state', 'UNLOCKED');
      expect(screen.getByTestId('open-final-exit-btn')).not.toBeDisabled();
    });

    fireEvent.click(screen.getByTestId('open-final-exit-btn'));

    // Full-screen Victory Screen renders ESCAPED!
    const victory = await screen.findByTestId('escape-victory-screen');
    expect(victory).toHaveTextContent('ESCAPED!');
    expect(victory).toHaveTextContent('YOU CRACKED THE CODE AND BROKE FREE.');
  });
});
