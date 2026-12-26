import React from 'react';
import { Radio, Wifi, Copy, Check, Activity } from 'lucide-react';
import { PlayerProgressRow } from './PlayerProgressRow';

/**
 * Live Multiplayer Competition HUD (Signature Feature B)
 *
 * Displays real player progress synchronized from the authoritative match room.
 */
export function MultiplayerHUD({
  room,
  players = [],
  currentUserUid,
  connectionState = 'live',
  copiedCode = false,
  onCopyRoomCode,
}) {
  if (!room) return null;

  const topKeys = Math.max(0, ...players.map((p) => Number(p.keysCollected) || 0));

  return (
    <aside
      aria-label="Live Multiplayer Competition HUD"
      data-testid="multiplayer-live-hud"
      className="rounded-2xl bg-slate-900/95 dark:bg-navy-900/95 border border-slate-700/80 p-4 space-y-4 text-white shadow-lg"
    >
      {/* Header: ESCAPE ROOM LIVE + LIVE MATCH + Connection Indicator */}
      <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-rose-500/20 border border-rose-400/50 text-rose-200 text-[10px] font-mono font-extrabold">
              <Radio className="w-3 h-3 text-rose-400 animate-pulse" />
              LIVE MATCH
            </span>
            <span className="text-[10px] font-mono text-emerald-300 inline-flex items-center gap-1">
              <Wifi className="w-3 h-3" />
              {connectionState === 'live' ? 'SYNCED' : 'SYNCING'}
            </span>
          </div>
          <h3 className="font-display font-extrabold text-sm text-white mt-1.5 tracking-wide">
            ESCAPE ROOM LIVE
          </h3>
        </div>

        <button
          type="button"
          onClick={onCopyRoomCode}
          title="Copy room code"
          className="px-2.5 py-1.5 rounded-xl bg-slate-950 border border-slate-700 hover:border-cyan-400/60 text-xs font-mono font-bold text-cyan-300 inline-flex items-center gap-1.5"
        >
          <span>{room.roomCode}</span>
          {copiedCode ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
        </button>
      </div>

      {/* Real-Time Player Rows */}
      <div className="space-y-2.5">
        {players.map((player, index) => (
          <PlayerProgressRow
            key={player.uid}
            player={player}
            rank={index + 1}
            isSelf={player.uid === currentUserUid}
            isLeading={index === 0 && topKeys > 0}
          />
        ))}
      </div>

      {/* Live Match Activity Feed ("@player2 FOUND KEY 03" / "FINAL EXIT AVAILABLE") */}
      {Array.isArray(room.feedEvents) && room.feedEvents.length > 0 && (
        <div className="pt-2 border-t border-slate-800 space-y-1.5">
          <p className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
            <Activity className="w-3 h-3 text-quest-cyanLight" /> LIVE CHAMBER FEED
          </p>
          <div className="space-y-1 max-h-28 overflow-y-auto pr-1">
            {room.feedEvents.slice(0, 4).map((evt) => (
              <div
                key={evt.id}
                className="text-[11px] font-mono px-2.5 py-1.5 rounded-lg bg-slate-950/80 border border-slate-800/80 text-slate-200"
              >
                {evt.message}
              </div>
            ))}
          </div>
        </div>
      )}
    </aside>
  );
}
