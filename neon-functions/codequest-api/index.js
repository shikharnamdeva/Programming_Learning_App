/**
 * CODEQUEST — Neon Function Backend API (Hono + Lakebase Postgres RLS + Neon Object Storage)
 *
 * Security Architecture:
 * 1. Authenticates every protected request using Ed25519 JWTs issued by Neon Managed Better Auth,
 *    verified against `NEON_AUTH_JWKS_URL` and `issuer = new URL(NEON_AUTH_BASE_URL).origin`.
 * 2. Never trusts any `user_id` or `uid` supplied by the client.
 * 3. Executes every database query inside `withUserRLS(verifiedUserId, fn)`, which switches the
 *    transaction role to `SET LOCAL ROLE codequest_app_user` (`NOBYPASSRLS`) and sets
 *    `app.current_user_id` so PostgreSQL Row-Level Security (RLS) enforces row isolation natively.
 * 4. Manages private profile pictures in Neon Object Storage (`avatars` private bucket) using
 *    short-lived presigned PUT/GET URLs, server-side magic-byte & dimension verification,
 *    database ownership checks (`public.user_files`), and post-commit cleanup of replaced images.
 */

import crypto from 'node:crypto';
import { Hono } from 'hono';
import pg from 'pg';
import { attachDatabasePool } from '@neon/functions';
import { createRemoteJWKSet, jwtVerify } from 'jose';
import { createCodeEscapeHonoRouter } from './codeEscapeRoutes.js';
import { createCodeTanksHonoRouter } from './codeTanksRoutes.js';
import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  DeleteObjectCommand,
  PutBucketCorsCommand,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

const { Pool } = pg;

const AVATAR_BUCKET = 'avatars';
const MAX_AVATAR_BYTES = 5 * 1024 * 1024; // 5 MB
const MAX_AVATAR_PIXELS = 20_000_000; // 20 MP anti-decompression-bomb ceiling
const PRESIGNED_PUT_EXPIRES_SEC = 180; // 3 minutes
const PRESIGNED_GET_EXPIRES_SEC = 900; // 15 minutes

const ALLOWED_AVATAR_MIMES = new Map([
  ['image/jpeg', 'jpg'],
  ['image/png', 'png'],
  ['image/webp', 'webp'],
]);

const AVATAR_EMOJI_BY_ID = {
  'cyber-fox': '🦊',
  'pixel-dragon': '🐉',
  'quantum-owl': '🦉',
  'astro-bot': '🤖',
  'code-falcon': '🦅',
  'neon-tiger': '🐯',
  'phoenix-dev': '🔥',
  'binary-wolf': '🐺',
};

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const USERNAME_REGEX = /^[a-z0-9_-]{3,28}$/;

// Module-scoped Postgres pool (reused across requests on the Neon Function isolate)
let dbPool = null;
function getPool() {
  if (!dbPool) {
    if (!process.env.DATABASE_URL) {
      throw new Error('DATABASE_URL is not configured on this runtime.');
    }
    dbPool = new Pool({
      connectionString: process.env.DATABASE_URL,
      max: 5,
    });
    attachDatabasePool(dbPool);
  }
  return dbPool;
}

// Module-scoped S3 client wired to Neon Object Storage branch environment variables
let s3Client = null;
let bucketCorsAttempted = false;

function getS3Client() {
  if (!s3Client) {
    if (!process.env.AWS_ENDPOINT_URL_S3 || !process.env.AWS_ACCESS_KEY_ID || !process.env.AWS_SECRET_ACCESS_KEY) {
      throw new Error('Neon Object Storage credentials are not configured on this branch.');
    }
    s3Client = new S3Client({
      region: process.env.AWS_REGION || 'us-east-2',
      endpoint: process.env.AWS_ENDPOINT_URL_S3,
      credentials: {
        accessKeyId: process.env.AWS_ACCESS_KEY_ID,
        secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
      },
      forcePathStyle: true, // Required by Neon Object Storage
    });
  }
  return s3Client;
}

async function ensureBucketCorsConfigured() {
  if (bucketCorsAttempted) return;
  bucketCorsAttempted = true;
  try {
    const s3 = getS3Client();
    await s3.send(
      new PutBucketCorsCommand({
        Bucket: AVATAR_BUCKET,
        CORSConfiguration: {
          CORSRules: [
            {
              AllowedHeaders: ['*'],
              AllowedMethods: ['GET', 'PUT', 'HEAD'],
              AllowedOrigins: [
                'http://localhost:5173',
                'http://127.0.0.1:5173',
                'https://programming-learning-app-lyart.vercel.app',
              ],
              ExposeHeaders: ['ETag', 'Content-Length', 'Content-Type'],
              MaxAgeSeconds: 3600,
            },
          ],
        },
      })
    );
  } catch {
    // Non-fatal if bucket CORS management is handled at platform proxy layer;
    // `/avatars/:fileId/binary` provides a same-API authenticated upload path as well.
  }
}

// Module-scoped JWKS verifier for Neon Managed Better Auth
let cachedJwks = null;
let cachedJwksUrl = null;

function getJwksVerifier() {
  const jwksUrl = process.env.NEON_AUTH_JWKS_URL;
  const authBaseUrl = process.env.NEON_AUTH_BASE_URL;
  if (!jwksUrl || !authBaseUrl) {
    throw new Error('NEON_AUTH_JWKS_URL and NEON_AUTH_BASE_URL are required.');
  }
  if (!cachedJwks || cachedJwksUrl !== jwksUrl) {
    cachedJwks = createRemoteJWKSet(new URL(jwksUrl));
    cachedJwksUrl = jwksUrl;
  }
  const issuer = new URL(authBaseUrl).origin;
  return { jwks: cachedJwks, issuer };
}

export async function verifyBearerToken(authHeader) {
  if (!authHeader || !authHeader.toLowerCase().startsWith('bearer ')) {
    return null;
  }
  const token = authHeader.slice(7).trim();
  if (!token) return null;

  const { jwks, issuer } = getJwksVerifier();
  const { payload } = await jwtVerify(token, jwks, { issuer });
  if (!payload?.sub || !UUID_REGEX.test(String(payload.sub))) {
    return null;
  }
  return {
    userId: String(payload.sub),
    email: typeof payload.email === 'string' ? payload.email : null,
    name: typeof payload.name === 'string' ? payload.name : null,
    payload,
  };
}

/**
 * Executes a callback inside an authenticated PostgreSQL transaction with:
 * - `SET LOCAL ROLE codequest_app_user` (`NOBYPASSRLS`)
 * - `set_config('app.current_user_id', verifiedUserId, true)`
 * guaranteeing PostgreSQL RLS policies strictly isolate all queries to `verifiedUserId`.
 */
export async function withUserRLS(verifiedUserId, callback) {
  if (!verifiedUserId || !UUID_REGEX.test(String(verifiedUserId))) {
    throw new Error('Invalid authenticated user ID for RLS context.');
  }
  const pool = getPool();
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query('SET LOCAL ROLE codequest_app_user');
    await client.query("SELECT set_config('app.current_user_id', $1, true)", [verifiedUserId]);
    const result = await callback(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    try {
      await client.query('ROLLBACK');
    } catch {
      // ignore rollback failure
    }
    throw err;
  } finally {
    client.release();
  }
}

/**
 * Magic-byte & header pixel dimension inspection for JPEG, PNG, and WEBP.
 * Rejects SVG, HTML/JS payloads, truncated files, MIME spoofing, and >20MP images.
 */
export function inspectImageHeaderBytes(bytes) {
  if (!bytes || bytes.length < 24) {
    return { valid: false, error: 'Image file is empty or truncated.' };
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A + IHDR width/height at offsets 16..23
  if (
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    const width = ((bytes[16] << 24) >>> 0) + (bytes[17] << 16) + (bytes[18] << 8) + bytes[19];
    const height = ((bytes[20] << 24) >>> 0) + (bytes[21] << 16) + (bytes[22] << 8) + bytes[23];
    if (width <= 0 || height <= 0 || width * height > MAX_AVATAR_PIXELS) {
      return { valid: false, error: 'PNG dimensions are invalid or exceed 20 megapixels.' };
    }
    return { valid: true, mimeType: 'image/png', width, height };
  }

  // WEBP: "RIFF" .... "WEBP"
  if (
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    let width = null;
    let height = null;
    const chunkTag = String.fromCharCode(bytes[12], bytes[13], bytes[14], bytes[15]);
    if (chunkTag === 'VP8X' && bytes.length >= 30) {
      width = 1 + (bytes[24] | (bytes[25] << 8) | (bytes[26] << 16));
      height = 1 + (bytes[27] | (bytes[28] << 8) | (bytes[29] << 16));
    } else if (chunkTag === 'VP8 ' && bytes.length >= 30) {
      width = (bytes[26] | (bytes[27] << 8)) & 0x3fff;
      height = (bytes[28] | (bytes[29] << 8)) & 0x3fff;
    } else if (chunkTag === 'VP8L' && bytes.length >= 25) {
      const b0 = bytes[21];
      const b1 = bytes[22];
      const b2 = bytes[23];
      const b3 = bytes[24];
      width = 1 + (((b1 & 0x3f) << 8) | b0);
      height = 1 + (((b3 & 0x0f) << 10) | (b2 << 2) | ((b1 & 0xc0) >> 6));
    }
    if (width && height && width * height > MAX_AVATAR_PIXELS) {
      return { valid: false, error: 'WEBP dimensions exceed 20 megapixels.' };
    }
    return { valid: true, mimeType: 'image/webp', width, height };
  }

  // JPEG: FF D8 FF (scan SOF0/SOF2 markers for dimensions when present in header window)
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    let offset = 2;
    let width = null;
    let height = null;
    while (offset + 9 < bytes.length) {
      if (bytes[offset] !== 0xff) {
        offset += 1;
        continue;
      }
      const marker = bytes[offset + 1];
      if (marker === 0xd8 || marker === 0x01) {
        offset += 2;
        continue;
      }
      if (marker === 0xd9 || marker === 0xda) break;
      const segLen = (bytes[offset + 2] << 8) + bytes[offset + 3];
      if (segLen < 2) break;
      if (
        (marker >= 0xc0 && marker <= 0xc3) ||
        (marker >= 0xc5 && marker <= 0xc7) ||
        (marker >= 0xc9 && marker <= 0xcb) ||
        (marker >= 0xcd && marker <= 0xcf)
      ) {
        height = (bytes[offset + 5] << 8) + bytes[offset + 6];
        width = (bytes[offset + 7] << 8) + bytes[offset + 8];
        break;
      }
      offset += 2 + segLen;
    }
    if (width && height && (width <= 0 || height <= 0 || width * height > MAX_AVATAR_PIXELS)) {
      return { valid: false, error: 'JPEG dimensions are invalid or exceed 20 megapixels.' };
    }
    return { valid: true, mimeType: 'image/jpeg', width, height };
  }

  return {
    valid: false,
    error: 'Unsupported or corrupted image signature. Only JPG, PNG, and WEBP images are allowed.',
  };
}

function sanitizeUsername(raw = '') {
  return String(raw || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, '')
    .slice(0, 28);
}

function resolveAvatarEmoji(avatarId = 'cyber-fox') {
  return AVATAR_EMOJI_BY_ID[avatarId] || '🦊';
}

async function createPresignedAvatarGetUrl(objectKey) {
  if (!objectKey) return null;
  const s3 = getS3Client();
  return getSignedUrl(
    s3,
    new GetObjectCommand({
      Bucket: AVATAR_BUCKET,
      Key: objectKey,
    }),
    { expiresIn: PRESIGNED_GET_EXPIRES_SEC }
  );
}

async function formatProfileResponse(client, profileRow, authRow) {
  let avatarPresignedUrl = null;
  if (profileRow.avatar_type === 'custom' && profileRow.avatar_file_id) {
    const fileRes = await client.query(
      `SELECT id, object_key, status
       FROM public.user_files
       WHERE id = $1 AND status = 'verified'`,
      [profileRow.avatar_file_id]
    );
    if (fileRes.rowCount > 0) {
      try {
        avatarPresignedUrl = await createPresignedAvatarGetUrl(fileRes.rows[0].object_key);
      } catch {
        avatarPresignedUrl = null;
      }
    }
  }

  return {
    uid: profileRow.user_id,
    userId: profileRow.user_id,
    username: profileRow.username,
    email: authRow?.email || '',
    emailVerified: Boolean(authRow?.emailVerified),
    displayName: profileRow.display_name || authRow?.name || profileRow.username,
    bio: profileRow.bio || '',
    avatarType:
      profileRow.avatar_type === 'custom' && profileRow.avatar_file_id ? 'custom' : 'preset',
    avatarId: profileRow.avatar_id || 'cyber-fox',
    avatarEmoji: profileRow.avatar_emoji || resolveAvatarEmoji(profileRow.avatar_id),
    avatarPhotoId: profileRow.avatar_file_id || null,
    avatarPhotoVersion: Number(profileRow.avatar_photo_version) || 0,
    avatarPhotoUrl: avatarPresignedUrl,
    selectedLanguage: profileRow.selected_language || 'c',
    dailyGoalXP: Number(profileRow.daily_goal_xp) || 50,
    notifications: profileRow.notifications || {
      streakReminders: true,
      weeklyDigest: true,
      friendActivity: true,
    },
    totalXP: Number(profileRow.total_xp) || 0,
    currentStreak: Number(profileRow.current_streak) || 0,
    longestStreak: Number(profileRow.longest_streak) || 0,
    isAdmin: authRow?.role === 'admin',
    createdAt: new Date(profileRow.created_at).getTime(),
    updatedAt: new Date(profileRow.updated_at).getTime(),
  };
}

async function ensureUserProfileProvisioned(client, userId, preferred = {}) {
  const authRes = await client.query(
    `SELECT id, name, email, "emailVerified", role, "createdAt"
     FROM neon_auth."user"
     WHERE id = $1`,
    [userId]
  );
  if (authRes.rowCount === 0) {
    throw new Error('Authenticated Neon Auth account record not found.');
  }
  const authUser = authRes.rows[0];

  const existingRes = await client.query(
    'SELECT * FROM public.profiles WHERE user_id = $1',
    [userId]
  );

  let profileRow = existingRes.rows[0] || null;

  if (!profileRow) {
    const baseCandidate =
      sanitizeUsername(preferred.username) ||
      sanitizeUsername(authUser.name) ||
      sanitizeUsername(String(authUser.email || '').split('@')[0]) ||
      `coder_${userId.slice(0, 6)}`;

    const minCandidate = baseCandidate.length >= 3 ? baseCandidate : `coder_${userId.slice(0, 6)}`;
    const avatarId = AVATAR_EMOJI_BY_ID[preferred.avatarId] ? preferred.avatarId : 'cyber-fox';
    const avatarEmoji = resolveAvatarEmoji(avatarId);
    const displayName = String(preferred.displayName ?? authUser.name ?? minCandidate)
      .trim()
      .slice(0, 60);
    const bio = String(preferred.bio ?? '').trim().slice(0, 500);

    // If explicitly registering with a chosen username, fail with 409 if already taken;
    // if auto-provisioning on first session fetch without explicit username, append short suffix on collision.
    let candidate = minCandidate;
    if (!preferred.strictUsername) {
      const takenCheck = await client.query(
        'SELECT 1 FROM public.leaderboard_profiles WHERE LOWER(username) = LOWER($1) AND user_id <> $2',
        [candidate, userId]
      );
      if (takenCheck.rowCount > 0) {
        candidate = `${minCandidate.slice(0, 21)}_${userId.slice(0, 6)}`;
      }
    }

    const inserted = await client.query(
      `INSERT INTO public.profiles (
         user_id, username, display_name, bio, avatar_type, avatar_id, avatar_emoji
       ) VALUES ($1, $2, $3, $4, 'preset', $5, $6)
       ON CONFLICT (user_id) DO UPDATE SET updated_at = NOW()
       RETURNING *`,
      [userId, candidate, displayName, bio, avatarId, avatarEmoji]
    );
    profileRow = inserted.rows[0];
  }

  await client.query(
    `INSERT INTO public.user_learner_state (user_id)
     VALUES ($1)
     ON CONFLICT (user_id) DO NOTHING`,
    [userId]
  );

  await client.query(
    `INSERT INTO public.leaderboard_profiles (
       user_id, username, display_name, avatar_type, avatar_id, avatar_emoji,
       total_xp, current_streak, longest_streak
     ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
     ON CONFLICT (user_id) DO UPDATE SET
       username = EXCLUDED.username,
       display_name = EXCLUDED.display_name,
       avatar_type = EXCLUDED.avatar_type,
       avatar_id = EXCLUDED.avatar_id,
       avatar_emoji = EXCLUDED.avatar_emoji,
       total_xp = EXCLUDED.total_xp,
       current_streak = EXCLUDED.current_streak,
       longest_streak = EXCLUDED.longest_streak`,
    [
      userId,
      profileRow.username,
      profileRow.display_name,
      profileRow.avatar_type,
      profileRow.avatar_id,
      profileRow.avatar_emoji,
      profileRow.total_xp,
      profileRow.current_streak,
      profileRow.longest_streak,
    ]
  );

  return { profileRow, authUser };
}

function buildCorsHeaders(origin = '') {
  const cleanOrigin = String(origin || '').trim();
  const isAllowed =
    !cleanOrigin ||
    cleanOrigin === 'http://localhost:5173' ||
    cleanOrigin === 'http://127.0.0.1:5173' ||
    cleanOrigin === 'http://localhost:4173' ||
    cleanOrigin === 'https://programming-learning-app-lyart.vercel.app' ||
    /^https:\/\/[a-z0-9-]+-?[a-z0-9-]*\.vercel\.app$/i.test(cleanOrigin);

  return {
    'Access-Control-Allow-Origin': isAllowed && cleanOrigin ? cleanOrigin : 'http://localhost:5173',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Requested-With',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  };
}

export const app = new Hono();

// Global CORS + Security Headers middleware
app.use('*', async (c, next) => {
  const corsHeaders = buildCorsHeaders(c.req.header('origin'));
  if (c.req.method === 'OPTIONS') {
    return c.body(null, 204, corsHeaders);
  }
  await next();
  Object.entries(corsHeaders).forEach(([k, v]) => c.header(k, v));
  c.header('X-Content-Type-Options', 'nosniff');
  c.header('Cache-Control', 'no-store');
});

// Public Health Endpoint
app.get('/health', (c) => {
  return c.json({
    ok: true,
    service: 'codequest-neon-api',
    authConfigured: Boolean(process.env.NEON_AUTH_JWKS_URL && process.env.NEON_AUTH_BASE_URL),
    storageConfigured: Boolean(process.env.AWS_ENDPOINT_URL_S3 && process.env.AWS_ACCESS_KEY_ID),
  });
});

// Public Username Availability Check (checks existence only — exposes zero user records)
app.get('/usernames/check', async (c) => {
  const raw = c.req.query('username') || '';
  const clean = sanitizeUsername(raw);
  if (!USERNAME_REGEX.test(clean)) {
    return c.json({
      available: false,
      username: clean,
      reason: 'Username must be 3–28 characters (lowercase letters, numbers, _ or -).',
    });
  }
  const pool = getPool();
  const res = await pool.query(
    'SELECT 1 FROM public.profiles WHERE LOWER(username) = LOWER($1) LIMIT 1',
    [clean]
  );
  return c.json({
    available: res.rowCount === 0,
    username: clean,
  });
});

// Authentication middleware for all private routes
async function requireAuth(c, next) {
  try {
    const verified = await verifyBearerToken(c.req.header('authorization'));
    if (!verified) {
      return c.json({ error: 'Unauthorized: Valid Neon Auth Bearer token required.' }, 401);
    }
    c.set('auth', verified);
    await next();
  } catch {
    return c.json({ error: 'Unauthorized: Invalid or expired authentication token.' }, 401);
  }
}

app.get('/session', requireAuth, async (c) => {
  const auth = c.get('auth');
  return c.json({
    authenticated: true,
    userId: auth.userId,
    email: auth.email,
  });
});

// Fetch Authenticated User Profile + Learner Snapshot (RLS Enforced)
app.get('/profile', requireAuth, async (c) => {
  const { userId } = c.get('auth');
  const payload = await withUserRLS(userId, async (client) => {
    const { profileRow, authUser } = await ensureUserProfileProvisioned(client, userId);
    const stateRes = await client.query(
      'SELECT * FROM public.user_learner_state WHERE user_id = $1',
      [userId]
    );
    const learnerState = stateRes.rows[0] || {};
    const profile = await formatProfileResponse(client, profileRow, authUser);

    return {
      profile,
      snapshot: {
        profile,
        progressMap: learnerState.progress_map || {},
        achievements: learnerState.achievements || [],
        transactions: learnerState.xp_transactions || [],
        activityMap: learnerState.daily_activity || {},
        completedMissionsToday: learnerState.daily_missions || [],
        learningTelemetry: learnerState.learning_telemetry || {
          lessonsStarted: {},
          studyCompleted: {},
          videosOpened: {},
          lastVisitedLesson: null,
        },
      },
    };
  });

  return c.json(payload);
});

// Create / Initialize Profile After Registration (RLS Enforced)
app.post('/profile', requireAuth, async (c) => {
  const { userId } = c.get('auth');
  const body = await c.req.json().catch(() => ({}));

  const desiredUsername = body.username !== undefined ? sanitizeUsername(body.username) : undefined;
  if (desiredUsername !== undefined && !USERNAME_REGEX.test(desiredUsername)) {
    return c.json(
      { error: 'Username must be 3–28 alphanumeric, underscore, or hyphen characters.' },
      400
    );
  }

  try {
    const result = await withUserRLS(userId, async (client) => {
      const existing = await client.query(
        'SELECT * FROM public.profiles WHERE user_id = $1',
        [userId]
      );

      if (existing.rowCount === 0) {
        const { profileRow, authUser } = await ensureUserProfileProvisioned(client, userId, {
          username: desiredUsername,
          avatarId: body.avatarId,
          displayName: body.displayName,
          bio: body.bio,
          strictUsername: Boolean(desiredUsername),
        });
        return formatProfileResponse(client, profileRow, authUser);
      }

      // If profile already exists (e.g. idempotent retry), apply any initial username/avatar choice safely
      const updates = [];
      const values = [userId];
      let idx = 2;

      if (desiredUsername) {
        updates.push(`username = $${idx++}`);
        values.push(desiredUsername);
      }
      if (body.displayName !== undefined) {
        updates.push(`display_name = $${idx++}`);
        values.push(String(body.displayName || '').trim().slice(0, 60));
      }
      if (body.bio !== undefined) {
        updates.push(`bio = $${idx++}`);
        values.push(String(body.bio || '').trim().slice(0, 500));
      }
      if (body.avatarId && AVATAR_EMOJI_BY_ID[body.avatarId]) {
        updates.push(`avatar_id = $${idx++}`);
        values.push(body.avatarId);
        updates.push(`avatar_emoji = $${idx++}`);
        values.push(resolveAvatarEmoji(body.avatarId));
      }

      let profileRow = existing.rows[0];
      if (updates.length > 0) {
        const updated = await client.query(
          `UPDATE public.profiles SET ${updates.join(', ')} WHERE user_id = $1 RETURNING *`,
          values
        );
        profileRow = updated.rows[0];
        await client.query(
          `UPDATE public.leaderboard_profiles
           SET username = $2, display_name = $3, avatar_id = $4, avatar_emoji = $5
           WHERE user_id = $1`,
          [
            userId,
            profileRow.username,
            profileRow.display_name,
            profileRow.avatar_id,
            profileRow.avatar_emoji,
          ]
        );
      }

      const authRes = await client.query(
        `SELECT id, name, email, "emailVerified", role, "createdAt"
         FROM neon_auth."user" WHERE id = $1`,
        [userId]
      );
      return formatProfileResponse(client, profileRow, authRes.rows[0]);
    });

    return c.json({ profile: result }, 201);
  } catch (err) {
    if (err?.code === '23505') {
      return c.json({ error: `Username "@${desiredUsername}" is already taken.` }, 409);
    }
    return c.json({ error: err?.message || 'Failed to initialize profile.' }, 500);
  }
});

// Update Authenticated User's Own Profile (RLS Enforced + Post-Commit Old Avatar Cleanup)
app.put('/profile', requireAuth, async (c) => {
  const { userId } = c.get('auth');
  const body = await c.req.json().catch(() => ({}));

  // Explicitly reject raw data: or blob: URLs in avatar fields
  if (
    typeof body.avatarPhotoUrl === 'string' &&
    (body.avatarPhotoUrl.startsWith('data:') || body.avatarPhotoUrl.startsWith('blob:'))
  ) {
    return c.json(
      { error: 'Temporary blob or Base64 data URLs cannot be saved in user profiles.' },
      400
    );
  }

  let obsoleteObjectToDelete = null;

  try {
    const updatedProfile = await withUserRLS(userId, async (client) => {
      const { profileRow: current, authUser } = await ensureUserProfileProvisioned(client, userId);

      const nextUsername =
        body.username !== undefined ? sanitizeUsername(body.username) : current.username;
      if (!USERNAME_REGEX.test(nextUsername)) {
        const err = new Error(
          'Username must be 3–28 alphanumeric, underscore, or hyphen characters.'
        );
        err.statusCode = 400;
        throw err;
      }

      const nextDisplayName =
        body.displayName !== undefined
          ? String(body.displayName || '').trim().slice(0, 60)
          : current.display_name;

      const nextBio =
        body.bio !== undefined ? String(body.bio || '').trim().slice(0, 500) : current.bio;

      const nextAvatarId =
        body.avatarId && AVATAR_EMOJI_BY_ID[body.avatarId] ? body.avatarId : current.avatar_id;
      const nextAvatarEmoji = resolveAvatarEmoji(nextAvatarId);

      let nextAvatarType =
        body.avatarType === 'custom' || body.avatarType === 'preset'
          ? body.avatarType
          : current.avatar_type;

      let nextAvatarFileId = current.avatar_file_id;
      if (body.avatarPhotoId !== undefined) {
        if (body.avatarPhotoId === null || body.avatarPhotoId === '') {
          nextAvatarFileId = null;
        } else {
          const candidateFileId = String(body.avatarPhotoId).trim();
          if (!UUID_REGEX.test(candidateFileId)) {
            const err = new Error('Invalid profile picture file reference.');
            err.statusCode = 400;
            throw err;
          }
          // Verify ownership & verified status under RLS (`owner_id = app_current_user_id()`)
          const fileCheck = await client.query(
            `SELECT id, object_key, status
             FROM public.user_files
             WHERE id = $1 AND status = 'verified'`,
            [candidateFileId]
          );
          if (fileCheck.rowCount === 0) {
            const err = new Error(
              'Forbidden: Profile picture file does not exist, is not verified, or belongs to another account.'
            );
            err.statusCode = 403;
            throw err;
          }
          nextAvatarFileId = candidateFileId;
        }
      }

      if (nextAvatarType === 'custom' && !nextAvatarFileId) {
        nextAvatarType = 'preset';
      }

      const nextAvatarVersion =
        body.avatarPhotoVersion !== undefined
          ? Math.max(0, Number(body.avatarPhotoVersion) || Date.now())
          : current.avatar_photo_version;

      const nextLanguage =
        body.selectedLanguage !== undefined
          ? String(body.selectedLanguage).trim().slice(0, 32)
          : current.selected_language;

      const nextDailyGoal =
        body.dailyGoalXP !== undefined
          ? Math.max(10, Math.min(500, Number(body.dailyGoalXP) || 50))
          : current.daily_goal_xp;

      const nextNotifications =
        body.notifications && typeof body.notifications === 'object'
          ? {
              streakReminders: Boolean(body.notifications.streakReminders),
              weeklyDigest: Boolean(body.notifications.weeklyDigest),
              friendActivity: Boolean(body.notifications.friendActivity),
            }
          : current.notifications;

      // Check if previous custom avatar file is being replaced or explicitly removed
      if (
        current.avatar_file_id &&
        current.avatar_file_id !== nextAvatarFileId &&
        body.cleanupReplacedAvatar !== false
      ) {
        const oldFileRes = await client.query(
          'SELECT id, object_key FROM public.user_files WHERE id = $1',
          [current.avatar_file_id]
        );
        if (oldFileRes.rowCount > 0) {
          obsoleteObjectToDelete = oldFileRes.rows[0];
        }
      }

      const updateRes = await client.query(
        `UPDATE public.profiles
         SET username = $2,
             display_name = $3,
             bio = $4,
             avatar_type = $5,
             avatar_id = $6,
             avatar_emoji = $7,
             avatar_file_id = $8,
             avatar_photo_version = $9,
             selected_language = $10,
             daily_goal_xp = $11,
             notifications = $12::jsonb
         WHERE user_id = $1
         RETURNING *`,
        [
          userId,
          nextUsername,
          nextDisplayName,
          nextBio,
          nextAvatarType,
          nextAvatarId,
          nextAvatarEmoji,
          nextAvatarFileId,
          nextAvatarVersion,
          nextLanguage,
          nextDailyGoal,
          JSON.stringify(nextNotifications),
        ]
      );

      const savedRow = updateRes.rows[0];

      await client.query(
        `UPDATE public.leaderboard_profiles
         SET username = $2,
             display_name = $3,
             avatar_type = $4,
             avatar_id = $5,
             avatar_emoji = $6
         WHERE user_id = $1`,
        [
          userId,
          savedRow.username,
          savedRow.display_name,
          savedRow.avatar_type,
          savedRow.avatar_id,
          savedRow.avatar_emoji,
        ]
      );

      return formatProfileResponse(client, savedRow, authUser);
    });

    // ONLY AFTER PostgreSQL commit succeeds, remove replaced/deleted avatar from Object Storage & mark deleted
    if (obsoleteObjectToDelete?.object_key) {
      try {
        const s3 = getS3Client();
        await s3.send(
          new DeleteObjectCommand({
            Bucket: AVATAR_BUCKET,
            Key: obsoleteObjectToDelete.object_key,
          })
        );
        await withUserRLS(userId, async (client) => {
          await client.query(
            "UPDATE public.user_files SET status = 'deleted' WHERE id = $1",
            [obsoleteObjectToDelete.id]
          );
        });
      } catch (cleanupErr) {
        console.warn('[CODEQUEST NEON] Non-fatal old avatar cleanup warning:', cleanupErr?.message);
      }
    }

    return c.json({ profile: updatedProfile });
  } catch (err) {
    if (err?.code === '23505') {
      return c.json({ error: `Username "@${sanitizeUsername(body.username)}" is already taken.` }, 409);
    }
    return c.json(
      { error: err?.message || 'Failed to update profile.' },
      err?.statusCode || 500
    );
  }
});

// Persist Verified Learner Progress, XP, Streaks & Achievements (RLS Enforced)
app.put('/learner-state', requireAuth, async (c) => {
  const { userId } = c.get('auth');
  const body = await c.req.json().catch(() => ({}));

  await withUserRLS(userId, async (client) => {
    await ensureUserProfileProvisioned(client, userId);

    const progressMap = body.progressMap && typeof body.progressMap === 'object' ? body.progressMap : {};
    const achievements = Array.isArray(body.achievements) ? body.achievements : [];
    const transactions = Array.isArray(body.transactions) ? body.transactions : [];
    const activityMap = body.activityMap && typeof body.activityMap === 'object' ? body.activityMap : {};
    const completedMissions = Array.isArray(body.completedMissionsToday) ? body.completedMissionsToday : [];
    const telemetry = body.learningTelemetry && typeof body.learningTelemetry === 'object' ? body.learningTelemetry : {};

    const totalXP = Math.max(0, Number(body.totalXP) || 0);
    const currentStreak = Math.max(0, Number(body.currentStreak) || 0);
    const longestStreak = Math.max(currentStreak, Number(body.longestStreak) || 0);
    const completedLevelsCount = Object.values(progressMap).filter((p) => p?.status === 'completed').length;
    const badgesCount = achievements.length;

    await client.query(
      `UPDATE public.user_learner_state
       SET progress_map = $2::jsonb,
           achievements = $3::jsonb,
           xp_transactions = $4::jsonb,
           daily_activity = $5::jsonb,
           daily_missions = $6::jsonb,
           learning_telemetry = $7::jsonb
       WHERE user_id = $1`,
      [
        userId,
        JSON.stringify(progressMap),
        JSON.stringify(achievements),
        JSON.stringify(transactions),
        JSON.stringify(activityMap),
        JSON.stringify(completedMissions),
        JSON.stringify(telemetry),
      ]
    );

    await client.query(
      `UPDATE public.profiles
       SET total_xp = $2, current_streak = $3, longest_streak = $4
       WHERE user_id = $1`,
      [userId, totalXP, currentStreak, longestStreak]
    );

    await client.query(
      `UPDATE public.leaderboard_profiles
       SET total_xp = $2,
           current_streak = $3,
           longest_streak = $4,
           completed_levels_count = $5,
           badges_count = $6
       WHERE user_id = $1`,
      [userId, totalXP, currentStreak, longestStreak, completedLevelsCount, badgesCount]
    );
  });

  return c.json({ ok: true });
});

// Sanitized Public Leaderboard Query (RLS Enforced — zero private profile columns)
app.get('/leaderboard', requireAuth, async (c) => {
  const { userId } = c.get('auth');
  const rows = await withUserRLS(userId, async (client) => {
    const res = await client.query(
      `SELECT user_id, username, display_name, avatar_type, avatar_id, avatar_emoji,
              total_xp, current_streak, longest_streak, completed_levels_count, badges_count, created_at
       FROM public.leaderboard_profiles
       ORDER BY total_xp DESC, created_at ASC
       LIMIT 100`
    );
    return res.rows;
  });

  return c.json({
    entries: rows.map((r, idx) => ({
      rank: idx + 1,
      uid: r.user_id,
      username: r.username,
      displayName: r.display_name,
      avatarType: 'preset', // Private bucket avatars remain private to owner unless explicitly public
      avatarId: r.avatar_id,
      avatarEmoji: r.avatar_emoji,
      totalXP: Number(r.total_xp) || 0,
      xp: Number(r.total_xp) || 0,
      currentStreak: Number(r.current_streak) || 0,
      longestStreak: Number(r.longest_streak) || 0,
      completedLevelsCount: Number(r.completed_levels_count) || 0,
      badgesCount: Number(r.badges_count) || 0,
    })),
  });
});

// ============================================================================
// NEON OBJECT STORAGE — PRIVATE AVATAR UPLOAD, VERIFICATION, RETRIEVAL, CLEANUP
// ============================================================================

// Step 1: Authorize upload & generate short-lived presigned PUT URL + DB ownership row
app.post('/avatars/upload-url', requireAuth, async (c) => {
  const { userId } = c.get('auth');
  const body = await c.req.json().catch(() => ({}));

  const contentType = String(body.contentType || '').trim().toLowerCase();
  const sizeBytes = Number(body.sizeBytes) || 0;

  if (!ALLOWED_AVATAR_MIMES.has(contentType)) {
    return c.json(
      { error: 'Unsupported image format. Allowed formats: JPG, PNG, WEBP.' },
      415
    );
  }
  if (sizeBytes <= 0 || sizeBytes > MAX_AVATAR_BYTES) {
    return c.json(
      { error: 'Image size must be between 1 byte and 5 MB.' },
      sizeBytes > MAX_AVATAR_BYTES ? 413 : 400
    );
  }

  await ensureBucketCorsConfigured();

  const fileId = crypto.randomUUID();
  const ext = ALLOWED_AVATAR_MIMES.get(contentType);
  const objectKey = `avatars/${userId}/${fileId}.${ext}`;

  await withUserRLS(userId, async (client) => {
    await ensureUserProfileProvisioned(client, userId);
    await client.query(
      `INSERT INTO public.user_files (
         id, owner_id, bucket, object_key, purpose, content_type, size_bytes, status
       ) VALUES ($1, $2, $3, $4, 'avatar', $5, $6, 'pending')`,
      [fileId, userId, AVATAR_BUCKET, objectKey, contentType, sizeBytes]
    );
  });

  const s3 = getS3Client();
  const uploadUrl = await getSignedUrl(
    s3,
    new PutObjectCommand({
      Bucket: AVATAR_BUCKET,
      Key: objectKey,
      ContentType: contentType,
    }),
    { expiresIn: PRESIGNED_PUT_EXPIRES_SEC }
  );

  return c.json({
    fileId,
    objectKey,
    uploadUrl,
    expiresIn: PRESIGNED_PUT_EXPIRES_SEC,
  });
});

// Optional Same-Origin / CORS-Safe Authenticated Binary Upload Path into Neon Object Storage
app.put('/avatars/:fileId/binary', requireAuth, async (c) => {
  const { userId } = c.get('auth');
  const fileId = c.req.param('fileId');
  if (!UUID_REGEX.test(fileId)) {
    return c.json({ error: 'Invalid file ID.' }, 400);
  }

  const fileRow = await withUserRLS(userId, async (client) => {
    const res = await client.query(
      'SELECT * FROM public.user_files WHERE id = $1',
      [fileId]
    );
    return res.rows[0] || null;
  });

  if (!fileRow) {
    return c.json({ error: 'Forbidden: File upload record not found or not owned by caller.' }, 403);
  }

  const arrayBuf = await c.req.arrayBuffer();
  const bytes = new Uint8Array(arrayBuf);
  if (bytes.byteLength <= 0 || bytes.byteLength > MAX_AVATAR_BYTES) {
    return c.json(
      { error: 'Image payload must be between 1 byte and 5 MB.' },
      bytes.byteLength > MAX_AVATAR_BYTES ? 413 : 400
    );
  }

  const inspection = inspectImageHeaderBytes(bytes.subarray(0, Math.min(bytes.byteLength, 32768)));
  if (!inspection.valid) {
    return c.json({ error: inspection.error }, 415);
  }
  if (inspection.mimeType !== fileRow.content_type) {
    return c.json(
      { error: `MIME mismatch: declared ${fileRow.content_type}, actual ${inspection.mimeType}.` },
      415
    );
  }

  const sha256Hex = crypto.createHash('sha256').update(bytes).digest('hex');
  const s3 = getS3Client();
  await s3.send(
    new PutObjectCommand({
      Bucket: AVATAR_BUCKET,
      Key: fileRow.object_key,
      Body: bytes,
      ContentType: inspection.mimeType,
      CacheControl: 'private, max-age=31536000',
    })
  );

  await withUserRLS(userId, async (client) => {
    await client.query(
      `UPDATE public.user_files
       SET status = 'verified',
           size_bytes = $2,
           sha256_hex = $3,
           verified_at = NOW()
       WHERE id = $1`,
      [fileId, bytes.byteLength, sha256Hex]
    );
  });

  const downloadUrl = await createPresignedAvatarGetUrl(fileRow.object_key);
  return c.json({
    verified: true,
    fileId,
    contentType: inspection.mimeType,
    sizeBytes: bytes.byteLength,
    downloadUrl,
    expiresIn: PRESIGNED_GET_EXPIRES_SEC,
  });
});

// Step 2: Verify Direct Presigned Upload Content, Magic Bytes, Size & Ownership
app.post('/avatars/complete', requireAuth, async (c) => {
  const { userId } = c.get('auth');
  const body = await c.req.json().catch(() => ({}));
  const fileId = String(body.fileId || '').trim();

  if (!UUID_REGEX.test(fileId)) {
    return c.json({ error: 'Invalid file ID.' }, 400);
  }

  const fileRow = await withUserRLS(userId, async (client) => {
    const res = await client.query(
      'SELECT * FROM public.user_files WHERE id = $1',
      [fileId]
    );
    return res.rows[0] || null;
  });

  if (!fileRow) {
    return c.json({ error: 'Forbidden: File record not found or belongs to another user.' }, 403);
  }

  const s3 = getS3Client();
  try {
    const head = await s3.send(
      new HeadObjectCommand({
        Bucket: AVATAR_BUCKET,
        Key: fileRow.object_key,
      })
    );
    const actualSize = Number(head.ContentLength) || 0;
    if (actualSize <= 0 || actualSize > MAX_AVATAR_BYTES) {
      await s3.send(new DeleteObjectCommand({ Bucket: AVATAR_BUCKET, Key: fileRow.object_key }));
      return c.json({ error: 'Uploaded object size is invalid or exceeds 5 MB.' }, 413);
    }

    const sampleEnd = Math.min(actualSize - 1, 32767);
    const getRes = await s3.send(
      new GetObjectCommand({
        Bucket: AVATAR_BUCKET,
        Key: fileRow.object_key,
        Range: `bytes=0-${sampleEnd}`,
      })
    );
    const headerBytes = await getRes.Body.transformToByteArray();
    const inspection = inspectImageHeaderBytes(headerBytes);

    if (!inspection.valid || inspection.mimeType !== fileRow.content_type) {
      await s3.send(new DeleteObjectCommand({ Bucket: AVATAR_BUCKET, Key: fileRow.object_key }));
      return c.json(
        {
          error:
            inspection.error ||
            `MIME mismatch: declared ${fileRow.content_type}, actual ${inspection.mimeType}.`,
        },
        415
      );
    }

    await withUserRLS(userId, async (client) => {
      await client.query(
        `UPDATE public.user_files
         SET status = 'verified',
             size_bytes = $2,
             verified_at = NOW()
         WHERE id = $1`,
        [fileId, actualSize]
      );
    });

    const downloadUrl = await createPresignedAvatarGetUrl(fileRow.object_key);
    return c.json({
      verified: true,
      fileId,
      contentType: inspection.mimeType,
      sizeBytes: actualSize,
      downloadUrl,
      expiresIn: PRESIGNED_GET_EXPIRES_SEC,
    });
  } catch (err) {
    return c.json(
      { error: err?.message || 'Could not verify uploaded image in Neon Object Storage.' },
      400
    );
  }
});

// Step 3: Private Avatar Retrieval (Verifies Ownership under RLS -> Short-Lived Presigned GET URL)
app.get('/avatars/:fileId/url', requireAuth, async (c) => {
  const { userId } = c.get('auth');
  const fileId = c.req.param('fileId');
  if (!UUID_REGEX.test(fileId)) {
    return c.json({ error: 'Invalid file ID.' }, 400);
  }

  const fileRow = await withUserRLS(userId, async (client) => {
    const res = await client.query(
      "SELECT id, object_key, content_type, size_bytes FROM public.user_files WHERE id = $1 AND status = 'verified'",
      [fileId]
    );
    return res.rows[0] || null;
  });

  if (!fileRow) {
    return c.json(
      { error: 'Forbidden: Private avatar not found or owned by another user.' },
      403
    );
  }

  const downloadUrl = await createPresignedAvatarGetUrl(fileRow.object_key);
  return c.json({
    fileId: fileRow.id,
    downloadUrl,
    expiresIn: PRESIGNED_GET_EXPIRES_SEC,
  });
});

// Step 4: Explicit Avatar Deletion / Compensating Cleanup (Verifies Ownership under RLS)
app.delete('/avatars/:fileId', requireAuth, async (c) => {
  const { userId } = c.get('auth');
  const fileId = c.req.param('fileId');
  if (!UUID_REGEX.test(fileId)) {
    return c.json({ error: 'Invalid file ID.' }, 400);
  }

  const outcome = await withUserRLS(userId, async (client) => {
    const fileRes = await client.query(
      'SELECT id, object_key, status FROM public.user_files WHERE id = $1',
      [fileId]
    );
    if (fileRes.rowCount === 0) {
      return { notFoundOrForbidden: true };
    }

    // Ensure we never delete the currently active profile picture while it is still referenced
    const activeRes = await client.query(
      'SELECT 1 FROM public.profiles WHERE user_id = $1 AND avatar_file_id = $2',
      [userId, fileId]
    );
    if (activeRes.rowCount > 0) {
      return { stillReferenced: true };
    }

    await client.query(
      "UPDATE public.user_files SET status = 'deleted' WHERE id = $1",
      [fileId]
    );
    return { fileRow: fileRes.rows[0] };
  });

  if (outcome.notFoundOrForbidden) {
    return c.json({ error: 'Forbidden: File not found or belongs to another account.' }, 403);
  }
  if (outcome.stillReferenced) {
    return c.json(
      { error: 'Conflict: Update profile avatar reference before deleting the active image.' },
      409
    );
  }

  try {
    const s3 = getS3Client();
    await s3.send(
      new DeleteObjectCommand({
        Bucket: AVATAR_BUCKET,
        Key: outcome.fileRow.object_key,
      })
    );
  } catch (err) {
    console.warn('[CODEQUEST NEON] Object deletion warning:', err?.message);
  }

  return c.json({ deleted: true, fileId });
});

app.route('/code-escape', createCodeEscapeHonoRouter(requireAuth));
app.route('/code-tanks', createCodeTanksHonoRouter(requireAuth));

export default app;
