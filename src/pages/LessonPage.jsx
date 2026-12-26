import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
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
  Youtube,
  ExternalLink,
  Play,
  ListTree,
  AlertTriangle,
  Heart,
  ChevronRight,
  Layers,
  X,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { AppShell } from '../components/layout/AppShell';
import { Button, Card, Modal, Pill, ProgressBar, Tabs } from '../components/ui/DesignSystem';
import { FloatingXpIndicator, MotionSection } from '../components/ui/MotionPrimitives';
import { QuestionRenderer } from '../components/quiz/QuestionWidgets';
import { QUESTION_TYPE_LABELS, XP_REWARDS, LEVEL_PASS_THRESHOLD } from '../lib/constants';
import {
  getAllLanguages,
  getLevelById,
  getPublishedLevelsForLanguage,
  getUnitsForLanguage,
} from '../data/curriculum';
import { isLevelUnlocked, buildTransactionId } from '../services/gameEngine';
import {
  submitVerifiedQuestionAnswer,
  submitVerifiedLevelCompletion,
  submitQuestionReport,
  recordLessonStudyActivity,
  recordVideoLectureOpened,
} from '../services/backendService';
import { requestAiTutorHelp } from '../services/aiTutorService';
import { fetchVerifiedYoutubeMetadata } from '../services/youtubeService';

export default function LessonPage() {
  const { languageId = 'c', levelId } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user, snapshot, refreshSnapshot, pushToast, enqueueBadgeCelebrations } = useAuth();

  const languages = getAllLanguages();
  const langMeta = languages.find((l) => l.id === languageId) || languages[0];
  const courseUnits = useMemo(() => getUnitsForLanguage(languageId), [languageId]);
  const orderedCourseLevels = useMemo(
    () => getPublishedLevelsForLanguage(languageId),
    [languageId]
  );
  const level = useMemo(
    () => getLevelById(languageId, levelId),
    [languageId, levelId]
  );

  const progressMap = snapshot?.progressMap || {};
  const telemetry = snapshot?.learningTelemetry || {};

  const questUnlocked = level
    ? isLevelUnlocked(
        { userProgress: progressMap },
        {
          uid: user?.uid,
          languageId,
          levelId: level.id,
          levelOrder: level.order,
          orderedLevels: orderedCourseLevels,
        }
      )
    : false;

  const requestedView = searchParams.get('view');
  const [phase, setPhase] = useState(
    requestedView === 'quiz' && questUnlocked ? 'quiz' : 'concept'
  );
  const [curriculumDrawerOpen, setCurriculumDrawerOpen] = useState(false);

  // Lazy YouTube embed state (NEVER autoplays audio; loads iframe strictly on click!)
  const [activeVideoId, setActiveVideoId] = useState(null);
  const [verifiedVideoMetaMap, setVerifiedVideoMetaMap] = useState({});

  // Quiz & Micro-Animation state
  const [currentIdx, setCurrentIdx] = useState(0);
  const [currentAnswer, setCurrentAnswer] = useState(null);
  const [submittedResult, setSubmittedResult] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [correctCount, setCorrectCount] = useState(0);
  const [sessionQuestionXP, setSessionQuestionXP] = useState(0);
  const [heartsRemaining, setHeartsRemaining] = useState(5);
  const [heartShakeKey, setHeartShakeKey] = useState(0);
  const [xpBurst, setXpBurst] = useState({ key: 0, amount: 0 });
  const [showHint, setShowHint] = useState(false);

  // AI Tutor & Content Report state
  const [tutorOpen, setTutorOpen] = useState(false);
  const [tutorStage, setTutorStage] = useState(1);
  const [learnerTier, setLearnerTier] = useState('beginner');
  const [tutorLoading, setTutorLoading] = useState(false);
  const [tutorResponse, setTutorResponse] = useState(null);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState('');
  const [completionSummary, setCompletionSummary] = useState(null);
  const [markingStudy, setMarkingStudy] = useState(false);

  // Reset state & record lesson visit for Continue Learning whenever lesson changes
  useEffect(() => {
    const startInQuiz = searchParams.get('view') === 'quiz' && questUnlocked;
    setPhase(startInQuiz ? 'quiz' : 'concept');
    setCurrentIdx(0);
    setCurrentAnswer(null);
    setSubmittedResult(null);
    setCorrectCount(0);
    setSessionQuestionXP(0);
    setHeartsRemaining(5);
    setActiveVideoId(null);
    setCompletionSummary(null);
    setCurriculumDrawerOpen(false);

    if (user?.uid && level) {
      recordLessonStudyActivity({
        uid: user.uid,
        languageId,
        unitId: level.unitId,
        levelId: level.id,
        markStudyCompleted: false,
      }).then(() => refreshSnapshot(user.uid)).catch(() => {});
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [languageId, levelId]);

  // Asynchronously fetch backend-cached YouTube metadata (verified duration if YOUTUBE_API_KEY configured)
  useEffect(() => {
    let active = true;
    const vids = level?.videos || [];
    vids.forEach((v) => {
      if (!v.videoId || verifiedVideoMetaMap[v.videoId]) return;
      fetchVerifiedYoutubeMetadata(v.videoId).then((meta) => {
        if (active && meta) {
          setVerifiedVideoMetaMap((prev) => ({ ...prev, [v.videoId]: meta }));
        }
      });
    });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [level?.id]);

  if (!level) {
    return (
      <AppShell>
        <Card className="p-8 text-center space-y-4 max-w-lg mx-auto mt-10">
          <h1 className="text-xl font-display font-bold">Lesson Not Found</h1>
          <Link to={`/learn?lang=${languageId}`}>
            <Button>Back to Learning Path</Button>
          </Link>
        </Card>
      </AppShell>
    );
  }

  const questions = level.questions || [];
  const currentQuestion = questions[currentIdx];
  const unitLevels = orderedCourseLevels.filter((l) => l.unitId === level.unitId);
  const prevLevelObj = orderedCourseLevels.find((l) => l.order === level.order - 1) || null;
  const nextLevelObj = orderedCourseLevels.find((l) => l.order === level.order + 1) || null;

  const isStudyCompleted = Boolean(telemetry.studyCompleted?.[`${languageId}_${level.id}`]);
  const levelProgress = progressMap[`${user?.uid}_${languageId}_${level.id}`] || null;
  const isLevelPassed = levelProgress?.status === 'completed';

  const claimedTxSet = new Set((snapshot?.transactions || []).map((t) => t.id));
  const isCurrentQuestionAlreadyClaimed = currentQuestion
    ? claimedTxSet.has(buildTransactionId(user?.uid, 'question', currentQuestion.id))
    : false;

  const startQuizArena = () => {
    if (!questUnlocked) {
      pushToast(
        `You can study all notes, examples, and videos freely! Pass Lesson ${level.order - 1} with 80%+ accuracy first to unlock graded Quest XP for Lesson ${level.order}.`,
        'info'
      );
      return;
    }
    setPhase('quiz');
    setCurrentIdx(0);
    setCurrentAnswer(null);
    setSubmittedResult(null);
    setCorrectCount(0);
    setSessionQuestionXP(0);
    setHeartsRemaining(5);
    setShowHint(false);
    setTutorResponse(null);
    setTutorStage(1);
    setCompletionSummary(null);
  };

  const handleMarkStudyCompleted = async () => {
    if (!user?.uid || markingStudy) return;
    setMarkingStudy(true);
    try {
      await recordLessonStudyActivity({
        uid: user.uid,
        languageId,
        unitId: level.unitId,
        levelId: level.id,
        markStudyCompleted: true,
      });
      await refreshSnapshot(user.uid);
      pushToast(`Marked "${level.title}" study notes as completed!`, 'success', 2200);
    } finally {
      setMarkingStudy(false);
    }
  };

  const handleWatchVideo = (videoId) => {
    setActiveVideoId((curr) => (curr === videoId ? null : videoId));
    if (user?.uid && videoId) {
      recordVideoLectureOpened({
        uid: user.uid,
        languageId,
        levelId: level.id,
        videoId,
      })
        .then(() => refreshSnapshot(user.uid))
        .catch(() => {});
    }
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
          setXpBurst({ key: Date.now(), amount: res.xpAwarded });
          pushToast(`+${res.xpAwarded} XP verified!`, 'xp', 2400);
        }
      } else {
        setHeartsRemaining((h) => Math.max(0, h - 1));
        setHeartShakeKey(Date.now());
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
        setXpBurst({ key: Date.now(), amount: summary.levelBonusAwarded + (summary.unitBonusAwarded || 0) });
        pushToast(`Lesson ${level.order} Cleared! +${summary.levelBonusAwarded} XP Bonus!`, 'xp');
      }
      if (summary.unitBonusAwarded > 0) {
        pushToast(`${level.unitTitle || 'Unit'} Completed! +${summary.unitBonusAwarded} XP Unit Bonus!`, 'xp');
      }
      if (summary.badgesUnlocked?.length) {
        enqueueBadgeCelebrations(summary.badgesUnlocked);
      }
      await refreshSnapshot(user.uid);
    } catch (err) {
      pushToast(err?.message || 'Failed to finalize lesson assessment.', 'warning');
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

  const stageTone =
    level.stage === 'advanced' ? 'purple' : level.stage === 'intermediate' ? 'cyan' : 'emerald';

  const renderCurriculumTree = () => (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
          <Layers className="w-3.5 h-3.5 text-quest-purple" />
          {langMeta.shortName} Curriculum
        </span>
        <span className="text-[11px] font-mono text-slate-500">
          {orderedCourseLevels.length} Lessons
        </span>
      </div>

      <div className="space-y-3 max-h-[68vh] overflow-y-auto pr-1">
        {courseUnits.map((u) => {
          const uLvls = orderedCourseLevels.filter((l) => l.unitId === u.id);
          return (
            <div key={u.id} className="space-y-1">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 px-2">
                U{u.order}: {u.title.replace(/^Unit \d+:\s*/i, '')}
              </p>
              {uLvls.map((item) => {
                const isCurrent = item.id === level.id;
                const done =
                  progressMap[`${user?.uid}_${languageId}_${item.id}`]?.status === 'completed';
                const notesRead = Boolean(
                  telemetry.studyCompleted?.[`${languageId}_${item.id}`]
                );
                return (
                  <Link
                    key={item.id}
                    to={`/lesson/${languageId}/${item.id}?view=study`}
                    className={`flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl text-xs font-medium transition-colors ${
                      isCurrent
                        ? 'bg-quest-purple/15 text-quest-purple dark:text-white font-bold border border-quest-purple/40'
                        : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-navy-800'
                    }`}
                  >
                    <span className="truncate">
                      {item.order}. {item.title}
                    </span>
                    {done ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                    ) : notesRead ? (
                      <BookOpen className="w-3.5 h-3.5 text-quest-cyan shrink-0" />
                    ) : null}
                  </Link>
                );
              })}
            </div>
          );
        })}
      </div>
    </div>
  );

  return (
    <AppShell>
      <div className="space-y-5">
        {/* Top Breadcrumb: Learning Path -> Language -> Level -> Unit -> Lesson (Module 1.6) */}
        <MotionSection group={0} className="flex flex-wrap items-center justify-between gap-3">
          <nav
            aria-label="Lesson Breadcrumb"
            className="flex flex-wrap items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400"
          >
            <Link to={`/learn?lang=${languageId}`} className="hover:text-quest-purple">
              Learning Path
            </Link>
            <ChevronRight className="w-3.5 h-3.5 opacity-60" />
            <Link to={`/learn?lang=${languageId}`} className="hover:text-quest-purple">
              {langMeta.name}
            </Link>
            <ChevronRight className="w-3.5 h-3.5 opacity-60" />
            <span className="capitalize">{level.stage}</span>
            <ChevronRight className="w-3.5 h-3.5 opacity-60" />
            <Link
              to={`/learn?lang=${languageId}&unit=${level.unitId}`}
              className="truncate max-w-[180px] hover:text-quest-purple"
            >
              {level.unitTitle || 'Unit'}
            </Link>
            <ChevronRight className="w-3.5 h-3.5 opacity-60" />
            <span className="text-slate-900 dark:text-white font-bold truncate max-w-[200px]">
              Lesson {level.order}
            </span>
          </nav>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="secondary"
              size="xs"
              icon={ListTree}
              onClick={() => setCurriculumDrawerOpen((o) => !o)}
              className="xl:hidden"
            >
              Curriculum
            </Button>
            <Pill tone={stageTone}>{String(level.stage || 'beginner').toUpperCase()}</Pill>
            <Pill tone="cyan">
              Lesson {level.order} of {orderedCourseLevels.length}
            </Pill>
            {level.codingChallengeId && (
              <Link to={`/playground?lang=${languageId}&challenge=${level.codingChallengeId}`}>
                <Button variant="outline" size="xs" icon={Terminal}>
                  Code Lab
                </Button>
              </Link>
            )}
          </div>
        </MotionSection>

        {/* Mobile Collapsible Curriculum Drawer */}
        {curriculumDrawerOpen && (
          <Card className="xl:hidden p-4 cq-expand-panel">
            <div className="flex items-center justify-between mb-3 pb-2 border-b border-slate-200 dark:border-slate-800">
              <span className="text-sm font-display font-bold">Course Outline</span>
              <button
                type="button"
                onClick={() => setCurriculumDrawerOpen(false)}
                aria-label="Close curriculum outline"
                className="p-1 text-slate-500"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {renderCurriculumTree()}
          </Card>
        )}

        {/* 3-Zone Responsive Layout (Desktop: Left Nav + Center Content + Right Summary) */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* LEFT: Desktop Curriculum Navigation */}
          <aside className="hidden xl:block xl:col-span-3 sticky top-20">
            <Card className="p-4">{renderCurriculumTree()}</Card>
          </aside>

          {/* CENTER: Main Lesson & Knowledge-Check Workspace */}
          <div className="xl:col-span-6 space-y-5 min-w-0">
            {/* Mode Switch Tabs */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Tabs
                activeTab={phase === 'summary' ? 'quiz' : phase}
                onChange={(nextTab) => {
                  if (nextTab === 'quiz') startQuizArena();
                  else setPhase('concept');
                }}
                tabs={[
                  { id: 'concept', label: 'Lesson & Videos', icon: BookOpen },
                  {
                    id: 'quiz',
                    label: questUnlocked ? 'Knowledge Check' : 'Knowledge Check (Locked)',
                    icon: questUnlocked ? Sparkles : Lock,
                    badge: questions.length,
                  },
                ]}
              />
              <FloatingXpIndicator amount={xpBurst.amount} triggerKey={xpBurst.key} />
            </div>

            {/* PHASE 1: COMPLETE 12-PART LESSON CONTENT + YOUTUBE LECTURES */}
            {phase === 'concept' && (
              <MotionSection group={1} className="space-y-5">
                <Card glow className="p-5 sm:p-7 space-y-6">
                  {/* Header & 1. Topic Introduction */}
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <Pill tone="purple">{level.topic || 'CONCEPT BRIEFING'}</Pill>
                      <Pill tone="emerald">{questions.length} Exercises</Pill>
                      <Pill tone="slate">~{level.estimatedMinutes} min</Pill>
                      {level.isUnitAssessment && <Pill tone="amber">👑 UNIT ASSESSMENT</Pill>}
                      {isLevelPassed && <Pill tone="emerald">✓ Assessment Passed</Pill>}
                    </div>

                    <h1 className="text-2xl sm:text-3xl font-display font-extrabold text-slate-900 dark:text-white">
                      Level {level.order}: {level.title}
                    </h1>
                    <p className="text-sm text-quest-purple dark:text-quest-cyanLight font-semibold">
                      {level.subtitle}
                    </p>
                    <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
                      {level.introduction}
                    </p>
                  </div>

                  {/* Learning Objectives */}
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

                  {/* 2. Detailed Concept Explanations */}
                  <div className="space-y-5">
                    {(level.concepts || []).map((sec) => (
                      <section key={sec.heading} className="space-y-2.5">
                        <h3 className="text-lg font-display font-bold text-slate-900 dark:text-white flex items-center gap-2">
                          <BookOpen className="w-5 h-5 text-quest-purple shrink-0" />
                          <span>{sec.heading}</span>
                        </h3>
                        <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
                          {sec.body}
                        </p>
                        {sec.code && (
                          <pre className="p-4 rounded-2xl bg-slate-950 text-slate-100 font-mono text-xs sm:text-sm overflow-x-auto border border-slate-800">
                            <code>{sec.code}</code>
                          </pre>
                        )}
                      </section>
                    ))}
                  </div>

                  {/* 3. Terminology, Syntax & Language Rules */}
                  {Array.isArray(level.terminologyAndSyntax) && level.terminologyAndSyntax.length > 0 && (
                    <section className="space-y-2.5 pt-2 border-t border-slate-200/80 dark:border-slate-800">
                      <h3 className="text-base font-display font-bold text-slate-900 dark:text-white">
                        Terminology, Syntax &amp; Core Rules
                      </h3>
                      <div className="grid gap-2.5">
                        {level.terminologyAndSyntax.map((item) => (
                          <div
                            key={item.term}
                            className="p-3 rounded-xl bg-slate-50 dark:bg-navy-800/60 border border-slate-200/80 dark:border-slate-800 text-xs sm:text-sm"
                          >
                            <span className="font-bold text-slate-900 dark:text-white">
                              {item.term}:{' '}
                            </span>
                            <span className="text-slate-600 dark:text-slate-300">{item.rule}</span>
                          </div>
                        ))}
                      </div>
                    </section>
                  )}

                  {/* 4–7. Worked Examples (Beginner & Intermediate/Advanced + Expected Output + Step-by-Step) */}
                  {(level.workedExamples?.beginner || level.workedExamples?.advanced) && (
                    <section className="space-y-4 pt-2 border-t border-slate-200/80 dark:border-slate-800">
                      <h3 className="text-base font-display font-bold text-slate-900 dark:text-white">
                        Worked Code Examples &amp; Step-by-Step Trace
                      </h3>

                      {[
                        { tag: 'Beginner Example', tone: 'emerald', ex: level.workedExamples.beginner },
                        { tag: 'Applied / Advanced Trace', tone: 'purple', ex: level.workedExamples.advanced },
                      ]
                        .filter((entry) => Boolean(entry.ex?.code))
                        .map((entry) => (
                          <div
                            key={entry.tag}
                            className="p-4 rounded-2xl bg-slate-50/80 dark:bg-navy-950/60 border border-slate-200 dark:border-slate-800 space-y-3"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="text-sm font-bold text-slate-900 dark:text-white">
                                {entry.ex.title}
                              </span>
                              <Pill tone={entry.tone}>{entry.tag}</Pill>
                            </div>
                            <pre className="p-3.5 rounded-xl bg-slate-950 text-slate-100 font-mono text-xs overflow-x-auto border border-slate-800">
                              <code>{entry.ex.code}</code>
                            </pre>
                            <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/25 text-xs font-mono text-emerald-800 dark:text-emerald-200">
                              <strong>Expected Output / Result: </strong>
                              {entry.ex.expectedOutput}
                            </div>
                            {Array.isArray(entry.ex.stepByStep) && (
                              <ol className="list-decimal list-inside space-y-1 text-xs text-slate-600 dark:text-slate-300">
                                {entry.ex.stepByStep.map((step, idx) => (
                                  <li key={idx}>{step}</li>
                                ))}
                              </ol>
                            )}
                          </div>
                        ))}
                    </section>
                  )}

                  {/* 8. Common Mistakes & Solutions */}
                  {Array.isArray(level.commonMistakes) && level.commonMistakes.length > 0 && (
                    <section className="space-y-2.5 pt-2 border-t border-slate-200/80 dark:border-slate-800">
                      <h3 className="text-base font-display font-bold text-slate-900 dark:text-white flex items-center gap-2">
                        <AlertTriangle className="w-4 h-4 text-amber-500" />
                        Common Mistakes &amp; Solutions
                      </h3>
                      <div className="space-y-2.5">
                        {level.commonMistakes.map((cm, idx) => (
                          <div
                            key={idx}
                            className="p-3.5 rounded-xl bg-amber-500/5 border border-amber-500/25 space-y-1.5 text-xs sm:text-sm"
                          >
                            <p className="font-bold text-amber-800 dark:text-amber-300">
                              Pitfall: {cm.mistake}
                            </p>
                            {cm.code && (
                              <pre className="p-2.5 rounded-lg bg-slate-950 text-slate-200 font-mono text-xs overflow-x-auto">
                                <code>{cm.code}</code>
                              </pre>
                            )}
                            <p className="text-slate-700 dark:text-slate-300">
                              <strong className="text-emerald-600 dark:text-emerald-400">Fix: </strong>
                              {cm.solution}
                            </p>
                          </div>
                        ))}
                      </div>
                    </section>
                  )}

                  {/* 9. Real-World Applications */}
                  {level.realWorldApplication && (
                    <div className="p-4 rounded-2xl bg-cyan-500/10 border border-cyan-500/25 text-xs sm:text-sm text-slate-700 dark:text-slate-200">
                      <strong className="text-cyan-700 dark:text-cyan-300">
                        Real-World Engineering Application:{' '}
                      </strong>
                      {level.realWorldApplication}
                    </div>
                  )}

                  {/* 10. Verified YouTube Video Lectures (Lazy-Loaded, Never Autoplays Audio!) */}
                  <section
                    id="video-lectures"
                    className="space-y-3 pt-2 border-t border-slate-200/80 dark:border-slate-800"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-base font-display font-bold text-slate-900 dark:text-white flex items-center gap-2">
                        <Youtube className="w-5 h-5 text-rose-500" />
                        Recommended Video Lectures
                      </h3>
                      <a
                        href={level.youtubeSearchUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-bold text-quest-purple dark:text-quest-cyanLight hover:underline"
                      >
                        Search More Topic Lectures
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </div>

                    {Array.isArray(level.videos) && level.videos.length > 0 ? (
                      <div className="space-y-3">
                        {level.videos.map((vid) => {
                          const isPlaying = activeVideoId === vid.videoId;
                          const dynamicMeta = verifiedVideoMetaMap[vid.videoId];
                          const verifiedDuration = dynamicMeta?.duration || vid.duration || null;

                          return (
                            <div
                              key={vid.videoId}
                              className="p-3.5 rounded-2xl bg-slate-50 dark:bg-navy-800/70 border border-slate-200 dark:border-slate-700/80 space-y-3"
                            >
                              <div className="flex flex-col sm:flex-row sm:items-center gap-3.5">
                                <img
                                  src={vid.thumbnailUrl}
                                  alt={vid.title}
                                  loading="lazy"
                                  className="w-full sm:w-36 aspect-video rounded-xl object-cover bg-navy-900 border border-slate-700/50 shrink-0"
                                />
                                <div className="flex-1 min-w-0 space-y-1.5">
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    <Pill
                                      tone={
                                        vid.instructionLanguage.includes('Hindi')
                                          ? 'amber'
                                          : 'cyan'
                                      }
                                    >
                                      {vid.instructionLanguage}
                                    </Pill>
                                    <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                                      {vid.channelName}
                                    </span>
                                    {verifiedDuration && (
                                      <Pill tone="slate">{verifiedDuration}</Pill>
                                    )}
                                  </div>
                                  <h4 className="text-sm font-bold text-slate-900 dark:text-white leading-snug">
                                    {vid.title}
                                  </h4>
                                  <div className="flex flex-wrap items-center gap-2 pt-0.5">
                                    <Button
                                      size="xs"
                                      variant={isPlaying ? 'secondary' : 'primary'}
                                      icon={Play}
                                      onClick={() => handleWatchVideo(vid.videoId)}
                                    >
                                      {isPlaying ? 'Close Player' : 'Watch Video'}
                                    </Button>
                                    <a
                                      href={vid.watchUrl}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-quest-purple"
                                    >
                                      YouTube
                                      <ExternalLink className="w-3 h-3" />
                                    </a>
                                  </div>
                                </div>
                              </div>

                              {isPlaying && (
                                <div className="cq-expand-panel w-full aspect-video rounded-xl overflow-hidden bg-slate-950 border border-slate-800">
                                  <iframe
                                    src={vid.embedUrl}
                                    title={vid.title}
                                    loading="lazy"
                                    allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                    allowFullScreen
                                    className="w-full h-full border-0"
                                  />
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="p-4 rounded-xl bg-slate-50 dark:bg-navy-800/60 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
                        <p className="text-xs text-slate-600 dark:text-slate-300">
                          Explore curated YouTube lectures for <strong>{level.title}</strong>:
                        </p>
                        <a href={level.youtubeSearchUrl} target="_blank" rel="noopener noreferrer">
                          <Button size="xs" variant="outline" icon={ExternalLink}>
                            Search Lectures
                          </Button>
                        </a>
                      </div>
                    )}
                  </section>

                  {/* 11. Practice Exercises & 10. Learning Summary */}
                  {Array.isArray(level.practiceExercises) && level.practiceExercises.length > 0 && (
                    <section className="p-4 rounded-2xl bg-purple-500/5 border border-purple-500/25 space-y-2.5">
                      <h3 className="text-sm font-display font-bold text-slate-900 dark:text-white flex items-center gap-2">
                        <Terminal className="w-4 h-4 text-quest-purple" />
                        Guided Practice Exercise
                      </h3>
                      {level.practiceExercises.map((pe) => (
                        <div key={pe.id} className="space-y-2 text-xs sm:text-sm text-slate-700 dark:text-slate-300">
                          <p>{pe.prompt}</p>
                          <Link
                            to={
                              pe.playgroundChallengeId
                                ? `/playground?lang=${languageId}&challenge=${pe.playgroundChallengeId}`
                                : `/playground?lang=${languageId}`
                            }
                          >
                            <Button size="xs" variant="secondary" icon={Terminal} className="mt-1">
                              Practice in Coding Playground
                            </Button>
                          </Link>
                        </div>
                      ))}
                    </section>
                  )}

                  {Array.isArray(level.learningSummary) && level.learningSummary.length > 0 && (
                    <section className="space-y-2 pt-1">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        Lesson Summary
                      </h3>
                      <ul className="space-y-1 text-xs sm:text-sm text-slate-600 dark:text-slate-300">
                        {level.learningSummary.map((line, idx) => (
                          <li key={idx} className="flex items-start gap-2">
                            <span className="text-quest-purple font-bold">•</span>
                            <span>{line}</span>
                          </li>
                        ))}
                      </ul>
                    </section>
                  )}

                  {/* Bottom Lesson Navigation & Action Controls (Module 1.7) */}
                  <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <Button
                        variant={isStudyCompleted ? 'secondary' : 'outline'}
                        size="sm"
                        icon={CheckCircle2}
                        disabled={markingStudy}
                        onClick={handleMarkStudyCompleted}
                      >
                        {isStudyCompleted ? 'Study Notes Completed ✓' : 'Mark as Completed'}
                      </Button>

                      <Button
                        size="md"
                        variant={questUnlocked ? 'primary' : 'secondary'}
                        icon={questUnlocked ? Sparkles : Lock}
                        onClick={startQuizArena}
                      >
                        {questUnlocked
                          ? `Start ${questions.length}-Exercise Assessment`
                          : `Pass Lesson ${level.order - 1} to Unlock Quiz XP`}
                        {questUnlocked && <ArrowRight className="w-4 h-4" />}
                      </Button>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-1">
                      {prevLevelObj ? (
                        <Link to={`/lesson/${languageId}/${prevLevelObj.id}?view=study`}>
                          <Button variant="ghost" size="xs" icon={ArrowLeft}>
                            Previous Lesson
                          </Button>
                        </Link>
                      ) : (
                        <span />
                      )}

                      {nextLevelObj && (
                        <Link to={`/lesson/${languageId}/${nextLevelObj.id}?view=study`}>
                          <Button variant="ghost" size="xs">
                            Next Lesson
                            <ArrowRight className="w-3.5 h-3.5" />
                          </Button>
                        </Link>
                      )}
                    </div>
                  </div>
                </Card>
              </MotionSection>
            )}

            {/* PHASE 2: INTERACTIVE KNOWLEDGE-CHECK & ASSESSMENT ARENA */}
            {phase === 'quiz' && currentQuestion && questUnlocked && (
              <MotionSection group={1} className="space-y-5">
                <Card className="p-4 sm:p-5">
                  <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Exercise {currentIdx + 1} of {questions.length}
                    </span>
                    <div className="flex flex-wrap items-center gap-2">
                      {/* Restrained Hearts Feedback (Module 3.2 & 3.4) */}
                      <span
                        key={heartShakeKey}
                        title="Focus Hearts"
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-rose-500/10 border border-rose-500/25 text-rose-600 dark:text-rose-300 ${
                          heartShakeKey ? 'cq-feedback-wrong' : ''
                        }`}
                      >
                        <Heart className="w-3.5 h-3.5 fill-rose-500 text-rose-500" />
                        {heartsRemaining}
                      </span>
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

                <Card glow className="p-5 sm:p-7 space-y-6">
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
                    <div className="cq-expand-panel p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs sm:text-sm text-amber-800 dark:text-amber-200">
                      <strong>Hint: </strong>
                      {currentQuestion.hint}
                    </div>
                  )}

                  {tutorOpen && (
                    <div className="cq-expand-panel p-4 rounded-2xl bg-navy-900/95 border border-cyan-500/30 text-slate-100 space-y-3">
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
                      className={`cq-expand-panel p-4 rounded-2xl border-2 space-y-2 ${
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
                        {currentIdx + 1 < questions.length ? 'Next Exercise' : 'Finish & Evaluate Lesson'}
                        <ArrowRight className="w-4 h-4" />
                      </Button>
                    )}
                  </div>
                </Card>
              </MotionSection>
            )}

            {/* PHASE 3: LESSON COMPLETION SUMMARY */}
            {phase === 'summary' && completionSummary && (
              <Card glow className="cq-motion-scale p-7 text-center space-y-6">
                <div
                  className={`cq-motion-achievement w-20 h-20 mx-auto rounded-3xl flex items-center justify-center text-4xl ${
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
                      ? `LESSON ${level.order} PASSED!`
                      : `ACCURACY BELOW ${LEVEL_PASS_THRESHOLD}% THRESHOLD`}
                  </Pill>
                  <h2 className="text-3xl font-display font-extrabold text-slate-900 dark:text-white">
                    {completionSummary.accuracy}% Accuracy ({correctCount}/{questions.length})
                  </h2>
                  <p className="text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto">
                    {completionSummary.passed
                      ? completionSummary.courseCompletedNow
                        ? `Legendary achievement! You have completed all ${orderedCourseLevels.length} lessons of the entire published curriculum!`
                        : nextLevelObj
                        ? nextLevelObj.unitId !== level.unitId
                          ? `Unit Completed! Next Unit Unlocked — Lesson ${nextLevelObj.order}: ${nextLevelObj.title}.`
                          : `Outstanding! Lesson ${nextLevelObj.order} (${nextLevelObj.title}) is now unlocked.`
                        : `You have completed all currently published lessons in this track!`
                      : `You need at least ${LEVEL_PASS_THRESHOLD}% accuracy to unlock the next graded quest. Review the explanations and retry!`}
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
                    <p className="text-xs text-slate-500">Lesson Bonus</p>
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
                      onClick={() => navigate(`/lesson/${languageId}/${nextLevelObj.id}?view=study`)}
                    >
                      Continue to Lesson {nextLevelObj.order}
                      <ArrowRight className="w-4 h-4" />
                    </Button>
                  )}

                  <Button
                    variant={completionSummary.passed ? 'secondary' : 'primary'}
                    size="lg"
                    icon={RotateCcw}
                    onClick={startQuizArena}
                  >
                    {completionSummary.passed ? 'Replay Quiz' : 'Retry Assessment'}
                  </Button>
                </div>
              </Card>
            )}
          </div>

          {/* RIGHT: Compact Lesson Progress & Quick Resources Panel (Desktop) */}
          <aside className="hidden xl:block xl:col-span-3 sticky top-20 space-y-4">
            <Card className="p-4 space-y-4">
              <div className="space-y-1">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Lesson Checklist
                </p>
                <h3 className="text-sm font-display font-bold text-slate-900 dark:text-white">
                  {level.title}
                </h3>
              </div>

              <ul className="space-y-2 text-xs">
                <li className="flex items-center justify-between gap-2 p-2 rounded-xl bg-slate-50 dark:bg-navy-800/70">
                  <span>1. Study Concept Notes</span>
                  <Pill tone={isStudyCompleted ? 'emerald' : 'slate'}>
                    {isStudyCompleted ? 'Done' : 'Open'}
                  </Pill>
                </li>
                <li className="flex items-center justify-between gap-2 p-2 rounded-xl bg-slate-50 dark:bg-navy-800/70">
                  <span>2. Video Lecture</span>
                  <Pill tone="cyan">{level.videos?.length || 0} Ready</Pill>
                </li>
                <li className="flex items-center justify-between gap-2 p-2 rounded-xl bg-slate-50 dark:bg-navy-800/70">
                  <span>3. Assessment (80%+)</span>
                  <Pill tone={isLevelPassed ? 'emerald' : questUnlocked ? 'purple' : 'slate'}>
                    {isLevelPassed
                      ? `${levelProgress.bestScore}%`
                      : questUnlocked
                      ? 'Ready'
                      : 'Locked'}
                  </Pill>
                </li>
              </ul>

              {level.codingChallengeId && (
                <Link
                  to={`/playground?lang=${languageId}&challenge=${level.codingChallengeId}`}
                  className="block"
                >
                  <Button variant="outline" size="sm" icon={Terminal} className="w-full">
                    Open Practical Code Lab
                  </Button>
                </Link>
              )}

              <Link to={`/learn?lang=${languageId}&unit=${level.unitId}`} className="block">
                <Button variant="ghost" size="xs" icon={ArrowLeft} className="w-full">
                  Back to {langMeta.shortName} Syllabus
                </Button>
              </Link>
            </Card>
          </aside>
        </div>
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
