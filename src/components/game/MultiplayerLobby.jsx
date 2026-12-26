import React, { useState } from 'react';
import {
  Users,
  Copy,
  Check,
  Crown,
  CheckCircle2,
  Play,
  ArrowLeft,
  Wifi,
  AlertCircle,
} from 'lucide-react';
import {
  CODE_ESCAPE_DIFFICULTIES,
  CODE_ESCAPE_LANGUAGES,
  CODE_ESCAPE_TIMERS,
} from '../../data/codeEscapePublicCatalog';
import { ProfileAvatar } from '../avatar/ProfileAvatar';
import { Button, Card, Pill } from '../ui/DesignSystem';

/**
 * Multiplayer Escape Room Waiting Lobby (2–4 Real Authenticated Players)
 */
export function MultiplayerLobby({
  sessionView,
  currentUserUid,
  connectionState = 'live',
  onUpdateConfig,
  onStartMatch,
  onLeaveLobby,
  busy = false,
  error = '',
}) {
  const [copied, setCopied] = useState(false);
  const room = sessionView?.room || {};
  const players = sessionView?.players || [];
  const isHost = room.hostUid === currentUserUid;
  const selfMember = players.find((p) => p.uid === currentUserUid);
  const canStart = isHost && players.length >= 2 && players.length <= 4;

  const handleCopyCode = async () => {
    if (!room.roomCode) return;
    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(room.roomCode);
      }
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div data-testid="multiplayer-escape-lobby" className="max-w-4xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button variant="ghost" size="sm" icon={ArrowLeft} onClick={onLeaveLobby}>
          Leave Lobby
        </Button>
        <Pill tone="emerald">
          <Wifi className="w-3.5 h-3.5" />
          {connectionState === 'live' ? 'LIVE LOBBY SYNC' : 'CONNECTING...'}
        </Pill>
      </div>

      <Card glow className="bg-slate-950 text-white border-quest-purple/40 p-6 sm:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-5">
          <div className="space-y-1">
            <Pill tone="cyan">MULTIPLAYER ESCAPE LOBBY</Pill>
            <h1 className="text-2xl sm:text-3xl font-display font-extrabold text-white pt-1">
              Assemble Your Escape Rivals
            </h1>
            <p className="text-xs sm:text-sm text-slate-400">
              Share the room code with 1–3 friends. Everyone receives the same 5 puzzles — first to collect 5 keys and open the Final Exit wins!
            </p>
          </div>

          <div className="p-3.5 rounded-2xl bg-slate-900 border border-cyan-400/40 flex items-center justify-between sm:flex-col sm:items-end gap-2 shrink-0">
            <span className="text-[10px] font-mono uppercase tracking-widest text-slate-400">
              SHARE ROOM CODE
            </span>
            <div className="flex items-center gap-2">
              <span
                data-testid="lobby-room-code"
                className="text-2xl font-mono font-extrabold tracking-widest text-cyan-300"
              >
                {room.roomCode}
              </span>
              <Button size="xs" variant="secondary" icon={copied ? Check : Copy} onClick={handleCopyCode}>
                {copied ? 'Copied' : 'Copy'}
              </Button>
            </div>
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="p-3.5 rounded-xl bg-rose-500/15 border border-rose-500/40 text-xs text-rose-200 flex items-center gap-2"
          >
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="grid lg:grid-cols-12 gap-6">
          {/* Player Roster (2-4 Players) */}
          <div className="lg:col-span-7 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-mono font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                <Users className="w-4 h-4 text-quest-cyanLight" />
                CONNECTED PLAYERS ({players.length}/{room.maxPlayers || 4})
              </h2>
              {players.length < 2 && (
                <span className="text-xs text-amber-300 font-medium">
                  Waiting for at least 1 more player...
                </span>
              )}
            </div>

            <div className="space-y-2.5">
              {players.map((p) => (
                <div
                  key={p.uid}
                  className="flex items-center justify-between p-3.5 rounded-2xl bg-slate-900/90 border border-slate-800"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <ProfileAvatar profile={p} size="md" shape="circle" ring={p.isHost} />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-display font-bold text-sm text-white truncate">
                          @{p.username}
                        </span>
                        {p.uid === currentUserUid && <Pill tone="cyan">YOU</Pill>}
                        {p.isHost && (
                          <Pill tone="amber">
                            <Crown className="w-3 h-3" /> HOST
                          </Pill>
                        )}
                      </div>
                      <p className="text-xs text-slate-400 truncate">
                        {p.displayName || `@${p.username}`}
                      </p>
                    </div>
                  </div>

                  <span
                    className={`inline-flex items-center gap-1 text-xs font-mono font-bold px-2.5 py-1 rounded-full ${
                      p.isReady
                        ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                        : 'bg-slate-800 text-slate-400'
                    }`}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    {p.isReady ? 'READY' : 'NOT READY'}
                  </span>
                </div>
              ))}
            </div>

            {!isHost && selfMember && (
              <Button
                variant={selfMember.isReady ? 'secondary' : 'emerald'}
                size="sm"
                disabled={busy}
                onClick={() => onUpdateConfig({ isReady: !selfMember.isReady })}
              >
                {selfMember.isReady ? 'Set Not Ready' : 'Mark Ready'}
              </Button>
            )}
          </div>

          {/* Host Match Settings */}
          <div className="lg:col-span-5 space-y-4 p-4 rounded-2xl bg-slate-900/75 border border-slate-800">
            <h2 className="text-xs font-mono font-bold uppercase tracking-wider text-cyan-300">
              {isHost ? 'HOST MATCH CONFIGURATION' : 'MATCH PARAMETERS (SET BY HOST)'}
            </h2>

            <div>
              <label className="block text-[11px] font-mono uppercase text-slate-400 mb-1.5">
                Programming Language
              </label>
              <div className="grid grid-cols-3 gap-1.5">
                {CODE_ESCAPE_LANGUAGES.map((lang) => (
                  <button
                    key={lang.id}
                    type="button"
                    disabled={!isHost || busy}
                    onClick={() => onUpdateConfig({ languageId: lang.id })}
                    className={`px-2.5 py-2 rounded-xl border text-xs font-bold transition-all ${
                      room.languageId === lang.id
                        ? 'bg-quest-purple/25 border-quest-purple text-white'
                        : 'bg-slate-950 border-slate-800 text-slate-400'
                    } disabled:opacity-60`}
                  >
                    {lang.icon} {lang.name}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-mono uppercase text-slate-400 mb-1.5">
                Difficulty Tier
              </label>
              <div className="grid grid-cols-3 gap-1.5">
                {CODE_ESCAPE_DIFFICULTIES.map((diff) => (
                  <button
                    key={diff.id}
                    type="button"
                    disabled={!isHost || busy}
                    onClick={() => onUpdateConfig({ difficulty: diff.id })}
                    className={`px-2.5 py-2 rounded-xl border text-xs font-bold transition-all ${
                      room.difficulty === diff.id
                        ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200'
                        : 'bg-slate-950 border-slate-800 text-slate-400'
                    } disabled:opacity-60`}
                  >
                    {diff.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-mono uppercase text-slate-400 mb-1.5">
                Countdown Limit
              </label>
              <div className="grid grid-cols-3 gap-1.5">
                {CODE_ESCAPE_TIMERS.map((t) => (
                  <button
                    key={t.minutes}
                    type="button"
                    disabled={!isHost || busy}
                    onClick={() => onUpdateConfig({ durationMinutes: t.minutes })}
                    className={`px-2.5 py-2 rounded-xl border text-xs font-bold transition-all ${
                      Number(room.durationMinutes) === t.minutes
                        ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                        : 'bg-slate-950 border-slate-800 text-slate-400'
                    } disabled:opacity-60`}
                  >
                    {t.minutes} Min
                  </button>
                ))}
              </div>
            </div>

            <div className="pt-2">
              {isHost ? (
                <Button
                  size="lg"
                  variant="emerald"
                  icon={Play}
                  disabled={!canStart || busy}
                  onClick={onStartMatch}
                  data-testid="host-start-match-btn"
                  className="w-full"
                >
                  {busy
                    ? 'Starting Match...'
                    : players.length < 2
                    ? 'Need 2+ Players to Start'
                    : 'START ESCAPE MATCH'}
                </Button>
              ) : (
                <p className="text-xs text-center text-slate-400 py-2">
                  Waiting for host <strong>@{players.find((p) => p.isHost)?.username || 'host'}</strong> to start the countdown...
                </p>
              )}
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
}
