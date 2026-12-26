/**
 * Backend-Controlled YouTube Metadata & Verification Endpoint (Vercel Serverless Function)
 *
 * Security & Integrity Rules (Module 1.5 & Rule 7):
 * - Private YOUTUBE_API_KEY stays strictly on the backend — never exposed in frontend bundles.
 * - Validates 11-character YouTube video IDs (`/^[a-zA-Z0-9_-]{11}$/`).
 * - Caches verified video metadata (title, channel, ISO-8601 formatted duration, availability) for 24 hours.
 * - When YOUTUBE_API_KEY is not configured, verifies video existence via YouTube's public oEmbed endpoint
 *   and returns `duration: null` rather than fabricating duration strings.
 */

const YT_ID_REGEX = /^[a-zA-Z0-9_-]{11}$/;
const CACHE_TTL_MS = 24 * 60 * 60 * 1000;
const metadataCache = new Map();

export function resetYoutubeCacheForTests() {
  metadataCache.clear();
}

export function formatIso8601Duration(iso = '') {
  if (!iso || typeof iso !== 'string') return null;
  const match = iso.match(/^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/);
  if (!match) return null;
  const hours = Number(match[1] || 0);
  const mins = Number(match[2] || 0);
  const secs = Number(match[3] || 0);
  if (hours > 0) {
    return `${hours}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

export async function handleYoutubeMetadataRequest(
  { method = 'GET', query = {} },
  { env = process.env, fetchImpl = fetch, now = Date.now() } = {}
) {
  if (method !== 'GET') {
    return { status: 405, json: { error: 'Method Not Allowed' } };
  }

  const videoId = String(query.videoId || '').trim();
  if (!YT_ID_REGEX.test(videoId)) {
    return { status: 400, json: { error: 'Invalid 11-character YouTube videoId.' } };
  }

  const cached = metadataCache.get(videoId);
  if (cached && now - cached.cachedAt < CACHE_TTL_MS) {
    return { status: 200, json: { ...cached.payload, cached: true } };
  }

  const apiKey = env.YOUTUBE_API_KEY || '';

  try {
    if (apiKey) {
      const url = `https://www.googleapis.com/youtube/v3/videos?part=snippet,contentDetails,status&id=${encodeURIComponent(
        videoId
      )}&key=${encodeURIComponent(apiKey)}`;
      const res = await fetchImpl(url);
      if (!res.ok) {
        throw new Error(`YouTube Data API returned HTTP ${res.status}`);
      }
      const data = await res.json();
      const item = data?.items?.[0];
      if (!item || item?.status?.embeddable === false) {
        return { status: 404, json: { available: false, videoId } };
      }

      const payload = {
        available: true,
        apiConfigured: true,
        videoId,
        title: item.snippet?.title || '',
        channelName: item.snippet?.channelTitle || '',
        duration: formatIso8601Duration(item.contentDetails?.duration || ''),
        thumbnailUrl:
          item.snippet?.thumbnails?.high?.url ||
          `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
      };
      metadataCache.set(videoId, { payload, cachedAt: now });
      return { status: 200, json: { ...payload, cached: false } };
    }

    // Keyless verified fallback via official YouTube oEmbed (no fabricated duration!)
    const oembedUrl = `https://www.youtube.com/oembed?url=${encodeURIComponent(
      `https://www.youtube.com/watch?v=${videoId}`
    )}&format=json`;
    const oRes = await fetchImpl(oembedUrl);
    if (!oRes.ok) {
      return { status: 404, json: { available: false, apiConfigured: false, videoId } };
    }
    const oData = await oRes.json();
    const payload = {
      available: true,
      apiConfigured: false,
      videoId,
      title: oData.title || '',
      channelName: oData.author_name || '',
      duration: null,
      thumbnailUrl: oData.thumbnail_url || `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
    };
    metadataCache.set(videoId, { payload, cachedAt: now });
    return { status: 200, json: { ...payload, cached: false } };
  } catch (err) {
    return {
      status: 502,
      json: {
        available: false,
        videoId,
        error: err?.message || 'Unable to verify YouTube metadata.',
      },
    };
  }
}

export default async function handler(req, res) {
  const outcome = await handleYoutubeMetadataRequest({
    method: req.method,
    query: req.query || {},
  });
  res.status(outcome.status).json(outcome.json);
}
