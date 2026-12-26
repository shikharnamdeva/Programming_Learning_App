import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import Editor from '@monaco-editor/react';
import {
  Clock,
  Bookmark,
  ArrowLeft,
  ArrowRight,
  Send,
  Play,
  Terminal,
  CheckCircle2,
  AlertTriangle,
  Wifi,
  WifiOff,
  CheckSquare,
  Square,
  Grid,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { Button, Card, Modal, Pill } from '../components/ui/DesignSystem';
import { INITIAL_LANGUAGES } from '../data/languages';
import {
  startOrRecoverTournamentExam,
  autosaveTournamentExam,
  submitTournamentExam,
} from '../services/tournamentService';
import { runCodeOnTrustedBackend } from '../services/codeExecutionService';

function formatTimerClock(ms) {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  if (hrs > 0) {
    return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export default function TournamentExamPage() {
  const { tournamentId } = useParams();
  const navigate = useNavigate();
  const { user, refreshSnapshot, pushToast, enqueueBadgeCelebrations } = useAuth();
  const { theme } = useTheme();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [tournament, setTournament] = useState(null);
  const [expiresAtServerMs, setExpiresAtServerMs] = useState(0);
  const [clockOffsetMs, setClockOffsetMs] = useState(0);
  const [nowTick, setNowTick] = useState(Date.now());

  const [currentIdx, setCurrentIdx] = useState(0);
  const [draftAnswers, setDraftAnswers] = useState({});
  const [markedForReview, setMarkedForReview] = useState([]);
  const [questionTimeSpentSec, setQuestionTimeSpentSec] = useState({});
  const [autosaveStatus, setAutosaveStatus] = useState('synced'); // 'synced' | 'saving' | 'offline_buffered'
  const [mobilePaletteOpen, setMobilePaletteOpen] = useState(false);
  const [confirmSubmitOpen, setConfirmSubmitOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Coding question custom Run state
  const [customStdin, setCustomStdin] = useState('');
  const [runningCode, setRunningCode] = useState(false);
  const [runOutput, setRunOutput] = useState(null);

  const autoSubmitTriggeredRef = useRef(false);
  const activeQuestionIdRef = useRef(null);

  useEffect(() => {
    let active = true;
    async function bootSession() {
      if (!user?.uid || !tournamentId) return;
      setLoading(true);
      try {
        const res = await startOrRecoverTournamentExam({
          uid: user.uid,
          tournamentId,
        });
        if (!active) return;

        if (res.alreadySubmitted) {
          pushToast(
            res.autoFinalizedOnExpiry
              ? 'Your examination time expired and your saved answers were automatically finalized.'
              : 'You have already submitted this tournament.',
            'info'
          );
          navigate(`/tournaments/${tournamentId}/results`, { replace: true });
          return;
        }

        setTournament(res.tournament);
        setExpiresAtServerMs(res.session.expiresAtServerMs);
        setClockOffsetMs((res.serverNowMs || Date.now()) - Date.now());
        setDraftAnswers(res.session.draftAnswers || {});
        setMarkedForReview(res.session.markedForReview || []);
        setQuestionTimeSpentSec(res.session.questionTimeSpentSec || {});
        const firstCoding = res.tournament?.questions?.[0];
        if (firstCoding?.type === 'coding') {
          setCustomStdin(firstCoding.sampleInput || '');
        }
      } catch (err) {
        if (active) setError(err?.message || 'Unable to start examination session.');
      } finally {
        if (active) setLoading(false);
      }
    }
    bootSession();
    return () => {
      active = false;
    };
  }, [user?.uid, tournamentId, navigate, pushToast]);

  const questions = useMemo(() => tournament?.questions || [], [tournament]);
  const currentQuestion = questions[currentIdx] || null;

  useEffect(() => {
    activeQuestionIdRef.current = currentQuestion?.id || null;
    setRunOutput(null);
    if (currentQuestion?.type === 'coding') {
      setCustomStdin(currentQuestion.sampleInput || '');
    }
  }, [currentQuestion]);

  // 1-second server-calibrated timer + per-question time tracker
  useEffect(() => {
    if (!tournament || submitting) return undefined;
    const id = setInterval(() => {
      setNowTick(Date.now());
      const qId = activeQuestionIdRef.current;
      if (qId) {
        setQuestionTimeSpentSec((prev) => ({
          ...prev,
          [qId]: (Number(prev[qId]) || 0) + 1,
        }));
      }
    }, 1000);
    return () => clearInterval(id);
  }, [tournament, submitting]);

  const persistAutosave = useCallback(
    async (nextAnswers, nextReview, nextTimes) => {
      if (!user?.uid || !tournamentId || submitting) return;
      setAutosaveStatus('saving');
      try {
        const res = await autosaveTournamentExam({
          uid: user.uid,
          tournamentId,
          draftAnswers: nextAnswers,
          markedForReview: nextReview,
          questionTimeSpentSec: nextTimes,
        });
        if (res.alreadySubmitted) {
          navigate(`/tournaments/${tournamentId}/results`, { replace: true });
          return;
        }
        setAutosaveStatus('synced');
      } catch {
        setAutosaveStatus('offline_buffered');
      }
    },
    [user?.uid, tournamentId, submitting, navigate]
  );

  // Periodic background autosave every 10 seconds + online reconnect flush
  useEffect(() => {
    if (!tournament || submitting) return undefined;
    const interval = setInterval(() => {
      persistAutosave(draftAnswers, markedForReview, questionTimeSpentSec);
    }, 10000);
    const onOnline = () => persistAutosave(draftAnswers, markedForReview, questionTimeSpentSec);
    window.addEventListener('online', onOnline);
    return () => {
      clearInterval(interval);
      window.removeEventListener('online', onOnline);
    };
  }, [tournament, submitting, draftAnswers, markedForReview, questionTimeSpentSec, persistAutosave]);

  const handleFinalizeSubmission = useCallback(
    async (isAutoExpiry = false) => {
      if (!user?.uid || !tournamentId || submitting) return;
      setSubmitting(true);
      setConfirmSubmitOpen(false);
      try {
        const res = await submitTournamentExam({
          uid: user.uid,
          tournamentId,
          finalAnswers: draftAnswers,
          questionTimeSpentSec,
        });
        if (res.xpAwarded > 0) {
          pushToast(
            isAutoExpiry
              ? `Time Up! Exam finalized automatically (+${res.xpAwarded} Tournament XP).`
              : `Tournament Submitted! +${res.xpAwarded} Tournament XP verified!`,
            'xp'
          );
        } else {
          pushToast('Examination submitted and evaluated!', 'success');
        }
        if (res.badgesUnlocked?.length) {
          enqueueBadgeCelebrations(res.badgesUnlocked);
        }
        await refreshSnapshot(user.uid);
        navigate(`/tournaments/${tournamentId}/results`, { replace: true });
      } catch (err) {
        pushToast(err?.message || 'Submission encountered an error; please retry.', 'warning');
        setSubmitting(false);
      }
    },
    [
      user?.uid,
      tournamentId,
      submitting,
      draftAnswers,
      questionTimeSpentSec,
      pushToast,
      enqueueBadgeCelebrations,
      refreshSnapshot,
      navigate,
    ]
  );

  const calibratedNowMs = nowTick + clockOffsetMs;
  const remainingMs = expiresAtServerMs > 0 ? Math.max(0, expiresAtServerMs - calibratedNowMs) : 0;

  // Automatic finalization when server-calibrated timer reaches 0
  useEffect(() => {
    if (
      tournament &&
      expiresAtServerMs > 0 &&
      remainingMs <= 0 &&
      !autoSubmitTriggeredRef.current &&
      !submitting
    ) {
      autoSubmitTriggeredRef.current = true;
      handleFinalizeSubmission(true);
    }
  }, [tournament, expiresAtServerMs, remainingMs, submitting, handleFinalizeSubmission]);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-navy-950 flex items-center justify-center p-6">
        <Card className="p-8 max-w-md w-full text-center space-y-2">
          <p className="font-display font-bold text-slate-900 dark:text-white">
            Synchronizing Authoritative Examination Clock...
          </p>
          <p className="text-xs text-slate-500">Restoring saved answers and isolated workspace.</p>
        </Card>
      </div>
    );
  }

  if (error || !tournament) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-navy-950 flex items-center justify-center p-6">
        <Card className="p-8 max-w-md w-full text-center space-y-4">
          <AlertTriangle className="w-10 h-10 text-amber-500 mx-auto" />
          <h1 className="text-lg font-display font-bold text-slate-900 dark:text-white">
            Cannot Enter Examination
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">{error}</p>
          <Link to="/tournaments">
            <Button>Return to Weekly Coding Arena</Button>
          </Link>
        </Card>
      </div>
    );
  }

  const langMeta =
    INITIAL_LANGUAGES.find((l) => l.id === tournament.languageId) || INITIAL_LANGUAGES[0];

  const isQuestionAnswered = (q) => {
    const ans = draftAnswers[q.id];
    if (ans === null || ans === undefined) return false;
    if (q.type === 'multiple_select') return Array.isArray(ans) && ans.length > 0;
    if (q.type === 'coding') {
      if (typeof ans === 'string') return ans.trim().length > 0;
      return Boolean(ans?.touched && ans?.code?.trim().length > 0);
    }
    return typeof ans === 'number' || (typeof ans === 'string' && ans.trim().length > 0);
  };

  const answeredCount = questions.filter(isQuestionAnswered).length;
  const unansweredCount = questions.length - answeredCount;
  const reviewSet = new Set(markedForReview);

  const updateCurrentAnswer = (val) => {
    if (!currentQuestion) return;
    const next = { ...draftAnswers, [currentQuestion.id]: val };
    setDraftAnswers(next);
    persistAutosave(next, markedForReview, questionTimeSpentSec);
  };

  const toggleMarkForReview = () => {
    if (!currentQuestion) return;
    const next = reviewSet.has(currentQuestion.id)
      ? markedForReview.filter((id) => id !== currentQuestion.id)
      : [...markedForReview, currentQuestion.id];
    setMarkedForReview(next);
    persistAutosave(draftAnswers, next, questionTimeSpentSec);
  };

  const handleSaveAndNext = () => {
    persistAutosave(draftAnswers, markedForReview, questionTimeSpentSec);
    if (currentIdx + 1 < questions.length) {
      setCurrentIdx((i) => i + 1);
    } else {
      setConfirmSubmitOpen(true);
    }
  };

  const handleRunCodingDraft = async () => {
    if (!currentQuestion || currentQuestion.type !== 'coding') return;
    const raw = draftAnswers[currentQuestion.id];
    const sourceCode = typeof raw === 'string' ? raw : raw?.code || currentQuestion.starterCode || '';
    setRunningCode(true);
    try {
      const out = await runCodeOnTrustedBackend({
        language: tournament.languageId,
        sourceCode,
        stdin: customStdin,
      });
      setRunOutput(out);
    } catch (err) {
      setRunOutput({ configured: true, error: err?.message || 'Execution failed.' });
    } finally {
      setRunningCode(false);
    }
  };

  const isLowTime = remainingMs < 5 * 60 * 1000;

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-navy-950 text-slate-900 dark:text-slate-100 flex flex-col">
      {/* Distraction-Free Sticky Examination Header */}
      <header className="sticky top-0 z-30 glass-panel border-b border-slate-200 dark:border-slate-800 px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <Link
            to="/tournaments"
            className="text-xs font-semibold text-slate-500 hover:text-quest-purple shrink-0"
          >
            ← Arena
          </Link>
          <div className="min-w-0">
            <h1 className="text-sm sm:text-base font-display font-extrabold truncate">
              {tournament.title}
            </h1>
            <p className="text-[11px] text-slate-500 hidden sm:block">
              {langMeta.icon} {langMeta.name} • Max {tournament.maxScore} pts
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <Pill tone={autosaveStatus === 'offline_buffered' ? 'amber' : 'emerald'} className="hidden sm:inline-flex">
            {autosaveStatus === 'offline_buffered' ? (
              <>
                <WifiOff className="w-3 h-3" /> Offline Buffered
              </>
            ) : (
              <>
                <Wifi className="w-3 h-3" /> {autosaveStatus === 'saving' ? 'Saving...' : 'Autosaved'}
              </>
            )}
          </Pill>

          {/* Server-Authoritative Countdown Clock (No distracting bounce animation!) */}
          <div
            aria-label="Remaining examination time"
            className={`px-3 py-1.5 rounded-xl border font-mono font-extrabold text-sm flex items-center gap-1.5 ${
              isLowTime
                ? 'bg-rose-500/15 border-rose-500/40 text-rose-600 dark:text-rose-300'
                : 'bg-slate-100 dark:bg-navy-800 border-slate-200 dark:border-slate-700'
            }`}
          >
            <Clock className="w-4 h-4 text-quest-purple dark:text-quest-cyanLight" />
            <span>{formatTimerClock(remainingMs)}</span>
          </div>

          <Button
            size="xs"
            variant="secondary"
            icon={Grid}
            onClick={() => setMobilePaletteOpen((o) => !o)}
            className="lg:hidden"
          >
            {currentIdx + 1}/{questions.length}
          </Button>

          <Button
            size="sm"
            variant="emerald"
            icon={Send}
            disabled={submitting}
            onClick={() => setConfirmSubmitOpen(true)}
          >
            Submit Test
          </Button>
        </div>
      </header>

      {/* Mobile Compact Question Palette */}
      {mobilePaletteOpen && (
        <div className="lg:hidden p-4 glass-panel border-b border-slate-200 dark:border-slate-800 cq-expand-panel space-y-3">
          <div className="flex flex-wrap gap-2">
            {questions.map((q, idx) => {
              const answered = isQuestionAnswered(q);
              const flagged = reviewSet.has(q.id);
              const active = idx === currentIdx;
              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => {
                    setCurrentIdx(idx);
                    setMobilePaletteOpen(false);
                  }}
                  className={`cq-tap w-10 h-10 rounded-xl font-mono text-xs font-bold border-2 ${
                    active
                      ? 'border-quest-purple bg-quest-purple text-white'
                      : flagged
                      ? 'border-amber-500 bg-amber-500/15 text-amber-600 dark:text-amber-300'
                      : answered
                      ? 'border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                      : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-900'
                  }`}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Main 3-Zone Desktop / Responsive Exam Workspace */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT: Question Navigation Palette (Desktop) */}
        <aside className="hidden lg:block lg:col-span-3 sticky top-20 space-y-4">
          <Card className="p-4 space-y-4">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Question Navigation
            </h2>

            <div className="grid grid-cols-5 gap-1.5">
              {questions.map((q, idx) => {
                const answered = isQuestionAnswered(q);
                const flagged = reviewSet.has(q.id);
                const active = idx === currentIdx;
                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => setCurrentIdx(idx)}
                    aria-label={`Jump to question ${idx + 1}`}
                    className={`cq-tap h-10 rounded-xl font-mono text-xs font-bold border-2 ${
                      active
                        ? 'border-quest-purple bg-quest-purple text-white shadow-glow-purple'
                        : flagged
                        ? 'border-amber-500 bg-amber-500/15 text-amber-700 dark:text-amber-300'
                        : answered
                        ? 'border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                        : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-navy-800'
                    }`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>

            <div className="space-y-1.5 pt-2 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-400">
              <div className="flex justify-between">
                <span>Answered</span>
                <strong className="text-emerald-500">{answeredCount}</strong>
              </div>
              <div className="flex justify-between">
                <span>Unanswered</span>
                <strong>{unansweredCount}</strong>
              </div>
              <div className="flex justify-between">
                <span>Marked for Review</span>
                <strong className="text-amber-500">{markedForReview.length}</strong>
              </div>
            </div>
          </Card>
        </aside>

        {/* CENTER / RIGHT: Active Question & Editor Workspace */}
        {currentQuestion && (
          <section key={currentQuestion.id} className="lg:col-span-9 space-y-5 cq-motion-enter">
            <Card className="p-5 sm:p-7 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <Pill tone="purple">
                    Question {currentIdx + 1} of {questions.length}
                  </Pill>
                  <Pill tone="cyan">{currentQuestion.topic || 'Core'}</Pill>
                  <Pill tone="emerald">+{currentQuestion.marks} Marks</Pill>
                  {tournament.negativeMarking > 0 && currentQuestion.type !== 'coding' && (
                    <Pill tone="rose">
                      -{(currentQuestion.marks * tournament.negativeMarking).toFixed(2)} Wrong
                    </Pill>
                  )}
                </div>

                {reviewSet.has(currentQuestion.id) && (
                  <Pill tone="amber">★ Marked for Review</Pill>
                )}
              </div>

              <h2 className="text-lg sm:text-xl font-display font-bold leading-snug">
                {currentQuestion.prompt}
              </h2>

              {currentQuestion.codeSnippet && (
                <pre className="p-4 rounded-2xl bg-slate-950 text-slate-100 font-mono text-xs sm:text-sm overflow-x-auto border border-slate-800">
                  <code>{currentQuestion.codeSnippet}</code>
                </pre>
              )}

              {/* Objective Single-Choice (MCQ / Predict Output) */}
              {['mcq', 'predict_output'].includes(currentQuestion.type) && (
                <div className="grid gap-2.5">
                  {(currentQuestion.options || []).map((opt, idx) => {
                    const selected = draftAnswers[currentQuestion.id] === idx;
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => updateCurrentAnswer(idx)}
                        className={`cq-tap w-full text-left p-3.5 sm:p-4 rounded-xl border-2 flex items-center gap-3 ${
                          selected
                            ? 'border-quest-purple bg-quest-purple/15 ring-2 ring-quest-purple/30'
                            : 'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-navy-800/70 hover:border-quest-purple/50'
                        }`}
                      >
                        <span className="w-7 h-7 rounded-lg bg-slate-200/80 dark:bg-navy-900 font-mono text-xs font-bold flex items-center justify-center shrink-0">
                          {String.fromCharCode(65 + idx)}
                        </span>
                        <span className="text-sm font-medium">{opt}</span>
                      </button>
                    );
                  })}
                  {draftAnswers[currentQuestion.id] !== undefined && (
                    <button
                      type="button"
                      onClick={() => updateCurrentAnswer(null)}
                      className="text-xs text-slate-500 hover:text-rose-500 justify-self-start"
                    >
                      Clear selection
                    </button>
                  )}
                </div>
              )}

              {/* Multiple-Select Question */}
              {currentQuestion.type === 'multiple_select' && (
                <div className="space-y-2.5">
                  <p className="text-xs font-semibold text-quest-purple dark:text-quest-cyanLight">
                    Select ALL correct options:
                  </p>
                  <div className="grid gap-2.5">
                    {(currentQuestion.options || []).map((opt, idx) => {
                      const arr = Array.isArray(draftAnswers[currentQuestion.id])
                        ? draftAnswers[currentQuestion.id]
                        : [];
                      const selected = arr.includes(idx);
                      return (
                        <button
                          key={idx}
                          type="button"
                          role="checkbox"
                          aria-checked={selected}
                          onClick={() => {
                            const nextArr = selected
                              ? arr.filter((i) => i !== idx)
                              : [...arr, idx].sort((a, b) => a - b);
                            updateCurrentAnswer(nextArr);
                          }}
                          className={`cq-tap w-full text-left p-3.5 sm:p-4 rounded-xl border-2 flex items-center gap-3 ${
                            selected
                              ? 'border-quest-purple bg-quest-purple/15 ring-2 ring-quest-purple/30'
                              : 'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-navy-800/70 hover:border-quest-purple/50'
                          }`}
                        >
                          {selected ? (
                            <CheckSquare className="w-5 h-5 text-quest-purple dark:text-quest-cyanLight shrink-0" />
                          ) : (
                            <Square className="w-5 h-5 text-slate-400 shrink-0" />
                          )}
                          <span className="text-sm font-medium">{opt}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Coding Problem with Real Monaco Editor + Isolated Execution Run */}
              {currentQuestion.type === 'coding' && (
                <div className="space-y-4">
                  <div className="grid sm:grid-cols-2 gap-3 text-xs font-mono">
                    <div className="p-3 rounded-xl bg-slate-100 dark:bg-navy-800">
                      <span className="text-slate-500 block mb-1">Sample Input:</span>
                      <pre className="whitespace-pre-wrap">{currentQuestion.sampleInput || '(none)'}</pre>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-100 dark:bg-navy-800">
                      <span className="text-slate-500 block mb-1">Sample Expected Output:</span>
                      <pre className="whitespace-pre-wrap">{currentQuestion.sampleOutput || '(none)'}</pre>
                    </div>
                  </div>

                  <div className="rounded-2xl overflow-hidden border border-slate-300 dark:border-slate-700">
                    <div className="px-4 py-2.5 bg-slate-100 dark:bg-navy-900 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                      <span className="text-xs font-mono font-bold flex items-center gap-1.5">
                        <Terminal className="w-4 h-4 text-quest-cyan" />
                        {langMeta.name} Solution Editor
                      </span>
                      <Button
                        size="xs"
                        variant="secondary"
                        icon={Play}
                        disabled={runningCode}
                        onClick={handleRunCodingDraft}
                      >
                        {runningCode ? 'Running...' : 'Run Against Input'}
                      </Button>
                    </div>

                    <div className="h-[340px] w-full">
                      <Editor
                        height="100%"
                        language={langMeta.monacoLanguage}
                        theme={theme === 'dark' ? 'vs-dark' : 'light'}
                        value={
                          typeof draftAnswers[currentQuestion.id] === 'string'
                            ? draftAnswers[currentQuestion.id]
                            : draftAnswers[currentQuestion.id]?.code ??
                              currentQuestion.starterCode ??
                              ''
                        }
                        onChange={(val) =>
                          updateCurrentAnswer({ code: val ?? '', touched: true })
                        }
                        options={{
                          minimap: { enabled: false },
                          fontSize: 13,
                          automaticLayout: true,
                          scrollBeyondLastLine: false,
                          tabSize: 4,
                        }}
                      />
                    </div>
                  </div>

                  <div className="grid sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-500 mb-1">
                        Custom Test Input (stdin)
                      </label>
                      <textarea
                        rows={3}
                        value={customStdin}
                        onChange={(e) => setCustomStdin(e.target.value)}
                        className="w-full p-2.5 rounded-xl bg-slate-50 dark:bg-navy-800 border border-slate-300 dark:border-slate-700 font-mono text-xs"
                      />
                    </div>
                    <div>
                      <span className="block text-xs font-bold text-slate-500 mb-1">
                        Execution Console
                      </span>
                      <div className="p-2.5 rounded-xl bg-slate-950 text-emerald-300 border border-slate-800 font-mono text-xs min-h-[76px] whitespace-pre-wrap">
                        {!runOutput
                          ? 'Click "Run Against Input" to test stdout/compile errors. Hidden tests run on final submission.'
                          : runOutput.configured === false
                          ? `[Execution Worker Notice] ${runOutput.message}`
                          : runOutput.error
                          ? runOutput.error
                          : runOutput.compileOutput || runOutput.stderr || runOutput.stdout || '(empty output)'}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Bottom Exam Navigation Controls (Module 2.3) */}
              <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    icon={ArrowLeft}
                    disabled={currentIdx === 0}
                    onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                  >
                    Previous Question
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    icon={Bookmark}
                    onClick={toggleMarkForReview}
                  >
                    {reviewSet.has(currentQuestion.id) ? 'Unmark Review' : 'Mark for Review'}
                  </Button>
                </div>

                <Button variant="primary" size="sm" onClick={handleSaveAndNext}>
                  {currentIdx + 1 < questions.length ? 'Save and Next' : 'Review & Submit'}
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </div>
            </Card>
          </section>
        )}
      </main>

      {/* Final Submission Confirmation Modal */}
      <Modal
        open={confirmSubmitOpen}
        onClose={() => setConfirmSubmitOpen(false)}
        title="Finalize & Submit Tournament Examination?"
        maxWidth="max-w-md"
      >
        <div className="space-y-4 text-xs sm:text-sm">
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30">
              <p className="text-xs text-slate-500">Answered</p>
              <p className="text-lg font-display font-extrabold text-emerald-500">{answeredCount}</p>
            </div>
            <div className="p-3 rounded-xl bg-slate-100 dark:bg-navy-800 border border-slate-200 dark:border-slate-700">
              <p className="text-xs text-slate-500">Unanswered</p>
              <p className="text-lg font-display font-extrabold">{unansweredCount}</p>
            </div>
            <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30">
              <p className="text-xs text-slate-500">For Review</p>
              <p className="text-lg font-display font-extrabold text-amber-500">
                {markedForReview.length}
              </p>
            </div>
          </div>

          <p className="text-xs text-slate-600 dark:text-slate-400">
            Once submitted, answers are locked and routed through the backend evaluation queue. Duplicate submissions are prevented.
          </p>

          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setConfirmSubmitOpen(false)}>
              Return to Exam
            </Button>
            <Button
              variant="emerald"
              icon={CheckCircle2}
              disabled={submitting}
              onClick={() => handleFinalizeSubmission(false)}
            >
              {submitting ? 'Submitting...' : 'Confirm Final Submit'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
