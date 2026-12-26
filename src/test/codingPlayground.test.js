import { describe, it, expect, beforeEach } from 'vitest';
import {
  handleExecuteRequest,
  resetRateLimiterForTests,
} from '../../api/execute.js';

describe('CODEQUEST 2.0 — Secure Judge0 Execution Backend Proxy', () => {
  beforeEach(() => {
    resetRateLimiterForTests();
  });

  it('never simulates compilation when JUDGE0_API_URL is unconfigured (returns HTTP 503 configured: false)', async () => {
    const res = await handleExecuteRequest(
      {
        method: 'POST',
        body: { mode: 'run', language: 'c', sourceCode: 'int main(void){return 0;}' },
      },
      { env: {} }
    );
    expect(res.status).toBe(503);
    expect(res.json.configured).toBe(false);
  });

  it('rejects disallowed language identifiers and enforces sliding-window rate limits', async () => {
    const badLang = await handleExecuteRequest(
      {
        method: 'POST',
        body: { mode: 'run', language: 'bash_shell_exploit', sourceCode: 'ls' },
      },
      { env: { JUDGE0_API_URL: 'https://judge0.example.com' } }
    );
    expect(badLang.status).toBe(400);

    // Rate-limit check: 15 requests/min allowed, 16th blocked with 429
    const fakeFetch = async () => ({
      ok: true,
      json: async () => ({ status: { id: 3, description: 'Accepted' }, stdout: 'ok\n' }),
    });

    for (let i = 0; i < 15; i += 1) {
      const okRes = await handleExecuteRequest(
        {
          method: 'POST',
          headers: { 'x-forwarded-for': '203.0.113.9' },
          body: { mode: 'run', language: 'c', sourceCode: 'int main(void){return 0;}' },
        },
        { env: { JUDGE0_API_URL: 'https://judge0.example.com' }, fetchImpl: fakeFetch, now: 10000 }
      );
      expect(okRes.status).toBe(200);
    }

    const rateLimited = await handleExecuteRequest(
      {
        method: 'POST',
        headers: { 'x-forwarded-for': '203.0.113.9' },
        body: { mode: 'run', language: 'c', sourceCode: 'int main(void){return 0;}' },
      },
      { env: { JUDGE0_API_URL: 'https://judge0.example.com' }, fetchImpl: fakeFetch, now: 10500 }
    );
    expect(rateLimited.status).toBe(429);
  });

  it('verifies public + hidden test cases server-side while stripping hidden test case inputs & expected outputs', async () => {
    const fakeJudge0Fetch = async (_url, opts) => {
      const payload = JSON.parse(opts.body);
      const [a, b] = String(payload.stdin).split(' ').map(Number);
      return {
        ok: true,
        json: async () => ({
          status: { id: 3, description: 'Accepted' },
          stdout: `${b} ${a}\n`,
          time: '0.01',
          memory: 3120,
        }),
      };
    };

    const res = await handleExecuteRequest(
      {
        method: 'POST',
        body: {
          mode: 'submit',
          language: 'c',
          challengeId: 'c_challenge_03', // Swap Two Energy Cores (2 public + 2 hidden tests)
          sourceCode: '#include <stdio.h>\nint main(void){int a,b;scanf("%d %d",&a,&b);printf("%d %d",b,a);return 0;}',
        },
      },
      {
        env: { JUDGE0_API_URL: 'https://judge0-ce.p.rapidapi.com', JUDGE0_API_KEY: 'secret_key' },
        fetchImpl: fakeJudge0Fetch,
      }
    );

    expect(res.status).toBe(200);
    expect(res.json.allPassed).toBe(true);
    expect(res.json.passedCount).toBe(4);
    expect(res.json.totalCount).toBe(4);

    const hiddenCases = res.json.testResults.filter((t) => t.hidden);
    expect(hiddenCases.length).toBe(2);
    for (const hc of hiddenCases) {
      expect(hc.input).toBeUndefined();
      expect(hc.expectedOutput).toBeUndefined();
      expect(hc.actualOutput).toBeUndefined();
    }
  });
});
