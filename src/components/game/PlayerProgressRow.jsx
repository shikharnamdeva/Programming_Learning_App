import React from 'react';
import { Crown, Sparkles, DoorOpen } from 'lucide-react';
import { ProfileAvatar } from '../avatar/ProfileAvatar';
import { ProgressBar } from '../ui/DesignSystem';

/**
 * Individual Real Player Row inside the Live Multiplayer Competition HUD (Signature Feature B)
 */
export function PlayerProgressRow({ player, rank = 1, isSelf = false, isLeading = false }) {
  const keysCount = Math.min(5, Math.max(0, Number(player?.keysCollected) || 0));
  const exitAvailable = keysCount >= 5;

  return (
    <div
      data-testid={`mp-hud-player-${player.uid}`}
      className={`rounded-xl p-3 border transition-all space-y-2 ${
        isSelf
          ? 'bg-quest-purple/15 border-quest-cyan/60 ring-1 ring-quest-cyan/40'
          : isLeading
          ? 'bg-amber-500/10 border-amber-400/45'
          : 'bg-slate-950/70 border-slate-800'
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <ProfileAvatar profile={player} size="xs" shape="circle" ring={isLeading || isSelf} />
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              {isLeading && <Crown className="w-3.5 h-3.5 text-amber-300 shrink-0" />}
              <span className="text-xs font-display font-bold text-white truncate">
                @{player.username}
              </span>
              {isSelf && (
                <span className="px-1.5 py-0.2 rounded bg-cyan-500/25 text-cyan-200 text-[9px] font-mono font-bold">
                  YOU
                </span>
              )}
              {player.isHost && (
                <span className="px-1.5 py-0.2 rounded bg-purple-500/25 text-purple-200 text-[9px] font-mono font-bold">
                  HOST
                </span>
              )}
            </div>
            <p className="text-[10px] font-mono text-slate-400">
              {exitAvailable ? (
                <span className="text-amber-300 font-bold inline-flex items-center gap-1">
                  <DoorOpen className="w-3 h-3" /> FINAL EXIT AVAILABLE
                </span>
              ) : (
                `Attempting Stage 0${player.currentStage || 1}`
              )}
            </p>
          </div>
        </div>

        <div className="text-right shrink-0">
          <span
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-mono font-extrabold ${
              exitAvailable
                ? 'bg-amber-400/20 text-amber-200 border border-amber-300/50'
                : 'bg-slate-800 text-cyan-300'
            }`}
          >
            {exitAvailable && <Sparkles className="w-3 h-3" />}
            {keysCount}/5 KEYS
          </span>
        </div>
      </div>

      <ProgressBar
        value={keysCount}
        max={5}
        size="sm"
        tone={exitAvailable ? 'amber' : isSelf ? 'cyan' : 'purple'}
      />
    </div>
  );
}
