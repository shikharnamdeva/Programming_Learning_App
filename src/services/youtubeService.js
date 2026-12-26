/**
 * Client YouTube Metadata Cache & Verification Helper
 * Caches verified video availability/durations per browser session to avoid redundant network calls.
 */

const clientVideoCache = new Map();

const API_BASE =
  (typeof import.meta !== 'undefined' && import.meta.env?.VITE_BACKEND_API_URL) || '/api';

export async function fetchVerifiedYoutubeMetadata(videoId) {
  if (!videoId) return null;
  if (clientVideoCache.has(videoId)) {
    return clientVideoCache.get(videoId);
  }

  try {
    const res = await fetch(`${API_BASE}/youtube?videoId=${encodeURIComponent(videoId)}`);
    const ct = res.headers.get('content-type') || '';
    if (!ct.includes('application/json') || !res.ok) {
      return null;
    }
    const data = await res.json();
    if (data?.available) {
      clientVideoCache.set(videoId, data);
      return data;
    }
    return null;
  } catch {
    return null;
  }
}
