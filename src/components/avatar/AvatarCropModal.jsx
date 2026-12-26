import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ZoomIn, ZoomOut, RotateCcw, Check, X, Move } from 'lucide-react';
import { Button, Modal } from '../ui/DesignSystem';
import {
  clampCropOffsets,
  renderCroppedAvatarBlob,
} from '../../lib/avatarValidation';

const CROP_VIEWPORT_SIZE = 280; // Square 1:1 crop viewport (normalized output is 512x512!)
const LIVE_PREVIEW_SIZE = 96;

/**
 * Interactive Image Crop & Reposition Modal
 *
 * Supports:
 * - Square 1:1 crop region + real-time circular avatar preview
 * - Mouse, touch & pointer drag-to-reposition
 * - Keyboard arrow-key repositioning (accessible!)
 * - Zoom in / Zoom out / Zoom slider (1.0x – 3.0x)
 * - Reset crop button
 * - Boundary clamping preventing empty borders inside the crop
 * - Strips EXIF/GPS metadata & preserves transparency on PNG/WEBP via 512x512 canvas re-encoding
 */
export function AvatarCropModal({
  open,
  decodedAsset,
  onCancel,
  onApply,
}) {
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const [applying, setApplying] = useState(false);
  const [error, setError] = useState('');

  const dragStartRef = useRef(null);

  useEffect(() => {
    if (open) {
      setZoom(1);
      setOffset({ x: 0, y: 0 });
      setDragging(false);
      setApplying(false);
      setError('');
    }
  }, [open, decodedAsset?.previewUrl]);

  const naturalWidth = decodedAsset?.width || 512;
  const naturalHeight = decodedAsset?.height || 512;

  const metrics = clampCropOffsets({
    naturalWidth,
    naturalHeight,
    viewportSize: CROP_VIEWPORT_SIZE,
    zoom,
    offsetX: offset.x,
    offsetY: offset.y,
  });

  const handleZoomChange = useCallback(
    (nextZoom) => {
      const clampedZoom = Math.max(1, Math.min(3, Number(nextZoom) || 1));
      setZoom(clampedZoom);
      setOffset((prev) => {
        const clamped = clampCropOffsets({
          naturalWidth,
          naturalHeight,
          viewportSize: CROP_VIEWPORT_SIZE,
          zoom: clampedZoom,
          offsetX: prev.x,
          offsetY: prev.y,
        });
        return { x: clamped.offsetX, y: clamped.offsetY };
      });
    },
    [naturalWidth, naturalHeight]
  );

  const handleReset = () => {
    setZoom(1);
    setOffset({ x: 0, y: 0 });
    setError('');
  };

  const handlePointerDown = (e) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    setDragging(true);
    dragStartRef.current = {
      pointerX: e.clientX,
      pointerY: e.clientY,
      startX: metrics.offsetX,
      startY: metrics.offsetY,
    };
  };

  const handlePointerMove = (e) => {
    if (!dragging || !dragStartRef.current) return;
    const dx = e.clientX - dragStartRef.current.pointerX;
    const dy = e.clientY - dragStartRef.current.pointerY;
    const next = clampCropOffsets({
      naturalWidth,
      naturalHeight,
      viewportSize: CROP_VIEWPORT_SIZE,
      zoom,
      offsetX: dragStartRef.current.startX + dx,
      offsetY: dragStartRef.current.startY + dy,
    });
    setOffset({ x: next.offsetX, y: next.offsetY });
  };

  const handlePointerUp = (e) => {
    setDragging(false);
    dragStartRef.current = null;
    try {
      e.currentTarget.releasePointerCapture?.(e.pointerId);
    } catch {
      // ignore
    }
  };

  const handleKeyDown = (e) => {
    const step = e.shiftKey ? 20 : 8;
    let dx = 0;
    let dy = 0;
    if (e.key === 'ArrowLeft') dx = -step;
    else if (e.key === 'ArrowRight') dx = step;
    else if (e.key === 'ArrowUp') dy = -step;
    else if (e.key === 'ArrowDown') dy = step;
    else if (e.key === '+' || e.key === '=') {
      e.preventDefault();
      handleZoomChange(zoom + 0.15);
      return;
    } else if (e.key === '-' || e.key === '_') {
      e.preventDefault();
      handleZoomChange(zoom - 0.15);
      return;
    } else {
      return;
    }

    e.preventDefault();
    const next = clampCropOffsets({
      naturalWidth,
      naturalHeight,
      viewportSize: CROP_VIEWPORT_SIZE,
      zoom,
      offsetX: metrics.offsetX + dx,
      offsetY: metrics.offsetY + dy,
    });
    setOffset({ x: next.offsetX, y: next.offsetY });
  };

  const handleApplyClick = async () => {
    if (!decodedAsset?.imageSource || applying) return;
    setApplying(true);
    setError('');
    try {
      const processed = await renderCroppedAvatarBlob({
        imageSource: decodedAsset.imageSource,
        naturalWidth,
        naturalHeight,
        viewportSize: CROP_VIEWPORT_SIZE,
        zoom,
        offsetX: metrics.offsetX,
        offsetY: metrics.offsetY,
        sourceMime: decodedAsset.actualMime,
      });
      onApply(processed);
    } catch (err) {
      setError(err?.message || 'Could not process cropped photo.');
      setApplying(false);
    }
  };

  if (!open || !decodedAsset) return null;

  const imgLeft = (CROP_VIEWPORT_SIZE - metrics.renderedW) / 2 + metrics.offsetX;
  const imgTop = (CROP_VIEWPORT_SIZE - metrics.renderedH) / 2 + metrics.offsetY;
  const previewScale = LIVE_PREVIEW_SIZE / CROP_VIEWPORT_SIZE;

  return (
    <Modal
      open={open}
      onClose={applying ? undefined : onCancel}
      title="Adjust Profile Picture"
      maxWidth="max-w-xl"
    >
      <div className="space-y-5">
        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
          Drag to reposition and zoom to frame your photo. Final avatar is cropped to a crisp{' '}
          <strong className="text-slate-900 dark:text-white">512 × 512 px</strong> square with EXIF location metadata stripped.
        </p>

        {error && (
          <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-600 dark:text-rose-300">
            {error}
          </div>
        )}

        <div className="flex flex-col sm:flex-row items-center justify-center gap-6">
          {/* Interactive 1:1 Square Crop Area */}
          <div className="flex flex-col items-center gap-2">
            <div
              role="application"
              tabIndex={0}
              aria-label="Crop area. Drag or use arrow keys to reposition, plus or minus keys to zoom."
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              onKeyDown={handleKeyDown}
              style={{
                width: `${CROP_VIEWPORT_SIZE}px`,
                height: `${CROP_VIEWPORT_SIZE}px`,
                touchAction: 'none',
              }}
              className={`relative overflow-hidden rounded-2xl border-2 border-quest-purple/60 bg-navy-950 select-none focus:outline-none focus:ring-2 focus:ring-quest-cyan ${
                dragging ? 'cursor-grabbing' : 'cursor-grab'
              }`}
            >
              <img
                src={decodedAsset.previewUrl}
                alt="Crop preview"
                draggable={false}
                style={{
                  position: 'absolute',
                  width: `${metrics.renderedW}px`,
                  height: `${metrics.renderedH}px`,
                  left: `${imgLeft}px`,
                  top: `${imgTop}px`,
                  maxWidth: 'none',
                  pointerEvents: 'none',
                }}
              />
              {/* Circular guide overlay inside square cropper */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 rounded-full ring-[999px] ring-slate-950/55 border-2 border-white/80"
              />
              {/* Subtle rule-of-thirds gridlines */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3 opacity-25"
              >
                {Array.from({ length: 9 }).map((_, idx) => (
                  <div key={idx} className="border border-white/40" />
                ))}
              </div>
            </div>
            <span className="inline-flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400">
              <Move className="w-3.5 h-3.5" /> Drag or use arrow keys to adjust
            </span>
          </div>

          {/* Live Circular Avatar Preview */}
          <div className="flex flex-col items-center gap-2.5 shrink-0">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Live Preview
            </span>
            <div className="p-[3px] rounded-full bg-gradient-to-br from-quest-purple via-indigo-500 to-quest-cyan shadow-glow-purple">
              <div
                style={{
                  width: `${LIVE_PREVIEW_SIZE}px`,
                  height: `${LIVE_PREVIEW_SIZE}px`,
                }}
                className="relative overflow-hidden rounded-full bg-navy-950"
              >
                <img
                  src={decodedAsset.previewUrl}
                  alt="Circular live avatar preview"
                  draggable={false}
                  style={{
                    position: 'absolute',
                    width: `${metrics.renderedW * previewScale}px`,
                    height: `${metrics.renderedH * previewScale}px`,
                    left: `${imgLeft * previewScale}px`,
                    top: `${imgTop * previewScale}px`,
                    maxWidth: 'none',
                    pointerEvents: 'none',
                  }}
                />
              </div>
            </div>
            <span className="text-[11px] font-mono text-slate-500">
              {naturalWidth}×{naturalHeight} → 512×512
            </span>
          </div>
        </div>

        {/* Zoom Controls */}
        <div className="p-3.5 rounded-2xl bg-slate-100 dark:bg-navy-800/80 border border-slate-200 dark:border-slate-700 flex items-center gap-3">
          <button
            type="button"
            onClick={() => handleZoomChange(zoom - 0.15)}
            disabled={zoom <= 1}
            aria-label="Zoom out"
            className="p-2 rounded-xl bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 disabled:opacity-40 hover:border-quest-purple"
          >
            <ZoomOut className="w-4 h-4" />
          </button>

          <input
            type="range"
            min="1"
            max="3"
            step="0.01"
            value={zoom}
            onChange={(e) => handleZoomChange(parseFloat(e.target.value))}
            aria-label="Zoom level"
            className="flex-1 accent-purple-600 cursor-pointer"
          />

          <button
            type="button"
            onClick={() => handleZoomChange(zoom + 0.15)}
            disabled={zoom >= 3}
            aria-label="Zoom in"
            className="p-2 rounded-xl bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 disabled:opacity-40 hover:border-quest-purple"
          >
            <ZoomIn className="w-4 h-4" />
          </button>

          <span className="text-xs font-mono font-bold text-slate-600 dark:text-slate-300 w-10 text-right">
            {zoom.toFixed(1)}×
          </span>

          <Button
            type="button"
            variant="ghost"
            size="xs"
            icon={RotateCcw}
            onClick={handleReset}
            title="Reset crop and zoom"
          >
            Reset
          </Button>
        </div>

        {/* Footer Actions */}
        <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-end gap-2.5 pt-2 border-t border-slate-200 dark:border-slate-800">
          <Button
            type="button"
            variant="secondary"
            disabled={applying}
            icon={X}
            onClick={onCancel}
            className="w-full sm:w-auto"
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="primary"
            disabled={applying}
            icon={Check}
            onClick={handleApplyClick}
            className="w-full sm:w-auto"
          >
            {applying ? 'Processing Photo...' : 'Apply Photo'}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
