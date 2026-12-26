/**
 * Centralized Avatar Storage & Resolution Service
 *
 * Dual-Mode Persistence Strategy (Zero Base64 blobs in localStorage/Firestore!):
 * 1. Firebase Storage Mode (when VITE_FIREBASE_STORAGE_BUCKET is configured):
 *    Uploads optimized 512x512 image files to `avatars/{uid}/{assetId}.{ext}` with upload progress,
 *    returns durable download URL + storage path key (`avatarPhotoId`), and deletes obsolete files safely.
 * 2. Local Sandbox Mode (IndexedDB binary store):
 *    Persists actual binary Blob objects in browser IndexedDB (`codequest_avatars_v1`) associated with `(uid, assetId)`.
 *    Never stores image binaries in localStorage. Clearly documented as local-device-only persistence.
 *
 * Cache & Privacy Hygiene:
 * - Object URLs are cached by `${uid}::${assetId}::${version}` and revoked cleanly on replacement,
 *   account switch, or explicit invalidation to prevent memory leaks and cross-account avatar flashes.
 */

import {
  ref,
  uploadBytesResumable,
  getDownloadURL,
  deleteObject,
} from 'firebase/storage';
import {
  firebaseStorage,
  isFirebaseStorageConfigured,
} from '../lib/firebase';
import { isNeonBackendActive } from '../lib/neonAuth';
import {
  neonUploadPrivateAvatar,
  neonGetPrivateAvatarUrl,
  neonDeletePrivateAvatar,
} from './neonApiService';
import {
  AVATAR_ALLOWED_MIME_TYPES,
  AVATAR_MAX_BYTES,
  generateAvatarAssetId,
  getExtensionForMime,
} from '../lib/avatarValidation';

const UUID_ASSET_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const IDB_NAME = 'codequest_avatars_v1';
const IDB_VERSION = 1;
const IDB_STORE = 'avatar_blobs';

// In-memory resolved Object URL / HTTPS URL cache keyed by `${uid}::${assetId}::${version}`
const resolvedUrlCache = new Map(); // cacheKey -> { url: string, isObjectUrl: boolean }
const pendingLoads = new Map(); // cacheKey -> Promise<string | null>
const memoryFallbackStore = new Map(); // Used only in headless environments without IndexedDB (e.g. raw jsdom)
const avatarChangeSubscribers = new Set();

function makeCacheKey(uid, assetId, version = 0) {
  return `${uid || ''}::${assetId || ''}::${version || 0}`;
}

export function subscribeToAvatarCacheChanges(cb) {
  avatarChangeSubscribers.add(cb);
  return () => avatarChangeSubscribers.delete(cb);
}

function notifyAvatarCacheChanged(uid = null) {
  avatarChangeSubscribers.forEach((cb) => {
    try {
      cb(uid);
    } catch {
      // ignore listener errors
    }
  });
}

/**
 * Revokes and clears cached Object URLs for a user (or all users on account switch / logout).
 */
export function clearAvatarUrlCache(targetUid = null) {
  for (const [key, entry] of resolvedUrlCache.entries()) {
    const matches = !targetUid || key.startsWith(`${targetUid}::`);
    if (matches) {
      if (entry.isObjectUrl && entry.url) {
        try {
          URL.revokeObjectURL(entry.url);
        } catch {
          // ignore
        }
      }
      resolvedUrlCache.delete(key);
    }
  }
  if (!targetUid) {
    pendingLoads.clear();
  }
  notifyAvatarCacheChanged(targetUid);
}

export function hasIndexedDB() {
  return typeof indexedDB !== 'undefined' && indexedDB !== null;
}

function openAvatarIDB() {
  return new Promise((resolve, reject) => {
    if (!hasIndexedDB()) {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(IDB_NAME, IDB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) {
        const store = db.createObjectStore(IDB_STORE, { keyPath: 'assetId' });
        store.createIndex('by_uid', 'uid', { unique: false });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('Could not open local avatar IndexedDB database.'));
  });
}

async function idbPutRecord(record) {
  if (!hasIndexedDB()) {
    memoryFallbackStore.set(record.assetId, record);
    return record;
  }
  const db = await openAvatarIDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(IDB_STORE, 'readwrite');
    const store = tx.objectStore(IDB_STORE);
    const req = store.put(record);
    req.onsuccess = () => resolve(record);
    req.onerror = () => {
      const err = req.error;
      if (err && err.name === 'QuotaExceededError') {
        reject(new Error('Local device storage quota exceeded. Try removing old files or uploading a smaller image.'));
      } else {
        reject(err || new Error('Failed to save profile photo to IndexedDB.'));
      }
    };
    tx.oncomplete = () => db.close();
  });
}

async function idbGetRecord(assetId) {
  if (!assetId) return null;
  if (!hasIndexedDB()) {
    return memoryFallbackStore.get(assetId) || null;
  }
  const db = await openAvatarIDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(IDB_STORE, 'readonly');
    const store = tx.objectStore(IDB_STORE);
    const req = store.get(assetId);
    req.onsuccess = () => resolve(req.result || null);
    req.onerror = () => reject(req.error || new Error('Failed to read profile photo from IndexedDB.'));
    tx.oncomplete = () => db.close();
  });
}

async function idbDeleteRecord(assetId) {
  if (!assetId) return;
  if (!hasIndexedDB()) {
    memoryFallbackStore.delete(assetId);
    return;
  }
  const db = await openAvatarIDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(IDB_STORE, 'readwrite');
    const store = tx.objectStore(IDB_STORE);
    const req = store.delete(assetId);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error || new Error('Failed to delete obsolete profile photo from IndexedDB.'));
    tx.oncomplete = () => db.close();
  });
}

/**
 * Uploads/stores a validated, cropped 512x512 Blob using the active storage backend.
 * Returns `{ assetId, photoUrl, version, mimeType, storageMode }`.
 */
export async function storeCustomAvatarAsset({
  uid,
  blob,
  mimeType = '',
  onProgress = null,
}) {
  if (!uid) {
    throw new Error('Authentication required before uploading a profile photo.');
  }
  if (!blob || !(blob instanceof Blob) || blob.size <= 0) {
    throw new Error('Processed avatar image is missing or empty.');
  }
  if (blob.size > AVATAR_MAX_BYTES) {
    throw new Error('Processed avatar image exceeds the 5 MB limit.');
  }
  const resolvedMime = String(mimeType || blob.type || '').toLowerCase();
  if (!AVATAR_ALLOWED_MIME_TYPES.includes(resolvedMime)) {
    throw new Error(`Unsupported processed image format: ${resolvedMime || 'unknown'}.`);
  }

  const assetId = generateAvatarAssetId(uid);
  const ext = getExtensionForMime(resolvedMime);
  const version = Date.now();

  // 1. Neon Object Storage Mode (Private bucket + short-lived presigned PUT/GET URLs)
  if (isNeonBackendActive()) {
    const uploaded = await neonUploadPrivateAvatar({
      blob,
      mimeType: resolvedMime,
      onProgress,
    });
    const cacheKey = makeCacheKey(uid, uploaded.assetId, uploaded.version);
    if (uploaded.photoUrl) {
      resolvedUrlCache.set(cacheKey, {
        url: uploaded.photoUrl,
        isObjectUrl: false,
        expiresAt: uploaded.expiresAt,
      });
    }
    notifyAvatarCacheChanged(uid);
    return uploaded;
  }

  if (isFirebaseStorageConfigured && firebaseStorage) {
    const storagePath = `avatars/${uid}/${assetId}.${ext}`;
    const storageRef = ref(firebaseStorage, storagePath);

    await new Promise((resolve, reject) => {
      const task = uploadBytesResumable(storageRef, blob, {
        contentType: resolvedMime,
        cacheControl: 'private, max-age=31536000',
        customMetadata: {
          ownerUid: uid,
          assetId,
          version: String(version),
        },
      });

      task.on(
        'state_changed',
        (snap) => {
          if (typeof onProgress === 'function' && snap.totalBytes > 0) {
            onProgress(Math.round((snap.bytesTransferred / snap.totalBytes) * 100));
          }
        },
        (err) => reject(new Error(err?.message || 'Cloud image upload failed.')),
        () => resolve()
      );
    });

    const downloadUrl = await getDownloadURL(storageRef);
    const cacheKey = makeCacheKey(uid, storagePath, version);
    resolvedUrlCache.set(cacheKey, { url: downloadUrl, isObjectUrl: false });
    notifyAvatarCacheChanged(uid);

    return {
      assetId: storagePath,
      photoUrl: downloadUrl,
      version,
      mimeType: resolvedMime,
      storageMode: 'firebase_storage',
    };
  }

  // Local Sandbox Fallback — IndexedDB binary Blob persistence
  if (typeof onProgress === 'function') onProgress(30);
  await idbPutRecord({
    assetId,
    uid,
    blob,
    mimeType: resolvedMime,
    size: blob.size,
    version,
    createdAt: version,
  });
  if (typeof onProgress === 'function') onProgress(100);

  const objectUrl = URL.createObjectURL(blob);
  resolvedUrlCache.set(makeCacheKey(uid, assetId, version), {
    url: objectUrl,
    isObjectUrl: true,
  });
  notifyAvatarCacheChanged(uid);

  return {
    assetId,
    photoUrl: null, // Resolved dynamically from IndexedDB (never persist temporary blob: URLs!)
    version,
    mimeType: resolvedMime,
    storageMode: 'indexeddb_local',
  };
}

/**
 * Deletes an obsolete custom photo asset ONLY AFTER profile update succeeded (safe compensating cleanup).
 * Never throws to mask a successful profile save.
 */
export async function deleteCustomAvatarAsset({ uid, assetId }) {
  if (!uid || !assetId) return;

  try {
    if (isNeonBackendActive() && UUID_ASSET_REGEX.test(String(assetId))) {
      await neonDeletePrivateAvatar(assetId);
    } else if (assetId.startsWith('avatars/') && isFirebaseStorageConfigured && firebaseStorage) {
      // Safety check: verify ownership prefix before deleting
      if (!assetId.startsWith(`avatars/${uid}/`)) return;
      await deleteObject(ref(firebaseStorage, assetId));
    } else {
      const existing = await idbGetRecord(assetId);
      if (existing && existing.uid === uid) {
        await idbDeleteRecord(assetId);
      }
    }
  } catch (err) {
    console.warn('[CODEQUEST] Non-fatal cleanup warning for obsolete avatar asset:', err?.message || err);
  }

  // Purge stale cache entries matching this assetId
  for (const [key, entry] of resolvedUrlCache.entries()) {
    if (key.includes(`::${assetId}::`)) {
      if (entry.isObjectUrl && entry.url) {
        try {
          URL.revokeObjectURL(entry.url);
        } catch {
          // ignore
        }
      }
      resolvedUrlCache.delete(key);
    }
  }
  notifyAvatarCacheChanged(uid);
}

/**
 * Resolves a profile's active custom photo into a renderable URL (HTTPS or cached Object URL).
 * Returns `null` when active avatar is a preset or asset cannot be loaded.
 */
export async function resolveCustomAvatarUrl(profile) {
  if (!profile) return null;
  const uid = profile.uid || '';
  const avatarType = profile.avatarType || 'preset';
  const assetId = profile.avatarPhotoId || null;
  const version = profile.avatarPhotoVersion || 0;
  const directUrl = profile.avatarPhotoUrl || null;

  if (avatarType !== 'custom' && !profile._forceResolveSavedPhoto) return null;
  if (!assetId && !directUrl) return null;

  const cacheKey = makeCacheKey(uid, assetId || directUrl, version);
  if (resolvedUrlCache.has(cacheKey)) {
    const cached = resolvedUrlCache.get(cacheKey);
    if (!cached.expiresAt || cached.expiresAt > Date.now()) {
      return cached.url;
    }
    resolvedUrlCache.delete(cacheKey);
  }

  const isSigV4Presigned = Boolean(
    directUrl && /X-Amz-Signature=/i.test(directUrl)
  );

  // If HTTPS download URL is supplied directly:
  // - Never mutate query params on SigV4 presigned URLs (Neon Object Storage) or the signature invalidates!
  if (directUrl && /^https?:\/\//i.test(directUrl)) {
    if (isSigV4Presigned) {
      resolvedUrlCache.set(cacheKey, {
        url: directUrl,
        isObjectUrl: false,
        expiresAt: Date.now() + 10 * 60 * 1000,
      });
      return directUrl;
    }
    const versionedUrl =
      version && !directUrl.includes('cqv=')
        ? `${directUrl}${directUrl.includes('?') ? '&' : '?'}cqv=${version}`
        : directUrl;
    resolvedUrlCache.set(cacheKey, { url: versionedUrl, isObjectUrl: false });
    return versionedUrl;
  }

  // Deduplicate concurrent fetches for the same avatar asset across Sidebar + Dashboard + Leaderboard!
  if (pendingLoads.has(cacheKey)) {
    return pendingLoads.get(cacheKey);
  }

  const loadPromise = (async () => {
    try {
      if (isNeonBackendActive() && assetId && UUID_ASSET_REGEX.test(String(assetId))) {
        const refreshed = await neonGetPrivateAvatarUrl(assetId);
        if (refreshed?.downloadUrl) {
          resolvedUrlCache.set(cacheKey, {
            url: refreshed.downloadUrl,
            isObjectUrl: false,
            expiresAt: refreshed.expiresAt,
          });
          return refreshed.downloadUrl;
        }
        return null;
      }

      if (assetId && assetId.startsWith('avatars/') && isFirebaseStorageConfigured && firebaseStorage) {
        const refreshedUrl = await getDownloadURL(ref(firebaseStorage, assetId));
        resolvedUrlCache.set(cacheKey, { url: refreshedUrl, isObjectUrl: false });
        return refreshedUrl;
      }

      if (assetId) {
        const record = await idbGetRecord(assetId);
        if (record && record.blob instanceof Blob) {
          const objUrl = URL.createObjectURL(record.blob);
          resolvedUrlCache.set(cacheKey, { url: objUrl, isObjectUrl: true });
          return objUrl;
        }
      }
      return null;
    } catch {
      return null;
    } finally {
      pendingLoads.delete(cacheKey);
    }
  })();

  pendingLoads.set(cacheKey, loadPromise);
  return loadPromise;
}

/**
 * Helper to wipe IndexedDB avatar store cleanly in tests.
 */
export async function resetAvatarStoreForTests() {
  clearAvatarUrlCache();
  memoryFallbackStore.clear();
  if (!hasIndexedDB()) return;
  try {
    const db = await openAvatarIDB();
    await new Promise((resolve) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).clear();
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        resolve();
      };
    });
  } catch {
    // ignore
  }
}
