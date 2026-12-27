import React, { useEffect, useState } from 'react';
import Editor from '@monaco-editor/react';
import {
  Play,
  Crosshair,
  Clock,
  Volume2,
  VolumeX,
  LogOut,
  CheckCircle2,
  XCircle,
  Loader2,
  WifiOff,
  Trophy,
  ShieldAlert,
  RotateCcw,
  Copy,
  Check,
} from 'lucide-react';
import { ProfileAvatar } from '../avatar/ProfileAvatar';
import { Button, Card, Pill } from '../ui/DesignSystem';
import { formatEscapeCountdown } from '../../services/codeEscapeEngine';
import { getTanksCalibratedNowMs } from '../../services/codeTanksService';
import { TankBattleCanvas } from './TankBattleCanvas';

const EDITOR_LANGUAGES = [
  { id: 'javascript', label: 'JavaScript (Node)', monaco: 'javascript' },
  { id: 'python', label: 'Python 3', monaco: 'python' },
  { id: 'c', label: 'C (GCC)', monaco: 'c' },
  { id: 'cpp', label: 'C++17', monaco: 'cpp' },
  { id: 'java', label: 'Java', monaco: 'java' },
];

const isHeadlessTestEnv =
  typeof navigator !== 'undefined' && /jsdom/i.test(navigator.userAgent || '');

/**
 * Real-Time 1v1 Multiplayer Battle Arena (Sections 4, 5, 6)
 * - TOP: Player 1 HUD & Glowing Cyan HP Bar | Match Timer | Player 2 HUD & Glowing Red/Orange HP Bar
 * - CENTER: Futuristic 2D Tank Arena Canvas (Projectiles, Explosions, 3-2-1 Countdown)
 * - BOTTOM: Shared Coding Challenge + Monaco Editor + Run Code + Submit Solution + Test Results
 */
export function CodeTanksBattleArena({
  matchView,
  currentUserUid,
  preferredLanguage = 'javascript',
  connectionStatus = 'connected',
  muted = false,
  onToggleMute,
  runningCode = false,
  submittingCode = false,
  runOutput = null,
  submissionReport = null,
  actionError = '',
  onRunCode,
  onSubmitSolution,
  onForfeit,
  onRequestRematch,
  onReturnToLobby,
}) {
  const match = matchView?.match || {};
  const tanks = matchView?.tanks || {};
  const challenge = matchView?.challenge || null;
  const callerSlot = matchView?.callerSlot || 1;
  const selfTank = tanks[callerSlot] || {};
  const opponentTank = tanks[callerSlot === 1 ? 2 : 1] || null;

  const [language, setLanguage] = useState(preferredLanguage || 'javascript');
  const [codeByChallengeAndLang, setCodeByChallengeAndLang] = useState({});
  const [customStdin, setCustomStdin] = useState('');
  const [remainingMs, setRemainingMs] = useState(0);
  const [cooldownRemMs, setCooldownRemMs] = useState(0);
  const [copiedCode, setCopiedCode] = useState(false);

  const editorKey = `${challenge?.id || 'init'}::${language}`;
  const currentCode =
    codeByChallengeAndLang[editorKey] ??
    challenge?.starterCode?.[language] ??
    '';

  useEffect(() => {
    if (challenge?.sampleInput !== undefined) {
      setCustomStdin(challenge.sampleInput);
    }
  }, [challenge?.id]);

  // Synchronize authoritative Match Timer & Weapon Reload Cooldown
  useEffect(() => {
    const tick = () => {
      const now = getTanksCalibratedNowMs();
      setRemainingMs(match.endsAtMs ? Math.max(0, match.endsAtMs - now) : 720_000);
      setCooldownRemMs(
        selfTank.cooldownUntilMs ? Math.max(0, selfTank.cooldownUntilMs - now) : 0
      );
    };
    tick();
    const id = setInterval(tick, 200);
    return () => clearInterval(id);
  }, [match.endsAtMs, selfTank.cooldownUntilMs]);

  const handleCopyRoomCode = async () => {
    if (!match.roomCode) return;
    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(match.roomCode);
      }
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      // ignore
    }
  };

  // Waiting Screen for Private Battle Room before Challenger Joins
  if (match.status === 'waiting') {
    return (
      <Card className="max-w-xl mx-auto bg-slate-950 text-white border-cyan-500/40 p-8 text-center space-y-5">
        <Pill tone="cyan">PRIVATE 1v1 BATTLE LOBBY</Pill>
        <h2 className="text-2xl font-display font-extrabold">Awaiting Rival Commander...</h2>
        <p className="text-xs sm:text-sm text-slate-400">
          Share this Private Room Code with your opponent. Battle begins automatically with a 3-2-1 countdown once they join!
        </p>
        <div className="p-4 rounded-2xl bg-slate-900 border border-cyan-400/50 inline-flex items-center gap-3">
          <span
            data-testid="ct-private-room-code"
            className="text-3xl font-mono font-extrabold tracking-widest text-cyan-300"
          >
            {match.roomCode}
          </span>
          <Button size="xs" variant="secondary" icon={copiedCode ? Check : Copy} onClick={handleCopyRoomCode}>
            {copiedCode ? 'Copied' : 'Copy'}
          </Button>
        </div>
        <div className="pt-2">
          <Button variant="outline" size="sm" onClick={onForfeit}>
            Cancel Room
          </Button>
        </div>
      </Card>
    );
  }

  const tank1 = tanks[1] || { username: 'Player 1', hp: 100, maxHp: 100 };
  const tank2 = tanks[2] || { username: 'Player 2', hp: 100, maxHp: 100 };
  const isCompleted = match.status === 'completed';
  const didWin = match.winnerUid === currentUserUid;
  const rpDelta = match.ratingChanges?.[currentUserUid] || 0;

  return (
    <div data-testid="code-tanks-battle-arena" className="space-y-4">
      {/* Reconnection Banner */}
      {(connectionStatus === 'reconnecting' || (opponentTank && !opponentTank.connected)) && (
        <div className="p-3 rounded-xl bg-amber-500/15 border border-amber-400/40 text-xs font-mono text-amber-200 flex items-center justify-between">
          <span className="flex items-center gap-2">
            <WifiOff className="w-4 h-4 text-amber-300" />
            {connectionStatus === 'reconnecting'
              ? 'Connection interrupted — Reconnecting to Battle Server...'
              : `Opponent @${opponentTank.username} connection unstable — awaiting reconnect...`}
          </span>
        </div>
      )}

      {/* =====================================================================
          1. TOP SECTION: Player 1 HUD & Cyan HP | Timer | Player 2 HUD & Red HP
         ===================================================================== */}
      <header className="rounded-2xl bg-[#060A17] border border-slate-800 p-3.5 sm:p-4 text-white shadow-xl">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
          {/* Player 1 (Left — Neon Cyan / Electric Blue) */}
          <div className="md:col-span-5 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <ProfileAvatar profile={tank1} size="sm" shape="circle" ring />
                <div className="min-w-0">
                  <p className="text-xs sm:text-sm font-display font-extrabold text-cyan-300 truncate">
                    @{tank1.username} {tank1.uid === currentUserUid ? '(YOU)' : ''}
                  </p>
                  <p className="text-[10px] font-mono text-slate-400">
                    HITS: {tank1.shotsHit || 0}
                  </p>
                </div>
              </div>
              <span
                data-testid="tank-1-hp-label"
                className="font-mono text-sm font-extrabold text-cyan-300"
              >
                {tank1.hp}/{tank1.maxHp || 100} HP
              </span>
            </div>
            <div className="h-3.5 w-full rounded-full bg-slate-900 border border-cyan-500/40 overflow-hidden p-0.5">
              <div
                className="h-full rounded-full bg-gradient-to-r from-blue-500 via-cyan-400 to-cyan-200 shadow-[0_0_14px_rgba(6,182,212,0.8)] transition-all duration-300"
                style={{ width: `${Math.max(0, Math.min(100, tank1.hp))}%` }}
              />
            </div>
          </div>

          {/* Center Match Timer & Controls */}
          <div className="md:col-span-2 flex md:flex-col items-center justify-between md:justify-center gap-1.5">
            <div
              data-testid="ct-match-timer"
              className="px-3.5 py-1.5 rounded-xl bg-slate-900 border border-slate-700 font-mono text-sm font-extrabold text-white inline-flex items-center gap-1.5"
            >
              <Clock className="w-3.5 h-3.5 text-cyan-300" />
              {formatEscapeCountdown(remainingMs)}
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={onToggleMute}
                aria-label={muted ? 'Unmute combat audio' : 'Mute combat audio'}
                className="p-1.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 hover:text-white"
              >
                {muted ? <VolumeX className="w-3.5 h-3.5 text-rose-400" /> : <Volume2 className="w-3.5 h-3.5 text-cyan-300" />}
              </button>
              {!isCompleted && (
                <button
                  type="button"
                  onClick={onForfeit}
                  title="Leave / Forfeit Battle"
                  className="px-2 py-1 rounded-lg bg-slate-900 border border-slate-800 text-[10px] font-mono text-rose-300 hover:border-rose-500/50 inline-flex items-center gap-1"
                >
                  <LogOut className="w-3 h-3" /> Leave
                </button>
              )}
            </div>
          </div>

          {/* Player 2 (Right — Neon Red / Orange) */}
          <div className="md:col-span-5 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span
                data-testid="tank-2-hp-label"
                className="font-mono text-sm font-extrabold text-orange-400"
              >
                {tank2.hp}/{tank2.maxHp || 100} HP
              </span>
              <div className="flex items-center gap-2.5 min-w-0 text-right">
                <div className="min-w-0">
                  <p className="text-xs sm:text-sm font-display font-extrabold text-rose-400 truncate">
                    @{tank2.username} {tank2.uid === currentUserUid ? '(YOU)' : ''}
                  </p>
                  <p className="text-[10px] font-mono text-slate-400">
                    HITS: {tank2.shotsHit || 0}
                  </p>
                </div>
                <ProfileAvatar profile={tank2} size="sm" shape="circle" ring />
              </div>
            </div>
            <div className="h-3.5 w-full rounded-full bg-slate-900 border border-rose-500/40 overflow-hidden p-0.5">
              <div
                className="h-full rounded-full bg-gradient-to-r from-rose-600 via-orange-500 to-amber-300 shadow-[0_0_14px_rgba(244,63,94,0.8)] transition-all duration-300 ml-auto"
                style={{ width: `${Math.max(0, Math.min(100, tank2.hp))}%` }}
              />
            </div>
          </div>
        </div>
      </header>

      {/* =====================================================================
          2. CENTER SECTION: Two Futuristic Tanks, Projectiles & Explosions
         ===================================================================== */}
      <TankBattleCanvas match={match} tanks={tanks} />

      {/* =====================================================================
          VICTORY / DEFEAT MATCH RESULT PANEL (When Tank HP hits 0 or Timer Ends)
         ===================================================================== */}
      {isCompleted ? (
        <Card
          data-testid="code-tanks-result-screen"
          className={`p-6 sm:p-8 text-center text-white space-y-5 border-2 ${
            didWin
              ? 'bg-gradient-to-b from-slate-950 via-emerald-950/60 to-slate-950 border-emerald-400/60'
              : 'bg-gradient-to-b from-slate-950 via-rose-950/50 to-slate-950 border-rose-500/50'
          }`}
        >
          <div className="w-16 h-16 mx-auto rounded-2xl bg-slate-900 border border-slate-700 flex items-center justify-center">
            {didWin ? (
              <Trophy className="w-9 h-9 text-amber-300" />
            ) : (
              <ShieldAlert className="w-9 h-9 text-rose-400" />
            )}
          </div>

          <div className="space-y-1.5">
            <Pill tone={didWin ? 'emerald' : match.isDraw ? 'amber' : 'rose'}>
              {match.isDraw ? 'ARENA DRAW' : didWin ? 'VICTORY ACHIEVED' : 'TANK DESTROYED'}
            </Pill>
            <h2 className="text-3xl sm:text-4xl font-display font-extrabold">
              {match.isDraw ? 'STALEMATE!' : didWin ? 'VICTORY!' : 'DEFEAT'}
            </h2>
            <p className="text-sm text-slate-300">
              {didWin
                ? 'Your algorithms pierced enemy armor and destroyed the opposing tank!'
                : match.isDraw
                ? 'Both commanders matched armor integrity when the clock expired.'
                : 'Enemy firepower breached your hull first. Study the edge cases and strike back!'}
            </p>
            {rpDelta !== 0 && (
              <p className="text-sm font-mono font-extrabold text-amber-300 pt-1">
                RANKING POINTS: {rpDelta > 0 ? `+${rpDelta}` : rpDelta} RP
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Button
              size="lg"
              variant="cyan"
              icon={RotateCcw}
              data-testid="ct-rematch-btn"
              disabled={Boolean(selfTank.rematchRequested && match.mode !== 'practice')}
              onClick={onRequestRematch}
            >
              {selfTank.rematchRequested && match.mode !== 'practice'
                ? 'Rematch Requested — Waiting for Opponent...'
                : 'REMATCH'}
            </Button>
            <Button size="lg" variant="secondary" onClick={onReturnToLobby}>
              RETURN TO LOBBY
            </Button>
          </div>
        </Card>
      ) : (
        /* =====================================================================
            3. BOTTOM SECTION: Coding Challenge + Integrated Monaco Editor + Output
           ===================================================================== */
        challenge && (
          <div className="grid lg:grid-cols-12 gap-4 items-stretch">
            {/* Left: Shared Coding Challenge Specification */}
            <Card className="lg:col-span-5 bg-[#070C1A] text-white border-slate-800 p-4 sm:p-5 space-y-3.5 flex flex-col justify-between">
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Pill
                    tone={
                      challenge.difficulty === 'hard'
                        ? 'rose'
                        : challenge.difficulty === 'medium'
                        ? 'amber'
                        : 'emerald'
                    }
                  >
                    {String(challenge.difficulty || 'easy').toUpperCase()} TARGET
                  </Pill>
                  <span className="text-[11px] font-mono text-cyan-300 font-bold">
                    {challenge.publicTestCount} SAMPLE + {challenge.hiddenTestCount} HIDDEN TESTS
                  </span>
                </div>

                <h3
                  data-testid="ct-challenge-title"
                  className="text-lg font-display font-extrabold text-white"
                >
                  {challenge.title}
                </h3>

                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                  {challenge.description}
                </p>

                <div className="space-y-2 text-xs">
                  <div className="p-2.5 rounded-xl bg-slate-900/90 border border-slate-800">
                    <span className="font-mono font-bold text-cyan-300 block">INPUT FORMAT</span>
                    <span className="text-slate-300">{challenge.inputFormat}</span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-900/90 border border-slate-800">
                    <span className="font-mono font-bold text-cyan-300 block">OUTPUT FORMAT</span>
                    <span className="text-slate-300">{challenge.outputFormat}</span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-900/90 border border-slate-800">
                    <span className="font-mono font-bold text-amber-300 block">CONSTRAINTS</span>
                    <span className="font-mono text-slate-300">{challenge.constraints}</span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5 pt-2">
                <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800">
                  <span className="text-[10px] font-mono font-bold text-slate-400 block mb-1">
                    SAMPLE INPUT
                  </span>
                  <pre className="text-xs font-mono text-cyan-200 whitespace-pre-wrap">
                    {challenge.sampleInput}
                  </pre>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800">
                  <span className="text-[10px] font-mono font-bold text-slate-400 block mb-1">
                    SAMPLE OUTPUT
                  </span>
                  <pre className="text-xs font-mono text-emerald-300 whitespace-pre-wrap">
                    {challenge.sampleOutput}
                  </pre>
                </div>
              </div>
            </Card>

            {/* Right: Integrated Monaco Editor + Run/Submit Fire Controls + Output/Test Cases */}
            <Card className="lg:col-span-7 bg-[#070C1A] text-white border-slate-800 p-4 sm:p-5 space-y-3.5">
              {/* Editor Toolbar */}
              <div className="flex flex-wrap items-center justify-between gap-2.5">
                <select
                  aria-label="Select Battle Programming Language"
                  data-testid="ct-language-select"
                  value={language}
                  onChange={(e) => setLanguage(e.target.value)}
                  className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs font-mono font-bold text-white"
                >
                  {EDITOR_LANGUAGES.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.label}
                    </option>
                  ))}
                </select>

                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    size="sm"
                    variant="secondary"
                    icon={runningCode ? Loader2 : Play}
                    disabled={runningCode || submittingCode || match.status === 'countdown'}
                    data-testid="ct-run-code-btn"
                    onClick={() =>
                      onRunCode({
                        language,
                        sourceCode: currentCode,
                        stdin: customStdin,
                      })
                    }
                    className="bg-slate-900 text-white border-slate-700"
                  >
                    {runningCode ? 'Running...' : 'Run Code'}
                  </Button>

                  <Button
                    size="sm"
                    variant="cyan"
                    icon={submittingCode ? Loader2 : Crosshair}
                    disabled={
                      submittingCode ||
                      runningCode ||
                      cooldownRemMs > 0 ||
                      match.status === 'countdown'
                    }
                    data-testid="ct-submit-fire-btn"
                    onClick={() =>
                      onSubmitSolution({
                        challengeId: challenge.id,
                        language,
                        sourceCode: currentCode,
                      })
                    }
                  >
                    {cooldownRemMs > 0
                      ? `Reloading (${(cooldownRemMs / 1000).toFixed(1)}s)`
                      : submittingCode
                      ? 'Evaluating & Aiming...'
                      : 'Submit Solution & Fire (-25 HP)'}
                  </Button>
                </div>
              </div>

              {/* Integrated Code Editor (Monaco in Browser, Accessible Textarea in Headless Tests) */}
              <div className="rounded-xl overflow-hidden border border-slate-800 bg-[#040711]">
                {isHeadlessTestEnv ? (
                  <textarea
                    aria-label="Code Tanks Solution Editor"
                    data-testid="ct-code-editor-textarea"
                    rows={11}
                    value={currentCode}
                    onChange={(e) =>
                      setCodeByChallengeAndLang((prev) => ({
                        ...prev,
                        [editorKey]: e.target.value,
                      }))
                    }
                    className="w-full p-3.5 bg-[#040711] text-xs font-mono text-cyan-100 focus:outline-none"
                  />
                ) : (
                  <Editor
                    height="250px"
                    theme="vs-dark"
                    language={
                      EDITOR_LANGUAGES.find((l) => l.id === language)?.monaco || 'javascript'
                    }
                    value={currentCode}
                    onChange={(val) =>
                      setCodeByChallengeAndLang((prev) => ({
                        ...prev,
                        [editorKey]: val ?? '',
                      }))
                    }
                    options={{
                      minimap: { enabled: false },
                      fontSize: 13,
                      fontFamily: 'JetBrains Mono, Fira Code, Consolas, monospace',
                      scrollBeyondLastLine: false,
                      automaticLayout: true,
                      padding: { top: 10, bottom: 10 },
                    }}
                  />
                )}
              </div>

              {/* Output & Test Case Verification Panel */}
              <div className="rounded-xl bg-slate-950 border border-slate-800 p-3.5 space-y-2.5">
                <div className="flex items-center justify-between text-[11px] font-mono text-slate-400">
                  <span className="font-bold uppercase text-cyan-300">
                    OUTPUT &amp; TEST CASE TELEMETRY
                  </span>
                  {submissionReport?.evaluation && (
                    <span>
                      Passed {submissionReport.evaluation.passedCount}/
                      {submissionReport.evaluation.totalCount} Tests
                    </span>
                  )}
                </div>

                {actionError && (
                  <p role="alert" className="text-xs text-rose-300 font-mono">
                    {actionError}
                  </p>
                )}

                {runOutput && (
                  <div className="text-xs font-mono space-y-1 bg-slate-900/90 p-2.5 rounded-lg border border-slate-800">
                    <p className="text-slate-400">
                      Run Status: <strong className="text-white">{runOutput.statusDescription || 'Executed'}</strong>
                    </p>
                    {runOutput.compileOutput && (
                      <pre className="text-rose-300 whitespace-pre-wrap">{runOutput.compileOutput}</pre>
                    )}
                    {runOutput.stderr && (
                      <pre className="text-amber-300 whitespace-pre-wrap">{runOutput.stderr}</pre>
                    )}
                    <pre data-testid="ct-run-stdout" className="text-emerald-300 whitespace-pre-wrap">
                      {runOutput.stdout || '(empty stdout)'}
                    </pre>
                  </div>
                )}

                {submissionReport && (
                  <div className="space-y-2">
                    {submissionReport.message && (
                      <p
                        className={`text-xs font-semibold ${
                          submissionReport.attackFired ? 'text-emerald-300' : 'text-amber-300'
                        }`}
                      >
                        {submissionReport.attackFired
                          ? `ALL TESTS PASSED — Plasma shell fired (-${submissionReport.damageDealt} HP)!`
                          : submissionReport.message}
                      </p>
                    )}

                    {submissionReport.evaluation?.compileError && (
                      <pre className="text-xs font-mono text-rose-300 bg-rose-950/40 p-2.5 rounded-lg whitespace-pre-wrap">
                        {submissionReport.evaluation.compileError}
                      </pre>
                    )}

                    {Array.isArray(submissionReport.evaluation?.testResults) && (
                      <div className="grid sm:grid-cols-2 gap-1.5">
                        {submissionReport.evaluation.testResults.map((tc) => (
                          <div
                            key={tc.id}
                            className={`px-2.5 py-1.5 rounded-lg border text-xs font-mono flex items-center justify-between ${
                              tc.passed
                                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-200'
                                : 'bg-rose-500/10 border-rose-500/30 text-rose-200'
                            }`}
                          >
                            <span className="flex items-center gap-1.5">
                              {tc.passed ? (
                                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                              ) : (
                                <XCircle className="w-3.5 h-3.5 text-rose-400" />
                              )}
                              {tc.label}
                            </span>
                            <span>{tc.statusDescription}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {!runOutput && !submissionReport && !actionError && (
                  <p className="text-xs text-slate-500 font-mono">
                    Click &ldquo;Run Code&rdquo; to test against Sample Input, or &ldquo;Submit Solution &amp; Fire&rdquo; to validate hidden test cases and launch a 25-HP attack.
                  </p>
                )}
              </div>
            </Card>
          </div>
        )
      )}
    </div>
  );
}
