import React from 'react';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import {
  detectImageMimeFromBytes,
  clampCropOffsets,
  validateAvatarFile,
  AVATAR_MAX_BYTES,
} from '../lib/avatarValidation';
import {
  storeCustomAvatarAsset,
  resolveCustomAvatarUrl,
  deleteCustomAvatarAsset,
  clearAvatarUrlCache,
  resetAvatarStoreForTests,
} from '../services/avatarStorageService';
import {
  resetSandboxDBForTests,
  registerAccount,
  logoutAccount,
  loginWithEmail,
  updatePermittedUserProfile,
  fetchLearnerSnapshot,
  fetchLeaderboard,
  migrateSandboxSchema,
} from '../services/backendService';
import {
  validateServerAvatarPayload,
  resetAvatarRateLimiterForTests,
} from '../../api/upload-avatar';
import { ThemeProvider } from '../contexts/ThemeContext';
import { AuthProvider } from '../contexts/AuthContext';
import { ProfileAvatar } from '../components/avatar/ProfileAvatar';
import { AvatarCropModal } from '../components/avatar/AvatarCropModal';
import SettingsPage from '../pages/SettingsPage';

// Minimal valid magic-byte headers
const JPEG_BYTES = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01, 0x02, 0x03]);
const PNG_BYTES = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d, 0x49, 0x48]);
const WEBP_BYTES = new Uint8Array([0x52, 0x49, 0x46, 0x46, 0x24, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50, 0x56, 0x50]);
const SVG_BYTES = new TextEncoder().encode('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>');
const FAKE_JPG_BYTES = new TextEncoder().encode('This is definitely not a JPEG image file!!');

describe('CODEQUEST — Custom Profile Picture Upload System', () => {
  beforeEach(async () => {
    localStorage.clear();
    resetSandboxDBForTests();
    resetAvatarRateLimiterForTests();
    await resetAvatarStoreForTests();

    if (!URL.createObjectURL) {
      URL.createObjectURL = vi.fn(() => 'blob:http://localhost/mock-avatar-url');
    }
    if (!URL.revokeObjectURL) {
      URL.revokeObjectURL = vi.fn();
    }
  });

  it('detects true image MIME types strictly from binary magic bytes and rejects SVG/corrupt payloads', () => {
    expect(detectImageMimeFromBytes(JPEG_BYTES)).toBe('image/jpeg');
    expect(detectImageMimeFromBytes(PNG_BYTES)).toBe('image/png');
    expect(detectImageMimeFromBytes(WEBP_BYTES)).toBe('image/webp');
    expect(detectImageMimeFromBytes(SVG_BYTES)).toBeNull();
    expect(detectImageMimeFromBytes(FAKE_JPG_BYTES)).toBeNull();
    expect(detectImageMimeFromBytes(new Uint8Array([0xff, 0xd8]))).toBeNull();
  });

  it('rejects empty files, SVG files, >5 MB uploads, and MIME/magic-byte mismatches on frontend validation', async () => {
    const emptyFile = new File([], 'empty.png', { type: 'image/png' });
    await expect(validateAvatarFile(emptyFile)).rejects.toThrow(/empty/i);

    const svgFile = new File([SVG_BYTES], 'exploit.svg', { type: 'image/svg+xml' });
    await expect(validateAvatarFile(svgFile)).rejects.toThrow(/SVG/i);

    const oversized = new File([new Uint8Array(AVATAR_MAX_BYTES + 10)], 'huge.jpg', {
      type: 'image/jpeg',
    });
    await expect(validateAvatarFile(oversized)).rejects.toThrow(/5 MB/i);

    const disguised = new File([FAKE_JPG_BYTES], 'fake.jpg', { type: 'image/jpeg' });
    await expect(validateAvatarFile(disguised)).rejects.toThrow(/invalid or corrupted/i);

    const mismatch = new File([PNG_BYTES], 'actually_png.jpg', { type: 'image/jpeg' });
    await expect(validateAvatarFile(mismatch)).rejects.toThrow(/does not match/i);
  });

  it('clamps crop pan offsets so no empty background border can ever appear inside the 1:1 crop', () => {
    // Wide 1600x800 image inside 280x280 viewport at 1x zoom: height covers 280, width renders 560 -> maxOffsetX = 140, maxOffsetY = 0
    const clamped1x = clampCropOffsets({
      naturalWidth: 1600,
      naturalHeight: 800,
      viewportSize: 280,
      zoom: 1,
      offsetX: 999,
      offsetY: 50,
    });
    expect(clamped1x.maxOffsetX).toBe(140);
    expect(clamped1x.maxOffsetY).toBe(0);
    expect(clamped1x.offsetX).toBe(140);
    expect(clamped1x.offsetY).toBe(0);

    // At 2x zoom: rendered 1120x560 -> maxOffsetX = 420, maxOffsetY = 140
    const clamped2x = clampCropOffsets({
      naturalWidth: 1600,
      naturalHeight: 800,
      viewportSize: 280,
      zoom: 2,
      offsetX: -999,
      offsetY: 999,
    });
    expect(clamped2x.offsetX).toBe(-420);
    expect(clamped2x.offsetY).toBe(140);
  });

  it('validates backend avatar uploads (auth, size cap, magic bytes, MIME match, and rate limit)', () => {
    const validB64 = Buffer.from(PNG_BYTES).toString('base64');

    // Missing auth header -> 401
    expect(
      validateServerAvatarPayload({
        method: 'POST',
        headers: {},
        body: { dataBase64: validB64, declaredMime: 'image/png' },
      }).status
    ).toBe(401);

    // Disguised file -> 415
    expect(
      validateServerAvatarPayload({
        method: 'POST',
        headers: { authorization: 'Bearer mock_token', 'x-forwarded-for': '10.0.0.1' },
        body: {
          dataBase64: Buffer.from(FAKE_JPG_BYTES).toString('base64'),
          declaredMime: 'image/jpeg',
        },
      }).status
    ).toBe(415);

    // Valid PNG -> 200
    const ok = validateServerAvatarPayload({
      method: 'POST',
      headers: { authorization: 'Bearer mock_token', 'x-forwarded-for': '10.0.0.2' },
      body: { dataBase64: validB64, declaredMime: 'image/png' },
    });
    expect(ok.status).toBe(200);
    expect(ok.json.actualMime).toBe('image/png');

    // Rate limiting: 8/min allowed on 10.0.0.3, 9th returns 429
    for (let i = 0; i < 8; i += 1) {
      expect(
        validateServerAvatarPayload(
          {
            method: 'POST',
            headers: { authorization: 'Bearer tok', 'x-forwarded-for': '10.0.0.3' },
            body: { dataBase64: validB64, declaredMime: 'image/png' },
          },
          { now: 5000 }
        ).status
      ).toBe(200);
    }
    expect(
      validateServerAvatarPayload(
        {
          method: 'POST',
          headers: { authorization: 'Bearer tok', 'x-forwarded-for': '10.0.0.3' },
          body: { dataBase64: validB64, declaredMime: 'image/png' },
        },
        { now: 5100 }
      ).status
    ).toBe(429);
  });

  it('persists custom avatar asset, syncs into leaderboard/profile, rejects raw blob/data URLs, replaces safely, and isolates accounts', async () => {
    const userA = await registerAccount({
      email: 'alice_av@example.com',
      password: 'Password!123',
      username: 'alice_av',
      avatarId: 'code-falcon',
    });

    // Reject storing raw data: or blob: URLs in user profiles
    await expect(
      updatePermittedUserProfile(userA.uid, { avatarPhotoUrl: 'data:image/png;base64,abc' })
    ).rejects.toThrow(/Temporary blob or Base64/i);
    await expect(
      updatePermittedUserProfile(userA.uid, { avatarPhotoUrl: 'blob:http://localhost/1234' })
    ).rejects.toThrow(/Temporary blob or Base64/i);

    const pngBlob = new Blob([PNG_BYTES], { type: 'image/png' });
    const uploaded1 = await storeCustomAvatarAsset({
      uid: userA.uid,
      blob: pngBlob,
      mimeType: 'image/png',
    });
    expect(uploaded1.storageMode).toBe('indexeddb_local');
    expect(uploaded1.photoUrl).toBeNull(); // Never persists blob: URL in DB!

    await updatePermittedUserProfile(userA.uid, {
      avatarType: 'custom',
      avatarPhotoId: uploaded1.assetId,
      avatarPhotoVersion: uploaded1.version,
      avatarPhotoUrl: uploaded1.photoUrl,
    });

    // Verify snapshot & leaderboard propagate custom avatar metadata
    const snapA = await fetchLearnerSnapshot(userA.uid);
    expect(snapA.profile.avatarType).toBe('custom');
    expect(snapA.profile.avatarPhotoId).toBe(uploaded1.assetId);
    expect(snapA.profile.avatarId).toBe('code-falcon'); // Fallback preset preserved!

    const board = await fetchLeaderboard({ boardType: 'global', currentUid: userA.uid });
    expect(board.currentUserEntry.avatarType).toBe('custom');
    expect(board.currentUserEntry.avatarPhotoId).toBe(uploaded1.assetId);

    const resolved1 = await resolveCustomAvatarUrl(snapA.profile);
    expect(resolved1).toBeTruthy();

    // Switch back to preset WITHOUT deleting saved photo asset so user can reactivate
    await updatePermittedUserProfile(userA.uid, {
      avatarType: 'preset',
      avatarId: 'pixel-dragon',
    });
    const afterPreset = (await fetchLearnerSnapshot(userA.uid)).profile;
    expect(afterPreset.avatarType).toBe('preset');
    expect(afterPreset.avatarPhotoId).toBe(uploaded1.assetId);

    // Replace photo & delete obsolete asset afterward
    const uploaded2 = await storeCustomAvatarAsset({
      uid: userA.uid,
      blob: new Blob([WEBP_BYTES], { type: 'image/webp' }),
      mimeType: 'image/webp',
    });
    await updatePermittedUserProfile(userA.uid, {
      avatarType: 'custom',
      avatarPhotoId: uploaded2.assetId,
      avatarPhotoVersion: uploaded2.version,
    });
    await deleteCustomAvatarAsset({ uid: userA.uid, assetId: uploaded1.assetId });

    // Confirm old asset is gone while new asset resolves
    expect(
      await resolveCustomAvatarUrl({
        uid: userA.uid,
        avatarType: 'custom',
        avatarPhotoId: uploaded1.assetId,
      })
    ).toBeNull();

    // Account switch clears cache and prevents Account B from inheriting Account A's photo
    clearAvatarUrlCache(userA.uid);
    await logoutAccount();
    const userB = await registerAccount({
      email: 'bob_av@example.com',
      password: 'Password!123',
      username: 'bob_av',
      avatarId: 'quantum-owl',
    });
    expect(userB.avatarType).toBeUndefined(); // Defaults to preset safely
    expect(await resolveCustomAvatarUrl(userB)).toBeNull();

    // Re-login as Account A restores custom photo reference intact
    await logoutAccount();
    const relogA = await loginWithEmail({
      email: 'alice_av@example.com',
      password: 'Password!123',
    });
    expect(relogA.avatarType).toBe('custom');
    expect(relogA.avatarPhotoId).toBe(uploaded2.assetId);
  });

  it('migrates legacy v3 user profiles to v4 safely without losing existing preset avatars or XP', () => {
    const legacyV3 = {
      version: 3,
      users: {
        u_leg: { uid: 'u_leg', username: 'legacy_dev', avatarId: 'neon-tiger', avatarEmoji: '🐯', totalXP: 350 },
      },
      publicProfiles: {
        u_leg: { uid: 'u_leg', username: 'legacy_dev', avatarId: 'neon-tiger', avatarEmoji: '🐯', totalXP: 350 },
      },
    };
    const upgraded = migrateSandboxSchema(legacyV3);
    expect(upgraded.version).toBe(4);
    expect(upgraded.users.u_leg.avatarType).toBe('preset');
    expect(upgraded.users.u_leg.avatarId).toBe('neon-tiger');
    expect(upgraded.users.u_leg.avatarEmoji).toBe('🐯');
    expect(upgraded.users.u_leg.avatarPhotoId).toBeNull();
    expect(upgraded.users.u_leg.totalXP).toBe(350);
  });

  it('renders redesigned PROFILE PICTURE Settings UI with all 8 built-in avatars and rejects SVG uploads gracefully', async () => {
    await registerAccount({
      email: 'settings_ui@example.com',
      password: 'Password!123',
      username: 'settings_coder',
      avatarId: 'cyber-fox',
    });

    render(
      <MemoryRouter initialEntries={['/settings']} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <ThemeProvider>
          <AuthProvider>
            <SettingsPage />
          </AuthProvider>
        </ThemeProvider>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText(/^Profile Picture$/i)).toBeInTheDocument();
    });
    expect(screen.getByText(/Personalize your CodeQuest identity\./i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Upload Photo/i })).toBeInTheDocument();
    expect(screen.getByText(/JPG, PNG, WEBP • Max 5 MB/i)).toBeInTheDocument();
    expect(screen.getByText(/OR CHOOSE AN AVATAR/i)).toBeInTheDocument();

    // All 8 built-in avatar options remain available
    expect(screen.getAllByRole('button', { name: /Select .* avatar/i })).toHaveLength(8);

    // Switching built-in preset avatar keeps active profile in preset mode cleanly
    fireEvent.click(screen.getByRole('button', { name: /Select Quantum Owl avatar/i }));
    expect(screen.getByText(/Upload a custom photo or choose one of the built-in avatars below\./i)).toBeInTheDocument();

    // Trigger invalid SVG upload via file input and verify inline error message without crashing
    const input = screen.getByLabelText(/Upload profile photo from device/i);
    const badSvg = new File([SVG_BYTES], 'bad.svg', { type: 'image/svg+xml' });
    fireEvent.change(input, { target: { files: [badSvg] } });

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(/SVG files are not supported/i);
    });
  });

  it('renders centralized ProfileAvatar with custom image and falls back cleanly to preset on load error', () => {
    const profile = {
      uid: 'u_av_render',
      username: 'nova_dev',
      avatarType: 'custom',
      avatarId: 'cyber-fox',
      avatarPhotoId: 'av_test_1',
      avatarPhotoVersion: 2,
    };

    const { rerender } = render(
      <ProfileAvatar profile={profile} overrideSrc="https://example.com/photo.webp" size="lg" ring />
    );
    const img = screen.getByRole('img', { name: /@nova_dev avatar/i });
    expect(img.tagName).toBe('IMG');
    expect(img).toHaveAttribute('src', 'https://example.com/photo.webp');
    expect(img).toHaveAttribute('loading', 'lazy');

    // Simulate expired/broken image URL -> falls back automatically to selected preset emoji
    fireEvent.error(img);
    expect(screen.getByRole('img', { name: /@nova_dev avatar/i }).tagName).toBe('SPAN');

    // Preset mode never renders an <img> tag
    rerender(<ProfileAvatar profile={{ ...profile, avatarType: 'preset' }} size="sm" />);
    expect(screen.getByRole('img', { name: /@nova_dev avatar/i }).tagName).toBe('SPAN');
  });

  it('supports zoom controls, reset, and cancel inside AvatarCropModal', () => {
    const onCancel = vi.fn();
    const onApply = vi.fn();

    render(
      <AvatarCropModal
        open
        decodedAsset={{
          source: { width: 800, height: 600 },
          width: 800,
          height: 600,
          previewUrl: 'https://example.com/crop-source.png',
          mimeType: 'image/png',
        }}
        onCancel={onCancel}
        onApply={onApply}
      />
    );

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    const zoomSlider = screen.getByRole('slider', { name: /Zoom level/i });
    expect(zoomSlider).toHaveValue('1');

    fireEvent.click(screen.getByRole('button', { name: /Zoom in/i }));
    expect(Number(zoomSlider.value)).toBeGreaterThan(1);

    fireEvent.click(screen.getByRole('button', { name: /Reset/i }));
    expect(zoomSlider).toHaveValue('1');

    fireEvent.click(screen.getByRole('button', { name: /Cancel/i }));
    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onApply).not.toHaveBeenCalled();
  });
});
