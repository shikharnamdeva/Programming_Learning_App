import React, { useEffect } from 'react';
import { CheckCircle2, ArrowRight, Sparkles } from 'lucide-react';
import { getKeyMetadataForStage } from '../../services/codeEscapeEngine';
import { Button } from '../ui/DesignSystem';
import { KeyArtwork } from './KeyArtwork';

/**
 * Cinematic Key Materialization & Collection Overlay (Signature Feature A)
 *
 * Displays:
 * - "CORRECT CODE" confirmation
 * - Bespoke key materialization + restrained energy burst
 * - "KEY ACQUIRED — 0X/05" reward callout
 * - Next stage / Final Exit transition
 */
export function KeyCollectionAnimation({ celebration, onContinue }) {
  useEffect(() => {
    if (!celebration) return undefined;
    const autoTimer = setTimeout(() => {
      onContinue();
    }, 2800);
    return () => clearTimeout(autoTimer);
  }, [celebration, onContinue]);

  if (!celebration) return null;

  const keyMeta = getKeyMetadataForStage(celebration.stage);
  const countStr = `0${celebration.keysCollected}/05`;

  return (
    <div
      role="status"
      aria-live="assertive"
      data-testid="key-collection-overlay"
      className="rounded-2xl bg-slate-950/95 border-2 border-cyan-400/60 p-5 sm:p-6 text-center space-y-4 shadow-[0_0_40px_-8px_rgba(6,182,212,0.55)] cq-motion-scale"
    >
      <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-xs font-mono font-extrabold">
        <CheckCircle2 className="w-3.5 h-3.5" />
        CORRECT CODE
      </div>

      {/* Key Materialization & Energy Burst */}
      <div className="relative w-28 h-28 mx-auto flex items-center justify-center">
        <div
          aria-hidden="true"
          className={`absolute inset-0 rounded-full bg-gradient-to-br ${keyMeta.gradient} opacity-25 blur-xl animate-pulse`}
        />
        <div
          className={`cq-motion-achievement relative w-24 h-24 rounded-3xl bg-slate-900 border-2 ${keyMeta.borderCls} ${keyMeta.glowCls} flex items-center justify-center`}
        >
          <KeyArtwork stage={keyMeta.stage} size="lg" illuminated />
        </div>
      </div>

      <div className="space-y-1">
        <p className="text-xs font-mono font-extrabold tracking-widest text-cyan-300 uppercase">
          KEY ACQUIRED — {countStr}
        </p>
        <h3 className="text-xl sm:text-2xl font-display font-extrabold text-white">
          {keyMeta.codeLabel} — {keyMeta.name}
        </h3>
        <p className="text-xs text-slate-300 max-w-md mx-auto">
          {celebration.explanation || keyMeta.subtitle}
        </p>
      </div>

      <div className="pt-1 flex justify-center">
        <Button
          size="sm"
          variant={celebration.finalExitAvailable ? 'emerald' : 'cyan'}
          icon={celebration.finalExitAvailable ? Sparkles : ArrowRight}
          onClick={onContinue}
        >
          {celebration.finalExitAvailable
            ? 'All 5 Keys Collected — Unlock Final Exit!'
            : `Proceed to Stage 0${Math.min(5, celebration.stage + 1)}`}
        </Button>
      </div>
    </div>
  );
}
