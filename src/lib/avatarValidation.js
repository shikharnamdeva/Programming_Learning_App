/**
 * Avatar File Validation, Magic-Byte Signature Verification & 512x512 Image Processing
 *
 * Security & Quality Guarantees:
 * - Never trusts browser filename/extension alone (verifies actual binary magic bytes!).
 * - Strictly accepts JPEG, PNG, and WEBP only (explicitly rejects SVG, GIF, HTML, scripts, executables).
 * - Enforces 5 MB maximum upload size and 20-megapixel decoded pixel limit to guard against memory exhaustion.
 * - Normalizes cropped avatar output to 512x512 via HTML5 Canvas, automatically stripping ALL EXIF/GPS metadata.
 * - Preserves alpha transparency for PNG and WEBP images.
 */

export const AVATAR_ALLOWED_MIME_TYPES = Object.freeze([
  'image/jpeg',
  'image/png',
  'image/webp',
]);

export const AVATAR_MAX_BYTES = 5 * 1024 * 1024; // 5 MB
export const AVATAR_MAX_PIXELS = 20_000_000; // 20 MP DoS guard
export const AVATAR_OUTPUT_SIZE = 512; // 512 x 512 px square asset
export const AVATAR_ACCEPT_ATTR = 'image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp';

/**
 * Inspects actual leading magic bytes to detect true image MIME type.
 * Returns 'image/jpeg' | 'image/png' | 'image/webp' | null.
 */
export function detectImageMimeFromBytes(byteSource) {
  const bytes =
    byteSource instanceof Uint8Array
      ? byteSource
      : byteSource instanceof ArrayBuffer
      ? new Uint8Array(byteSource)
      : null;

  if (!bytes || bytes.length < 12) return null;

  // JPEG: FF D8 FF
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return 'image/jpeg';
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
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

  // WEBP: "RIFF" (bytes 0..3) + file size + "WEBP" (bytes 8..11)
  if (
    bytes[0] === 0x52 && // R
    bytes[1] === 0x49 && // I
    bytes[2] === 0x46 && // F
    bytes[3] === 0x46 && // F
    bytes[8] === 0x57 && // W
    bytes[9] === 0x45 && // E
    bytes[10] === 0x42 && // B
    bytes[11] === 0x50 // P
  ) {
    return 'image/webp';
  }

  return null;
}

/**
 * Checks whether a filename or MIME string explicitly indicates an SVG image.
 */
function isSvgHint(file) {
  const type = String(file?.type || '').toLowerCase();
  const name = String(file?.name || '').toLowerCase();
  return type.includes('svg') || name.endsWith('.svg') || name.endsWith('.svgz');
}

/**
 * Reads leading bytes of a Blob/File safely without loading an oversized file into RAM.
 */
async function readMagicBytes(file) {
  const slice = file.slice(0, 64);
  if (typeof slice.arrayBuffer === 'function') {
    const buf = await slice.arrayBuffer();
    return new Uint8Array(buf);
  }
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(new Uint8Array(reader.result));
    reader.onerror = () => reject(new Error('Could not read file header bytes.'));
    reader.readAsArrayBuffer(slice);
  });
}

/**
 * Full frontend validation before opening the crop editor:
 * 1. Non-empty file check
 * 2. Size <= 5 MB check
 * 3. Rejects SVG explicitly
 * 4. Magic-byte MIME verification (never trusts extension alone!)
 * 5. Detects extension/content mismatch (rejects disguised files)
 * 6. Decodes image & enforces <= 20 MP decoded pixel ceiling
 */
export async function validateAvatarFile(file) {
  if (!file) {
    throw new Error('No image file selected. Please choose a JPG, PNG, or WEBP photograph.');
  }

  if (typeof file.size !== 'number' || file.size <= 0) {
    throw new Error('The selected file is empty or unreadable.');
  }

  if (isSvgHint(file)) {
    throw new Error('SVG files are not supported for security reasons. Please upload a JPG, PNG, or WEBP image.');
  }

  if (file.size > AVATAR_MAX_BYTES) {
    const mb = (file.size / (1024 * 1024)).toFixed(1);
    throw new Error(`Image is too large (${mb} MB). Maximum allowed size is 5 MB.`);
  }

  const declaredType = String(file.type || '').toLowerCase();
  if (declaredType && !AVATAR_ALLOWED_MIME_TYPES.includes(declaredType)) {
    throw new Error('Unsupported format. Please choose a JPG, PNG, or WEBP image.');
  }

  const headerBytes = await readMagicBytes(file);
  const actualMime = detectImageMimeFromBytes(headerBytes);

  if (!actualMime) {
    throw new Error('Invalid or corrupted image file. Only genuine JPG, PNG, and WEBP images are accepted.');
  }

  // Reject clear filename extension / actual content mismatch (e.g., PNG renamed to .jpg? Only flag mismatched types if declared MIME disagrees!)
  if (declaredType && declaredType !== actualMime) {
    throw new Error(
      `File content (${actualMime}) does not match the declared file type (${declaredType}). Please upload an unmodified image.`
    );
  }

  // Decode image to verify integrity & pixel dimensions (guard against decompression bombs)
  const decoded = await decodeImageForCropping(file, actualMime);
  const totalPixels = decoded.width * decoded.height;

  if (decoded.width <= 0 || decoded.height <= 0) {
    decoded.cleanup();
    throw new Error('Decoded image has invalid dimensions.');
  }

  if (totalPixels > AVATAR_MAX_PIXELS) {
    decoded.cleanup();
    const mp = (totalPixels / 1_000_000).toFixed(1);
    throw new Error(
      `Image resolution (${decoded.width}×${decoded.height}, ${mp} MP) exceeds the safe 20 MP limit. Please resize it first.`
    );
  }

  return {
    actualMime,
    width: decoded.width,
    height: decoded.height,
    previewUrl: decoded.previewUrl,
    imageSource: decoded.imageSource,
    cleanup: decoded.cleanup,
  };
}

/**
 * Decodes an image file into an ImageBitmap (with orientation metadata respected) or HTMLImageElement fallback.
 */
export async function decodeImageForCropping(file, actualMime = 'image/jpeg') {
  const previewUrl = URL.createObjectURL(file);
  const cleanup = () => {
    try {
      URL.revokeObjectURL(previewUrl);
    } catch {
      // ignore
    }
  };

  // Prefer createImageBitmap with EXIF orientation auto-correction when available
  if (typeof createImageBitmap === 'function') {
    try {
      const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
      return {
        width: bitmap.width,
        height: bitmap.height,
        previewUrl,
        imageSource: bitmap,
        actualMime,
        cleanup: () => {
          try {
            bitmap.close?.();
          } catch {
            // ignore
          }
          cleanup();
        },
      };
    } catch {
      // Fallback to HTMLImageElement below
    }
  }

  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      resolve({
        width: img.naturalWidth || img.width,
        height: img.naturalHeight || img.height,
        previewUrl,
        imageSource: img,
        actualMime,
        cleanup,
      });
    };
    img.onerror = () => {
      cleanup();
      reject(new Error('This image could not be decoded. It may be corrupted or truncated.'));
    };
    img.src = previewUrl;
  });
}

/**
 * Clamps pan offsets (offsetX, offsetY in crop-viewport px) so the image ALWAYS completely covers
 * the square crop viewport — preventing blank/empty borders inside the final avatar crop.
 */
export function clampCropOffsets({
  naturalWidth,
  naturalHeight,
  viewportSize,
  zoom = 1,
  offsetX = 0,
  offsetY = 0,
}) {
  const safeW = Math.max(1, Number(naturalWidth) || 1);
  const safeH = Math.max(1, Number(naturalHeight) || 1);
  const safeViewport = Math.max(1, Number(viewportSize) || 280);
  const safeZoom = Math.max(1, Math.min(3, Number(zoom) || 1));

  // Scale so the shortest side covers the square viewport at zoom = 1
  const baseScale = Math.max(safeViewport / safeW, safeViewport / safeH);
  const effectiveScale = baseScale * safeZoom;
  const renderedW = safeW * effectiveScale;
  const renderedH = safeH * effectiveScale;

  const maxOffsetX = Math.max(0, (renderedW - safeViewport) / 2);
  const maxOffsetY = Math.max(0, (renderedH - safeViewport) / 2);

  return {
    offsetX: Math.max(-maxOffsetX, Math.min(maxOffsetX, Number(offsetX) || 0)),
    offsetY: Math.max(-maxOffsetY, Math.min(maxOffsetY, Number(offsetY) || 0)),
    renderedW,
    renderedH,
    effectiveScale,
    maxOffsetX,
    maxOffsetY,
  };
}

/**
 * Renders the cropped square region to a clean 512x512 canvas and exports an optimized Blob.
 * Re-encoding through canvas automatically strips ALL EXIF, camera, and GPS location metadata!
 * Preserves alpha transparency for PNG/WEBP outputs.
 */
export async function renderCroppedAvatarBlob({
  imageSource,
  naturalWidth,
  naturalHeight,
  viewportSize = 280,
  zoom = 1,
  offsetX = 0,
  offsetY = 0,
  sourceMime = 'image/jpeg',
  outputSize = AVATAR_OUTPUT_SIZE,
}) {
  const metrics = clampCropOffsets({
    naturalWidth,
    naturalHeight,
    viewportSize,
    zoom,
    offsetX,
    offsetY,
  });

  const canvas = document.createElement('canvas');
  canvas.width = outputSize;
  canvas.height = outputSize;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Browser canvas context is unavailable for image processing.');
  }

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  const isAlphaFormat = sourceMime === 'image/png' || sourceMime === 'image/webp';
  if (isAlphaFormat) {
    ctx.clearRect(0, 0, outputSize, outputSize);
  } else {
    ctx.fillStyle = '#080D1B';
    ctx.fillRect(0, 0, outputSize, outputSize);
  }

  // Convert viewport-space crop rectangle back into source-image pixel coordinates
  const imgLeftInViewport = (viewportSize - metrics.renderedW) / 2 + metrics.offsetX;
  const imgTopInViewport = (viewportSize - metrics.renderedH) / 2 + metrics.offsetY;

  const srcX = Math.max(0, -imgLeftInViewport / metrics.effectiveScale);
  const srcY = Math.max(0, -imgTopInViewport / metrics.effectiveScale);
  const srcW = Math.min(naturalWidth - srcX, viewportSize / metrics.effectiveScale);
  const srcH = Math.min(naturalHeight - srcY, viewportSize / metrics.effectiveScale);

  ctx.drawImage(imageSource, srcX, srcY, srcW, srcH, 0, 0, outputSize, outputSize);

  const exportMime =
    sourceMime === 'image/png'
      ? 'image/webp'
      : sourceMime === 'image/webp'
      ? 'image/webp'
      : 'image/jpeg';

  const blob = await new Promise((resolve) => {
    canvas.toBlob(
      (result) => {
        if (result) {
          resolve(result);
        } else if (exportMime === 'image/webp') {
          // Fallback to PNG if WebP encoder is unavailable (preserving transparency)
          canvas.toBlob((pngRes) => resolve(pngRes), 'image/png');
        } else {
          resolve(null);
        }
      },
      exportMime,
      0.86
    );
  });

  if (!blob) {
    throw new Error('Failed to encode cropped avatar image.');
  }

  // Verify encoded output bytes aren't empty
  if (blob.size <= 0) {
    throw new Error('Processed avatar image is empty.');
  }

  return {
    blob,
    mimeType: blob.type || exportMime,
    width: outputSize,
    height: outputSize,
  };
}

/**
 * Generates a unique, safe, collision-resistant storage asset ID (never uses client filenames!).
 */
export function generateAvatarAssetId(uid) {
  const safeUid = String(uid || 'usr').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 16);
  const rand =
    typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 16)
      : `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
  return `av_${safeUid}_${Date.now()}_${rand}`;
}

export function getExtensionForMime(mime = 'image/jpeg') {
  if (mime === 'image/png') return 'png';
  if (mime === 'image/webp') return 'webp';
  return 'jpg';
}
