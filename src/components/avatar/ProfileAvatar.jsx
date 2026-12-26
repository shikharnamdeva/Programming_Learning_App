import React, { useEffect, useState } from 'react';
import { AVATAR_PRESETS } from '../../lib/constants';
import {
  resolveCustomAvatarUrl,
  clearAvatarUrlCache,
  subscribeToAvatarCacheChanges,
} from '../../services/avatarStorageService';

const SIZE_CLASSES = {
  xs: 'w-7 h-7 text-sm',
  sm: 'w-9 h-9 text-lg',
  md: 'w-11 h-11 text-xl',
  lg: 'w-16 h-16 text-3xl',
  xl: 'w-20 h-20 text-4xl',
  '2xl': 'w-24 h-24 text-5xl',
};

const SHAPE_CLASSES = {
  circle: 'rounded-full',
  rounded: 'rounded-2xl',
  soft: 'rounded-xl',
};

/**
 * Resolves the preset avatar metadata object safely.
 */
export function getPresetAvatar(avatarId = 'cyber-fox', fallbackEmoji = null) {
  const found = AVATAR_PRESETS.find((a) => a.id === avatarId);
  if (found) return found;
  if (fallbackEmoji) {
    return {
      id: avatarId || AVATAR_PRESETS[0].id,
      emoji: fallbackEmoji,
      bg: 'from-quest-purple to-quest-cyan',
      label: 'Profile Avatar',
    };
  }
  return AVATAR_PRESETS[0];
}

/**
 * Centralized Global ProfileAvatar Component
 *
 * Single source of truth used across Settings, Sidebar, Dashboard, Profile,
 * Leaderboard, Podium, and Admin Console.
 *
 * Guarantees:
 * - Shows uploaded custom photo whenever `avatarType === 'custom'` (or explicit `overrideSrc`).
 * - Falls back seamlessly to the user's selected preset avatar if the photo fails to load or expires.
 * - Subscribes to avatar storage cache invalidations for immediate cross-page synchronization.
 * - Lazy loads images (`loading="lazy"`) so avatars never block dashboard rendering.
 * - Prevents previous-account images from flashing via `uid + photoId + version` scoping.
 */
export function ProfileAvatar({
  profile = null,
  overrideSrc = null,
  size = 'sm',
  shape = 'circle',
  ring = false,
  className = '',
  alt = '',
  eager = false,
  children = null,
}) {
  const uid = profile?.uid || '';
  const avatarType = overrideSrc ? 'custom' : profile?.avatarType || 'preset';
  const avatarId = profile?.avatarId || AVATAR_PRESETS[0].id;
  const avatarEmoji = profile?.avatarEmoji || null;
  const photoId = profile?.avatarPhotoId || null;
  const photoVersion = profile?.avatarPhotoVersion || 0;
  const photoUrl = profile?.avatarPhotoUrl || null;

  const [resolvedUrl, setResolvedUrl] = useState(overrideSrc || null);
  const [imgFailed, setImgFailed] = useState(false);
  const [retriedExpiredUrl, setRetriedExpiredUrl] = useState(false);
  const [cacheEpoch, setCacheEpoch] = useState(0);

  // Re-resolve when centralized avatar cache updates for this user (or globally on switch)
  useEffect(() => {
    const unsubscribe = subscribeToAvatarCacheChanges((changedUid) => {
      if (!changedUid || changedUid === uid) {
        setCacheEpoch((e) => e + 1);
      }
    });
    return unsubscribe;
  }, [uid]);

  useEffect(() => {
    setImgFailed(false);
    setRetriedExpiredUrl(false);

    if (overrideSrc) {
      setResolvedUrl(overrideSrc);
      return undefined;
    }

    if (avatarType !== 'custom' || (!photoId && !photoUrl)) {
      setResolvedUrl(null);
      return undefined;
    }

    let cancelled = false;
    resolveCustomAvatarUrl({
      uid,
      avatarType,
      avatarPhotoId: photoId,
      avatarPhotoVersion: photoVersion,
      avatarPhotoUrl: photoUrl,
    }).then((url) => {
      if (!cancelled) {
        setResolvedUrl(url);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [overrideSrc, uid, avatarType, photoId, photoVersion, photoUrl, cacheEpoch]);

  const preset = getPresetAvatar(avatarId, avatarEmoji);
  const showPhoto = Boolean(resolvedUrl && !imgFailed && avatarType === 'custom');

  const sizeCls = SIZE_CLASSES[size] || SIZE_CLASSES.sm;
  const shapeCls = SHAPE_CLASSES[shape] || SHAPE_CLASSES.circle;
  const ringCls = ring
    ? 'p-[2px] bg-gradient-to-br from-quest-purple via-indigo-500 to-quest-cyan shadow-glow-purple'
    : '';

  const label = alt || (profile?.username ? `@${profile.username} avatar` : 'User avatar');

  return (
    <div className={`relative inline-flex shrink-0 ${sizeCls} ${shapeCls} ${ringCls} ${className}`}>
      <div
        className={`w-full h-full ${shapeCls} overflow-hidden flex items-center justify-center bg-gradient-to-br ${
          showPhoto ? 'bg-navy-900' : preset.bg || 'from-quest-purple to-quest-cyan'
        } select-none`}
      >
        {showPhoto ? (
          <img
            src={resolvedUrl}
            alt={label}
            loading={eager ? 'eager' : 'lazy'}
            decoding="async"
            onError={() => {
              if (!retriedExpiredUrl && photoId && !overrideSrc) {
                setRetriedExpiredUrl(true);
                clearAvatarUrlCache(uid);
              } else {
                setImgFailed(true);
              }
            }}
            className="w-full h-full object-cover object-center"
          />
        ) : (
          <span role="img" aria-label={label} className="leading-none">
            {preset.emoji}
          </span>
        )}
      </div>
      {children}
    </div>
  );
}
