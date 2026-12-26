import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  HelpCircle,
  Sparkles,
  CheckCircle2,
  XCircle,
  RotateCcw,
  Terminal,
  Bot,
  Flag,
  Lock,
  Trophy,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { AppShell } from '../components/layout/AppShell';
import { Button, Card, Modal, Pill, ProgressBar } from '../components/ui/DesignSystem';
import { QuestionRenderer } from '../components/quiz/QuestionWidgets';
import { QUESTION_TYPE_LABELS, XP_REWARDS, LEVEL_PASS_THRESHOLD } from '../lib/constants';
import { getLevelById, getPublishedLevelsForLanguage } from '../data/curriculum';
import { isLevelUnlocked, buildTransactionId } from '../services/gameEngine';
import {
  submitVerifiedQuestionAnswer,
  submitVerifiedLevelCompletion,
  submitQuestionReport,
} from '../services/backendService';
import { requestAiTutorHelp } from '../services/aiTutorService';

export default function LessonPage() {
  const { languageId = 'c', levelId } = useParams();
  const navigate = useNavigate();
  const { user, snapshot, refreshSnapshot, pushToast, enqueueBadgeCelebrations } = useAuth();

  // Dynamically resolve ALL published levels across EVERY unit of `languageId` (zero single-unit hardcoding!)
  const orderedCourseLevels = useMemo(
    () => getPublishedLevelsForLanguage(languageId),
    [languageId]
  );
  const level = useMemo(
    () => getLevelById(languageId, levelId),
    [languageId, levelId]
  );

  const [phase, setPhase] = useState('concept');
  const [currentIdx, setCurrentIdx] = useState(0);
  const [currentAnswer, setCurrentAnswer] = useState(null);
  const [submittedResult, setSubmittedResult] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [correctCount, setCorrectCount] = useState(0);
  const [sessionQuestionXP, setSessionQuestionXP] = useState(0);
  const [showHint, setShowHint] = useState(false);

  const [tutorOpen, setTutorOpen] = useState(false);
  const [tutorStage, setTutorStage] = useState(1);
  const [learnerTier, setLearnerTier] = useState('beginner');
  const [tutorLoading, setTutorLoading] = useState(false);
  const [tutorResponse, setTutorResponse] = useState(null);

  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState('');
  const [completionSummary, setCompletionSummary] = useState(null);

  // Reset phase to 'concept' whenever navigating to a new levelId
  useEffect(() => {
    setPhase('concept');
    setCurrentIdx(0);
    setCurrentAnswer(null);
    setSubmittedResult(null);
    setCorrectCount(0);
    setSessionQuestionXP(0);
    setCompletionSummary(null);
  }, [languageId, levelId]);

  if (!level) {
    return (
      <AppShell>
        <Card className="p-8 text-center space-y-4 max-w-lg mx-auto mt-10">
          <h1 className="text-xl font-display font-bold">Level Not Found</h1>
          <Link to={`/learn?lang=${languageId}`}>
            <Button>Back to Learning Path</Button>
          </Link>
        </Card>
      </AppShell>
    );
  }

  const unlocked = isLevelUnlocked(
    { userProgress: snapshot?.progressMap || {} },
    {
      uid: user?.uid,
      languageId,
      levelId: level.id,
      levelOrder: level.order,
      orderedLevels: orderedCourseLevels,
    }
  );

  if (!unlocked) {
    return (
      <AppShell>
        <Card className="p-8 text-center space-y-4 max-w-lg mx-auto mt-10">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-slate-200 dark:bg-navy-800 flex items-center justify-center text-slate-500">
            <Lock className="w-7 h-7" />
          </div>
          <h1 className="text-2xl font-display font-extrabold">Level {level.order} is Locked</h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Pass Level {level.order - 1} with at least {LEVEL_PASS_THRESHOLD}% accuracy first to unlock this quest.
          </p>
          <Link to={`/learn?lang=${languageId}&unit=${level.unitId}`}>
            <Button>Return to Learning Path</Button>
          </Link>
        </Card>
      </AppShell>
    );
  }

  const questions = level.questions || [];
  const currentQuestion = questions[currentIdx];
  const unitLevels = orderedCourseLevels.filter((l) => l.unitId === level.unitId);

  const claimedTxSet = new Set((snapshot?.transactions || []).map((t) => t.id));
  const isCurrentQuestionAlreadyClaimed = currentQuestion
    ? claimedTxSet.has(buildTransactionId(user?.uid, 'question', currentQuestion.id))
    : false;

  const startQuizArena = () => {
    setPhase('quiz');
    setCurrentIdx(0);
    setCurrentAnswer(null);
    setSubmittedResult(null);
    setCorrectCount(0);
    setSessionQuestionXP(0);
    setShowHint(false);
    setTutorResponse(null);
    setTutorStage(1);
    setCompletionSummary(null);
  };

  const hasValidAnswerInput = () => {
    if (currentAnswer === null || currentAnswer === undefined) return false;
    if (typeof currentAnswer === 'string') return currentAnswer.trim().length > 0;
    if (Array.isArray(currentAnswer)) return currentAnswer.length > 0;
    return true;
  };

  const handleCheckAnswer = async () => {
    if (!currentQuestion || !hasValidAnswerInput() || submitting) return;
    setSubmitting(true);
    try {
      const res = await submitVerifiedQuestionAnswer({
        uid: user.uid,
        languageId,
        levelId: level.id,
        levelOrder: level.order,
        orderedLevels: orderedCourseLevels,
        question: currentQuestion,
        answer: currentAnswer,
      });

      setSubmittedResult(res);
      if (res.isCorrect) {
        setCorrectCount((c) => c + 1);
        if (res.xpAwarded > 0) {
          setSessionQuestionXP((x) => x + res.xpAwarded);
          pushToast(`+${res.xpAwarded} XP verified!`, 'xp', 2500);
        }
      }
      if (res.streakResult?.milestoneAwarded) {
        pushToast(
          `🔥 ${res.streakResult.milestoneAwarded.label} Streak Bonus: +${res.streakResult.milestoneAwarded.xpAwarded} XP!`,
          'xp'
        );
      }
      if (res.missionsUnlocked?.length) {
        res.missionsUnlocked.forEach((m) =>
          pushToast(`Daily Mission "${m.title}" Complete: +${m.xpAwarded} XP!`, 'xp')
        );
      }
      if (res.badgesUnlocked?.length) {
        enqueueBadgeCelebrations(res.badgesUnlocked);
      }
      await refreshSnapshot(user.uid);
    } catch (err) {
      pushToast(err?.message || 'Could not verify answer.', 'warning');
    } finally {
      setSubmitting(false);
    }
  };

  const handleNextQuestion = async () => {
    if (currentIdx + 1 < questions.length) {
      setCurrentIdx((i) => i + 1);
      setCurrentAnswer(null);
      setSubmittedResult(null);
      setShowHint(false);
      setTutorResponse(null);
      setTutorStage(1);
      return;
    }

    setSubmitting(true);
    try {
      const summary = await submitVerifiedLevelCompletion({
        uid: user.uid,
        languageId,
        unitId: level.unitId,
        level,
        orderedCourseLevels,
        orderedUnitLevels: unitLevels,
        correctCount,
        totalQuestions: questions.length,
      });
      setCompletionSummary(summary);
      setPhase('summary');
      if (summary.levelBonusAwarded > 0) {
        pushToast(`Level ${level.order} Cleared! +${summary.levelBonusAwarded} XP Bonus!`, 'xp');
      }
      if (summary.unitBonusAwarded > 0) {
        pushToast(`${level.unitTitle || 'Unit'} Completed! +${summary.unitBonusAwarded} XP Unit Bonus!`, 'xp');
      }
      if (summary.badgesUnlocked?.length) {
        enqueueBadgeCelebrations(summary.badgesUnlocked);
      }
      await refreshSnapshot(user.uid);
    } catch (err) {
      pushToast(err?.message || 'Failed to finalize level.', 'warning');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAskAiTutor = async (nextStage = tutorStage) => {
    if (!currentQuestion) return;
    setTutorLoading(true);
    setTutorStage(nextStage);
    const res = await requestAiTutorHelp({
      mode: submittedResult && !submittedResult.isCorrect ? 'concept' : 'hint',
      hintStage: nextStage,
      learnerLevel: learnerTier,
      levelTitle: level.title,
      questionPrompt: currentQuestion.prompt,
      codeSnippet: currentQuestion.codeSnippet || '',
      userAttempt: typeof currentAnswer === 'string' ? currentAnswer : '',
    });
    setTutorResponse(res);
    setTutorLoading(false);
  };

  const handleReportSubmit = async (e) => {
    e.preventDefault();
    try {
      await submitQuestionReport({
        uid: user.uid,
        questionId: currentQuestion?.id,
        levelId: level.id,
        reason: reportReason,
      });
      pushToast('Report sent to administrators for review.', 'success');
      setReportReason('');
      setReportOpen(false);
    } catch (err) {
      pushToast(err?.message || 'Could not submit report.', 'warning');
    }
  };

  const nextLevelObj = orderedCourseLevels.find((l) => l.order === level.order + 1) || null;
  const stageTone =
    level.stage === 'advanced' ? 'purple' : level.stage === 'intermediate' ? 'cyan' : 'emerald';

  return (
    <AppShell>
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Top Breadcrumb */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            to={`/learn?lang=${languageId}&unit=${level.unitId}`}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 dark:text-slate-400 hover:text-quest-purple"
          >
            <ArrowLeft className="w-4 h-4" />
            {level.unitTitle || 'Learning Path'}
          </Link>

          <div className="flex items-center gap-2">
            <Pill tone={stageTone}>{String(level.stage || 'beginner').toUpperCase()}</Pill>
            <Pill tone="cyan">
              Level {level.order} of {orderedCourseLevels.length}
            </Pill>
            {level.codingChallengeId && (
              <Link to={`/playground?challenge=${level.codingChallengeId}`}>
                <Button variant="outline" size="xs" icon={Terminal}>
                  Code Lab
                </Button>
              </Link>
            )}
          </div>
        </div>

        {/* PHASE 1: CONCEPT EXPLANATION */}
        {phase === 'concept' && (
          <div className="space-y-6">
            <Card glow className="p-6 sm:p-8 space-y-5">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <Pill tone="purple">{level.topic || 'CONCEPT BRIEFING'}</Pill>
                  <Pill tone="emerald">{questions.length} Interactive Exercises</Pill>
                  <Pill tone="amber">{LEVEL_PASS_THRESHOLD}% Required to Pass</Pill>
                  {level.isUnitAssessment && <Pill tone="amber">👑 UNIT ASSESSMENT</Pill>}
                </div>
                <h1 className="text-2xl sm:text-3xl font-display font-extrabold text-slate-900 dark:text-white">
                  Level {level.order}: {level.title}
                </h1>
                <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300">
                  {level.subtitle}
                </p>

                {Array.isArray(level.subtopics) && level.subtopics.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {level.subtopics.map((sub) => (
                      <span
                        key={sub}
                        className="text-xs px-2.5 py-0.5 rounded-lg bg-slate-100 dark:bg-navy-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700"
                      >
                        {sub}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-navy-800/70 border border-slate-200 dark:border-slate-800 space-y-2">
                <h2 className="text-xs font-bold uppercase tracking-wider text-quest-purple dark:text-quest-cyanLight">
                  Learning Objectives
                </h2>
                <ul className="space-y-1.5 text-sm text-slate-700 dark:text-slate-200">
                  {(level.objectives || []).map((obj) => (
                    <li key={obj} className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                      <span>{obj}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="space-y-6">
                {(level.concepts || []).map((sec) => (
                  <div key={sec.heading} className="space-y-3">
                    <h3 className="text-lg font-display font-bold text-slate-900 dark:text-white flex items-center gap-2">
                      <BookOpen className="w-5 h-5 text-quest-purple" />
                      {sec.heading}
                    </h3>
                    <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
                      {sec.body}
                    </p>
                    {sec.code && (
                      <pre className="p-4 rounded-2xl bg-slate-950 text-slate-100 font-mono text-xs sm:text-sm overflow-x-auto border border-slate-800">
                        <code>{sec.code}</code>
                      </pre>
                    )}
                  </div>
                ))}
              </div>

              {level.realWorldApplication && (
                <div className="p-4 rounded-2xl bg-cyan-500/10 border border-cyan-500/25 text-sm text-slate-700 dark:text-slate-200">
                  <strong className="text-cyan-700 dark:text-cyan-300">Practical Engineering Impact: </strong>
                  {level.realWorldApplication}
                </div>
              )}

              <div className="pt-2 flex flex-wrap items-center justify-between gap-4 border-t border-slate-200 dark:border-slate-800">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  First-time correct answers award +5 to +10 XP each, plus +25 XP level bonus &amp; +100 XP unit bonus.
                </p>
                <Button size="lg" icon={Sparkles} onClick={startQuizArena}>
                  Start {questions.length}-Exercise Assessment
                  <ArrowRight className="w-5 h-5" />
                </Button>
              </div>
            </Card>
          </div>
        )}

        {/* PHASE 2: INTERACTIVE EXERCISE ARENA */}
        {phase === 'quiz' && currentQuestion && (
          <div className="space-y-5">
            <Card className="p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Exercise {currentIdx + 1} of {questions.length}
                </span>
                <div className="flex items-center gap-2">
                  <Pill tone="emerald">
                    Correct: {correctCount}/{currentIdx + (submittedResult ? 1 : 0)}
                  </Pill>
                  <Pill tone="purple">Session: +{sessionQuestionXP} XP</Pill>
                </div>
              </div>
              <ProgressBar
                value={currentIdx + (submittedResult ? 1 : 0)}
                max={questions.length}
              />
            </Card>

            <Card glow className="p-6 sm:p-7 space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <Pill tone="cyan">
                    {QUESTION_TYPE_LABELS[currentQuestion.type] || currentQuestion.type}
                  </Pill>
                  <Pill
                    tone={
                      currentQuestion.difficulty === 'hard'
                        ? 'rose'
                        : currentQuestion.difficulty === 'medium'
                        ? 'amber'
                        : 'emerald'
                    }
                  >
                    {String(currentQuestion.difficulty || 'easy').toUpperCase()}
                  </Pill>
                  {isCurrentQuestionAlreadyClaimed ? (
                    <Pill tone="slate">Replay Mode (XP Previously Claimed)</Pill>
                  ) : (
                    <Pill tone="purple">+{XP_REWARDS[currentQuestion.type] || 5} XP</Pill>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowHint((h) => !h)}
                    className="inline-flex items-center gap-1 text-xs font-bold text-amber-600 dark:text-amber-400 hover:underline"
                  >
                    <HelpCircle className="w-3.5 h-3.5" />
                    {showHint ? 'Hide Hint' : 'Hint'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setTutorOpen((o) => !o);
                      if (!tutorResponse) handleAskAiTutor(1);
                    }}
                    className="inline-flex items-center gap-1 text-xs font-bold text-quest-cyan hover:underline"
                  >
                    <Bot className="w-3.5 h-3.5" />
                    AI Tutor
                  </button>
                  <button
                    type="button"
                    onClick={() => setReportOpen(true)}
                    title="Report an issue with this question"
                    className="text-slate-400 hover:text-rose-500 p-1"
                  >
                    <Flag className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <h2 className="text-lg sm:text-xl font-display font-bold text-slate-900 dark:text-white leading-snug">
                {currentQuestion.prompt}
              </h2>

              {showHint && (
                <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs sm:text-sm text-amber-800 dark:text-amber-200">
                  <strong>Hint: </strong>
                  {currentQuestion.hint}
                </div>
              )}

              {tutorOpen && (
                <div className="p-4 rounded-2xl bg-navy-900/95 border border-cyan-500/30 text-slate-100 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Bot className="w-4 h-4 text-quest-cyanLight" />
                      <span className="text-xs font-bold uppercase tracking-wider text-quest-cyanLight">
                        AI Programming Tutor (Progressive Hint Stage {tutorStage}/3 • 0 XP Impact)
                      </span>
                    </div>
                    <select
                      aria-label="Learner explanation level"
                      value={learnerTier}
                      onChange={(e) => setLearnerTier(e.target.value)}
                      className="text-xs bg-navy-800 border border-slate-700 rounded-lg px-2 py-1 text-slate-200"
                    >
                      <option value="beginner">Beginner</option>
                      <option value="intermediate">Intermediate</option>
                      <option value="advanced">Advanced</option>
                    </select>
                  </div>

                  {tutorLoading ? (
                    <p className="text-xs text-slate-400">Requesting progressive guidance from backend tutor...</p>
                  ) : tutorResponse?.configured ? (
                    <div className="space-y-2">
                      <p className="text-xs sm:text-sm text-slate-200 leading-relaxed whitespace-pre-wrap">
                        {tutorResponse.reply}
                      </p>
                      {tutorStage < 3 && (
                        <Button
                          size="xs"
                          variant="secondary"
                          onClick={() => handleAskAiTutor(tutorStage + 1)}
                        >
                          Need Deeper Hint (Stage {tutorStage + 1}/3)
                        </Button>
                      )}
                    </div>
                  ) : (
                    <div className="text-xs text-amber-300/90 bg-amber-950/50 border border-amber-500/30 rounded-xl p-3">
                      <strong>Status: Not Configured — </strong>
                      {tutorResponse?.message ||
                        'AI Tutor backend API key is not configured. Use the built-in Hint button above or configure AI_TUTOR_API_KEY on the backend.'}
                    </div>
                  )}
                </div>
              )}

              <QuestionRenderer
                question={currentQuestion}
                value={currentAnswer}
                onChange={setCurrentAnswer}
                disabled={Boolean(submittedResult) || submitting}
                submittedResult={submittedResult}
              />

              {submittedResult && (
                <div
                  className={`p-4 rounded-2xl border-2 space-y-2 ${
                    submittedResult.isCorrect
                      ? 'bg-emerald-500/10 border-emerald-500/40'
                      : 'bg-rose-500/10 border-rose-500/40'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 font-display font-bold text-base">
                      {submittedResult.isCorrect ? (
                        <>
                          <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                          <span className="text-emerald-700 dark:text-emerald-300">Correct Answer!</span>
                        </>
                      ) : (
                        <>
                          <XCircle className="w-5 h-5 text-rose-500" />
                          <span className="text-rose-700 dark:text-rose-300">Not Quite Right</span>
                        </>
                      )}
                    </div>

                    {submittedResult.isCorrect && (
                      <Pill tone={submittedResult.xpAwarded > 0 ? 'emerald' : 'slate'}>
                        {submittedResult.xpAwarded > 0
                          ? `+${submittedResult.xpAwarded} XP Awarded`
                          : '0 XP (Already Claimed Earlier)'}
                      </Pill>
                    )}
                  </div>
                  <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                    {submittedResult.explanation}
                  </p>
                </div>
              )}

              <div className="flex items-center justify-between pt-2 border-t border-slate-200 dark:border-slate-800">
                <Button variant="ghost" size="sm" onClick={() => setPhase('concept')}>
                  Review Concept Notes
                </Button>

                {!submittedResult ? (
                  <Button
                    size="lg"
                    disabled={!hasValidAnswerInput() || submitting}
                    onClick={handleCheckAnswer}
                  >
                    {submitting ? 'Verifying...' : 'Check Answer'}
                  </Button>
                ) : (
                  <Button
                    size="lg"
                    variant={submittedResult.isCorrect ? 'emerald' : 'primary'}
                    disabled={submitting}
                    onClick={handleNextQuestion}
                  >
                    {currentIdx + 1 < questions.length ? 'Next Exercise' : 'Finish & Evaluate Level'}
                    <ArrowRight className="w-4 h-4" />
                  </Button>
                )}
              </div>
            </Card>
          </div>
        )}

        {/* PHASE 3: LEVEL COMPLETION SUMMARY */}
        {phase === 'summary' && completionSummary && (
          <Card glow className="p-8 text-center space-y-6 max-w-2xl mx-auto">
            <div
              className={`w-20 h-20 mx-auto rounded-3xl flex items-center justify-center text-4xl ${
                completionSummary.passed
                  ? 'bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-glow-emerald'
                  : 'bg-amber-500/15 text-amber-500 border border-amber-500/30'
              }`}
            >
              {completionSummary.passed ? <Trophy className="w-10 h-10" /> : '🎯'}
            </div>

            <div className="space-y-2">
              <Pill tone={completionSummary.passed ? 'emerald' : 'amber'}>
                {completionSummary.passed
                  ? `LEVEL ${level.order} PASSED!`
                  : `ACCURACY BELOW ${LEVEL_PASS_THRESHOLD}% THRESHOLD`}
              </Pill>
              <h2 className="text-3xl font-display font-extrabold text-slate-900 dark:text-white">
                {completionSummary.accuracy}% Accuracy ({correctCount}/{questions.length})
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto">
                {completionSummary.passed
                  ? completionSummary.courseCompletedNow
                    ? `Legendary achievement! You have completed all ${orderedCourseLevels.length} levels of the entire published curriculum!`
                    : nextLevelObj
                    ? nextLevelObj.unitId !== level.unitId
                      ? `Unit Completed! Next Unit Unlocked — Level ${nextLevelObj.order}: ${nextLevelObj.title} (${nextLevelObj.unitTitle}).`
                      : `Outstanding! Level ${nextLevelObj.order} (${nextLevelObj.title}) is now unlocked.`
                    : `You have completed all currently published levels in this track!`
                  : `You need at least ${LEVEL_PASS_THRESHOLD}% accuracy to unlock the next level. Review the explanations and retry!`}
              </p>
            </div>

            <div className="grid grid-cols-3 gap-3 max-w-md mx-auto">
              <div className="p-3 rounded-2xl bg-slate-50 dark:bg-navy-800 border border-slate-200 dark:border-slate-700">
                <p className="text-xs text-slate-500">Exercises XP</p>
                <p className="text-lg font-display font-extrabold text-quest-purple dark:text-quest-cyanLight">
                  +{sessionQuestionXP}
                </p>
              </div>
              <div className="p-3 rounded-2xl bg-slate-50 dark:bg-navy-800 border border-slate-200 dark:border-slate-700">
                <p className="text-xs text-slate-500">Level Bonus</p>
                <p className="text-lg font-display font-extrabold text-emerald-500">
                  +{completionSummary.levelBonusAwarded}
                </p>
              </div>
              <div className="p-3 rounded-2xl bg-slate-50 dark:bg-navy-800 border border-slate-200 dark:border-slate-700">
                <p className="text-xs text-slate-500">Unit Bonus</p>
                <p className="text-lg font-display font-extrabold text-amber-500">
                  +{completionSummary.unitBonusAwarded}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              {completionSummary.passed && nextLevelObj && (
                <Button
                  size="lg"
                  icon={Sparkles}
                  onClick={() => navigate(`/lesson/${languageId}/${nextLevelObj.id}`)}
                >
                  Continue to Level {nextLevelObj.order}
                  <ArrowRight className="w-4 h-4" />
                </Button>
              )}

              <Button
                variant={completionSummary.passed ? 'secondary' : 'primary'}
                size="lg"
                icon={RotateCcw}
                onClick={startQuizArena}
              >
                {completionSummary.passed ? 'Replay Quest' : 'Retry Level Now'}
              </Button>

              {level.codingChallengeId && (
                <Link to={`/playground?challenge=${level.codingChallengeId}`}>
                  <Button variant="outline" size="lg" icon={Terminal}>
                    Open Practical Coding Lab (+20 XP)
                  </Button>
                </Link>
              )}
            </div>
          </Card>
        )}
      </div>

      <Modal
        open={reportOpen}
        onClose={() => setReportOpen(false)}
        title="Report Question Issue"
        maxWidth="max-w-md"
      >
        <form onSubmit={handleReportSubmit} className="space-y-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Reporting question <code className="font-mono">{currentQuestion?.id}</code> to administrators:
          </p>
          <textarea
            rows={3}
            required
            minLength={5}
            value={reportReason}
            onChange={(e) => setReportReason(e.target.value)}
            placeholder="Describe any typo, ambiguity, or explanation issue..."
            className="w-full p-3 rounded-xl bg-slate-50 dark:bg-navy-800 border border-slate-300 dark:border-slate-700 text-sm"
          />
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setReportOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Submit Report</Button>
          </div>
        </form>
      </Modal>
    </AppShell>
  );
}
