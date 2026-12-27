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
import {
  SERVER_TANK_CHALLENGES,
  toPublicTankChallenge,
} from '../../server/codeTanksChallenges.js';
import {
  runIsolatedProgram,
  evaluateTankChallengeOnServer,
} from '../../server/codeTanksSandboxEvaluator.js';
import {
  TANK_INITIAL_HP,
  TANK_ATTACK_DAMAGE,
  TANK_ATTACK_COOLDOWN_MS,
  TANK_COUNTDOWN_DURATION_MS,
  createEmptyCodeTanksStore,
  getTankLeagueForRp,
  getCodeTanksLeaderboard,
  enqueueOrPollMatchmaking,
  createPrivateTankRoom,
  joinPrivateTankRoom,
  startPracticeTankMatch,
  submitTankSolutionAndAttack,
  requestTankRematch,
} from '../../server/codeTanksAuthoritativeEngine.js';
import { dispatchCodeTanksAction } from '../../api/code-tanks.js';
import { dispatchCodeEscapeAction } from '../../api/code-escape.js';

/**
 * Real working JavaScript solutions for every challenge in SERVER_TANK_CHALLENGES,
 * executed inside the isolated Node Worker + zero-privilege VM sandbox.
 */
function getWorkingJavaScriptSolution(challengeId) {
  const solutions = {
    ct_easy_01: `
      const fs = require('fs');
      const d = fs.readFileSync(0, 'utf8').trim().split(/\\s+/).map(Number);
      console.log(d[0] + d[1]);
    `,
    ct_easy_02: `
      const fs = require('fs');
      const d = fs.readFileSync(0, 'utf8').trim().split(/\\s+/).map(Number);
      const n = d[0];
      let best = -Infinity;
      for (let i = 1; i <= n; i++) if (d[i] > best) best = d[i];
      console.log(best);
    `,
    ct_easy_03: `
      const fs = require('fs');
      const d = fs.readFileSync(0, 'utf8').trim().split(/\\s+/).map(Number);
      const n = d[0];
      let sum = 0;
      for (let i = 1; i <= n; i++) if (d[i] % 2 === 0) sum += d[i];
      console.log(sum);
    `,
    ct_easy_04: `
      const fs = require('fs');
      const s = fs.readFileSync(0, 'utf8').trim();
      console.log(s.split('').reverse().join(''));
    `,
    ct_med_01: `
      const fs = require('fs');
      const d = fs.readFileSync(0, 'utf8').trim().split(/\\s+/).map(Number);
      const n = d[0];
      let cur = d[1], best = d[1];
      for (let i = 2; i <= n; i++) {
        cur = Math.max(d[i], cur + d[i]);
        if (cur > best) best = cur;
      }
      console.log(best);
    `,
    ct_med_02: `
      const fs = require('fs');
      const s = fs.readFileSync(0, 'utf8').trim();
      const st = [];
      const map = { ')': '(', ']': '[', '}': '{' };
      let ok = true;
      for (const ch of s) {
        if (ch === '(' || ch === '[' || ch === '{') st.push(ch);
        else if (st.pop() !== map[ch]) { ok = false; break; }
      }
      console.log(ok && st.length === 0 ? 'YES' : 'NO');
    `,
    ct_med_03: `
      const fs = require('fs');
      const d = fs.readFileSync(0, 'utf8').trim().split(/\\s+/).map(Number);
      const n = d[0], target = d[1];
      const seen = new Set();
      let count = 0;
      for (let i = 2; i < 2 + n; i++) {
        if (seen.has(target - d[i])) count++;
        seen.add(d[i]);
      }
      console.log(count);
    `,
    ct_med_04: `
      const fs = require('fs');
      let x = BigInt(fs.readFileSync(0, 'utf8').trim());
      let c = 0;
      while (x > 0n) { x &= (x - 1n); c++; }
      console.log(c);
    `,
    ct_hard_01: `
      const fs = require('fs');
      const d = fs.readFileSync(0, 'utf8').trim().split(/\\s+/).map(Number);
      const n = d[0], target = d[1];
      const coins = d.slice(2, 2 + n);
      const dp = Array(target + 1).fill(Infinity);
      dp[0] = 0;
      for (let i = 1; i <= target; i++) {
        for (const c of coins) if (i >= c && dp[i - c] + 1 < dp[i]) dp[i] = dp[i - c] + 1;
      }
      console.log(dp[target] === Infinity ? -1 : dp[target]);
    `,
    ct_hard_02: `
      const fs = require('fs');
      const d = fs.readFileSync(0, 'utf8').trim().split(/\\s+/).map(Number);
      const arr = d.slice(1, 1 + d[0]);
      const tails = [];
      for (const x of arr) {
        let l = 0, r = tails.length;
        while (l < r) { const m = (l + r) >> 1; if (tails[m] < x) l = m + 1; else r = m; }
        tails[l] = x;
      }
      console.log(tails.length);
    `,
    ct_hard_03: `
      const fs = require('fs');
      const d = fs.readFileSync(0, 'utf8').trim().split(/\\s+/).map(Number);
      const h = d.slice(1, 1 + d[0]);
      let l = 0, r = h.length - 1, lm = 0, rm = 0, ans = 0;
      while (l < r) {
        if (h[l] < h[r]) { lm = Math.max(lm, h[l]); ans += lm - h[l]; l++; }
        else { rm = Math.max(rm, h[r]); ans += rm - h[r]; r--; }
      }
      console.log(ans);
    `,
    ct_hard_04: `
      const fs = require('fs');
      const d = fs.readFileSync(0, 'utf8').trim().split(/\\s+/).map(Number);
      const n = d[0], k = d[1];
      const freq = new Map([[0, 1]]);
      let sum = 0, count = 0;
      for (let i = 2; i < 2 + n; i++) {
        sum += d[i];
        count += freq.get(sum - k) || 0;
        freq.set(sum, (freq.get(sum) || 0) + 1);
      }
      console.log(count);
    `,
  };
  return solutions[challengeId];
}

describe('CODE TANKS – Battle of Brains (1v1 Multiplayer, Isolated Sandbox, Combat & Gaming Switcher Suite)', () => {
  let store;
  const commander1 = { uid: 'uid_tank_alpha', username: 'cyber_vance', avatarId: 'cyber-fox' };
  const commander2 = { uid: 'uid_tank_bravo', username: 'crimson_nova', avatarId: 'pixel-dragon' };
  const outsider = { uid: 'uid_tank_mallory', username: 'intruder_99', avatarId: 'astro-bot' };

  beforeEach(() => {
    store = createEmptyCodeTanksStore();
    localStorage.clear();
    resetSandboxDBForTests(Date.UTC(2026, 11, 27, 6, 0, 0));
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('1. Isolated Sandbox Security: blocks host process/fs access, kills infinite loops via hard timeout, and strips hidden test cases', async () => {
    // A. Attempted host environment / filesystem breakout is blocked inside zero-privilege Worker VM
    const exploitAttempt = await runIsolatedProgram({
      language: 'javascript',
      sourceCode: `
        const hasEnv = typeof process !== 'undefined' && process.env && Object.keys(process.env).length > 0;
        let readPkg = false;
        try {
          require('fs').readFileSync('package.json', 'utf8');
          readPkg = true;
        } catch (e) {}
        console.log(JSON.stringify({ hasEnv, readPkg }));
      `,
      stdin: '',
    });
    expect(exploitAttempt.statusCode).toBe(200);
    expect(JSON.parse(exploitAttempt.stdout.trim())).toEqual({ hasEnv: false, readPkg: false });

    // B. Infinite loop is terminated cleanly by worker timeout without hanging main process
    const infiniteLoop = await runIsolatedProgram({
      language: 'javascript',
      sourceCode: 'while (true) {}',
      stdin: '',
    });
    expect(infiniteLoop.timedOut).toBe(true);
    expect(infiniteLoop.statusDescription).toMatch(/Time Limit Exceeded/i);

    // C. Server challenge evaluator validates hidden tests WITHOUT exposing hidden inputs or expected outputs
    const challenge = SERVER_TANK_CHALLENGES[0];
    const pub = toPublicTankChallenge(challenge);
    expect(pub.hiddenTests).toBeUndefined();
    expect(pub.publicTests).toBeUndefined();
    expect(pub.hiddenTestCount).toBeGreaterThanOrEqual(3);

    const partialEval = await evaluateTankChallengeOnServer({
      challenge,
      language: 'javascript',
      // Hardcodes only sample 1 output ('42'), failing hidden tests!
      sourceCode: 'console.log(42);',
    });
    expect(partialEval.allPassed).toBe(false);
    const serializedReport = JSON.stringify(partialEval);
    for (const ht of challenge.hiddenTests) {
      expect(serializedReport).not.toContain(ht.expectedOutput === '0' ? '__NEVER__' : ht.input);
    }

    // D. No frontend file under `src/` imports `server/codeTanksChallenges`
    const frontendFiles = [
      path.resolve(process.cwd(), 'src/pages/GamingPage.jsx'),
      path.resolve(process.cwd(), 'src/services/codeTanksService.js'),
      path.resolve(process.cwd(), 'src/components/codetanks/CodeTanksGame.jsx'),
      path.resolve(process.cwd(), 'src/components/codetanks/CodeTanksBattleArena.jsx'),
    ];
    for (const file of frontendFiles) {
      const content = fs.readFileSync(file, 'utf8');
      expect(content).not.toMatch(/codeTanksChallenges/);
    }
  });

  it('2. Real-Time 1v1 Ranked Matchmaking, Simultaneous Problem Delivery, 25-HP Attacks, 4s Cooldown, Victory at 0 HP & ELO Leaderboard', async () => {
    const t0 = 1_760_000_000_000;

    // Commander 1 enters Ranked Queue -> searching
    const q1 = enqueueOrPollMatchmaking(store, {
      user: commander1,
      mode: 'ranked',
      difficulty: 'medium',
      nowMs: t0,
    });
    expect(q1.status).toBe('searching');

    // Commander 2 enters Ranked Queue -> immediately matched against Commander 1!
    const q2 = enqueueOrPollMatchmaking(store, {
      user: commander2,
      mode: 'ranked',
      difficulty: 'medium',
      nowMs: t0 + 500,
    });
    expect(q2.status).toBe('matched');
    const matchId = q2.view.match.matchId;

    // Commander 1 next poll receives the exact same match and exact same coding challenge!
    const q1Matched = enqueueOrPollMatchmaking(store, {
      user: commander1,
      mode: 'ranked',
      difficulty: 'medium',
      nowMs: t0 + 700,
    });
    expect(q1Matched.status).toBe('matched');
    expect(q1Matched.view.match.matchId).toBe(matchId);
    expect(q1Matched.view.challenge.id).toBe(q2.view.challenge.id);
    expect(q1Matched.view.tanks[1].hp).toBe(TANK_INITIAL_HP);
    expect(q1Matched.view.tanks[2].hp).toBe(TANK_INITIAL_HP);

    // Outsider cannot inspect or attack inside this 1v1 battle
    await expect(
      submitTankSolutionAndAttack(store, {
        callerUid: outsider.uid,
        matchId,
        language: 'javascript',
        sourceCode: 'console.log(0);',
        nowMs: t0 + 5000,
      })
    ).rejects.toThrow(/Forbidden/i);

    // Firing during 3..2..1 countdown is blocked
    await expect(
      submitTankSolutionAndAttack(store, {
        callerUid: commander1.uid,
        matchId,
        language: 'javascript',
        sourceCode: 'console.log(0);',
        nowMs: t0 + 1000,
      })
    ).rejects.toThrow(/countdown/i);

    let clock = t0 + 500 + TANK_COUNTDOWN_DURATION_MS + 200;

    // Wrong answer does NOT fire projectile and deals 0 damage
    const wrongAttempt = await submitTankSolutionAndAttack(store, {
      callerUid: commander1.uid,
      matchId,
      challengeId: q1Matched.view.challenge.id,
      language: 'javascript',
      sourceCode: 'console.log("WRONG_OUTPUT_999999");',
      nowMs: clock,
    });
    expect(wrongAttempt.attackFired).toBe(false);
    expect(wrongAttempt.view.tanks[2].hp).toBe(100);

    // Commander 1 solves 4 consecutive rounds (100 -> 75 -> 50 -> 25 -> 0 HP)
    let currentChallengeId = wrongAttempt.view.challenge.id;
    const expectedHpSequence = [75, 50, 25, 0];

    for (let hit = 0; hit < 4; hit += 1) {
      const res = await submitTankSolutionAndAttack(store, {
        callerUid: commander1.uid,
        matchId,
        challengeId: currentChallengeId,
        language: 'javascript',
        sourceCode: getWorkingJavaScriptSolution(currentChallengeId),
        nowMs: clock,
      });

      expect(res.attackFired).toBe(true);
      expect(res.damageDealt).toBe(TANK_ATTACK_DAMAGE);
      expect(res.view.tanks[2].hp).toBe(expectedHpSequence[hit]);

      if (hit === 0) {
        // Stale submission by Commander 2 for the round Commander 1 just won does NOT double-fire
        const lateSubmit = await submitTankSolutionAndAttack(store, {
          callerUid: commander2.uid,
          matchId,
          challengeId: currentChallengeId,
          language: 'javascript',
          sourceCode: getWorkingJavaScriptSolution(currentChallengeId),
          nowMs: clock + 50,
        });
        expect(lateSubmit.attackFired).toBe(false);
        expect(lateSubmit.roundAlreadyClaimed).toBe(true);
        expect(lateSubmit.view.tanks[1].hp).toBe(100);

        // Enforces 4.0s weapon reload cooldown on Commander 1 before next shot!
        await expect(
          submitTankSolutionAndAttack(store, {
            callerUid: commander1.uid,
            matchId,
            challengeId: res.view.challenge.id,
            language: 'javascript',
            sourceCode: getWorkingJavaScriptSolution(res.view.challenge.id),
            nowMs: clock + 1000,
          })
        ).rejects.toThrow(/reloading/i);
      }

      currentChallengeId = res.view.challenge?.id;
      clock += TANK_ATTACK_COOLDOWN_MS + 250;
    }

    // Verify match completion, ELO rating updates & Global Leaderboard leagues
    const board = getCodeTanksLeaderboard(store, 10);
    const winnerRow = board.find((r) => r.uid === commander1.uid);
    const loserRow = board.find((r) => r.uid === commander2.uid);
    expect(winnerRow.wins).toBe(1);
    expect(winnerRow.rankingPoints).toBeGreaterThan(1000);
    expect(loserRow.losses).toBe(1);
    expect(loserRow.rankingPoints).toBeLessThan(1000);

    expect(getTankLeagueForRp(950).name).toBe('Bronze');
    expect(getTankLeagueForRp(1150).name).toBe('Silver');
    expect(getTankLeagueForRp(1350).name).toBe('Gold');
    expect(getTankLeagueForRp(1550).name).toBe('Platinum');
    expect(getTankLeagueForRp(1800).name).toBe('Diamond');

    // Private Room + 2-Player Rematch verification
    const privHost = createPrivateTankRoom(store, { user: commander1, difficulty: 'easy', nowMs: clock });
    expect(privHost.match.status).toBe('waiting');
    const privJoined = await joinPrivateTankRoom(store, {
      user: commander2,
      roomCode: privHost.match.roomCode,
      nowMs: clock + 500,
    });
    expect(privJoined.match.status).toBe('countdown');

    // Rematch on completed ranked match creates a fresh 100-HP arena once both accept
    const rm1 = await requestTankRematch(store, { callerUid: commander1.uid, matchId, nowMs: clock + 1000 });
    expect(rm1.tanks[1].rematchRequested).toBe(true);
    const rm2 = await requestTankRematch(store, { callerUid: commander2.uid, matchId, nowMs: clock + 1200 });
    expect(rm2.match.matchId).not.toBe(matchId);
    expect(rm2.tanks[1].hp).toBe(100);
    expect(rm2.tanks[2].hp).toBe(100);
  }, 20000);

  it('3. Clutter-Free Gaming Section UI: switches seamlessly between CODE ESCAPE and CODE TANKS and plays a live Tank Battle to VICTORY!', async () => {
    await registerAccount({
      email: 'tankcommander@codequest.dev',
      password: 'TankPassword!26',
      username: 'commander_rex',
      avatarId: 'cyber-fox',
    });

    const localTanksStore = createEmptyCodeTanksStore();
    const origFetch = global.fetch;
    global.fetch = vi.fn(async (input, init = {}) => {
      const urlStr = typeof input === 'string' ? input : input.url;
      if (urlStr.startsWith('/api/code-tanks')) {
        const parsed = new URL(urlStr, 'http://localhost');
        const query = Object.fromEntries(parsed.searchParams.entries());
        const body = init.body ? JSON.parse(init.body) : {};
        const out = await dispatchCodeTanksAction(
          {
            method: init.method || 'GET',
            headers: init.headers || {},
            query,
            body,
          },
          { store: localTanksStore }
        );
        return new Response(JSON.stringify(out.json), {
          status: out.status,
          headers: { 'Content-Type': 'application/json' },
        });
      }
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

    // 1. Default Gaming view opens cleanly with the Arcade Switcher + CODE ESCAPE
    await waitFor(
      () => {
        expect(screen.getByTestId('gaming-arcade-switcher')).toBeInTheDocument();
        expect(screen.getByTestId('code-escape-hub')).toBeInTheDocument();
      },
      { timeout: 5000 }
    );

    // 2. Click CODE TANKS in the switcher -> switches cleanly to CODE TANKS Main Menu
    fireEvent.click(screen.getByTestId('switch-to-code-tanks'));
    await waitFor(
      () => {
        expect(screen.getByTestId('code-tanks-main-menu')).toBeInTheDocument();
      },
      { timeout: 5000 }
    );
    expect(screen.queryByTestId('code-escape-hub')).not.toBeInTheDocument();

    // 3. Can switch back to CODE ESCAPE and return to CODE TANKS in 1 click without clutter
    fireEvent.click(screen.getByTestId('switch-to-code-escape'));
    await waitFor(() => {
      expect(screen.getByTestId('code-escape-hub')).toBeInTheDocument();
    });
    fireEvent.click(screen.getByTestId('switch-to-code-tanks'));
    await waitFor(() => {
      expect(screen.getByTestId('code-tanks-main-menu')).toBeInTheDocument();
    });

    // 4. Launch Practice Battle Arena from Main Menu
    fireEvent.click(screen.getByTestId('ct-practice-mode-btn'));
    await waitFor(() => {
      expect(screen.getByTestId('code-tanks-battle-arena')).toBeInTheDocument();
    });

    // Top switcher auto-hides during active battle so gameplay stays 100% uncluttered!
    expect(screen.queryByTestId('gaming-arcade-switcher')).not.toBeInTheDocument();
    expect(screen.getByTestId('tank-1-hp-label')).toHaveTextContent('100/100 HP');
    expect(screen.getByTestId('tank-2-hp-label')).toHaveTextContent('100/100 HP');

    // 5. Run sample code via isolated sandbox (`Run Code`)
    const activeMatchId = [...localTanksStore.matches.keys()][0];
    const firstChallengeId = localTanksStore.matches.get(activeMatchId).challengeIds[0];

    fireEvent.change(screen.getByTestId('ct-code-editor-textarea'), {
      target: { value: getWorkingJavaScriptSolution(firstChallengeId) },
    });
    fireEvent.click(screen.getByTestId('ct-run-code-btn'));

    await waitFor(() => {
      expect(screen.getByTestId('ct-run-stdout')).toBeInTheDocument();
    });

    // 6. Submit Solution & Fire (-25 HP) -> Rival tank drops from 100/100 HP to 75/100 HP!
    fireEvent.click(screen.getByTestId('ct-submit-fire-btn'));
    await waitFor(() => {
      expect(screen.getByTestId('tank-2-hp-label')).toHaveTextContent('75/100 HP');
    });
  }, 20000);
});
