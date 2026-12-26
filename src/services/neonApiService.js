/**
 * Neon Function Backend API Client
 *
 * Communicates with the deployed `codequestapi` Neon Function using short-lived
 * Ed25519 JWT Bearer tokens issued by Neon Managed Better Auth.
 *
 * Handles:
 * - Persistent user profiles in Neon PostgreSQL (RLS enforced)
 * - Username uniqueness checks
 * - Private profile picture uploads to Neon Object Storage via presigned PUT URLs
 *   (with automatic authenticated binary upload fallback if S3 CORS is restricted)
 * - Server-side magic-byte & dimension verification
 * - Short-lived presigned GET URLs for private avatar display
 * - Non-destructive session cache clearing on logout (never deletes DB rows or storage objects)
 */

import { getNeonApiUrl, getNeonBearerToken } from '../lib/neonAuth';

let activeNeonMemoryState = null; // In-memory cache of current authenticated user's profile + snapshot

export function clearNeonSessionMemoryCache() {
  activeNeonMemoryState = null;
}

export function getNeonSessionMemoryCache() {
  return activeNeonMemoryState;
}

export function setNeonSessionMemoryCache(payload) {
  activeNeonMemoryState = payload;
}

async function neonApiRequest(path, { method = 'GET', body = undefined, rawBody = undefined, headers = {}, requireToken = true } = {}) {
  const baseUrl = getNeonApiUrl();
  if (!baseUrl) {
    throw new Error('Neon Function API URL (VITE_NEON_API_URL) is not configured.');
  }

  const reqHeaders = { ...headers };
  if (requireToken) {
    const token = await getNeonBearerToken();
    if (!token) {
      throw new Error('Authentication session expired or missing. Please log in again.');
    }
    reqHeaders.Authorization = `Bearer ${token}`;
  }

  let payloadBody = rawBody;
  if (body !== undefined && rawBody === undefined) {
    reqHeaders['Content-Type'] = 'application/json';
    payloadBody = JSON.stringify(body);
  }

  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers: reqHeaders,
    body: payloadBody,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data?.error || `Neon API request failed (${res.status})`);
    err.status = res.status;
    throw err;
  }
  return data;
}

export async function neonCheckUsernameAvailable(username) {
  return neonApiRequest(`/usernames/check?username=${encodeURIComponent(username)}`, {
    method: 'GET',
    requireToken: false,
  });
}

export async function neonFetchProfileAndSnapshot() {
  const data = await neonApiRequest('/profile', { method: 'GET' });
  activeNeonMemoryState = data;
  return data;
}

export async function neonInitializeProfile({ username, avatarId, displayName, bio }) {
  const data = await neonApiRequest('/profile', {
    method: 'POST',
    body: { username, avatarId, displayName, bio },
  });
  return data.profile;
}

export async function neonUpdateProfile(updates) {
  const data = await neonApiRequest('/profile', {
    method: 'PUT',
    body: updates,
  });
  if (activeNeonMemoryState) {
    activeNeonMemoryState = {
      ...activeNeonMemoryState,
      profile: data.profile,
      snapshot: {
        ...(activeNeonMemoryState.snapshot || {}),
        profile: data.profile,
      },
    };
  }
  return data.profile;
}

export async function neonSaveLearnerState(learnerStatePayload) {
  return neonApiRequest('/learner-state', {
    method: 'PUT',
    body: learnerStatePayload,
  });
}

export async function neonFetchLeaderboard() {
  return neonApiRequest('/leaderboard', { method: 'GET' });
}

/**
 * Uploads a validated, cropped profile picture to private Neon Object Storage:
 * 1. Requests a short-lived presigned PUT URL & DB ownership row (`POST /avatars/upload-url`).
 * 2. Uploads bytes directly via presigned PUT URL, then runs server magic-byte verification (`POST /avatars/complete`).
 * 3. If browser cross-origin network policy blocks direct S3 PUT, completes upload via authenticated
 *    `PUT /avatars/:fileId/binary` into the exact same private Neon Object Storage bucket.
 */
export async function neonUploadPrivateAvatar({ blob, mimeType, onProgress = null }) {
  if (typeof onProgress === 'function') onProgress(15);

  const init = await neonApiRequest('/avatars/upload-url', {
    method: 'POST',
    body: {
      contentType: mimeType,
      sizeBytes: blob.size,
    },
  });

  if (typeof onProgress === 'function') onProgress(40);

  let verified = null;
  let directPutSucceeded = false;

  if (init.uploadUrl) {
    try {
      const putRes = await fetch(init.uploadUrl, {
        method: 'PUT',
        headers: {
          'Content-Type': mimeType,
        },
        body: blob,
      });
      if (putRes.ok) {
        directPutSucceeded = true;
      }
    } catch {
      directPutSucceeded = false;
    }
  }

  if (typeof onProgress === 'function') onProgress(75);

  if (directPutSucceeded) {
    verified = await neonApiRequest('/avatars/complete', {
      method: 'POST',
      body: { fileId: init.fileId },
    });
  } else {
    const buffer = await blob.arrayBuffer();
    verified = await neonApiRequest(`/avatars/${init.fileId}/binary`, {
      method: 'PUT',
      rawBody: buffer,
      headers: {
        'Content-Type': mimeType,
      },
    });
  }

  if (typeof onProgress === 'function') onProgress(100);

  const version = Date.now();
  const expiresAt = Date.now() + Math.max(60, (Number(verified.expiresIn) || 900) - 60) * 1000;

  return {
    assetId: verified.fileId,
    photoUrl: verified.downloadUrl || null,
    expiresAt,
    version,
    mimeType: verified.contentType || mimeType,
    storageMode: 'neon_object_storage',
  };
}

export async function neonGetPrivateAvatarUrl(fileId) {
  const data = await neonApiRequest(`/avatars/${encodeURIComponent(fileId)}/url`, {
    method: 'GET',
  });
  return {
    downloadUrl: data.downloadUrl || null,
    expiresAt: Date.now() + Math.max(60, (Number(data.expiresIn) || 900) - 60) * 1000,
  };
}

export async function neonDeletePrivateAvatar(fileId) {
  return neonApiRequest(`/avatars/${encodeURIComponent(fileId)}`, {
    method: 'DELETE',
  });
}
