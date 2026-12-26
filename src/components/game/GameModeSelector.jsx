import React, { useState } from 'react';
import {
  Gamepad2,
  User,
  Users,
  KeyRound,
  Trophy,
  Clock,
  DoorOpen,
  Play,
  LogIn,
  Volume2,
  VolumeX,
  Info,
  RotateCcw,
} from 'lucide-react';
import {
  CODE_ESCAPE_KEYS,
  CODE_ESCAPE_DIFFICULTIES,
  CODE_ESCAPE_TIMERS,
  CODE_ESCAPE_LANGUAGES,
} from '../../data/codeEscapePublicCatalog';
import { formatDurationCompact } from '../../services/codeEscapeEngine';
import { Button, Card, Pill, StatCard } from '../ui/DesignSystem';
import { KeyArtwork } from './KeyArtwork';

/**
 * CODE ESCAPE — Gaming Hub & Mode Selector UI (Section 6)
 */
export function GameModeSelector({
  defaultLanguageId = 'c',
  stats,
  multiplayerAvailable = true,
  offlineNotice = '',
  restorableRoom = null,
  muted = false,
  onToggleMute,
  onResumeRoom,
  onStartSinglePlayer,
  onCreateMultiplayerRoom,
  onJoinMultiplayerRoom,
  busy = false,
  error = '',
}) {
  const initialLang = CODE_ESCAPE_LANGUAGES.some((l) => l.id === defaultLanguageId)
    ? defaultLanguageId
    : 'c';

  const [languageId, setLanguageId] = useState(initialLang);
  const [difficulty, setDifficulty] = useState('medium');
  const [durationMinutes, setDurationMinutes] = useState(10);
  const [joinCode, setJoinCode] = useState('');

  const safeStats = stats || {
    gamesPlayed: 0,
    successfulEscapes: 0,
    bestCompletionTimeMs: null,
    totalKeysCollected: 0,
  };

  const handleJoinSubmit = (e) => {
    e.preventDefault();
    if (!joinCode.trim() || busy || !multiplayerAvailable) return;
    onJoinMultiplayerRoom(joinCode.trim().toUpperCase());
  };

  return (
    <div data-testid="code-escape-hub" className="space-y-6">
      {/* A. Futuristic Cyber Escape Room Hero */}
      <Card
        glow
        className="relative overflow-hidden bg-gradient-to-br from-slate-950 via-navy-900 to-indigo-950 text-white border-cyan-500/35 p-6 sm:p-8"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-16 -top-16 w-72 h-72 rounded-full bg-gradient-to-br from-quest-cyan/20 to-quest-purple/25 blur-3xl"
        />

        <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <Pill tone="cyan">
                <Gamepad2 className="w-3.5 h-3.5" /> CODEQUEST GAMING ARENA
              </Pill>
              <span className="text-xs font-mono font-bold tracking-widest text-amber-300">
                5 KEYS. 1 EXIT. BEAT THE CLOCK.
              </span>
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-display font-extrabold tracking-tight text-white">
              CODE <span className="text-gradient-quest">ESCAPE</span>
            </h1>

            <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
              Five Keys. One Exit. Beat the Clock. Crack five sequential programming locks inside a sealed cyber vault to forge all five override keys and breach the Final Exit Door before lockdown.
            </p>
          </div>

          <div className="flex flex-col sm:items-end gap-3 shrink-0">
            <button
              type="button"
              onClick={onToggleMute}
              aria-label={muted ? 'Unmute game audio' : 'Mute game audio'}
              aria-pressed={muted}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-900/90 border border-slate-700 text-xs font-mono font-bold text-slate-200 hover:border-cyan-400/50"
            >
              {muted ? (
                <>
                  <VolumeX className="w-4 h-4 text-rose-400" /> SFX MUTED
                </>
              ) : (
                <>
                  <Volume2 className="w-4 h-4 text-cyan-300" /> SFX ACTIVE
                </>
              )}
            </button>

            <div className="flex items-center gap-1.5">
              {CODE_ESCAPE_KEYS.map((k) => (
                <div
                  key={k.id}
                  title={`${k.codeLabel} — ${k.name}`}
                  className={`w-10 h-10 rounded-xl bg-slate-900/95 border ${k.borderCls} flex items-center justify-center`}
                >
                  <KeyArtwork stage={k.stage} size="sm" illuminated />
                </div>
              ))}
            </div>
          </div>
        </div>
      </Card>

      {/* Active Session Recovery Banner */}
      {restorableRoom && (
        <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-400/40 flex flex-wrap items-center justify-between gap-3">
          <div className="text-sm text-slate-800 dark:text-emerald-100">
            <strong>Active Escape Session Found:</strong>{' '}
            {restorableRoom.room.mode === 'multiplayer'
              ? `Multiplayer Room ${restorableRoom.room.roomCode}`
              : 'Single-Player Chamber'}{' '}
            ({restorableRoom.selfProgress?.keysCollected || 0}/5 keys collected).
          </div>
          <Button size="sm" variant="emerald" icon={RotateCcw} onClick={onResumeRoom}>
            Resume Escape
          </Button>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/35 text-sm text-rose-600 dark:text-rose-300"
        >
          {error}
        </div>
      )}

      {/* Shared Match Parameter Bar (Language, Difficulty, Timer) */}
      <Card className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-display font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200">
            Chamber Configuration
          </h2>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Applies when starting Single Player or creating a new Multiplayer Room
          </span>
        </div>

        <div className="grid md:grid-cols-3 gap-4">
          {/* Language */}
          <div>
            <span className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
              Programming Language
            </span>
            <div className="flex flex-wrap gap-1.5">
              {CODE_ESCAPE_LANGUAGES.map((lang) => (
                <button
                  key={lang.id}
                  type="button"
                  onClick={() => setLanguageId(lang.id)}
                  className={`px-3 py-2 rounded-xl border text-xs font-bold transition-all ${
                    languageId === lang.id
                      ? 'border-quest-purple bg-quest-purple/15 text-quest-purple dark:text-white ring-1 ring-quest-purple/40'
                      : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-navy-800'
                  }`}
                >
                  {lang.icon} {lang.name}
                </button>
              ))}
            </div>
          </div>

          {/* Difficulty */}
          <div>
            <span className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
              Security Difficulty
            </span>
            <div className="grid grid-cols-3 gap-1.5">
              {CODE_ESCAPE_DIFFICULTIES.map((diff) => (
                <button
                  key={diff.id}
                  type="button"
                  onClick={() => setDifficulty(diff.id)}
                  className={`px-3 py-2 rounded-xl border text-xs font-bold transition-all ${
                    difficulty === diff.id
                      ? 'border-quest-cyan bg-cyan-500/15 text-cyan-700 dark:text-cyan-200 ring-1 ring-quest-cyan/40'
                      : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-navy-800'
                  }`}
                >
                  {diff.label}
                </button>
              ))}
            </div>
          </div>

          {/* Timer */}
          <div>
            <span className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
              Countdown Limit
            </span>
            <div className="grid grid-cols-3 gap-1.5">
              {CODE_ESCAPE_TIMERS.map((t) => (
                <button
                  key={t.minutes}
                  type="button"
                  onClick={() => setDurationMinutes(t.minutes)}
                  className={`px-3 py-2 rounded-xl border text-xs font-bold transition-all ${
                    durationMinutes === t.minutes
                      ? 'border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-200 ring-1 ring-emerald-500/40'
                      : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-navy-800'
                  }`}
                >
                  {t.minutes} Min
                </button>
              ))}
            </div>
          </div>
        </div>
      </Card>

      {/* B. Mode Selection: SINGLE PLAYER vs MULTIPLAYER */}
      <div className="grid md:grid-cols-2 gap-6">
        {/* Single Player Card */}
        <Card interactive className="flex flex-col justify-between space-y-5 border-cyan-500/30">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="w-11 h-11 rounded-2xl bg-cyan-500/15 border border-cyan-500/30 text-quest-cyan flex items-center justify-center">
                <User className="w-5 h-5" />
              </div>
              <Pill tone="cyan">SOLO PROTOCOL</Pill>
            </div>
            <h2 className="text-xl font-display font-extrabold text-slate-900 dark:text-white">
              SINGLE PLAYER
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Escape alone. Solve five puzzles. Beat the timer.
            </p>
            <ul className="text-xs text-slate-500 dark:text-slate-400 space-y-1 pt-1">
              <li>• 5 sequential stages: Output → Debug → Complete → Logic → Master Vault</li>
              <li>• Records verified personal best escape times &amp; scores</li>
            </ul>
          </div>

          <Button
            size="lg"
            variant="cyan"
            icon={Play}
            disabled={busy}
            data-testid="start-single-player-btn"
            onClick={() => onStartSinglePlayer({ languageId, difficulty, durationMinutes })}
            className="w-full"
          >
            {busy ? 'Initializing Chamber...' : 'START SINGLE PLAYER'}
          </Button>
        </Card>

        {/* Multiplayer Card */}
        <Card interactive className="flex flex-col justify-between space-y-5 border-quest-purple/35">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="w-11 h-11 rounded-2xl bg-purple-500/15 border border-purple-500/30 text-quest-purple flex items-center justify-center">
                <Users className="w-5 h-5" />
              </div>
              <Pill tone={multiplayerAvailable ? 'purple' : 'amber'}>
                {multiplayerAvailable ? '2–4 LIVE PLAYERS' : 'OFFLINE SANDBOX'}
              </Pill>
            </div>
            <h2 className="text-xl font-display font-extrabold text-slate-900 dark:text-white">
              MULTIPLAYER
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Challenge your friends. Race to the final exit.
            </p>

            {!multiplayerAvailable && offlineNotice && (
              <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-700 dark:text-amber-200 flex items-start gap-2">
                <Info className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{offlineNotice}</span>
              </div>
            )}
          </div>

          <div className="space-y-3">
            <Button
              size="lg"
              variant="primary"
              icon={Users}
              disabled={busy || !multiplayerAvailable}
              data-testid="create-multiplayer-room-btn"
              onClick={() => onCreateMultiplayerRoom({ languageId, difficulty, durationMinutes })}
              className="w-full"
            >
              CREATE MULTIPLAYER ROOM
            </Button>

            <form onSubmit={handleJoinSubmit} className="flex gap-2">
              <input
                type="text"
                maxLength={8}
                disabled={busy || !multiplayerAvailable}
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                placeholder="ENTER ROOM CODE"
                aria-label="Multiplayer Room Code"
                data-testid="join-room-code-input"
                className="flex-1 px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-navy-800 border border-slate-300 dark:border-slate-700 text-xs font-mono font-bold uppercase tracking-widest text-slate-900 dark:text-white"
              />
              <Button
                type="submit"
                variant="secondary"
                icon={LogIn}
                disabled={busy || !multiplayerAvailable || joinCode.trim().length < 4}
                data-testid="join-multiplayer-room-btn"
              >
                JOIN
              </Button>
            </form>
          </div>
        </Card>
      </div>

      {/* C. Concise 5-Key Escape Mechanism Rules */}
      <Card className="space-y-4">
        <h2 className="text-sm font-display font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200">
          How Code Escape Works
        </h2>
        <div className="grid sm:grid-cols-3 gap-4 text-xs sm:text-sm">
          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-navy-800/60 border border-slate-200 dark:border-slate-800 space-y-1">
            <p className="font-display font-bold text-slate-900 dark:text-white">
              1. Forge 5 Sequential Keys
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Solve each programming console challenge cleanly to materialize Cyber, Quantum, Firewall, Neural, and Master keys.
            </p>
          </div>
          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-navy-800/60 border border-slate-200 dark:border-slate-800 space-y-1">
            <p className="font-display font-bold text-slate-900 dark:text-white">
              2. Unseal the 5 Keyholes
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              The Final Exit Door stays locked until all 5 keys are in your inventory. Wrong code never grants a key.
            </p>
          </div>
          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-navy-800/60 border border-slate-200 dark:border-slate-800 space-y-1">
            <p className="font-display font-bold text-slate-900 dark:text-white">
              3. Breach Before 00:00
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              First player whose <strong>OPEN EXIT</strong> command commits on the server wins. On timeout, highest key count &amp; fastest final key win.
            </p>
          </div>
        </div>
      </Card>

      {/* D. Authentic Personal Escape Statistics (Never Fabricated) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          icon={Gamepad2}
          label="Games Played"
          value={safeStats.gamesPlayed || 0}
          subtext="Total solo & multiplayer runs"
          tone="purple"
        />
        <StatCard
          icon={DoorOpen}
          label="Successful Escapes"
          value={safeStats.successfulEscapes || 0}
          subtext="Final Exit breached before 00:00"
          tone="emerald"
        />
        <StatCard
          icon={Clock}
          label="Best Completion Time"
          value={formatDurationCompact(safeStats.bestCompletionTimeMs)}
          subtext={safeStats.bestCompletionTimeMs ? 'Fastest verified escape' : 'Complete an escape to set PB'}
          tone="cyan"
        />
        <StatCard
          icon={KeyRound}
          label="Total Keys Collected"
          value={safeStats.totalKeysCollected || 0}
          subtext={`Highest score: ${safeStats.highestScore || 0} pts`}
          tone="amber"
        />
      </div>
    </div>
  );
}
