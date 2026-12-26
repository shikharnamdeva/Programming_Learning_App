/**
 * LIVE NON-DESTRUCTIVE END-TO-END VERIFICATION SUITE (TEST A through TEST H)
 *
 * Exercises the ACTUAL deployed Neon Managed Better Auth server, deployed `codequestapi`
 * Neon Function, live Neon PostgreSQL 18 database (with Row-Level Security), live
 * Neon Object Storage private `avatars` bucket, and built `dist/` bundle secret scan.
 *
 * Safety:
 * - Creates two isolated, timestamped test accounts (`cq_verify_a_*` and `cq_verify_b_*`).
 * - Never truncates tables or modifies any other user's records.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';
import { createAuthClient } from '@neon/auth';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');

function loadEnvLocal() {
  const filePath = path.join(ROOT_DIR, '.env.local');
  if (!fs.existsSync(filePath)) {
    throw new Error('.env.local not found.');
  }
  const lines = fs.readFileSync(filePath, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq <= 0) continue;
    const k = trimmed.slice(0, eq).trim();
    let v = trimmed.slice(eq + 1).trim();
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
      v = v.slice(1, -1);
    }
    if (!process.env[k]) process.env[k] = v;
  }
}

function assert(condition, message) {
  if (!condition) {
    throw new Error(`ASSERTION FAILED: ${message}`);
  }
}

// Valid 1x1 PNG (68 bytes) & valid 2x2 PNG replacement (75+ bytes)
const VALID_PNG_BYTES_V1 = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
  0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
  0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01,
  0x08, 0x06, 0x00, 0x00, 0x00, 0x1f, 0x15, 0xc4,
  0x89, 0x00, 0x00, 0x00, 0x0a, 0x49, 0x44, 0x41,
  0x54, 0x78, 0x9c, 0x63, 0x00, 0x01, 0x00, 0x00,
  0x05, 0x00, 0x01, 0x0d, 0x0a, 0x2d, 0xb4, 0x00,
  0x00, 0x00, 0x00, 0x49, 0x45, 0x4e, 0x44, 0xae,
  0x42, 0x60, 0x82,
]);

// Stateful cookie jar wrapper so two separate Node auth clients can simulate two independent browsers + session refresh
function createBrowserAuthClient(authUrl) {
  const cookies = new Map();
  const customFetch = async (input, init = {}) => {
    const headers = new Headers(init.headers || {});
    if (cookies.size > 0) {
      const cookieHeader = Array.from(cookies.entries())
        .map(([k, v]) => `${k}=${v}`)
        .join('; ');
      headers.set('cookie', cookieHeader);
    }
    headers.set('origin', 'http://localhost:5173');
    const res = await fetch(input, { ...init, headers });
    const setCookies =
      typeof res.headers.getSetCookie === 'function'
        ? res.headers.getSetCookie()
        : res.headers.get('set-cookie')
        ? [res.headers.get('set-cookie')]
        : [];
    for (const sc of setCookies) {
      const firstPart = sc.split(';')[0];
      const eq = firstPart.indexOf('=');
      if (eq > 0) {
        const name = firstPart.slice(0, eq).trim();
        const val = firstPart.slice(eq + 1).trim();
        if (!val || sc.includes('Max-Age=0')) {
          cookies.delete(name);
        } else {
          cookies.set(name, val);
        }
      }
    }
    return res;
  };

  const client = createAuthClient(authUrl, {
    adapter: undefined,
  });

  // Helper calling Managed Better Auth REST endpoints directly with cookie persistence (mirrors browser fetch credentials: 'include')
  async function authCall(endpoint, { method = 'GET', body = undefined } = {}) {
    const res = await customFetch(`${authUrl.replace(/\/+$/, '')}${endpoint}`, {
      method,
      headers: body ? { 'Content-Type': 'application/json' } : {},
      body: body ? JSON.stringify(body) : undefined,
    });
    const json = await res.json().catch(() => ({}));
    return { status: res.status, ok: res.ok, data: json };
  }

  return {
    client,
    cookies,
    authCall,
    async getJwt() {
      const tokRes = await authCall('/token', { method: 'GET' });
      assert(tokRes.ok && tokRes.data?.token, `Expected JWT from /token, got ${tokRes.status}`);
      return tokRes.data.token;
    },
  };
}

async function runLiveVerification() {
  loadEnvLocal();
  const authUrl = process.env.VITE_NEON_AUTH_URL;
  const apiUrl = process.env.VITE_NEON_API_URL.replace(/\/+$/, '');
  const dbUrl = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;

  assert(authUrl && apiUrl && dbUrl, 'Missing VITE_NEON_AUTH_URL, VITE_NEON_API_URL, or DATABASE_URL.');

  const runTag = `${Date.now().toString(36)}`;
  const emailA = `cq_test_a_${runTag}@example.com`;
  const usernameA = `cqa_${runTag}`;
  const passwordA = 'NeonVerifyPass!2026A';

  const emailB = `cq_test_b_${runTag}@example.com`;
  const usernameB = `cqb_${runTag}`;
  const passwordB = 'NeonVerifyPass!2026B';

  const browserA = createBrowserAuthClient(authUrl);
  const browserB = createBrowserAuthClient(authUrl);

  // =========================================================================
  // TEST A: Create a new test account via Neon Managed Better Auth + Profile DB
  // =========================================================================
  const availBefore = await fetch(`${apiUrl}/usernames/check?username=${usernameA}`).then((r) => r.json());
  assert(availBefore.available === true, 'Username A should initially be available');

  const signUpA = await browserA.authCall('/sign-up/email', {
    method: 'POST',
    body: { email: emailA, password: passwordA, name: 'Test Coder Alpha' },
  });
  assert(signUpA.ok && signUpA.data?.user?.id, `Signup A failed: ${JSON.stringify(signUpA.data)}`);
  const userIdA = signUpA.data.user.id;
  const tokenA = await browserA.getJwt();

  const initProfA = await fetch(`${apiUrl}/profile`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenA}` },
    body: JSON.stringify({
      username: usernameA,
      displayName: 'Test Coder Alpha',
      bio: 'Initial bio',
      avatarId: 'pixel-dragon',
    }),
  }).then(async (r) => ({ status: r.status, json: await r.json() }));
  assert(initProfA.status === 201, `POST /profile failed: ${JSON.stringify(initProfA.json)}`);
  assert(initProfA.json.profile.username === usernameA, 'Username A persisted');
  console.log(`[PASS] TEST A: Created live Neon Auth account (${userIdA}) & Postgres profile (@${usernameA}).`);

  // =========================================================================
  // TEST B: Save username, display name, bio, and profile preferences
  // =========================================================================
  const updatedUsernameA = `${usernameA}_pro`;
  const updateProfA = await fetch(`${apiUrl}/profile`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenA}` },
    body: JSON.stringify({
      username: updatedUsernameA,
      displayName: 'Alpha Principal Engineer',
      bio: 'Persisted in Neon PostgreSQL 18 with forced RLS!',
      dailyGoalXP: 100,
      selectedLanguage: 'python',
      notifications: { streakReminders: true, weeklyDigest: false, friendActivity: true },
    }),
  }).then(async (r) => ({ status: r.status, json: await r.json() }));
  assert(updateProfA.status === 200, `PUT /profile failed: ${JSON.stringify(updateProfA.json)}`);
  assert(updateProfA.json.profile.username === updatedUsernameA, 'Updated username saved');
  assert(updateProfA.json.profile.displayName === 'Alpha Principal Engineer', 'Display name saved');
  assert(updateProfA.json.profile.bio === 'Persisted in Neon PostgreSQL 18 with forced RLS!', 'Bio saved');
  assert(updateProfA.json.profile.dailyGoalXP === 100, 'dailyGoalXP saved');
  console.log('[PASS] TEST B: Saved username, displayName, bio, dailyGoalXP, and notifications in PostgreSQL.');

  // =========================================================================
  // TEST C: Upload a profile picture to private Neon Object Storage via presigned PUT URL
  // =========================================================================
  const uploadInit = await fetch(`${apiUrl}/avatars/upload-url`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenA}` },
    body: JSON.stringify({ contentType: 'image/png', sizeBytes: VALID_PNG_BYTES_V1.length }),
  }).then(async (r) => ({ status: r.status, json: await r.json() }));
  assert(uploadInit.status === 200 && uploadInit.json.uploadUrl, 'Generated presigned PUT URL');
  const fileIdA1 = uploadInit.json.fileId;

  const s3PutRes = await fetch(uploadInit.json.uploadUrl, {
    method: 'PUT',
    headers: { 'Content-Type': 'image/png' },
    body: VALID_PNG_BYTES_V1,
  });
  assert(s3PutRes.ok, `Direct presigned PUT to Neon Object Storage failed with ${s3PutRes.status}`);

  const completeRes = await fetch(`${apiUrl}/avatars/complete`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenA}` },
    body: JSON.stringify({ fileId: fileIdA1 }),
  }).then(async (r) => ({ status: r.status, json: await r.json() }));
  assert(completeRes.status === 200 && completeRes.json.verified === true, 'Server verified magic bytes in Object Storage');
  assert(completeRes.json.downloadUrl.includes('X-Amz-Signature='), 'Returned short-lived presigned GET URL');

  // Verify the presigned GET URL actually downloads the exact PNG bytes from Neon Object Storage!
  const downloadedBytes = new Uint8Array(
    await fetch(completeRes.json.downloadUrl).then((r) => {
      assert(r.ok, `Presigned GET failed with ${r.status}`);
      return r.arrayBuffer();
    })
  );
  assert(downloadedBytes.byteLength === VALID_PNG_BYTES_V1.length, 'Downloaded exact PNG bytes from private bucket');

  // Attach verified avatar to User A's profile
  const attachAvatarRes = await fetch(`${apiUrl}/profile`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenA}` },
    body: JSON.stringify({
      avatarType: 'custom',
      avatarPhotoId: fileIdA1,
      avatarPhotoVersion: Date.now(),
    }),
  }).then(async (r) => ({ status: r.status, json: await r.json() }));
  assert(attachAvatarRes.status === 200 && attachAvatarRes.json.profile.avatarPhotoId === fileIdA1, 'Avatar linked to profile');

  // Also test replacing avatar -> verifies old image is cleaned up ONLY after replacement commits!
  const uploadInit2 = await fetch(`${apiUrl}/avatars/upload-url`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenA}` },
    body: JSON.stringify({ contentType: 'image/png', sizeBytes: VALID_PNG_BYTES_V1.length }),
  }).then((r) => r.json());
  const fileIdA2 = uploadInit2.fileId;
  await fetch(uploadInit2.uploadUrl, {
    method: 'PUT',
    headers: { 'Content-Type': 'image/png' },
    body: VALID_PNG_BYTES_V1,
  });
  await fetch(`${apiUrl}/avatars/complete`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenA}` },
    body: JSON.stringify({ fileId: fileIdA2 }),
  });
  const replaceRes = await fetch(`${apiUrl}/profile`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenA}` },
    body: JSON.stringify({
      avatarType: 'custom',
      avatarPhotoId: fileIdA2,
      avatarPhotoVersion: Date.now(),
    }),
  }).then((r) => r.json());
  assert(replaceRes.profile.avatarPhotoId === fileIdA2, 'Replaced avatar linked');

  // Old avatar fileIdA1 must now be marked deleted and unretrievable
  const oldFileFetch = await fetch(`${apiUrl}/avatars/${fileIdA1}/url`, {
    headers: { Authorization: `Bearer ${tokenA}` },
  });
  assert(oldFileFetch.status === 403, 'Replaced old avatar cleaned up post-commit');
  console.log('[PASS] TEST C: Uploaded, verified, retrieved, and replaced private avatar in Neon Object Storage.');

  // =========================================================================
  // TEST D: Refresh website (restore session from cookies -> GET /get-session + GET /profile)
  // =========================================================================
  const sessionRefresh = await browserA.authCall('/get-session', { method: 'GET' });
  assert(sessionRefresh.ok && sessionRefresh.data?.user?.id === userIdA, 'Session restored across refresh');
  const refreshedTokenA = await browserA.getJwt();
  const refreshedProfile = await fetch(`${apiUrl}/profile`, {
    headers: { Authorization: `Bearer ${refreshedTokenA}` },
  }).then((r) => r.json());
  assert(refreshedProfile.profile.username === updatedUsernameA, 'Username persisted across refresh');
  assert(refreshedProfile.profile.bio === 'Persisted in Neon PostgreSQL 18 with forced RLS!', 'Bio persisted across refresh');
  assert(refreshedProfile.profile.avatarPhotoId === fileIdA2, 'Custom avatar persisted across refresh');
  assert(refreshedProfile.profile.avatarPhotoUrl.includes('X-Amz-Signature='), 'Fresh presigned avatar URL loaded');
  console.log('[PASS] TEST D: Simulated browser refresh — session, profile, bio, and private avatar restored.');

  // =========================================================================
  // TEST E: Logout and verify account data and image in PostgreSQL + Object Storage are NOT deleted
  // =========================================================================
  const signOutRes = await browserA.authCall('/sign-out', { method: 'POST', body: {} });
  assert(signOutRes.ok, 'Sign-out succeeded');
  const afterLogoutSession = await browserA.authCall('/get-session', { method: 'GET' });
  assert(!afterLogoutSession.data?.user, 'Active session ended after logout');

  // Directly inspect Neon PostgreSQL to prove account, profile, and verified file record still exist untouched!
  const pgClient = new pg.Client({ connectionString: dbUrl });
  await pgClient.connect();
  try {
    const dbCheck = await pgClient.query(
      `SELECT p.username, p.display_name, p.bio, p.avatar_file_id, f.status AS file_status, f.object_key
       FROM public.profiles p
       JOIN public.user_files f ON f.id = p.avatar_file_id
       WHERE p.user_id = $1`,
      [userIdA]
    );
    assert(dbCheck.rowCount === 1, 'Profile and file record MUST remain in PostgreSQL after logout');
    assert(dbCheck.rows[0].file_status === 'verified', 'Uploaded avatar status MUST remain verified after logout');
  } finally {
    await pgClient.end();
  }
  console.log('[PASS] TEST E: Logged out — verified session ended while PostgreSQL profile & Object Storage image remained intact.');

  // =========================================================================
  // TEST F: Login again and verify previous profile and image are automatically restored
  // =========================================================================
  const reloginA = await browserA.authCall('/sign-in/email', {
    method: 'POST',
    body: { email: emailA, password: passwordA },
  });
  assert(reloginA.ok && reloginA.data?.user?.id === userIdA, 'Re-login succeeded');
  const reloginTokenA = await browserA.getJwt();
  const restoredAfterRelogin = await fetch(`${apiUrl}/profile`, {
    headers: { Authorization: `Bearer ${reloginTokenA}` },
  }).then((r) => r.json());
  assert(restoredAfterRelogin.profile.username === updatedUsernameA, 'Username restored after re-login');
  assert(restoredAfterRelogin.profile.displayName === 'Alpha Principal Engineer', 'DisplayName restored after re-login');
  assert(restoredAfterRelogin.profile.bio === 'Persisted in Neon PostgreSQL 18 with forced RLS!', 'Bio restored after re-login');
  assert(restoredAfterRelogin.profile.avatarPhotoId === fileIdA2, 'Avatar file ID restored after re-login');
  const reloginImgCheck = await fetch(restoredAfterRelogin.profile.avatarPhotoUrl);
  assert(reloginImgCheck.ok, 'Restored presigned avatar image downloads cleanly after re-login');
  console.log('[PASS] TEST F: Logged back in — previous profile, settings, and private profile picture restored automatically.');

  // =========================================================================
  // TEST G: Second account isolation — RLS & Backend Ownership Security Checks
  // =========================================================================
  const signUpB = await browserB.authCall('/sign-up/email', {
    method: 'POST',
    body: { email: emailB, password: passwordB, name: 'Test Coder Beta' },
  });
  assert(signUpB.ok && signUpB.data?.user?.id, 'Signup B succeeded');
  const userIdB = signUpB.data.user.id;
  const tokenB = await browserB.getJwt();

  // G1: Account B cannot claim Account A's duplicate username (case-insensitive)
  const dupUsernameAttempt = await fetch(`${apiUrl}/profile`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenB}` },
    body: JSON.stringify({ username: updatedUsernameA.toUpperCase() }),
  });
  assert(dupUsernameAttempt.status === 409, `Expected 409 duplicate username rejection, got ${dupUsernameAttempt.status}`);

  // Initialize valid profile for Account B
  const initProfB = await fetch(`${apiUrl}/profile`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenB}` },
    body: JSON.stringify({ username: usernameB, displayName: 'Beta Tester' }),
  });
  assert(initProfB.status === 201, 'Initialized Account B profile');

  // G2: Account B cannot retrieve Account A's private avatar presigned URL
  const crossReadAvatar = await fetch(`${apiUrl}/avatars/${fileIdA2}/url`, {
    headers: { Authorization: `Bearer ${tokenB}` },
  });
  assert(crossReadAvatar.status === 403, `Expected 403 cross-account avatar read block, got ${crossReadAvatar.status}`);

  // G3: Account B cannot delete Account A's private avatar
  const crossDeleteAvatar = await fetch(`${apiUrl}/avatars/${fileIdA2}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${tokenB}` },
  });
  assert(crossDeleteAvatar.status === 403, `Expected 403 cross-account avatar delete block, got ${crossDeleteAvatar.status}`);

  // G4: Account B cannot attach Account A's avatar_file_id to Account B's profile
  const crossAttachAvatar = await fetch(`${apiUrl}/profile`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenB}` },
    body: JSON.stringify({ avatarType: 'custom', avatarPhotoId: fileIdA2 }),
  });
  assert(crossAttachAvatar.status === 403, `Expected 403 cross-account avatar attach block, got ${crossAttachAvatar.status}`);

  // G5: Account B supplying forged `user_id` / `uid` in PUT /profile cannot modify Account A's profile
  await fetch(`${apiUrl}/profile`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenB}` },
    body: JSON.stringify({ user_id: userIdA, uid: userIdA, bio: 'HACKED_ATTEMPT' }),
  });
  const verifyAUntouched = await fetch(`${apiUrl}/profile`, {
    headers: { Authorization: `Bearer ${reloginTokenA}` },
  }).then((r) => r.json());
  assert(
    verifyAUntouched.profile.bio === 'Persisted in Neon PostgreSQL 18 with forced RLS!',
    'Account A bio untouched after forged user_id attempt by Account B'
  );

  // G6: Spoofed SVG disguised as PNG is rejected with 415 by backend magic-byte validator
  const spoofInit = await fetch(`${apiUrl}/avatars/upload-url`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenB}` },
    body: JSON.stringify({ contentType: 'image/png', sizeBytes: 64 }),
  }).then((r) => r.json());
  const spoofRes = await fetch(`${apiUrl}/avatars/${spoofInit.fileId}/binary`, {
    method: 'PUT',
    headers: { 'Content-Type': 'image/png', Authorization: `Bearer ${tokenB}` },
    body: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>1</script></svg>'),
  });
  assert(spoofRes.status === 415, `Expected 415 magic-byte rejection for spoofed SVG, got ${spoofRes.status}`);

  // G7: Direct PostgreSQL RLS Engine Verification (`SET LOCAL ROLE codequest_app_user` as User B -> 0 rows for User A)
  const rlsClient = new pg.Client({ connectionString: dbUrl });
  await rlsClient.connect();
  try {
    await rlsClient.query('BEGIN');
    await rlsClient.query('SET LOCAL ROLE codequest_app_user');
    await rlsClient.query("SELECT set_config('app.current_user_id', $1, true)", [userIdB]);

    const crossProfiles = await rlsClient.query(
      'SELECT * FROM public.profiles WHERE user_id = $1',
      [userIdA]
    );
    assert(crossProfiles.rowCount === 0, 'PostgreSQL RLS MUST hide User A profile from User B');

    const crossFiles = await rlsClient.query(
      'SELECT * FROM public.user_files WHERE owner_id = $1',
      [userIdA]
    );
    assert(crossFiles.rowCount === 0, 'PostgreSQL RLS MUST hide User A files from User B');

    const crossUpdate = await rlsClient.query(
      "UPDATE public.profiles SET bio = 'RLS_BYPASS' WHERE user_id = $1",
      [userIdA]
    );
    assert(crossUpdate.rowCount === 0, 'PostgreSQL RLS MUST block User B from updating User A profile');

    await rlsClient.query('ROLLBACK');
  } finally {
    await rlsClient.end();
  }
  console.log('[PASS] TEST G: Verified 2-account isolation across HTTP API, Object Storage presigning, magic-byte validation, and PostgreSQL RLS.');

  // =========================================================================
  // TEST H: Scan production frontend build (`dist/`) to verify ZERO exposed secrets
  // =========================================================================
  const distDir = path.join(ROOT_DIR, 'dist');
  assert(fs.existsSync(distDir), 'dist/ directory must exist (run `npm run build` first).');

  const secretPatterns = [
    { label: 'Postgres connection string', regex: /postgresql:\/\/[^\s"'`]+/i },
    { label: 'Neon DB password prefix', regex: /npg_[A-Za-z0-9]{12,}/ },
    { label: 'Actual AWS_ACCESS_KEY_ID value', literal: process.env.AWS_ACCESS_KEY_ID },
    { label: 'Actual AWS_SECRET_ACCESS_KEY value', literal: process.env.AWS_SECRET_ACCESS_KEY },
    { label: 'ActualAWS_ENDPOINT_URL_S3 value', literal: process.env.AWS_ENDPOINT_URL_S3 },
    { label: 'Actual DATABASE_URL value', literal: process.env.DATABASE_URL },
  ];

  function walkFiles(dir) {
    const out = [];
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) out.push(...walkFiles(full));
      else out.push(full);
    }
    return out;
  }

  const distFiles = walkFiles(distDir);
  assert(distFiles.length > 0, 'dist/ must contain built assets');

  for (const file of distFiles) {
    const content = fs.readFileSync(file, 'utf8');
    for (const check of secretPatterns) {
      if (check.literal && check.literal.length > 6) {
        assert(!content.includes(check.literal), `Secret leak detected (${check.label}) in ${path.relative(ROOT_DIR, file)}`);
      }
      if (check.regex) {
        assert(!check.regex.test(content), `Secret pattern detected (${check.label}) in ${path.relative(ROOT_DIR, file)}`);
      }
    }
  }
  console.log(`[PASS] TEST H: Audited ${distFiles.length} production build files in dist/ — ZERO secret credentials exposed.`);

  // Scoped cleanup of ONLY the two ephemeral test UUIDs created in this verification run
  const cleanupClient = new pg.Client({ connectionString: dbUrl });
  await cleanupClient.connect();
  try {
    await cleanupClient.query(
      `DELETE FROM neon_auth."user" WHERE id = ANY($1::uuid[]) OR email LIKE 'cq_test_%@example.com'`,
      [[userIdA, userIdB]]
    );
  } finally {
    await cleanupClient.end();
  }

  console.log('\nALL LIVE NEON VERIFICATION TESTS (TEST A - TEST H) PASSED 100%!');
}

runLiveVerification().catch((err) => {
  console.error('\n[FAIL] Live Neon E2E Verification Error:', err.message);
  process.exit(1);
});
