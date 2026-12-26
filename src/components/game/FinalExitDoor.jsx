import React from 'react';
import { Lock, Unlock, DoorOpen, Sparkles, Loader2 } from 'lucide-react';
import { CODE_ESCAPE_KEYS } from '../../data/codeEscapePublicCatalog';
import { Button } from '../ui/DesignSystem';
import { KeyArtwork } from './KeyArtwork';

/**
 * Cinematic Final Exit Door Experience (Signature Feature C)
 *
 * - Visually locked blast door throughout Stages 1–4 with 5 distinct keyholes.
 * - Each keyhole illuminates independently in its key's color as keys 01..05 are collected.
 * - When all 5 keys are collected (`keysCollected === 5`):
 *   1. Environment lighting shifts to golden/emerald cyber-breach glow.
 *   2. All 5 keyholes lock into active state.
 *   3. Blast shutters part to reveal the illuminated exit passage.
 *   4. Displays "FINAL EXIT UNLOCKED" and enables the prominent `OPEN EXIT` button.
 */
export function FinalExitDoor({
  collectedStages = [],
  keysCollected = 0,
  roomStatus = 'active',
  onOpenExit,
  openingExit = false,
}) {
  const collectedSet = new Set((collectedStages || []).map(Number));
  const isUnlocked = keysCollected >= 5 && collectedSet.size >= 5;
  const isDoorOpened = roomStatus === 'escaped';

  return (
    <section
      aria-label="Final Exit Door"
      data-testid="final-exit-door"
      data-door-state={isDoorOpened ? 'OPENED' : isUnlocked ? 'UNLOCKED' : 'LOCKED'}
      className={`relative overflow-hidden rounded-2xl border transition-all duration-500 p-4 sm:p-5 ${
        isUnlocked
          ? 'bg-gradient-to-b from-slate-900 via-indigo-950/95 to-emerald-950/80 border-amber-300/70 shadow-[0_0_40px_-8px_rgba(250,204,21,0.45)]'
          : 'bg-gradient-to-b from-slate-950 via-navy-900 to-slate-950 border-slate-700/80'
      }`}
    >
      {/* Subtle Neon Conduit Lines */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-x-0 top-0 h-1 transition-all duration-500 ${
          isUnlocked
            ? 'bg-gradient-to-r from-cyan-400 via-amber-300 to-emerald-400'
            : 'bg-gradient-to-r from-slate-800 via-quest-purple/50 to-slate-800'
        }`}
      />

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        {/* Left: Futuristic Metallic Blast Door Visual & 5 Keyholes */}
        <div className="flex items-center gap-4">
          <div
            className={`relative w-20 h-24 sm:w-24 sm:h-28 rounded-2xl border-2 flex items-center justify-center overflow-hidden shrink-0 transition-all duration-500 ${
              isUnlocked
                ? 'border-amber-300 bg-emerald-950/70 shadow-[0_0_28px_-4px_rgba(16,185,129,0.65)]'
                : 'border-slate-700 bg-slate-900'
            }`}
          >
            {/* Illuminated Exit Passage Revealed Behind Parting Blast Shutters */}
            <div
              aria-hidden="true"
              className={`absolute inset-1 rounded-xl transition-opacity duration-500 ${
                isUnlocked
                  ? 'opacity-100 bg-gradient-to-t from-emerald-400/35 via-cyan-300/30 to-amber-200/35'
                  : 'opacity-0'
              }`}
            />

            {/* Left & Right Metallic Blast Shutters */}
            <div
              aria-hidden="true"
              className={`absolute inset-y-0 left-0 w-1/2 bg-slate-900/95 border-r border-slate-700 transition-transform duration-500 ${
                isUnlocked ? '-translate-x-3/4' : 'translate-x-0'
              }`}
            />
            <div
              aria-hidden="true"
              className={`absolute inset-y-0 right-0 w-1/2 bg-slate-900/95 border-l border-slate-700 transition-transform duration-500 ${
                isUnlocked ? 'translate-x-3/4' : 'translate-x-0'
              }`}
            />

            {/* Central Vault Core Lock */}
            <div
              className={`relative z-10 w-11 h-11 rounded-full border-2 flex items-center justify-center transition-all duration-500 ${
                isUnlocked
                  ? 'border-amber-300 bg-amber-400/20 text-amber-200 scale-105'
                  : 'border-slate-600 bg-slate-950 text-slate-400'
              }`}
            >
              {isUnlocked ? <Unlock className="w-5 h-5" /> : <Lock className="w-5 h-5" />}
            </div>
          </div>

          <div className="space-y-2 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-mono font-extrabold border ${
                  isUnlocked
                    ? 'bg-emerald-500/20 text-emerald-200 border-emerald-400/50'
                    : 'bg-rose-500/15 text-rose-300 border-rose-500/30'
                }`}
              >
                {isUnlocked ? (
                  <>
                    <Sparkles className="w-3 h-3" /> FINAL EXIT UNLOCKED
                  </>
                ) : (
                  <>
                    <Lock className="w-3 h-3" /> VAULT SEALED ({keysCollected}/5 KEYS)
                  </>
                )}
              </span>
            </div>

            <h2 className="text-base sm:text-lg font-display font-extrabold text-white">
              {isUnlocked
                ? 'All 5 Keyholes Engaged — Exit Passage Open!'
                : 'Cyber Vault Final Exit Door'}
            </h2>

            {/* Five Visibly Distinct Keyholes */}
            <div className="flex items-center gap-1.5 sm:gap-2" aria-label="Door Keyholes">
              {CODE_ESCAPE_KEYS.map((k) => {
                const engaged = collectedSet.has(k.stage);
                return (
                  <div
                    key={k.id}
                    data-testid={`door-keyhole-${k.stage}`}
                    data-engaged={engaged ? 'true' : 'false'}
                    title={`${k.codeLabel}: ${engaged ? 'ENGAGED' : 'LOCKED'}`}
                    className={`w-8 h-8 sm:w-9 sm:h-9 rounded-xl border flex items-center justify-center transition-all duration-300 ${
                      engaged
                        ? `bg-slate-950 ${k.borderCls} ${k.glowCls} scale-105`
                        : 'bg-slate-950/60 border-slate-800 opacity-50'
                    }`}
                  >
                    <KeyArtwork stage={k.stage} size="sm" illuminated={engaged} />
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right: Central Exit Control Action */}
        <div className="flex flex-col sm:items-end gap-1.5 shrink-0">
          <Button
            size="lg"
            variant={isUnlocked ? 'emerald' : 'secondary'}
            disabled={!isUnlocked || openingExit || roomStatus !== 'active'}
            icon={openingExit ? Loader2 : DoorOpen}
            onClick={onOpenExit}
            data-testid="open-final-exit-btn"
            className={
              isUnlocked
                ? 'w-full sm:w-auto ring-2 ring-amber-300/70 shadow-[0_0_28px_-2px_rgba(16,185,129,0.7)]'
                : 'w-full sm:w-auto opacity-60'
            }
          >
            {openingExit ? 'OPENING EXIT...' : isUnlocked ? 'OPEN EXIT' : 'LOCKED (NEED 5 KEYS)'}
          </Button>
          <span className="text-[11px] text-slate-400">
            {isUnlocked
              ? 'First player committed by server wins the escape!'
              : `Insert ${Math.max(0, 5 - keysCollected)} more key${5 - keysCollected === 1 ? '' : 's'} to unseal`}
          </span>
        </div>
      </div>
    </section>
  );
}
