import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  Clock,
  Bookmark,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  XCircle,
  Sparkles,
  RotateCcw,
  Trophy,
  CheckSquare,
  Square,
  Grid,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { AppShell } from '../components/layout/AppShell';
import { Button, Card, Pill, ProgressBar } from '../components/ui/DesignSystem';
import { MotionSection } from '../components/ui/MotionPrimitives';
import { INITIAL_LANGUAGES } from '../data/languages';
import { buildBalancedAssessmentPool } from '../data/curriculum/quizBankBuilder';
import { loadSandboxDB, saveSandboxDB } from '../services/backendService';
import { applyIdempotentXP, recordQualifyingStreakActivity, evaluateDailyMissions, evaluateAndUnlockBadges } from '../services/gameEngine';

const QUIZ_DURATION_MS = 45 * 60 * 1000; // Standardized 45-minute quiz timer
const MIN_QUIZ_QUESTIONS = 30;
const SESSION_PREFIX = 'codequest_quiz30_session_';

function formatClock(ms) {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export default function QuizArenaPage() {
  const { languageId = 'c' } = useParams();
  const { user, refreshSnapshot, pushToast, enqueueBadgeCelebrations } = useAuth();
  const langMeta = INITIAL_LANGUAGES.find((l) => l.id === languageId) || INITIAL_LANGUAGES[0];

  const storageKey = `${SESSION_PREFIX}${user?.uid || 'anon'}_${langMeta.id}`;

  // Build balanced 30-question pool strictly separating public questions from protected answer keys
  const assessment = useMemo(
    () =>
      buildBalancedAssessmentPool(langMeta.id, {
        targetCount: MIN_QUIZ_QUESTIONS,
        idPrefix: `quiz_${langMeta.id}`,
        marksPerQuestion: 2,
      }),
    [langMeta.id]
  );

  const questions = assessment.publicQuestions;
  const secretsById = assessment.secretsById;
  const maxScore = useMemo(
    () => questions.reduce((s, q) => s + Number(q.marks || 0), 0),
    [questions]
  );

  const [answers, setAnswers] = useState({});
  const [marked, setMarked] = useState([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [expiresAtMs, setExpiresAtMs] = useState(() => Date.now() + QUIZ_DURATION_MS);
  const [nowTick, setNowTick] = useState(Date.now());
  const [submittedResult, setSubmittedResult] = useState(null);
  const [mobilePaletteOpen, setMobilePaletteOpen] = useState(false);
  const autoSubmittedRef = useRef(false);

  // Restore saved session on reload/mount so refreshing never resets answers or 45-min timer
  useEffect(() => {
    autoSubmittedRef.current = false;
    setSubmittedResult(null);
    setCurrentIdx(0);
    setMobilePaletteOpen(false);
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        const saved = JSON.parse(raw);
        if (saved && saved.expiresAtMs && saved.expiresAtMs > Date.now() && !saved.completed) {
          setAnswers(saved.answers || {});
          setMarked(saved.marked || []);
          setExpiresAtMs(saved.expiresAtMs);
          return;
        }
      }
    } catch {
      // Ignore corrupt session
    }
    const freshExpiry = Date.now() + QUIZ_DURATION_MS;
    setAnswers({});
    setMarked([]);
    setExpiresAtMs(freshExpiry);
    try {
      localStorage.setItem(
        storageKey,
        JSON.stringify({ answers: {}, marked: [], expiresAtMs: freshExpiry, completed: false })
      );
    } catch {
      // Ignore quota
    }
  }, [storageKey]);

  const persistSession = useCallback(
    (nextAnswers, nextMarked, nextExpiry, completed = false) => {
      try {
        localStorage.setItem(
          storageKey,
          JSON.stringify({
            answers: nextAnswers,
            marked: nextMarked,
            expiresAtMs: nextExpiry,
            completed,
          })
        );
      } catch {
        // Ignore quota
      }
    },
    [storageKey]
  );

  const finalizeQuiz = useCallback(async () => {
    if (submittedResult) return;

    let totalScore = 0;
    let correct = 0;
    let incorrect = 0;
    let unanswered = 0;

    const review = questions.map((q) => {
      const sec = secretsById[q.id];
      const raw = answers[q.id];
      const attempted =
        q.type === 'multiple_select'
          ? Array.isArray(raw) && raw.length > 0
          : raw !== null && raw !== undefined && raw !== '';

      if (!attempted) {
        unanswered += 1;
        return { q, status: 'unanswered', earned: 0, sec, raw };
      }

      if (q.type === 'multiple_select') {
        const actual = Array.from(new Set(raw.map(Number))).sort((a, b) => a - b);
        const expected = Array.from(new Set((sec.correctIndices || []).map(Number))).sort((a, b) => a - b);
        const isExact =
          actual.length === expected.length && actual.every((v, i) => v === expected[i]);
        if (isExact) {
          correct += 1;
          totalScore += q.marks;
          return { q, status: 'correct', earned: q.marks, sec, raw };
        }
        incorrect += 1;
        return { q, status: 'incorrect', earned: 0, sec, raw };
      }

      const isCorrect = Number(raw) === Number(sec.correctIndex);
      if (isCorrect) {
        correct += 1;
        totalScore += q.marks;
        return { q, status: 'correct', earned: q.marks, sec, raw };
      }
      incorrect += 1;
      return { q, status: 'incorrect', earned: 0, sec, raw };
    });

    const attemptedCount = correct + incorrect;
    const accuracy = attemptedCount > 0 ? Math.round((correct / attemptedCount) * 100) : 0;
    const passed = maxScore > 0 && (totalScore / maxScore) * 100 >= 60;

    let xpAwarded = 0;
    if (user?.uid && passed) {
      const db = loadSandboxDB();
      const now = Date.now();
      const tx = applyIdempotentXP(db, {
        uid: user.uid,
        sourceType: 'comprehensive_quiz',
        sourceId: `quiz30_${langMeta.id}`,
        amount: 50,
        metadata: { languageId: langMeta.id, accuracy, totalScore },
        now,
      });
      xpAwarded = tx.awarded;
      recordQualifyingStreakActivity(db, { uid: user.uid, now });
      evaluateDailyMissions(db, { uid: user.uid, now });
      const badges = evaluateAndUnlockBadges(db, { uid: user.uid, now });
      saveSandboxDB(db);
      if (badges?.length) enqueueBadgeCelebrations(badges);
      await refreshSnapshot(user.uid);
      if (xpAwarded > 0) pushToast(`Quiz Passed! +${xpAwarded} Verified XP!`, 'xp');
    }

    persistSession(answers, marked, expiresAtMs, true);
    setSubmittedResult({
      totalScore,
      maxScore,
      correct,
      incorrect,
      unanswered,
      accuracy,
      passed,
      xpAwarded,
      review,
    });
  }, [
    submittedResult,
    questions,
    secretsById,
    answers,
    marked,
    expiresAtMs,
    maxScore,
    user?.uid,
    langMeta.id,
    persistSession,
    enqueueBadgeCelebrations,
    refreshSnapshot,
    pushToast,
  ]);

  useEffect(() => {
    if (submittedResult) return undefined;
    const id = setInterval(() => setNowTick(Date.now()), 1000);
    return () => clearInterval(id);
  }, [submittedResult]);

  const remainingMs = Math.max(0, expiresAtMs - nowTick);

  useEffect(() => {
    if (!submittedResult && remainingMs <= 0 && questions.length > 0 && !autoSubmittedRef.current) {
      autoSubmittedRef.current = true;
      finalizeQuiz();
    }
  }, [remainingMs, submittedResult, questions.length, finalizeQuiz]);

  const handleRestart = () => {
    const freshExpiry = Date.now() + QUIZ_DURATION_MS;
    autoSubmittedRef.current = false;
    setAnswers({});
    setMarked([]);
    setCurrentIdx(0);
    setExpiresAtMs(freshExpiry);
    setSubmittedResult(null);
    persistSession({}, [], freshExpiry, false);
  };

  const currentQ = questions[currentIdx];
  const reviewSet = new Set(marked);
  const answeredCount = questions.filter((q) => {
    const a = answers[q.id];
    return q.type === 'multiple_select' ? Array.isArray(a) && a.length > 0 : a !== undefined && a !== null;
  }).length;

  const setAnswer = (qId, val) => {
    const next = { ...answers, [qId]: val };
    setAnswers(next);
    persistSession(next, marked, expiresAtMs, false);
  };

  const toggleReview = (qId) => {
    const next = reviewSet.has(qId) ? marked.filter((id) => id !== qId) : [...marked, qId];
    setMarked(next);
    persistSession(answers, next, expiresAtMs, false);
  };

  return (
    <AppShell>
      <div className="space-y-5">
        {/* Header */}
        <MotionSection group={0} className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <Link
              to={`/learn?lang=${langMeta.id}`}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-quest-purple mb-1"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Back to {langMeta.name} Path
            </Link>
            <h1 className="text-2xl sm:text-3xl font-display font-extrabold text-slate-900 dark:text-white">
              {langMeta.icon} {langMeta.name} — {questions.length}-Question Timed Quiz
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
              Balanced Beginner → Intermediate → Advanced assessment • 45-minute timer with autosave &amp; recovery.
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            {!submittedResult && (
              <>
                <div
                  aria-label="Quiz timer"
                  className={`px-3.5 py-2 rounded-xl border font-mono font-extrabold text-sm flex items-center gap-1.5 ${
                    remainingMs < 5 * 60 * 1000
                      ? 'bg-rose-500/15 border-rose-500/40 text-rose-600 dark:text-rose-300'
                      : 'bg-white dark:bg-navy-900 border-slate-200 dark:border-slate-700'
                  }`}
                >
                  <Clock className="w-4 h-4 text-quest-purple dark:text-quest-cyanLight" />
                  <span>{formatClock(remainingMs)}</span>
                </div>
                <Button
                  size="xs"
                  variant="secondary"
                  icon={Grid}
                  onClick={() => setMobilePaletteOpen((o) => !o)}
                  className="lg:hidden"
                >
                  {answeredCount}/{questions.length}
                </Button>
                <Button variant="emerald" size="sm" onClick={finalizeQuiz}>
                  Submit Quiz
                </Button>
              </>
            )}
          </div>
        </MotionSection>

        {!submittedResult ? (
          <>
            {mobilePaletteOpen && (
              <Card className="lg:hidden p-4 cq-expand-panel">
                <div className="grid grid-cols-6 gap-1.5">
                  {questions.map((q, idx) => {
                    const ans = answers[q.id];
                    const hasAns = q.type === 'multiple_select' ? Array.isArray(ans) && ans.length > 0 : ans !== undefined && ans !== null;
                    return (
                      <button
                        key={q.id}
                        type="button"
                        onClick={() => {
                          setCurrentIdx(idx);
                          setMobilePaletteOpen(false);
                        }}
                        className={`h-9 rounded-lg text-xs font-mono font-bold border ${
                          idx === currentIdx
                            ? 'bg-quest-purple text-white border-quest-purple'
                            : reviewSet.has(q.id)
                            ? 'bg-amber-500/15 text-amber-600 border-amber-500'
                            : hasAns
                            ? 'bg-emerald-500/15 text-emerald-700 border-emerald-500'
                            : 'bg-slate-50 dark:bg-navy-800 border-slate-200 dark:border-slate-700'
                        }`}
                      >
                        {idx + 1}
                      </button>
                    );
                  })}
                </div>
              </Card>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              {/* Desktop Palette */}
              <aside className="hidden lg:block lg:col-span-3 sticky top-20">
                <Card className="p-4 space-y-4">
                  <div className="flex items-center justify-between text-xs font-bold uppercase text-slate-500">
                    <span>Questions</span>
                    <span className="font-mono">{answeredCount}/{questions.length}</span>
                  </div>
                  <ProgressBar value={answeredCount} max={Math.max(1, questions.length)} size="sm" />
                  <div className="grid grid-cols-5 gap-1.5">
                    {questions.map((q, idx) => {
                      const ans = answers[q.id];
                      const hasAns = q.type === 'multiple_select' ? Array.isArray(ans) && ans.length > 0 : ans !== undefined && ans !== null;
                      return (
                        <button
                          key={q.id}
                          type="button"
                          onClick={() => setCurrentIdx(idx)}
                          className={`cq-tap h-9 rounded-lg text-xs font-mono font-bold border ${
                            idx === currentIdx
                              ? 'bg-quest-purple text-white border-quest-purple'
                              : reviewSet.has(q.id)
                              ? 'bg-amber-500/15 text-amber-600 dark:text-amber-300 border-amber-500'
                              : hasAns
                              ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500'
                              : 'bg-slate-50 dark:bg-navy-800 border-slate-200 dark:border-slate-700'
                          }`}
                        >
                          {idx + 1}
                        </button>
                      );
                    })}
                  </div>
                </Card>
              </aside>

              {/* Question Panel */}
              {currentQ && (
                <section key={currentQ.id} className="lg:col-span-9 cq-motion-enter">
                  <Card className="p-5 sm:p-7 space-y-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <Pill tone="purple">Q{currentIdx + 1} of {questions.length}</Pill>
                        <Pill tone="cyan">{String(currentQ.stage || 'beginner').toUpperCase()}</Pill>
                        <Pill tone="slate">{currentQ.topic}</Pill>
                        <Pill tone="emerald">+{currentQ.marks} Marks</Pill>
                      </div>
                      {reviewSet.has(currentQ.id) && <Pill tone="amber">★ Marked for Review</Pill>}
                    </div>

                    <h2 className="text-base sm:text-lg font-display font-bold text-slate-900 dark:text-white leading-snug">
                      {currentQ.prompt}
                    </h2>

                    {currentQ.codeSnippet && (
                      <pre className="p-4 rounded-2xl bg-slate-950 text-slate-100 font-mono text-xs sm:text-sm overflow-x-auto border border-slate-800">
                        <code>{currentQ.codeSnippet}</code>
                      </pre>
                    )}

                    {currentQ.type === 'multiple_select' ? (
                      <div className="grid gap-2.5">
                        <p className="text-xs font-semibold text-quest-purple dark:text-quest-cyanLight">
                          Select all correct options:
                        </p>
                        {currentQ.options.map((opt, idx) => {
                          const arr = Array.isArray(answers[currentQ.id]) ? answers[currentQ.id] : [];
                          const selected = arr.includes(idx);
                          return (
                            <button
                              key={idx}
                              type="button"
                              role="checkbox"
                              aria-checked={selected}
                              onClick={() => {
                                const next = selected
                                  ? arr.filter((i) => i !== idx)
                                  : [...arr, idx].sort((a, b) => a - b);
                                setAnswer(currentQ.id, next);
                              }}
                              className={`cq-tap w-full text-left p-3.5 rounded-xl border-2 flex items-center gap-3 ${
                                selected
                                  ? 'border-quest-purple bg-quest-purple/15'
                                  : 'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-navy-800/70'
                              }`}
                            >
                              {selected ? (
                                <CheckSquare className="w-5 h-5 text-quest-purple shrink-0" />
                              ) : (
                                <Square className="w-5 h-5 text-slate-400 shrink-0" />
                              )}
                              <span className="text-sm">{opt}</span>
                            </button>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="grid gap-2.5">
                        {currentQ.options.map((opt, idx) => {
                          const selected = answers[currentQ.id] === idx;
                          return (
                            <button
                              key={idx}
                              type="button"
                              onClick={() => setAnswer(currentQ.id, idx)}
                              className={`cq-tap w-full text-left p-3.5 rounded-xl border-2 flex items-center gap-3 ${
                                selected
                                  ? 'border-quest-purple bg-quest-purple/15'
                                  : 'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-navy-800/70'
                              }`}
                            >
                              <span className="w-7 h-7 rounded-lg bg-slate-200 dark:bg-navy-900 font-mono text-xs font-bold flex items-center justify-center shrink-0">
                                {String.fromCharCode(65 + idx)}
                              </span>
                              <span className="text-sm">{opt}</span>
                            </button>
                          );
                        })}
                      </div>
                    )}

                    <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Button
                          variant="secondary"
                          size="sm"
                          icon={ArrowLeft}
                          disabled={currentIdx === 0}
                          onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                        >
                          Previous
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          icon={Bookmark}
                          onClick={() => toggleReview(currentQ.id)}
                        >
                          {reviewSet.has(currentQ.id) ? 'Unmark' : 'Mark for Review'}
                        </Button>
                      </div>

                      {currentIdx + 1 < questions.length ? (
                        <Button
                          size="sm"
                          onClick={() => setCurrentIdx((i) => Math.min(questions.length - 1, i + 1))}
                        >
                          Save &amp; Next <ArrowRight className="w-4 h-4" />
                        </Button>
                      ) : (
                        <Button variant="emerald" size="sm" onClick={finalizeQuiz}>
                          Finish &amp; Evaluate Quiz
                        </Button>
                      )}
                    </div>
                  </Card>
                </section>
              )}
            </div>
          </>
        ) : (
          /* Result & Answer Review */
          <div className="space-y-6">
            <Card glow className="p-7 text-center space-y-4">
              <div className="w-16 h-16 mx-auto rounded-2xl bg-gradient-to-br from-quest-purple to-quest-cyan text-white flex items-center justify-center">
                <Trophy className="w-8 h-8" />
              </div>
              <Pill tone={submittedResult.passed ? 'emerald' : 'amber'}>
                {submittedResult.passed ? 'QUIZ PASSED (60%+)' : 'KEEP PRACTICING'}
              </Pill>
              <h2 className="text-3xl font-display font-extrabold text-slate-900 dark:text-white">
                {submittedResult.totalScore} / {submittedResult.maxScore} Marks ({submittedResult.accuracy}% Accuracy)
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-400">
                {submittedResult.correct} Correct • {submittedResult.incorrect} Incorrect • {submittedResult.unanswered} Unanswered
                {submittedResult.xpAwarded > 0 ? ` • +${submittedResult.xpAwarded} Verified XP` : ''}
              </p>
              <div className="flex flex-wrap justify-center gap-3 pt-2">
                <Button icon={RotateCcw} onClick={handleRestart}>
                  Retake {questions.length}-Question Quiz
                </Button>
                <Link to={`/learn?lang=${langMeta.id}`}>
                  <Button variant="secondary" icon={Sparkles}>Return to {langMeta.name} Path</Button>
                </Link>
              </div>
            </Card>

            <div className="space-y-3">
              <h3 className="text-lg font-display font-extrabold text-slate-900 dark:text-white">
                Answer Review &amp; Official Explanations
              </h3>
              {submittedResult.review.map((item, idx) => (
                <Card key={item.q.id} className="p-4 space-y-2 text-xs sm:text-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Pill tone="purple">Q{idx + 1}</Pill>
                      <Pill
                        tone={
                          item.status === 'correct'
                            ? 'emerald'
                            : item.status === 'incorrect'
                            ? 'rose'
                            : 'slate'
                        }
                      >
                        {item.status === 'correct' ? (
                          <><CheckCircle2 className="w-3.5 h-3.5" /> Correct</>
                        ) : item.status === 'incorrect' ? (
                          <><XCircle className="w-3.5 h-3.5" /> Incorrect</>
                        ) : (
                          'Unanswered'
                        )}
                      </Pill>
                    </div>
                    <span className="font-mono font-bold">{item.earned}/{item.q.marks}</span>
                  </div>
                  <p className="font-bold text-slate-900 dark:text-white">{item.q.prompt}</p>
                  <p className="text-slate-600 dark:text-slate-300">{item.sec.explanation}</p>
                </Card>
              ))}
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
