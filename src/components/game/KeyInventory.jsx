import React from 'react';
import { Lock, CheckCircle2, Sparkles } from 'lucide-react';
import { computeKeySlotStates } from '../../services/codeEscapeEngine';
import { KeyArtwork } from './KeyArtwork';

/**
 * Persistent Five-Slot Key Inventory UI (Signature Feature A)
 *
 * Displays all 5 slots with explicit LOCKED, AVAILABLE, and COLLECTED states,
 * active stage indicator, remaining stages, and Final Exit readiness.
 */
export function KeyInventory({
  collectedStages = [],
  currentStage = 1,
  roomStatus = 'active',
  newlyCollectedStage = null,
}) {
  const slots = computeKeySlotStates(collectedStages, currentStage, roomStatus);
  const collectedCount = Math.min(5, slots.filter((s) => s.state === 'COLLECTED').length);
  const remainingCount = Math.max(0, 5 - collectedCount);
  const exitReady = collectedCount === 5;

  return (
    <section
      aria-label="Escape Key Inventory"
      className="rounded-2xl bg-slate-900/90 dark:bg-navy-900/95 border border-slate-700/80 p-4 space-y-3.5 text-white shadow-lg"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-[11px] font-mono font-bold uppercase tracking-widest text-quest-cyanLight">
            SECURITY KEY INVENTORY
          </p>
          <p className="text-xs text-slate-300 mt-0.5">
            {exitReady
              ? 'All 5 keys collected — Final Exit Door ready!'
              : `${collectedCount}/5 collected • ${remainingCount} stage${remainingCount === 1 ? '' : 's'} remaining`}
          </p>
        </div>

        <span
          data-testid="key-inventory-counter"
          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono font-extrabold border ${
            exitReady
              ? 'bg-amber-400/20 text-amber-200 border-amber-300/60 shadow-[0_0_18px_-3px_rgba(250,204,21,0.5)]'
              : 'bg-cyan-500/15 text-cyan-200 border-cyan-400/40'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5" />
          {collectedCount}/5 KEYS
        </span>
      </div>

      <div className="grid grid-cols-5 gap-2">
        {slots.map((slot) => {
          const isCollected = slot.state === 'COLLECTED';
          const isAvailable = slot.state === 'AVAILABLE';
          const isJustCollected = newlyCollectedStage === slot.stage;

          return (
            <div
              key={slot.id}
              data-testid={`key-slot-${slot.stage}`}
              data-slot-state={slot.state}
              title={`${slot.codeLabel} — ${slot.name} (${slot.state})`}
              className={`relative rounded-xl p-2 sm:p-2.5 border flex flex-col items-center justify-between text-center transition-all ${
                isCollected
                  ? `bg-slate-950/90 ${slot.borderCls} ${slot.glowCls} ${
                      isJustCollected ? 'cq-motion-achievement ring-2 ring-white/70' : ''
                    }`
                  : isAvailable
                  ? 'bg-quest-purple/15 border-quest-cyan/70 ring-1 ring-quest-cyan/50'
                  : 'bg-slate-950/55 border-slate-800 text-slate-500'
              }`}
            >
              <div className="w-full flex items-center justify-between text-[9px] font-mono font-bold">
                <span className={isCollected ? 'text-white' : isAvailable ? 'text-cyan-300' : 'text-slate-500'}>
                  0{slot.stage}
                </span>
                {isCollected ? (
                  <CheckCircle2 className="w-3 h-3 text-emerald-400 shrink-0" />
                ) : isAvailable ? (
                  <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
                ) : (
                  <Lock className="w-3 h-3 text-slate-600 shrink-0" />
                )}
              </div>

              <div className="my-1.5">
                <KeyArtwork stage={slot.stage} size="sm" illuminated={isCollected || isAvailable} />
              </div>

              <div className="w-full">
                <p
                  className={`text-[9px] sm:text-[10px] font-display font-bold truncate ${
                    isCollected ? 'text-white' : isAvailable ? 'text-cyan-200' : 'text-slate-500'
                  }`}
                >
                  {slot.name.replace(' KEY', '')}
                </p>
                <p
                  className={`text-[8px] font-mono uppercase tracking-wider ${
                    isCollected
                      ? 'text-emerald-300'
                      : isAvailable
                      ? 'text-cyan-300'
                      : 'text-slate-600'
                  }`}
                >
                  {slot.state}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
