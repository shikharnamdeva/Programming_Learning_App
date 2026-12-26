import React from 'react';
import { TimerOff, RotateCcw, Gamepad2, Crown } from 'lucide-react';
import { Button, Card, Pill } from '../ui/DesignSystem';
import { formatDurationCompact } from '../../services/codeEscapeEngine';

/**
 * Timeout Experience (Signature Feature C)
 *
 * Never plays the victory animation on timeout.
 * Single Player: Escape Unsuccessful.
 * Multiplayer: Authoritative winner determined by highest key count -> earliest key timestamp -> official tie.
 */
export function TimeoutScreen({ sessionView, currentUserUid, onPlayAgain, onReturnToHub }) {
  const room = sessionView?.room || {};
  const selfProg = sessionView?.selfProgress || {};
  const isMultiplayer = room.mode === 'multiplayer';

  const keysCollected = selfProg.keysCollected || 0;
  const remainingStages = Math.max(0, 5 - keysCollected);
  const elapsedMs = (room.durationMinutes || 10) * 60 * 1000;

  let outcomeText = 'Escape Unsuccessful — Security Lockdown Engaged.';
  if (isMultiplayer) {
    if (room.isTie) {
      outcomeText =
        room.winReason === 'timeout_no_keys'
          ? 'Match Draw — No player collected a key before lockdown.'
          : 'Official Tie — Top players finished with identical key counts and timestamps!';
    } else if (room.winnerUid === currentUserUid) {
      outcomeText =
        room.winReason === 'timeout_tiebreaker_speed'
          ? 'You won on the server tie-breaker (earliest final key timestamp)!'
          : `You won by collecting the most keys (${keysCollected}/5) before time expired!`;
    } else if (room.winnerUsername) {
      outcomeText = `@${room.winnerUsername} won by server key count / timestamp tie-breaker.`;
    }
  }

  return (
    <div data-testid="escape-timeout-screen" className="max-w-2xl mx-auto py-4">
      <Card className="bg-slate-950 text-white border-rose-500/45 p-6 sm:p-9 space-y-6">
        <div className="text-center space-y-3">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-rose-500/15 border border-rose-500/40 text-rose-400 flex items-center justify-center">
            <TimerOff className="w-8 h-8" />
          </div>

          <Pill tone="rose">COUNTDOWN REACHED 00:00</Pill>

          <h1 className="text-3xl sm:text-4xl font-display font-extrabold text-white">
            TIME EXPIRED
          </h1>

          <p className="text-sm text-slate-300 max-w-md mx-auto">{outcomeText}</p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
          <div className="p-3.5 rounded-2xl bg-slate-900 border border-slate-800">
            <p className="text-[11px] font-mono uppercase text-slate-400">Keys Collected</p>
            <p className="text-xl font-display font-extrabold text-cyan-300 mt-1">
              {keysCollected}/5
            </p>
          </div>
          <div className="p-3.5 rounded-2xl bg-slate-900 border border-slate-800">
            <p className="text-[11px] font-mono uppercase text-slate-400">Challenges Cleared</p>
            <p className="text-xl font-display font-extrabold text-white mt-1">
              {keysCollected}
            </p>
          </div>
          <div className="p-3.5 rounded-2xl bg-slate-900 border border-slate-800">
            <p className="text-[11px] font-mono uppercase text-slate-400">Remaining Stages</p>
            <p className="text-xl font-display font-extrabold text-rose-300 mt-1">
              {remainingStages}
            </p>
          </div>
          <div className="p-3.5 rounded-2xl bg-slate-900 border border-slate-800">
            <p className="text-[11px] font-mono uppercase text-slate-400">Elapsed Time</p>
            <p className="text-xl font-display font-extrabold text-amber-300 mt-1">
              {formatDurationCompact(elapsedMs)}
            </p>
          </div>
        </div>

        {isMultiplayer && Array.isArray(sessionView?.players) && (
          <div className="rounded-2xl bg-slate-900/90 border border-slate-800 p-4 space-y-2">
            <p className="text-xs font-mono font-bold uppercase tracking-wider text-slate-400">
              SERVER-AUTHORITATIVE TIMEOUT STANDINGS
            </p>
            {sessionView.players.map((p, idx) => {
              const isWinnerRow =
                room.winnerUid === p.uid ||
                (room.isTie && (room.tiedWinnerUids || []).includes(p.uid));
              return (
                <div
                  key={p.uid}
                  className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm ${
                    isWinnerRow
                      ? 'bg-amber-500/15 border border-amber-400/40 text-white'
                      : 'bg-slate-950/60 text-slate-300'
                  }`}
                >
                  <span className="font-bold flex items-center gap-1.5">
                    {isWinnerRow && <Crown className="w-4 h-4 text-amber-300" />}
                    #{idx + 1} @{p.username} {p.uid === currentUserUid ? '(You)' : ''}
                  </span>
                  <span className="font-mono text-xs">{p.keysCollected}/5 KEYS</span>
                </div>
              );
            })}
          </div>
        )}

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
          <Button size="lg" variant="primary" icon={RotateCcw} onClick={onPlayAgain} className="w-full sm:w-auto">
            PLAY AGAIN
          </Button>
          <Button size="lg" variant="secondary" icon={Gamepad2} onClick={onReturnToHub} className="w-full sm:w-auto">
            RETURN TO GAMING HUB
          </Button>
        </div>
      </Card>
    </div>
  );
}
