import React from 'react';
import { Trophy, Sparkles, RotateCcw, Gamepad2, KeyRound, Clock, ShieldCheck, Crown } from 'lucide-react';
import { Button, Card, Pill } from '../ui/DesignSystem';
import { formatDurationCompact } from '../../services/codeEscapeEngine';
import { KeyArtwork } from './KeyArtwork';

/**
 * Full-Screen / Immersive Victory Experience (Signature Feature C)
 */
export function VictoryScreen({ sessionView, currentUserUid, onPlayAgain, onReturnToHub }) {
  const room = sessionView?.room || {};
  const result = sessionView?.result || {};
  const selfProg = sessionView?.selfProgress || {};
  const isSelfWinner = room.winnerUid === currentUserUid;
  const isMultiplayer = room.mode === 'multiplayer';

  const keysCount = result.keysCollected ?? selfProg.keysCollected ?? 5;
  const attemptsCount = result.totalAttempts ?? selfProg.totalAttempts ?? 5;
  const finalScore = result.finalScore ?? selfProg.finalScore ?? 0;
  const completionTimeMs =
    result.completionTimeMs ??
    (room.completedAtMs && room.startedAtMs ? room.completedAtMs - room.startedAtMs : 0);

  return (
    <div
      data-testid="escape-victory-screen"
      className="cq-motion-scale max-w-3xl mx-auto py-4"
    >
      <Card
        glow
        className="relative overflow-hidden bg-gradient-to-b from-slate-950 via-navy-900 to-indigo-950 text-white border-emerald-400/50 p-6 sm:p-10 space-y-7"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-[520px] h-56 rounded-full bg-gradient-to-r from-emerald-400/25 via-cyan-400/25 to-amber-300/25 blur-3xl"
        />

        <div className="relative text-center space-y-3">
          <div className="cq-motion-achievement w-20 h-20 mx-auto rounded-3xl bg-gradient-to-br from-emerald-400 via-cyan-400 to-amber-300 p-0.5 shadow-[0_0_36px_-4px_rgba(16,185,129,0.65)]">
            <div className="w-full h-full rounded-[22px] bg-slate-950 flex items-center justify-center">
              {isSelfWinner ? (
                <Trophy className="w-10 h-10 text-amber-300" />
              ) : (
                <Crown className="w-10 h-10 text-cyan-300" />
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2">
            <Pill tone="emerald">
              {isMultiplayer
                ? isSelfWinner
                  ? 'MULTIPLAYER CHAMPION'
                  : 'MATCH COMPLETED'
                : 'SOLO ESCAPE COMPLETE'}
            </Pill>
            {result.isPersonalBest && (
              <Pill tone="amber">
                <Sparkles className="w-3 h-3" /> NEW PERSONAL BEST
              </Pill>
            )}
          </div>

          <h1 className="text-4xl sm:text-5xl font-display font-extrabold tracking-tight text-white">
            {isSelfWinner ? 'ESCAPED!' : `@${room.winnerUsername || 'RIVAL'} ESCAPED FIRST!`}
          </h1>

          <p className="text-sm sm:text-base font-medium text-emerald-200 max-w-lg mx-auto">
            {isSelfWinner
              ? 'YOU CRACKED THE CODE AND BROKE FREE.'
              : `@${room.winnerUsername || 'Another player'} unlocked all 5 keyholes and opened the Final Exit door first.`}
          </p>
        </div>

        {/* All 5 Illuminated Keys Showcase */}
        <div className="flex items-center justify-center gap-2.5 sm:gap-4 py-1">
          {[1, 2, 3, 4, 5].map((stage) => (
            <div
              key={stage}
              className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-slate-900/90 border border-amber-300/40 flex items-center justify-center shadow-md"
            >
              <KeyArtwork stage={stage} size="md" illuminated={stage <= keysCount} />
            </div>
          ))}
        </div>

        {/* Authoritative Match Metrics */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-center">
          <div className="p-3.5 rounded-2xl bg-slate-900/85 border border-slate-800">
            <p className="text-[11px] font-mono uppercase text-slate-400">Keys Collected</p>
            <p className="text-xl font-display font-extrabold text-cyan-300 mt-1 flex items-center justify-center gap-1">
              <KeyRound className="w-4 h-4" /> {keysCount}/5
            </p>
          </div>
          <div className="p-3.5 rounded-2xl bg-slate-900/85 border border-slate-800">
            <p className="text-[11px] font-mono uppercase text-slate-400">Completion Time</p>
            <p className="text-xl font-display font-extrabold text-emerald-300 mt-1 flex items-center justify-center gap-1">
              <Clock className="w-4 h-4" /> {formatDurationCompact(completionTimeMs)}
            </p>
          </div>
          <div className="p-3.5 rounded-2xl bg-slate-900/85 border border-slate-800">
            <p className="text-[11px] font-mono uppercase text-slate-400">Difficulty</p>
            <p className="text-xl font-display font-extrabold text-purple-300 capitalize mt-1">
              {room.difficulty || 'Medium'}
            </p>
          </div>
          <div className="p-3.5 rounded-2xl bg-slate-900/85 border border-slate-800">
            <p className="text-[11px] font-mono uppercase text-slate-400">Attempts</p>
            <p className="text-xl font-display font-extrabold text-white mt-1">
              {attemptsCount}
            </p>
          </div>
          <div className="col-span-2 sm:col-span-1 p-3.5 rounded-2xl bg-slate-900/85 border border-amber-400/30">
            <p className="text-[11px] font-mono uppercase text-amber-300">Final Score</p>
            <p className="text-xl font-display font-extrabold text-amber-300 mt-1 flex items-center justify-center gap-1">
              <ShieldCheck className="w-4 h-4" /> {finalScore}
            </p>
          </div>
        </div>

        {/* Multiplayer Standings Summary */}
        {isMultiplayer && Array.isArray(sessionView?.players) && (
          <div className="rounded-2xl bg-slate-900/80 border border-slate-800 p-4 space-y-2.5">
            <p className="text-xs font-mono font-bold uppercase tracking-wider text-slate-400">
              FINAL MULTIPLAYER STANDINGS
            </p>
            {sessionView.players.map((p, idx) => (
              <div
                key={p.uid}
                className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm ${
                  room.winnerUid === p.uid
                    ? 'bg-emerald-500/15 border border-emerald-400/40 text-white'
                    : 'bg-slate-950/60 text-slate-300'
                }`}
              >
                <span className="font-bold">
                  #{idx + 1} @{p.username} {p.uid === currentUserUid ? '(You)' : ''}
                </span>
                <span className="font-mono text-xs">
                  {p.keysCollected}/5 KEYS • {p.finalScore || 0} PTS
                </span>
              </div>
            ))}
          </div>
        )}

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
          <Button size="lg" variant="emerald" icon={RotateCcw} onClick={onPlayAgain} className="w-full sm:w-auto">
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
