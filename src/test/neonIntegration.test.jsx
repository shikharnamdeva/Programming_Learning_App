import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { inspectImageHeaderBytes } from '../../neon-functions/codequest-api/index.js';
import { setNeonTestOverride } from '../lib/neonAuth';
import { clearNeonSessionMemoryCache } from '../services/neonApiService';
import {
  registerAccount,
  loginWithEmail,
  logoutAccount,
  updatePermittedUserProfile,
  fetchLearnerSnapshot,
  subscribeToAuthChanges,
} from '../services/backendService';
import {
  storeCustomAvatarAsset,
  resolveCustomAvatarUrl,
  clearAvatarUrlCache,
} from '../services/avatarStorageService';

// Valid minimal 1x1 PNG header bytes (68 bytes)
const VALID_1X1_PNG = new Uint8Array([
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

describe('Neon Backend Integration — Server Security & Frontend Persistence Suite', () => {
  const originalFetch = global.fetch;

  afterEach(() => {
    setNeonTestOverride(null);
    clearNeonSessionMemoryCache();
    clearAvatarUrlCache();
    global.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  it('validates real PNG/JPEG/WEBP magic bytes and rejects SVG/script spoofing & >20MP decompression bombs', () => {
    const pngCheck = inspectImageHeaderBytes(VALID_1X1_PNG);
    expect(pngCheck.valid).toBe(true);
    expect(pngCheck.mimeType).toBe('image/png');
    expect(pngCheck.width).toBe(1);
    expect(pngCheck.height).toBe(1);

    // Spoofed SVG pretending to be PNG
    const svgBytes = new TextEncoder().encode('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>');
    const svgCheck = inspectImageHeaderBytes(svgBytes);
    expect(svgCheck.valid).toBe(false);

    // Forged PNG IHDR claiming 10000 x 10000 (100 MP > 20 MP ceiling)
    const bombPng = new Uint8Array(VALID_1X1_PNG);
    // width = 10000 (0x00002710), height = 10000 (0x00002710)
    bombPng[16] = 0x00;
    bombPng[17] = 0x00;
    bombPng[18] = 0x27;
    bombPng[19] = 0x10;
    bombPng[20] = 0x00;
    bombPng[21] = 0x00;
    bombPng[22] = 0x27;
    bombPng[23] = 0x10;
    const bombCheck = inspectImageHeaderBytes(bombPng);
    expect(bombCheck.valid).toBe(false);
    expect(bombCheck.error).toMatch(/20 megapixels/i);
  });

  it('executes full signup -> profile edit -> presigned avatar upload -> session restore -> non-destructive logout -> re-login flow', async () => {
    // Simulated remote PostgreSQL + Object Storage state backing the Neon client contract
    const remoteUsers = new Map();
    const remoteProfiles = new Map();
    const remoteFiles = new Map();
    let activeSessionUserId = null;

    const mockAuthClient = {
      signUp: {
        email: async ({ email, password, name }) => {
          for (const u of remoteUsers.values()) {
            if (u.email === email) {
              return { data: null, error: { message: 'User already exists' } };
            }
          }
          const id = '11111111-2222-4333-8444-555555555555';
          const user = { id, email, name, password, emailVerified: false };
          remoteUsers.set(id, user);
          activeSessionUserId = id;
          return { data: { user }, error: null };
        },
      },
      signIn: {
        email: async ({ email, password }) => {
          for (const u of remoteUsers.values()) {
            if (u.email === email && u.password === password) {
              activeSessionUserId = u.id;
              return { data: { user: u }, error: null };
            }
          }
          return { data: null, error: { message: 'Invalid email or password.' } };
        },
      },
      signOut: async () => {
        activeSessionUserId = null;
        return { data: { success: true }, error: null };
      },
      getSession: async () => {
        if (!activeSessionUserId) return { data: null, error: null };
        return { data: { user: remoteUsers.get(activeSessionUserId) }, error: null };
      },
      token: async () => {
        if (!activeSessionUserId) return { data: null, error: { message: 'No session' } };
        return { data: { token: `jwt_for_${activeSessionUserId}` }, error: null };
      },
    };

    setNeonTestOverride({
      authUrl: 'https://ep-test.neonauth.us-east-2.aws.neon.tech/neondb/auth',
      apiUrl: 'https://br-test-codequestapi.compute.us-east-2.aws.neon.tech',
      authClient: mockAuthClient,
    });

    global.fetch = vi.fn(async (urlStr, opts = {}) => {
      const url = new URL(urlStr);

      // Direct Presigned S3 PUT simulation
      if (url.hostname === 'storage.neon.tech') {
        const fileId = url.searchParams.get('fid');
        const record = remoteFiles.get(fileId);
        record.uploadedBytes = opts.body;
        return new Response('', { status: 200 });
      }

      if (url.pathname === '/usernames/check') {
        const uname = url.searchParams.get('username');
        const taken = Array.from(remoteProfiles.values()).some((p) => p.username === uname);
        return Response.json({ available: !taken, username: uname });
      }

      const authHeader = opts.headers?.Authorization || '';
      const callerId = authHeader.replace('Bearer jwt_for_', '');
      if (!callerId || !remoteUsers.has(callerId)) {
        return Response.json({ error: 'Unauthorized' }, { status: 401 });
      }

      if (url.pathname === '/profile' && opts.method === 'POST') {
        const body = JSON.parse(opts.body);
        const authUser = remoteUsers.get(callerId);
        const profile = {
          uid: callerId,
          userId: callerId,
          username: body.username,
          email: authUser.email,
          displayName: body.displayName || body.username,
          bio: body.bio || '',
          avatarType: 'preset',
          avatarId: body.avatarId || 'cyber-fox',
          avatarEmoji: '🦊',
          avatarPhotoId: null,
          avatarPhotoVersion: 0,
          avatarPhotoUrl: null,
          selectedLanguage: 'c',
          dailyGoalXP: 50,
          notifications: { streakReminders: true, weeklyDigest: true, friendActivity: true },
          totalXP: 0,
          currentStreak: 0,
          longestStreak: 0,
        };
        remoteProfiles.set(callerId, profile);
        return Response.json({ profile }, { status: 201 });
      }

      if (url.pathname === '/profile' && (!opts.method || opts.method === 'GET')) {
        const p = { ...remoteProfiles.get(callerId) };
        if (p.avatarType === 'custom' && p.avatarPhotoId && remoteFiles.has(p.avatarPhotoId)) {
          p.avatarPhotoUrl = `https://storage.neon.tech/avatars/${callerId}/${p.avatarPhotoId}.png?X-Amz-Signature=valid_sig`;
        }
        return Response.json({
          profile: p,
          snapshot: { profile: p, progressMap: {}, achievements: [], transactions: [], activityMap: {} },
        });
      }

      if (url.pathname === '/profile' && opts.method === 'PUT') {
        const patch = JSON.parse(opts.body);
        const existing = remoteProfiles.get(callerId);
        const fileId = patch.avatarPhotoId !== undefined ? patch.avatarPhotoId : existing.avatarPhotoId;
        if (fileId && remoteFiles.get(fileId)?.ownerId !== callerId) {
          return Response.json({ error: 'Forbidden' }, { status: 403 });
        }
        const updated = {
          ...existing,
          ...patch,
          avatarPhotoId: fileId,
          avatarPhotoUrl:
            patch.avatarType === 'custom' && fileId
              ? `https://storage.neon.tech/avatars/${callerId}/${fileId}.png?X-Amz-Signature=valid_sig`
              : null,
        };
        remoteProfiles.set(callerId, updated);
        return Response.json({ profile: updated });
      }

      if (url.pathname === '/avatars/upload-url' && opts.method === 'POST') {
        const body = JSON.parse(opts.body);
        const fileId = 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee';
        remoteFiles.set(fileId, {
          fileId,
          ownerId: callerId,
          contentType: body.contentType,
          status: 'pending',
        });
        return Response.json({
          fileId,
          objectKey: `avatars/${callerId}/${fileId}.png`,
          uploadUrl: `https://storage.neon.tech/upload?fid=${fileId}`,
          expiresIn: 180,
        });
      }

      if (url.pathname === '/avatars/complete' && opts.method === 'POST') {
        const { fileId } = JSON.parse(opts.body);
        const rec = remoteFiles.get(fileId);
        rec.status = 'verified';
        return Response.json({
          verified: true,
          fileId,
          contentType: rec.contentType,
          sizeBytes: 68,
          downloadUrl: `https://storage.neon.tech/avatars/${callerId}/${fileId}.png?X-Amz-Signature=valid_sig`,
          expiresIn: 900,
        });
      }

      return Response.json({ error: 'Not Found' }, { status: 404 });
    });

    // 1. Register new account
    const registered = await registerAccount({
      email: 'persist@codequest.dev',
      password: 'NeonSecurePassword!26',
      username: 'neon_pioneer',
      avatarId: 'pixel-dragon',
    });
    expect(registered.uid).toBe('11111111-2222-4333-8444-555555555555');
    expect(registered.username).toBe('neon_pioneer');

    // 2. Upload private avatar to Neon Object Storage & update profile (displayName, bio, avatar)
    const pngBlob = new Blob([VALID_1X1_PNG], { type: 'image/png' });
    const uploaded = await storeCustomAvatarAsset({
      uid: registered.uid,
      blob: pngBlob,
      mimeType: 'image/png',
    });
    expect(uploaded.storageMode).toBe('neon_object_storage');
    expect(uploaded.assetId).toBe('aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee');

    const saved = await updatePermittedUserProfile(registered.uid, {
      displayName: 'Mayank Neon Architect',
      bio: 'Building persistent apps on Lakebase Postgres & Neon Object Storage.',
      avatarType: 'custom',
      avatarPhotoId: uploaded.assetId,
      avatarPhotoVersion: uploaded.version,
      dailyGoalXP: 100,
    });
    expect(saved.displayName).toBe('Mayank Neon Architect');
    expect(saved.bio).toContain('Lakebase Postgres');
    expect(saved.avatarType).toBe('custom');

    // Ensure SigV4 presigned URL is NOT mutated with extra query params!
    const resolvedBeforeLogout = await resolveCustomAvatarUrl(saved);
    expect(resolvedBeforeLogout).toBe(
      'https://storage.neon.tech/avatars/11111111-2222-4333-8444-555555555555/aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee.png?X-Amz-Signature=valid_sig'
    );

    // 3. Simulate browser refresh (session restoration via subscribeToAuthChanges)
    clearNeonSessionMemoryCache();
    const restoredOnRefresh = await new Promise((resolve) => {
      const unsub = subscribeToAuthChanges((u) => {
        unsub();
        resolve(u);
      });
    });
    expect(restoredOnRefresh.displayName).toBe('Mayank Neon Architect');
    expect(restoredOnRefresh.avatarPhotoId).toBe('aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee');

    // 4. Logout — verify session ends while PostgreSQL profile & Object Storage file remain untouched
    await logoutAccount();
    expect(activeSessionUserId).toBeNull();
    expect(remoteProfiles.has(registered.uid)).toBe(true);
    expect(remoteFiles.get(uploaded.assetId).status).toBe('verified');

    // 5. Login again — verify profile, bio, displayName, and private avatar automatically reload
    const relogged = await loginWithEmail({
      email: 'persist@codequest.dev',
      password: 'NeonSecurePassword!26',
    });
    expect(relogged.uid).toBe(registered.uid);
    expect(relogged.username).toBe('neon_pioneer');
    expect(relogged.displayName).toBe('Mayank Neon Architect');
    expect(relogged.bio).toContain('Lakebase Postgres');
    expect(relogged.dailyGoalXP).toBe(100);
    expect(relogged.avatarType).toBe('custom');
    expect(relogged.avatarPhotoId).toBe('aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee');
    expect(relogged.avatarPhotoUrl).toContain('X-Amz-Signature=valid_sig');
  });
});
