/**
 * CODE TANKS – Battle of Brains
 * SECURE ISOLATED CODE EXECUTION & HIDDEN TEST EVALUATOR
 *
 * Security Rules Enforced:
 * 1. NEVER executes arbitrary user code on the main Node.js server thread or with host privileges.
 * 2. Multi-provider isolated execution architecture:
 *    - Tier 1 (`JUDGE0_API_URL` + optional `JUDGE0_API_KEY` / `JUDGE0_API_HOST`):
 *      Executes C (50), C++ (54), Java (62), Python (71), and JavaScript (63) inside remote
 *      Judge0 Linux cgroup/isolate containers (2s CPU limit, 5s wall limit, 128 MB RAM).
 *    - Tier 2 (`PISTON_API_URL`):
 *      Executes C, C++, Java, Python, and JavaScript inside remote Piston nsjail containers.
 *    - Tier 3 (Built-in Isolated Worker Thread VM Sandbox for JavaScript):
 *      Spawns a disposable, memory-capped (`maxOldGenerationSizeMb: 32`) `node:worker_threads`
 *      Worker executing inside a zero-privilege `node:vm` context with NO `process`, NO host `fs`,
 *      NO network/socket access, NO `env`, and a hard 1,500ms `worker.terminate()` kill timer!
 * 3. Validates all public & hidden test cases strictly server-side and strips hidden test
 *    inputs, expected outputs, and actual outputs from every client response.
 */

import { Worker } from 'node:worker_threads';

export const TANK_LANGUAGE_CONFIG = Object.freeze({
  c: { judge0Id: 50, pistonLang: 'c', pistonVersion: '*' },
  cpp: { judge0Id: 54, pistonLang: 'c++', pistonVersion: '*' },
  java: { judge0Id: 62, pistonLang: 'java', pistonVersion: '*' },
  python: { judge0Id: 71, pistonLang: 'python', pistonVersion: '*' },
  javascript: { judge0Id: 63, pistonLang: 'javascript', pistonVersion: '*' },
});

const MAX_SOURCE_BYTES = 32 * 1024;
const MAX_STDIN_BYTES = 16 * 1024;
const MAX_STDOUT_CHARS = 8 * 1024;
const WORKER_TIMEOUT_MS = 1500;

function truncateText(str = '', limit = MAX_STDOUT_CHARS) {
  const s = String(str ?? '');
  return s.length <= limit ? s : `${s.slice(0, limit)}\n...[truncated]`;
}

export function normalizeTankOutput(str = '') {
  return String(str ?? '')
    .replace(/\r\n/g, '\n')
    .trim();
}

/**
 * Disposable Worker Thread script executing user JavaScript inside a locked-down `vm` context.
 * - `process`, `require('child_process')`, real `fs`, `fetch`, `WebSocket`, and `import()` are inaccessible.
 * - Only synthetic `fs.readFileSync(0)` returning the test case `stdin` string is exposed.
 */
const ISOLATED_JS_WORKER_BOOTSTRAP = `
const { parentPort, workerData } = require('node:worker_threads');
const vm = require('node:vm');

const stdinText = String(workerData.stdin || '');
let stdoutChunks = [];
let stderrChunks = [];

const safeFs = Object.freeze({
  readFileSync(fd) {
    if (fd === 0 || fd === '/dev/stdin') return stdinText;
    throw new Error('Sandbox Security: Filesystem access is disabled.');
  }
});

const safeConsole = Object.freeze({
  log: (...args) => stdoutChunks.push(args.map((a) => (typeof a === 'string' ? a : JSON.stringify(a))).join(' ')),
  info: (...args) => stdoutChunks.push(args.map(String).join(' ')),
  warn: (...args) => stderrChunks.push(args.map(String).join(' ')),
  error: (...args) => stderrChunks.push(args.map(String).join(' ')),
});

const safeRequire = (modName) => {
  if (modName === 'fs' || modName === 'node:fs') return safeFs;
  throw new Error('Sandbox Security: Module "' + modName + '" is not permitted.');
};

const sandboxGlobal = Object.create(null);
sandboxGlobal.console = safeConsole;
sandboxGlobal.require = safeRequire;
sandboxGlobal.Math = Math;
sandboxGlobal.Number = Number;
sandboxGlobal.String = String;
sandboxGlobal.Boolean = Boolean;
sandboxGlobal.Array = Array;
sandboxGlobal.Object = Object;
sandboxGlobal.Map = Map;
sandboxGlobal.Set = Set;
sandboxGlobal.WeakMap = WeakMap;
sandboxGlobal.WeakSet = WeakSet;
sandboxGlobal.Date = Date;
sandboxGlobal.RegExp = RegExp;
sandboxGlobal.JSON = JSON;
sandboxGlobal.BigInt = BigInt;
sandboxGlobal.Int32Array = Int32Array;
sandboxGlobal.Float64Array = Float64Array;
sandboxGlobal.Uint8Array = Uint8Array;
sandboxGlobal.parseInt = parseInt;
sandboxGlobal.parseFloat = parseFloat;
sandboxGlobal.isNaN = isNaN;
sandboxGlobal.isFinite = isFinite;

const context = vm.createContext(sandboxGlobal, {
  codeGeneration: { strings: false, wasm: false },
});

try {
  const script = new vm.Script(workerData.sourceCode, { filename: 'solution.js' });
  script.runInContext(context, { timeout: 1200 });
  parentPort.postMessage({
    ok: true,
    stdout: stdoutChunks.join('\\n'),
    stderr: stderrChunks.join('\\n'),
  });
} catch (err) {
  parentPort.postMessage({
    ok: false,
    stdout: stdoutChunks.join('\\n'),
    stderr: (err && err.message) ? String(err.message) : 'Runtime error in sandbox',
  });
}
`;

function executeJsInIsolatedWorker({ sourceCode, stdin = '' }) {
  const started = Date.now();
  return new Promise((resolve) => {
    let settled = false;
    const worker = new Worker(ISOLATED_JS_WORKER_BOOTSTRAP, {
      eval: true,
      workerData: { sourceCode, stdin },
      resourceLimits: {
        maxOldGenerationSizeMb: 32,
        maxYoungGenerationSizeMb: 16,
        codeRangeSizeMb: 16,
      },
    });

    const killTimer = setTimeout(() => {
      if (settled) return;
      settled = true;
      worker.terminate().catch(() => {});
      resolve({
        ok: false,
        timedOut: true,
        statusDescription: 'Time Limit Exceeded (1.5s)',
        stdout: '',
        stderr: 'Execution exceeded the 1.5s isolated worker time limit.',
        compileOutput: '',
        timeMs: Date.now() - started,
        provider: 'isolated_worker_vm',
      });
    }, WORKER_TIMEOUT_MS);

    worker.on('message', (msg) => {
      if (settled) return;
      settled = true;
      clearTimeout(killTimer);
      worker.terminate().catch(() => {});
      const isTimeout = !msg?.ok && /timed out/i.test(String(msg?.stderr || ''));
      resolve({
        ok: Boolean(msg?.ok),
        timedOut: isTimeout,
        statusDescription: msg?.ok
          ? 'Accepted'
          : isTimeout
          ? 'Time Limit Exceeded (1.2s)'
          : 'Runtime Error',
        stdout: truncateText(msg?.stdout || ''),
        stderr: truncateText(msg?.stderr || ''),
        compileOutput: '',
        timeMs: Date.now() - started,
        provider: 'isolated_worker_vm',
      });
    });

    worker.on('error', (err) => {
      if (settled) return;
      settled = true;
      clearTimeout(killTimer);
      worker.terminate().catch(() => {});
      resolve({
        ok: false,
        statusDescription: 'Sandbox Resource Error',
        stdout: '',
        stderr: truncateText(err?.message || 'Worker execution terminated.'),
        compileOutput: '',
        timeMs: Date.now() - started,
        provider: 'isolated_worker_vm',
      });
    });

    worker.on('exit', (code) => {
      if (settled) return;
      settled = true;
      clearTimeout(killTimer);
      resolve({
        ok: code === 0,
        statusDescription: code === 0 ? 'Completed' : 'Memory/Runtime Limit Exceeded',
        stdout: '',
        stderr: code === 0 ? '' : `Isolated worker exited with code ${code}.`,
        compileOutput: '',
        timeMs: Date.now() - started,
        provider: 'isolated_worker_vm',
      });
    });
  });
}

async function executeViaJudge0({
  apiUrl,
  apiKey,
  apiHost,
  judge0Id,
  sourceCode,
  stdin = '',
  fetchImpl = fetch,
}) {
  const started = Date.now();
  const baseUrl = apiUrl.replace(/\/+$/, '');
  const headers = { 'Content-Type': 'application/json' };
  if (apiKey) {
    if (baseUrl.includes('rapidapi.com')) {
      headers['X-RapidAPI-Key'] = apiKey;
      headers['X-RapidAPI-Host'] = apiHost || 'judge0-ce.p.rapidapi.com';
    } else {
      headers['X-Auth-Token'] = apiKey;
    }
  }

  const res = await fetchImpl(`${baseUrl}/submissions?base64_encoded=false&wait=true`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      language_id: judge0Id,
      source_code: sourceCode,
      stdin,
      cpu_time_limit: 2.0,
      wall_time_limit: 5.0,
      memory_limit: 128000,
    }),
  });

  if (!res.ok) {
    const txt = await res.text().catch(() => '');
    throw new Error(`Judge0 sandbox HTTP ${res.status}: ${txt.slice(0, 140)}`);
  }

  const raw = await res.json();
  const statusId = raw?.status?.id || 0;
  return {
    ok: statusId === 3,
    isCompileError: statusId === 6,
    statusDescription: raw?.status?.description || 'Evaluated',
    stdout: truncateText(raw?.stdout || ''),
    stderr: truncateText(raw?.stderr || ''),
    compileOutput: truncateText(raw?.compile_output || ''),
    timeMs: raw?.time ? Math.round(Number(raw.time) * 1000) : Date.now() - started,
    provider: 'judge0_container',
  };
}

async function executeViaPiston({ pistonUrl, pistonLang, pistonVersion, sourceCode, stdin = '', fetchImpl = fetch }) {
  const started = Date.now();
  const baseUrl = pistonUrl.replace(/\/+$/, '');
  const res = await fetchImpl(`${baseUrl}/execute`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      language: pistonLang,
      version: pistonVersion,
      files: [{ content: sourceCode }],
      stdin,
      compile_timeout: 5000,
      run_timeout: 2000,
    }),
  });

  if (!res.ok) {
    const txt = await res.text().catch(() => '');
    throw new Error(`Piston sandbox HTTP ${res.status}: ${txt.slice(0, 140)}`);
  }

  const raw = await res.json();
  const compileFailed = raw?.compile && raw.compile.code !== 0;
  const runFailed = raw?.run && raw.run.code !== 0;

  return {
    ok: !compileFailed && !runFailed,
    isCompileError: Boolean(compileFailed),
    statusDescription: compileFailed
      ? 'Compilation Error'
      : runFailed
      ? 'Runtime Error'
      : 'Accepted',
    stdout: truncateText(raw?.run?.stdout || ''),
    stderr: truncateText(raw?.run?.stderr || ''),
    compileOutput: truncateText(raw?.compile?.stderr || raw?.compile?.output || ''),
    timeMs: Date.now() - started,
    provider: 'piston_container',
  };
}

export function getSandboxCapabilities(env = process.env) {
  const hasJudge0 = Boolean(env.JUDGE0_API_URL);
  const hasPiston = Boolean(env.PISTON_API_URL);
  const allLanguagesReady = hasJudge0 || hasPiston;
  return {
    provider: hasJudge0
      ? 'judge0_container'
      : hasPiston
      ? 'piston_container'
      : 'isolated_worker_vm',
    allLanguagesReady,
    supportedNow: allLanguagesReady
      ? ['python', 'javascript', 'c', 'cpp', 'java']
      : ['javascript'],
    setupHint: allLanguagesReady
      ? null
      : 'JavaScript executes immediately in an isolated Worker VM sandbox. To enable C, C++, Java, and Python container compilation, set JUDGE0_API_URL (and optional JUDGE0_API_KEY) or PISTON_API_URL in .env.local.',
  };
}

export async function runIsolatedProgram(
  { language = 'javascript', sourceCode = '', stdin = '' },
  { env = process.env, fetchImpl = fetch } = {}
) {
  const langKey = String(language || '').trim().toLowerCase();
  const cfg = TANK_LANGUAGE_CONFIG[langKey];
  if (!cfg) {
    return {
      configured: false,
      statusCode: 400,
      error: `Unsupported language "${language}". Allowed: c, cpp, java, python, javascript.`,
    };
  }

  if (typeof sourceCode !== 'string' || !sourceCode.trim()) {
    return { configured: true, statusCode: 400, error: 'Source code cannot be empty.' };
  }
  if (sourceCode.length > MAX_SOURCE_BYTES) {
    return { configured: true, statusCode: 400, error: 'Source code exceeds 32 KB limit.' };
  }
  if (String(stdin || '').length > MAX_STDIN_BYTES) {
    return { configured: true, statusCode: 400, error: 'Input exceeds 16 KB limit.' };
  }

  if (env.JUDGE0_API_URL) {
    const out = await executeViaJudge0({
      apiUrl: env.JUDGE0_API_URL,
      apiKey: env.JUDGE0_API_KEY || '',
      apiHost: env.JUDGE0_API_HOST || 'judge0-ce.p.rapidapi.com',
      judge0Id: cfg.judge0Id,
      sourceCode,
      stdin,
      fetchImpl,
    });
    return { configured: true, statusCode: 200, ...out };
  }

  if (env.PISTON_API_URL) {
    const out = await executeViaPiston({
      pistonUrl: env.PISTON_API_URL,
      pistonLang: cfg.pistonLang,
      pistonVersion: cfg.pistonVersion,
      sourceCode,
      stdin,
      fetchImpl,
    });
    return { configured: true, statusCode: 200, ...out };
  }

  // Tier 3: Zero-privilege isolated Worker Thread VM for JavaScript
  if (langKey === 'javascript') {
    const out = await executeJsInIsolatedWorker({ sourceCode, stdin });
    return { configured: true, statusCode: 200, ...out };
  }

  return {
    configured: false,
    statusCode: 503,
    error: `Multi-language container sandbox required for ${langKey.toUpperCase()}. Switch language to JavaScript (active now via Isolated Worker VM) or configure JUDGE0_API_URL / PISTON_API_URL in .env.local.`,
  };
}

/**
 * Evaluates a player's submitted program against ALL public AND server-only hidden test cases.
 * Hidden test inputs & expected outputs NEVER leave this function.
 */
export async function evaluateTankChallengeOnServer(
  { challenge, language, sourceCode },
  { env = process.env, fetchImpl = fetch } = {}
) {
  if (!challenge) {
    return { statusCode: 404, allPassed: false, error: 'Coding challenge not found.' };
  }

  const allCases = [
    ...challenge.publicTests.map((t, idx) => ({ ...t, hidden: false, label: `Sample Test #${idx + 1}` })),
    ...challenge.hiddenTests.map((t, idx) => ({ ...t, hidden: true, label: `Hidden Test #${idx + 1}` })),
  ];

  const testResults = [];
  let allPassed = true;
  let compileError = '';

  for (const tc of allCases) {
    const runRes = await runIsolatedProgram(
      { language, sourceCode, stdin: tc.input },
      { env, fetchImpl }
    );

    if (!runRes.configured || runRes.statusCode !== 200) {
      return {
        statusCode: runRes.statusCode || 503,
        configured: runRes.configured !== false,
        allPassed: false,
        error: runRes.error || 'Sandbox execution unavailable.',
      };
    }

    if (runRes.isCompileError) {
      compileError = runRes.compileOutput || runRes.stderr || 'Compilation failed.';
      allPassed = false;
      break;
    }

    const actual = normalizeTankOutput(runRes.stdout);
    const expected = normalizeTankOutput(tc.expectedOutput);
    const passed = Boolean(runRes.ok && actual === expected);
    if (!passed) allPassed = false;

    if (tc.hidden) {
      // NEVER expose hidden input, expectedOutput, or actualOutput!
      testResults.push({
        id: tc.id,
        label: tc.label,
        hidden: true,
        passed,
        statusDescription: passed ? 'Passed' : runRes.ok ? 'Wrong Answer' : runRes.statusDescription,
        timeMs: runRes.timeMs,
      });
    } else {
      testResults.push({
        id: tc.id,
        label: tc.label,
        hidden: false,
        passed,
        input: tc.input,
        expectedOutput: tc.expectedOutput,
        actualOutput: actual,
        stderr: runRes.stderr,
        statusDescription: passed ? 'Passed' : runRes.ok ? 'Wrong Answer' : runRes.statusDescription,
        timeMs: runRes.timeMs,
      });
    }
  }

  const passedCount = testResults.filter((r) => r.passed).length;

  return {
    statusCode: 200,
    configured: true,
    allPassed: Boolean(allPassed && !compileError && passedCount === allCases.length),
    compileError,
    passedCount,
    totalCount: allCases.length,
    testResults,
  };
}
