import React, { useEffect, useState } from 'react';
import { Clock, AlertTriangle } from 'lucide-react';
import { formatEscapeCountdown } from '../../services/codeEscapeEngine';
import { getCalibratedServerNowMs } from '../../services/codeEscapeService';

/**
 * Server-Synchronized Countdown Timer
 *
 * Calculates remaining time strictly from `endsAtMs - getCalibratedServerNowMs()`
 * so tampering with the local browser clock cannot extend gameplay.
 */
export function GameTimer({ endsAtMs, active = true, onExpire }) {
  const computeRemaining = () => {
    if (!endsAtMs) return 0;
    return Math.max(0, endsAtMs - getCalibratedServerNowMs());
  };

  const [remainingMs, setRemainingMs] = useState(computeRemaining);

  useEffect(() => {
    setRemainingMs(computeRemaining());
    if (!active || !endsAtMs) return undefined;

    let firedExpire = false;
    const interval = setInterval(() => {
      const rem = computeRemaining();
      setRemainingMs(rem);
      if (rem <= 0 && !firedExpire) {
        firedExpire = true;
        if (typeof onExpire === 'function') {
          onExpire();
        }
      }
    }, 250);

    return () => clearInterval(interval);
  }, [endsAtMs, active]);

  const isCritical = remainingMs > 0 && remainingMs <= 30_000;
  const isWarning = remainingMs > 30_000 && remainingMs <= 90_000;

  return (
    <div
      role="timer"
      aria-live="off"
      data-testid="escape-game-timer"
      className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl font-mono text-sm font-extrabold border transition-colors ${
        isCritical
          ? 'bg-rose-500/20 text-rose-200 border-rose-400/60 animate-pulse'
          : isWarning
          ? 'bg-amber-500/20 text-amber-200 border-amber-400/50'
          : 'bg-slate-900/90 text-cyan-200 border-cyan-500/35'
      }`}
    >
      {isCritical ? (
        <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
      ) : (
        <Clock className="w-4 h-4 text-quest-cyanLight shrink-0" />
      )}
      <span>{formatEscapeCountdown(remainingMs)}</span>
    </div>
  );
}
