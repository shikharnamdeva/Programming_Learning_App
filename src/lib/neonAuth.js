/**
 * Official Neon Managed Better Auth Client (React + Vite)
 *
 * Uses `@neon/auth` (`createAuthClient` + `BetterAuthReactAdapter`) per official
 * Neon Auth React quickstart (`https://neon.com/docs/auth/quick-start/react`).
 *
 * Only public configuration (`VITE_NEON_AUTH_URL` and `VITE_NEON_API_URL`) is ever
 * read by the browser bundle — database connection strings and storage credentials
 * remain strictly server-side.
 */

import { createAuthClient } from '@neon/auth';
import { BetterAuthReactAdapter } from '@neon/auth/react/adapters';

const env = typeof import.meta !== 'undefined' && import.meta.env ? import.meta.env : {};

// In offline Vitest unit runs (`MODE === 'test'`), keep existing Local Sandbox unit suites
// isolated from live cloud network traffic unless explicitly enabled via test override or env flag.
const isOfflineUnitTest =
  env.MODE === 'test' && String(env.VITE_ENABLE_NEON_IN_TESTS || '').toLowerCase() !== 'true';

let testOverride = null; // Optional { authClient, apiUrl, authUrl } injected by dedicated Neon tests

export function setNeonTestOverride(override = null) {
  testOverride = override;
}

export function getNeonAuthUrl() {
  if (testOverride?.authUrl) return testOverride.authUrl;
  if (isOfflineUnitTest) return '';
  return String(env.VITE_NEON_AUTH_URL || '').trim();
}

export function getNeonApiUrl() {
  if (testOverride?.apiUrl) return String(testOverride.apiUrl).replace(/\/+$/, '');
  if (isOfflineUnitTest) return '';
  return String(env.VITE_NEON_API_URL || '').trim().replace(/\/+$/, '');
}

export function isNeonAuthActive() {
  const url = getNeonAuthUrl();
  return Boolean(url && /^https?:\/\//i.test(url) && !url.includes('<your-'));
}

export function isNeonBackendActive() {
  const api = getNeonApiUrl();
  return Boolean(
    isNeonAuthActive() &&
      api &&
      (/^https?:\/\//i.test(api) || api.startsWith('/')) &&
      !api.includes('<your-')
  );
}

let cachedAuthClient = null;
let cachedAuthClientUrl = '';

export function getNeonAuthClient() {
  if (testOverride?.authClient) return testOverride.authClient;
  const url = getNeonAuthUrl();
  if (!url || !isNeonAuthActive()) return null;
  if (!cachedAuthClient || cachedAuthClientUrl !== url) {
    cachedAuthClient = createAuthClient(url, {
      adapter: BetterAuthReactAdapter(),
    });
    cachedAuthClientUrl = url;
  }
  return cachedAuthClient;
}

/**
 * Retrieves a short-lived Ed25519 Bearer JWT for authenticating requests to the Neon Function API.
 */
export async function getNeonBearerToken() {
  const client = getNeonAuthClient();
  if (!client) return null;
  try {
    if (typeof client.token === 'function') {
      const res = await client.token();
      if (res?.data?.token) return res.data.token;
    }
    if (typeof client.getJWTToken === 'function') {
      const jwt = await client.getJWTToken();
      if (jwt) return jwt;
    }
  } catch {
    return null;
  }
  return null;
}

export function getNeonSetupStatus() {
  const authActive = isNeonAuthActive();
  const backendActive = isNeonBackendActive();
  return {
    configured: authActive,
    apiConfigured: backendActive,
    storageConfigured: backendActive,
    authUrl: authActive ? getNeonAuthUrl() : null,
    apiUrl: backendActive ? getNeonApiUrl() : null,
    modeLabel: backendActive
      ? 'Neon PostgreSQL + Managed Better Auth (RLS Enforced)'
      : authActive
      ? 'Neon Managed Better Auth'
      : null,
    avatarStorageLabel: backendActive
      ? 'Neon Object Storage (Private Bucket + Presigned URLs)'
      : null,
  };
}
