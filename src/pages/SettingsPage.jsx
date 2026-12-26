import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  User,
  Palette,
  Bell,
  ShieldCheck,
  Save,
  LogOut,
  KeyRound,
  Server,
  Camera,
  Upload,
  Trash2,
  AlertCircle,
  CheckCircle2,
  RotateCcw,
  Loader2,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { AppShell } from '../components/layout/AppShell';
import { Button, Card, Pill, ProgressBar } from '../components/ui/DesignSystem';
import { ProfileAvatar } from '../components/avatar/ProfileAvatar';
import { AvatarCropModal } from '../components/avatar/AvatarCropModal';
import { AVATAR_PRESETS } from '../lib/constants';
import {
  AVATAR_ACCEPT_ATTR,
  validateAvatarFile,
} from '../lib/avatarValidation';
import {
  storeCustomAvatarAsset,
  deleteCustomAvatarAsset,
} from '../services/avatarStorageService';
import { getFirebaseSetupStatus } from '../lib/firebase';

export default function SettingsPage() {
  const { user, updateProfile, resetPassword, sendVerificationEmail, logout, pushToast } = useAuth();
  const { theme, setTheme, reducedMotion, toggleReducedMotion } = useTheme();
  const fbStatus = getFirebaseSetupStatus();

  const fileInputRef = useRef(null);
  const pendingPreviewUrlRef = useRef(null);
  const decodedAssetRef = useRef(null);

  // Core profile settings draft
  const [username, setUsername] = useState(user?.username || '');
  const [displayName, setDisplayName] = useState(user?.displayName || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [dailyGoalXP, setDailyGoalXP] = useState(user?.dailyGoalXP || 50);
  const [notifications, setNotifications] = useState(
    user?.notifications || {
      streakReminders: true,
      weeklyDigest: true,
      friendActivity: true,
    }
  );

  // Avatar selection draft model
  const [avatarType, setAvatarType] = useState(user?.avatarType || 'preset');
  const [avatarId, setAvatarId] = useState(user?.avatarId || AVATAR_PRESETS[0].id);
  const [pendingPhoto, setPendingPhoto] = useState(null); // { blob, mimeType, previewUrl }
  const [markedForRemoval, setMarkedForRemoval] = useState(false);

  // Cropper & validation state
  const [decodedForCrop, setDecodedForCrop] = useState(null);
  const [cropModalOpen, setCropModalOpen] = useState(false);
  const [validatingImage, setValidatingImage] = useState(false);
  const [photoError, setPhotoError] = useState('');

  // Save / upload progress state
  const [saving, setSaving] = useState(false);
  const [saveStage, setSaveStage] = useState(''); // '' | 'uploading' | 'saving' | 'error' | 'saved'
  const [uploadProgress, setUploadProgress] = useState(0);
  const [saveError, setSaveError] = useState('');

  // Sync local draft when signed-in user identity changes (account switch)
  useEffect(() => {
    setUsername(user?.username || '');
    setDisplayName(user?.displayName || '');
    setBio(user?.bio || '');
    setDailyGoalXP(user?.dailyGoalXP || 50);
    setNotifications(
      user?.notifications || {
        streakReminders: true,
        weeklyDigest: true,
        friendActivity: true,
      }
    );
    setAvatarType(user?.avatarType || 'preset');
    setAvatarId(user?.avatarId || AVATAR_PRESETS[0].id);
    setMarkedForRemoval(false);
    setPhotoError('');
    setSaveError('');
    setSaveStage('');
    if (pendingPreviewUrlRef.current) {
      URL.revokeObjectURL(pendingPreviewUrlRef.current);
      pendingPreviewUrlRef.current = null;
    }
    setPendingPhoto(null);
  }, [user?.uid]);

  // Cleanup any temporary Blob/Object URLs on unmount to avoid memory leaks
  useEffect(() => {
    return () => {
      if (pendingPreviewUrlRef.current) {
        URL.revokeObjectURL(pendingPreviewUrlRef.current);
      }
      if (decodedAssetRef.current) {
        decodedAssetRef.current.cleanup();
      }
    };
  }, []);

  const hasSavedCustomPhoto = Boolean(
    (user?.avatarPhotoId || user?.avatarPhotoUrl) && !markedForRemoval
  );
  const hasAnyCustomPhoto = Boolean(pendingPhoto || hasSavedCustomPhoto);

  const isDirty = useMemo(() => {
    if (!user) return false;
    const notifChanged =
      Boolean(notifications.streakReminders) !== Boolean(user?.notifications?.streakReminders ?? true) ||
      Boolean(notifications.weeklyDigest) !== Boolean(user?.notifications?.weeklyDigest ?? true) ||
      Boolean(notifications.friendActivity) !== Boolean(user?.notifications?.friendActivity ?? true);

    return (
      username !== (user?.username || '') ||
      displayName !== (user?.displayName || '') ||
      bio !== (user?.bio || '') ||
      Number(dailyGoalXP) !== Number(user?.dailyGoalXP || 50) ||
      notifChanged ||
      avatarId !== (user?.avatarId || AVATAR_PRESETS[0].id) ||
      avatarType !== (user?.avatarType || 'preset') ||
      Boolean(pendingPhoto) ||
      markedForRemoval
    );
  }, [username, displayName, bio, dailyGoalXP, notifications, avatarId, avatarType, pendingPhoto, markedForRemoval, user]);

  // Warn user if attempting to leave browser tab with unsaved changes
  useEffect(() => {
    if (!isDirty) return undefined;
    const handleBeforeUnload = (e) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isDirty]);

  const draftProfileForPreview = useMemo(
    () => ({
      uid: user?.uid,
      username: username || user?.username,
      avatarType,
      avatarId,
      avatarEmoji: AVATAR_PRESETS.find((a) => a.id === avatarId)?.emoji || user?.avatarEmoji,
      avatarPhotoId: markedForRemoval ? null : user?.avatarPhotoId || null,
      avatarPhotoVersion: user?.avatarPhotoVersion || 0,
      avatarPhotoUrl: markedForRemoval ? null : user?.avatarPhotoUrl || null,
    }),
    [user, username, avatarType, avatarId, markedForRemoval]
  );

  const activeOverrideSrc = avatarType === 'custom' && pendingPhoto ? pendingPhoto.previewUrl : null;

  const openFilePicker = () => {
    setPhotoError('');
    setSaveError('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
      fileInputRef.current.click();
    }
  };

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setValidatingImage(true);
    setPhotoError('');
    setSaveError('');
    try {
      const decoded = await validateAvatarFile(file);
      if (decodedAssetRef.current) {
        decodedAssetRef.current.cleanup();
      }
      decodedAssetRef.current = decoded;
      setDecodedForCrop(decoded);
      setCropModalOpen(true);
    } catch (err) {
      setPhotoError(err?.message || 'Selected image could not be validated.');
    } finally {
      setValidatingImage(false);
    }
  };

  const handleCancelCrop = () => {
    setCropModalOpen(false);
    if (decodedAssetRef.current) {
      decodedAssetRef.current.cleanup();
      decodedAssetRef.current = null;
    }
    setDecodedForCrop(null);
  };

  const handleApplyCrop = ({ blob, mimeType }) => {
    // Cleanup previous pending object URL if replacing pending draft
    if (pendingPreviewUrlRef.current) {
      URL.revokeObjectURL(pendingPreviewUrlRef.current);
    }
    const previewUrl = URL.createObjectURL(blob);
    pendingPreviewUrlRef.current = previewUrl;

    setPendingPhoto({ blob, mimeType, previewUrl });
    setAvatarType('custom');
    setMarkedForRemoval(false);
    setPhotoError('');
    setSaveStage('');
    setCropModalOpen(false);

    if (decodedAssetRef.current) {
      decodedAssetRef.current.cleanup();
      decodedAssetRef.current = null;
    }
    setDecodedForCrop(null);
  };

  const handleSelectPresetAvatar = (presetId) => {
    setAvatarId(presetId);
    setAvatarType('preset');
    // Note: Keep any saved or pending custom photo intact so user can reactivate it with "Use Uploaded Photo"
    setPhotoError('');
  };

  const handleUseUploadedPhoto = () => {
    if (!hasAnyCustomPhoto) return;
    setAvatarType('custom');
    setMarkedForRemoval(false);
    setPhotoError('');
  };

  const handleRemovePhoto = () => {
    if (pendingPreviewUrlRef.current) {
      URL.revokeObjectURL(pendingPreviewUrlRef.current);
      pendingPreviewUrlRef.current = null;
    }
    setPendingPhoto(null);
    setMarkedForRemoval(Boolean(user?.avatarPhotoId || user?.avatarPhotoUrl));
    setAvatarType('preset');
    setPhotoError('');
    setSaveStage('');
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    if (saving || !user?.uid) return;

    setSaving(true);
    setSaveError('');
    setPhotoError('');
    setUploadProgress(0);

    const previousSavedPhotoId = user?.avatarPhotoId || null;
    let newlyUploadedAsset = null;

    try {
      const profilePatch = {
        username,
        displayName,
        bio,
        avatarId,
        avatarType,
        dailyGoalXP: Number(dailyGoalXP),
        notifications,
      };

      // Step 1: Stage & upload new custom photo FIRST before updating profile document
      if (pendingPhoto && avatarType === 'custom') {
        setSaveStage('uploading');
        newlyUploadedAsset = await storeCustomAvatarAsset({
          uid: user.uid,
          blob: pendingPhoto.blob,
          mimeType: pendingPhoto.mimeType,
          onProgress: (pct) => setUploadProgress(pct),
        });
        profilePatch.avatarPhotoId = newlyUploadedAsset.assetId;
        profilePatch.avatarPhotoVersion = newlyUploadedAsset.version;
        profilePatch.avatarPhotoUrl = newlyUploadedAsset.photoUrl;
        profilePatch.avatarType = 'custom';
      } else if (markedForRemoval) {
        profilePatch.avatarType = 'preset';
        profilePatch.avatarPhotoId = null;
        profilePatch.avatarPhotoUrl = null;
        profilePatch.avatarPhotoVersion = Date.now();
      } else if (pendingPhoto && avatarType === 'preset') {
        // User cropped a photo, then switched back to preset before saving: store asset so they can reactivate later
        setSaveStage('uploading');
        newlyUploadedAsset = await storeCustomAvatarAsset({
          uid: user.uid,
          blob: pendingPhoto.blob,
          mimeType: pendingPhoto.mimeType,
          onProgress: (pct) => setUploadProgress(pct),
        });
        profilePatch.avatarPhotoId = newlyUploadedAsset.assetId;
        profilePatch.avatarPhotoVersion = newlyUploadedAsset.version;
        profilePatch.avatarPhotoUrl = newlyUploadedAsset.photoUrl;
      }

      // Step 2: Persist profile document referencing verified asset
      setSaveStage('saving');
      await updateProfile(profilePatch, { silent: true });

      // Step 3: ONLY AFTER profile update succeeds, clean up obsolete asset!
      // (In Neon Object Storage mode, PUT /profile performs post-commit cleanup server-side.)
      const shouldDeleteOld =
        !fbStatus.neonConfigured &&
        previousSavedPhotoId &&
        ((newlyUploadedAsset && newlyUploadedAsset.assetId !== previousSavedPhotoId) ||
          markedForRemoval);

      if (shouldDeleteOld) {
        await deleteCustomAvatarAsset({
          uid: user.uid,
          assetId: previousSavedPhotoId,
        });
      }

      // Cleanup pending temporary preview URL
      if (pendingPreviewUrlRef.current) {
        URL.revokeObjectURL(pendingPreviewUrlRef.current);
        pendingPreviewUrlRef.current = null;
      }
      setPendingPhoto(null);
      setMarkedForRemoval(false);
      setSaveStage('saved');
      setUploadProgress(100);
      pushToast('Profile & picture saved across CodeQuest!', 'success');
    } catch (err) {
      // Compensating cleanup: if storage upload succeeded but profile DB update failed, remove orphaned new upload
      if (newlyUploadedAsset?.assetId) {
        await deleteCustomAvatarAsset({
          uid: user.uid,
          assetId: newlyUploadedAsset.assetId,
        });
      }
      setSaveStage('error');
      const msg = err?.message || 'Failed to save profile changes. Your previous picture is safely preserved.';
      setSaveError(msg);
      pushToast(msg, 'warning');
    } finally {
      setSaving(false);
    }
  };

  const handlePasswordReset = async () => {
    if (!user?.email) return;
    try {
      const res = await resetPassword(user.email);
      pushToast(res.message, 'info');
    } catch (err) {
      pushToast(err?.message || 'Could not initiate password reset.', 'warning');
    }
  };

  return (
    <AppShell>
      <div className="max-w-3xl mx-auto space-y-6">
        <div>
          <Pill tone="purple" className="mb-2">PREFERENCES</Pill>
          <h1 className="text-2xl sm:text-3xl font-display font-extrabold text-slate-900 dark:text-white">
            Account &amp; Application Settings
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Customize your coder profile, profile picture, daily XP target, theme, accessibility, and notifications.
          </p>
        </div>

        {/* Profile & Learning Goal Settings */}
        <form onSubmit={handleSaveProfile} className="space-y-6">
          <Card className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <User className="w-5 h-5 text-quest-purple" />
                <h2 className="font-display font-bold text-lg">Public Profile &amp; Daily Goal</h2>
              </div>
              {isDirty && (
                <Pill tone="amber">Unsaved Changes</Pill>
              )}
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="settings-username" className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                  Public Username
                </label>
                <input
                  id="settings-username"
                  type="text"
                  required
                  minLength={3}
                  maxLength={22}
                  value={username}
                  onChange={(e) => {
                    setUsername(e.target.value);
                    setSaveStage('');
                  }}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-navy-800 border border-slate-300 dark:border-slate-700 text-sm"
                />
              </div>

              <div>
                <label htmlFor="settings-goal" className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                  Daily XP Target
                </label>
                <select
                  id="settings-goal"
                  value={dailyGoalXP}
                  onChange={(e) => {
                    setDailyGoalXP(Number(e.target.value));
                    setSaveStage('');
                  }}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-navy-800 border border-slate-300 dark:border-slate-700 text-sm"
                >
                  <option value={25}>Casual — 25 XP / day</option>
                  <option value={50}>Regular — 50 XP / day</option>
                  <option value={100}>Serious — 100 XP / day</option>
                  <option value={150}>Hardcore — 150 XP / day</option>
                </select>
              </div>

              <div>
                <label htmlFor="settings-display-name" className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                  Display Name
                </label>
                <input
                  id="settings-display-name"
                  type="text"
                  maxLength={60}
                  placeholder="Your full name or handle"
                  value={displayName}
                  onChange={(e) => {
                    setDisplayName(e.target.value);
                    setSaveStage('');
                  }}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-navy-800 border border-slate-300 dark:border-slate-700 text-sm"
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="settings-bio" className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                  Coder Bio
                </label>
                <textarea
                  id="settings-bio"
                  rows={2}
                  maxLength={500}
                  placeholder="Tell fellow questers what languages and projects you are building..."
                  value={bio}
                  onChange={(e) => {
                    setBio(e.target.value);
                    setSaveStage('');
                  }}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-navy-800 border border-slate-300 dark:border-slate-700 text-sm resize-y"
                />
              </div>
            </div>

            {/* Redesigned PROFILE PICTURE Section */}
            <div className="space-y-4 pt-2 border-t border-slate-200 dark:border-slate-800">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Profile Picture
                </span>
                {avatarType === 'custom' && (
                  <Pill tone="cyan">
                    {pendingPhoto ? 'Custom Photo (Pending Save)' : 'Custom Photo Active'}
                  </Pill>
                )}
              </div>

              {/* Hidden Native File Input (Desktop & Mobile Photo Gallery Compatible) */}
              <input
                ref={fileInputRef}
                type="file"
                accept={AVATAR_ACCEPT_ATTR}
                onChange={handleFileChange}
                className="sr-only"
                aria-label="Upload profile photo from device"
              />

              {/* Compact Horizontal Layout on Desktop, Stacked on Mobile */}
              <div className="p-4 sm:p-5 rounded-2xl bg-slate-50 dark:bg-navy-800/60 border border-slate-200/90 dark:border-slate-700/80 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
                {/* LEFT SECTION: Active Circular Preview + Subtitle */}
                <div className="flex items-center gap-4">
                  <button
                    type="button"
                    onClick={openFilePicker}
                    disabled={validatingImage || saving}
                    aria-label="Change profile picture"
                    className="group relative rounded-full focus:outline-none focus:ring-2 focus:ring-quest-purple"
                  >
                    <ProfileAvatar
                      profile={draftProfileForPreview}
                      overrideSrc={activeOverrideSrc}
                      size="xl"
                      shape="circle"
                      ring
                      eager
                    >
                      <span
                        aria-hidden="true"
                        className="absolute bottom-0 right-0 w-7 h-7 rounded-full bg-gradient-to-br from-quest-purple to-indigo-600 text-white border-2 border-white dark:border-navy-900 flex items-center justify-center shadow-md group-hover:scale-105 transition-transform"
                      >
                        {validatingImage ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Camera className="w-3.5 h-3.5" />
                        )}
                      </span>
                    </ProfileAvatar>
                  </button>

                  <div className="space-y-1 min-w-0">
                    <p className="text-sm font-display font-bold text-slate-900 dark:text-white">
                      Personalize your CodeQuest identity.
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {pendingPhoto
                        ? 'Preview updated. Click Save Profile & Preferences to persist.'
                        : markedForRemoval
                        ? 'Custom photo will be removed when you save.'
                        : avatarType === 'custom'
                        ? 'Your custom photo appears across Sidebar, Dashboard, Profile & Leaderboards.'
                        : 'Upload a custom photo or choose one of the built-in avatars below.'}
                    </p>
                  </div>
                </div>

                {/* RIGHT SECTION: Compact Upload Button + Constraints + Remove / Reactivate Actions */}
                <div className="flex flex-col sm:items-end gap-2 shrink-0">
                  <div className="flex flex-wrap sm:justify-end items-center gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant="primary"
                      icon={validatingImage ? Loader2 : Upload}
                      disabled={validatingImage || saving}
                      onClick={openFilePicker}
                    >
                      {validatingImage ? 'Validating...' : 'Upload Photo'}
                    </Button>

                    {hasAnyCustomPhoto && (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        icon={Trash2}
                        disabled={saving}
                        onClick={handleRemovePhoto}
                        className="text-rose-500 hover:text-rose-400 hover:border-rose-500/40"
                      >
                        Remove Photo
                      </Button>
                    )}
                  </div>

                  {hasAnyCustomPhoto && avatarType === 'preset' && (
                    <Button
                      type="button"
                      size="xs"
                      variant="ghost"
                      icon={RotateCcw}
                      disabled={saving}
                      onClick={handleUseUploadedPhoto}
                      className="text-quest-cyan hover:text-quest-cyanLight"
                    >
                      Use Uploaded Photo
                    </Button>
                  )}

                  <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    JPG, PNG, WEBP • Max 5 MB
                  </span>
                </div>
              </div>

              {/* Validation Error Banner */}
              {photoError && (
                <div
                  role="alert"
                  className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-600 dark:text-rose-300 flex items-start gap-2"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{photoError}</span>
                </div>
              )}

              {/* Upload Progress Indicator */}
              {saving && saveStage === 'uploading' && (
                <div className="p-3 rounded-xl bg-quest-purple/10 border border-quest-purple/30 space-y-1.5">
                  <ProgressBar
                    value={uploadProgress}
                    max={100}
                    size="sm"
                    showLabel
                    label="Uploading optimized 512×512 profile picture..."
                  />
                </div>
              )}

              {/* Storage Persistence Disclosure */}
              {!fbStatus.storageConfigured && (
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Storage Mode: <strong>{fbStatus.avatarStorageLabel}</strong>
                </p>
              )}

              {/* Built-in Avatar Collection */}
              <div className="space-y-2.5 pt-2">
                <div className="flex items-center gap-3">
                  <div className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    OR CHOOSE AN AVATAR
                  </span>
                  <div className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
                </div>

                <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
                  {AVATAR_PRESETS.map((av) => {
                    const selected = avatarType === 'preset' && avatarId === av.id;
                    return (
                      <button
                        key={av.id}
                        type="button"
                        onClick={() => handleSelectPresetAvatar(av.id)}
                        title={av.label}
                        aria-label={`Select ${av.label} avatar`}
                        aria-pressed={selected}
                        className={`p-2.5 rounded-xl border flex flex-col items-center justify-center gap-1 transition-all ${
                          selected
                            ? 'border-quest-purple bg-quest-purple/15 ring-2 ring-quest-purple/40'
                            : 'border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-navy-800'
                        }`}
                      >
                        <span className="text-2xl">{av.emoji}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Notification Preferences */}
            <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
              <div className="flex items-center gap-2">
                <Bell className="w-4 h-4 text-quest-cyan" />
                <h3 className="font-display font-bold text-sm">Notification Preferences</h3>
              </div>

              {[
                { key: 'streakReminders', label: 'Daily streak protection reminders (Asia/Kolkata)' },
                { key: 'weeklyDigest', label: 'Weekly Monday leaderboard rank summary' },
                { key: 'friendActivity', label: 'Friend request & ranking overtake alerts' },
              ].map((item) => (
                <label key={item.key} className="flex items-center justify-between text-sm cursor-pointer">
                  <span className="text-slate-700 dark:text-slate-300">{item.label}</span>
                  <input
                    type="checkbox"
                    checked={Boolean(notifications[item.key])}
                    onChange={(e) => {
                      setNotifications((prev) => ({ ...prev, [item.key]: e.target.checked }));
                      setSaveStage('');
                    }}
                    className="w-4 h-4 accent-purple-600 rounded"
                  />
                </label>
              ))}
            </div>

            {saveError && (
              <div
                role="alert"
                className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-600 dark:text-rose-300 flex items-start gap-2"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{saveError}</span>
              </div>
            )}

            {saveStage === 'saved' && !isDirty && (
              <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-700 dark:text-emerald-300 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>Profile &amp; preferences saved and synchronized across CodeQuest.</span>
              </div>
            )}

            <div className="flex justify-end">
              <Button type="submit" disabled={saving || validatingImage} icon={Save}>
                {saving
                  ? saveStage === 'uploading'
                    ? 'Uploading Photo...'
                    : 'Saving Profile...'
                  : 'Save Profile & Preferences'}
              </Button>
            </div>
          </Card>
        </form>

        {/* Theme & Accessibility */}
        <Card className="space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
            <Palette className="w-5 h-5 text-quest-cyan" />
            <h2 className="font-display font-bold text-lg">Theme &amp; Accessibility</h2>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-sm font-bold text-slate-900 dark:text-white">Color Mode</p>
              <p className="text-xs text-slate-500">Choose between Deep Navy Gaming Dark Mode or crisp Light Mode.</p>
            </div>
            <div className="flex gap-2">
              <Button
                variant={theme === 'dark' ? 'primary' : 'secondary'}
                size="sm"
                onClick={() => setTheme('dark')}
              >
                Dark Mode
              </Button>
              <Button
                variant={theme === 'light' ? 'primary' : 'secondary'}
                size="sm"
                onClick={() => setTheme('light')}
              >
                Light Mode
              </Button>
            </div>
          </div>

          <div className="flex items-center justify-between pt-3 border-t border-slate-200 dark:border-slate-800">
            <div>
              <p className="text-sm font-bold text-slate-900 dark:text-white">Reduced Motion Accessibility</p>
              <p className="text-xs text-slate-500">Minimize animations and floating effects across lessons and badge modals.</p>
            </div>
            <Button
              variant={reducedMotion ? 'emerald' : 'secondary'}
              size="sm"
              onClick={toggleReducedMotion}
            >
              {reducedMotion ? 'Enabled' : 'Disabled'}
            </Button>
          </div>
        </Card>

        {/* Integration Status & Account Security */}
        <Card className="space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
            <Server className="w-5 h-5 text-emerald-500" />
            <h2 className="font-display font-bold text-lg">Account Security &amp; Service Architecture</h2>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-navy-800/70 border border-slate-200 dark:border-slate-800 text-xs space-y-1.5">
            <p>
              <strong>Registered Email (Private):</strong> {user?.email}
            </p>
            <p>
              <strong>Persistence Adapter:</strong> {fbStatus.modeLabel}
            </p>
            <p>
              <strong>Avatar Image Storage:</strong> {fbStatus.avatarStorageLabel}
            </p>
            <p className="text-slate-500">
              Your private email and notification settings are isolated from <code className="font-mono">publicProfiles</code> leaderboard documents.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <div className="flex flex-wrap items-center gap-2">
              <Button variant="secondary" size="sm" icon={KeyRound} onClick={handlePasswordReset}>
                Send Password Reset
              </Button>
              {fbStatus.neonConfigured && !user?.emailVerified && (
                <Button
                  variant="outline"
                  size="sm"
                  icon={ShieldCheck}
                  onClick={async () => {
                    try {
                      const res = await sendVerificationEmail(user?.email);
                      pushToast(res.message, 'info');
                    } catch (err) {
                      pushToast(err?.message || 'Could not send verification email.', 'warning');
                    }
                  }}
                >
                  Verify Email
                </Button>
              )}
            </div>
            <Button variant="danger" size="sm" icon={LogOut} onClick={logout}>
              Sign Out
            </Button>
          </div>
        </Card>

        {user?.isAdmin && (
          <Card className="p-4 border-emerald-500/40 bg-emerald-500/5 flex items-center justify-between text-xs">
            <span className="flex items-center gap-2 font-bold text-emerald-600 dark:text-emerald-300">
              <ShieldCheck className="w-4 h-4" /> Server-Verified Administrator Role Active
            </span>
            <Pill tone="emerald">RBAC ADMIN</Pill>
          </Card>
        )}
      </div>

      {/* Image Crop & Reposition Editor Modal */}
      <AvatarCropModal
        open={cropModalOpen}
        decodedAsset={decodedForCrop}
        onCancel={handleCancelCrop}
        onApply={handleApplyCrop}
      />
    </AppShell>
  );
}
