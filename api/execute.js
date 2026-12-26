/**
 * Trusted Backend Judge0 Execution & Challenge Verification Endpoint (Vercel Serverless Function)
 *
 * Enforces Section 12 Security Rules:
 * - Private JUDGE0_API_KEY never leaves the server.
 * - Whitelists allowed Judge0 language IDs (50=C, 54=C++, 71=Python, 63=JavaScript).
 * - Enforces CPU timeout (2.0s), wall timeout (5.0s), memory limit (128 MB), source cap (32 KB), and output cap (16 KB).
 * - Sliding-window rate limiting per client IP.
 * - Evaluates hidden test cases server-side without revealing hidden inputs or expected outputs.
 * - Never simulates compilation when JUDGE0_API_URL is unconfigured (returns HTTP 503 configured: false).
 */

import { SERVER_CHALLENGE_SUITES } from './_challengesServerCatalog.js';

export const ALLOWED_LANGUAGES = Object.freeze({
  c: 50,
  cpp: 54,
  python: 71,
  javascript: 63,
  java: 62,
});

const MAX_SOURCE_BYTES = 32 * 1024;
const MAX_STDIN_BYTES = 8 * 1024;
const MAX_OUTPUT_CHARS = 16 * 1024;
const RATE_WINDOW_MS = 60 * 1000;
const MAX_REQUESTS_PER_MINUTE = 15;

const rateLimitBuckets = new Map();

export function resetRateLimiterForTests() {
  rateLimitBuckets.clear();
}

function checkRateLimit(clientKey, now = Date.now()) {
  const history = (rateLimitBuckets.get(clientKey) || []).filter(
    (ts) => now - ts < RATE_WINDOW_MS
  );
  if (history.length >= MAX_REQUESTS_PER_MINUTE) {
    return false;
  }
  history.push(now);
  rateLimitBuckets.set(clientKey, history);
  return true;
}

export function truncateOutput(text) {
  if (!text) return '';
  const str = String(text);
  if (str.length <= MAX_OUTPUT_CHARS) return str;
  return `${str.slice(0, MAX_OUTPUT_CHARS)}\n... [Output truncated at 16 KB limit]`;
}

function normalizeProgramStdout(str = '') {
  return String(str)
    .replace(/\r\n/g, '\n')
    .trim();
}

async function runSingleJudge0Submission({
  apiUrl,
  apiKey,
  apiHost,
  languageId,
  sourceCode,
  stdin = '',
  fetchImpl = fetch,
}) {
  const baseUrl = apiUrl.replace(/\/+$/, '');
  const headers = {
    'Content-Type': 'application/json',
  };
  if (apiKey) {
    if (baseUrl.includes('rapidapi.com')) {
      headers['X-RapidAPI-Key'] = apiKey;
      headers['X-RapidAPI-Host'] = apiHost || 'judge0-ce.p.rapidapi.com';
    } else {
      headers['X-Auth-Token'] = apiKey;
    }
  }

  const endpoint = `${baseUrl}/submissions?base64_encoded=false&wait=true`;
  const res = await fetchImpl(endpoint, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      language_id: languageId,
      source_code: sourceCode,
      stdin,
      cpu_time_limit: 2.0,
      wall_time_limit: 5.0,
      memory_limit: 128000, // 128 MB
      max_file_size: 1024,
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Code execution provider HTTP ${res.status}: ${errText.slice(0, 180)}`);
  }

  return res.json();
}

export async function handleExecuteRequest(
  { method, headers = {}, body = {} },
  { env = process.env, fetchImpl = fetch, now = Date.now() } = {}
) {
  if (method !== 'POST') {
    return { status: 405, json: { error: 'Method Not Allowed' } };
  }

  const clientIp =
    headers['x-forwarded-for']?.split(',')[0]?.trim() ||
    headers['x-real-ip'] ||
    'local_client';

  if (!checkRateLimit(clientIp, now)) {
    return {
      status: 429,
      json: {
        error: 'Rate limit exceeded (maximum 15 code executions per minute). Please wait a few seconds.',
      },
    };
  }

  const { mode = 'run', language = 'c', sourceCode = '', stdin = '', challengeId = null } = body || {};

  const languageId = ALLOWED_LANGUAGES[String(language).toLowerCase()];
  if (!languageId) {
    return {
      status: 400,
      json: { error: `Unsupported or disallowed language identifier: "${language}".` },
    };
  }

  if (typeof sourceCode !== 'string' || sourceCode.trim().length === 0) {
    return {
      status: 400,
      json: { error: 'Source code cannot be empty.' },
    };
  }

  if (sourceCode.length > MAX_SOURCE_BYTES) {
    return {
      status: 400,
      json: { error: 'Source code exceeds the 32 KB size limit.' },
    };
  }

  if (typeof stdin === 'string' && stdin.length > MAX_STDIN_BYTES) {
    return {
      status: 400,
      json: { error: 'Standard input exceeds the 8 KB limit.' },
    };
  }

  const apiUrl = env.JUDGE0_API_URL || '';
  const apiKey = env.JUDGE0_API_KEY || '';
  const apiHost = env.JUDGE0_API_HOST || 'judge0-ce.p.rapidapi.com';

  if (!apiUrl) {
    return {
      status: 503,
      json: {
        configured: false,
        message:
          'Isolated Code Execution Service (Judge0) is not configured on the backend. Set JUDGE0_API_URL (and JUDGE0_API_KEY for RapidAPI / authenticated Judge0) in your backend environment variables.',
      },
    };
  }

  try {
    if (mode === 'submit') {
      const suite = SERVER_CHALLENGE_SUITES[challengeId];
      if (!suite || !suite.length) {
        return {
          status: 400,
          json: { error: `Unknown coding challenge identifier: "${challengeId}".` },
        };
      }

      const testResults = [];
      let allPassed = true;
      let firstCompileError = '';

      for (let i = 0; i < suite.length; i += 1) {
        const tc = suite[i];
        const raw = await runSingleJudge0Submission({
          apiUrl,
          apiKey,
          apiHost,
          languageId,
          sourceCode,
          stdin: tc.input,
          fetchImpl,
        });

        const statusId = raw?.status?.id;
        // Judge0 status 6 = Compilation Error
        if (statusId === 6) {
          firstCompileError = truncateOutput(raw.compile_output || 'Compilation failed.');
          allPassed = false;
          break;
        }

        const actualOut = normalizeProgramStdout(raw.stdout || '');
        const expectedOut = normalizeProgramStdout(tc.expectedOutput);
        const passed = statusId === 3 && actualOut === expectedOut;
        if (!passed) allPassed = false;

        // CRITICAL: Strip input/expectedOutput/actualOutput for hidden test cases!
        testResults.push(
          tc.hidden
            ? {
                id: tc.id,
                label: `Hidden Test Case #${i + 1}`,
                hidden: true,
                passed,
                statusDescription: raw?.status?.description || 'Evaluated',
                time: raw?.time || null,
                memory: raw?.memory || null,
              }
            : {
                id: tc.id,
                label: `Public Test Case #${i + 1}`,
                hidden: false,
                passed,
                input: tc.input,
                expectedOutput: tc.expectedOutput,
                actualOutput: truncateOutput(actualOut),
                stderr: truncateOutput(raw.stderr || ''),
                statusDescription: raw?.status?.description || 'Evaluated',
                time: raw?.time || null,
                memory: raw?.memory || null,
              }
        );
      }

      const passedCount = testResults.filter((t) => t.passed).length;
      const totalCount = suite.length;
      return {
        status: 200,
        json: {
          configured: true,
          mode: 'submit',
          challengeId,
          allPassed,
          compileError: firstCompileError,
          passedCount,
          totalCount,
          scoreRatio: totalCount > 0 ? Number((passedCount / totalCount).toFixed(4)) : 0,
          testResults,
        },
      };
    }

    // Standard single custom-input Run
    const raw = await runSingleJudge0Submission({
      apiUrl,
      apiKey,
      apiHost,
      languageId,
      sourceCode,
      stdin: String(stdin || ''),
      fetchImpl,
    });

    return {
      status: 200,
      json: {
        configured: true,
        mode: 'run',
        statusId: raw?.status?.id || 0,
        statusDescription: raw?.status?.description || 'Completed',
        stdout: truncateOutput(raw?.stdout || ''),
        stderr: truncateOutput(raw?.stderr || ''),
        compileOutput: truncateOutput(raw?.compile_output || ''),
        time: raw?.time || null,
        memory: raw?.memory || null,
      },
    };
  } catch (err) {
    return {
      status: 502,
      json: {
        configured: true,
        error: err?.message || 'Execution service error.',
      },
    };
  }
}

export default async function handler(req, res) {
  const outcome = await handleExecuteRequest({
    method: req.method,
    headers: req.headers,
    body: req.body,
  });
  res.status(outcome.status).json(outcome.json);
}
