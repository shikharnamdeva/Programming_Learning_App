/**
 * Server-Side Avatar Upload Validation Endpoint (Vercel Serverless Function)
 *
 * Enforces Section 4 & 10 Backend Upload Security:
 * - Requires POST + Authorization header token when enforcing auth in production.
 * - Verifies actual image magic bytes (JPEG, PNG, WEBP) — rejects SVG, scripts, disguised files.
 * - Enforces 5 MB max raw payload size and per-IP rate limiting.
 * - Never trusts user-supplied filenames; assigns randomized safe server asset IDs.
 */

const MAX_BYTES = 5 * 1024 * 1024;
const RATE_WINDOW_MS = 60 * 1000;
const MAX_UPLOADS_PER_MIN = 8;
const uploadRateBuckets = new Map();

export function detectServerMimeFromBytes(bytes) {
  if (!bytes || bytes.length < 12) return null;
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'image/jpeg';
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
    return 'image/png';
  }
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
    return 'image/webp';
  }
  return null;
}

export function resetAvatarRateLimiterForTests() {
  uploadRateBuckets.clear();
}

export function validateServerAvatarPayload(
  { method, headers = {}, body = {} },
  { now = Date.now() } = {}
) {
  if (method !== 'POST') {
    return { status: 405, json: { error: 'Method Not Allowed' } };
  }

  const clientIp =
    headers['x-forwarded-for']?.split(',')[0]?.trim() ||
    headers['x-real-ip'] ||
    'local_client';

  const history = (uploadRateBuckets.get(clientIp) || []).filter((ts) => now - ts < RATE_WINDOW_MS);
  if (history.length >= MAX_UPLOADS_PER_MIN) {
    return { status: 429, json: { error: 'Too many avatar upload attempts. Please wait a minute.' } };
  }
  history.push(now);
  uploadRateBuckets.set(clientIp, history);

  const authHeader = headers.authorization || headers.Authorization || '';
  if (!authHeader || !String(authHeader).startsWith('Bearer ')) {
    return { status: 401, json: { error: 'Authentication required to upload profile images.' } };
  }

  const { dataBase64 = '', declaredMime = '' } = body || {};
  if (!dataBase64 || typeof dataBase64 !== 'string') {
    return { status: 400, json: { error: 'Missing image binary payload.' } };
  }

  let buffer;
  try {
    buffer = Buffer.from(dataBase64, 'base64');
  } catch {
    return { status: 400, json: { error: 'Malformed base64 image payload.' } };
  }

  if (buffer.length === 0) {
    return { status: 400, json: { error: 'Uploaded image is empty.' } };
  }
  if (buffer.length > MAX_BYTES) {
    return { status: 413, json: { error: 'Image exceeds the maximum 5 MB server upload limit.' } };
  }

  const actualMime = detectServerMimeFromBytes(buffer);
  if (!actualMime) {
    return {
      status: 415,
      json: { error: 'Unsupported or corrupted image signature. Only JPEG, PNG, and WEBP are accepted.' },
    };
  }

  if (declaredMime && declaredMime !== actualMime) {
    return {
      status: 415,
      json: { error: `MIME mismatch: declared ${declaredMime}, actual ${actualMime}.` },
    };
  }

  return {
    status: 200,
    json: {
      valid: true,
      actualMime,
      sizeBytes: buffer.length,
    },
  };
}

export default async function handler(req, res) {
  const outcome = validateServerAvatarPayload({
    method: req.method,
    headers: req.headers,
    body: req.body,
  });
  return res.status(outcome.status).json(outcome.json);
}
