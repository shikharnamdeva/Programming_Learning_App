import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Lock,
  CheckCircle2,
  Play,
  RotateCcw,
  Terminal,
  Crown,
  ChevronDown,
  ChevronUp,
  ChevronRight,
  Layers,
  FileEdit,
  BookOpen,
  Clock,
  Sparkles,
  Youtube,
  Compass,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { AppShell } from '../components/layout/AppShell';
import { Button, Card, Pill, ProgressBar, Tabs } from '../components/ui/DesignSystem';
import { MotionSection } from '../components/ui/MotionPrimitives';
import {
  getAllLanguages,
  getLanguageProgressAnalytics,
} from '../data/curriculum';
import { isLevelUnlocked } from '../services/gameEngine';

export default function LearningPathPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { user, snapshot, updateProfile } = useAuth();
  const languages = getAllLanguages();

  const initialLang = searchParams.get('lang') || user?.selectedLanguage || 'c';
  const [selectedLang, setSelectedLang] = useState(initialLang);
  const [stageFilter, setStageFilter] = useState('all'); // 'all' | 'beginner' | 'intermediate' | 'advanced'
  const [accessMode, setAccessMode] = useState(searchParams.get('mode') || 'study'); // 'study' (open syllabus) | 'quest' (sequential map)
  const [expandedUnits, setExpandedUnits] = useState({});

  const progressMap = snapshot?.progressMap || {};
  const telemetry = snapshot?.learningTelemetry || {};
  const studyCompletedMap = telemetry.studyCompleted || {};
  const pseudoState = { userProgress: progressMap };

  const activeLanguageObj = languages.find((l) => l.id === selectedLang) || languages[0];
  const analytics = getLanguageProgressAnalytics(activeLanguageObj.id, progressMap, user?.uid);

  // Resume target: exact last visited unfinished lesson if in this language, else recommended next unfinished lesson
  const lastVisitedInLang =
    telemetry.lastVisitedLesson?.languageId === activeLanguageObj.id
      ? analytics.publishedLevels.find((l) => l.id === telemetry.lastVisitedLesson.levelId)
      : null;
  const resumeLesson = lastVisitedInLang || analytics.continueLearningLevel || analytics.currentLevel;

  // Auto-expand either requested ?unit=... or the user's active unit
  useEffect(() => {
    const paramUnit = searchParams.get('unit');
    if (paramUnit) {
      setExpandedUnits((prev) => ({ ...prev, [paramUnit]: true }));
      return;
    }
    const activeUnitId =
      resumeLesson?.unitId || analytics.currentLevel?.unitId || analytics.unitBreakdown[0]?.unit.id;
    if (activeUnitId) {
      setExpandedUnits({ [activeUnitId]: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeLanguageObj.id]);

  const handleLanguageSelect = async (lang) => {
    setSelectedLang(lang.id);
    setStageFilter('all');
    setSearchParams({ lang: lang.id, mode: accessMode });
    if (lang.levelsCount > 0 && user?.selectedLanguage !== lang.id) {
      try {
        await updateProfile({ selectedLanguage: lang.id }, { silent: true });
      } catch {
        // Non-critical preference sync
      }
    }
  };

  const toggleUnitExpanded = (unitId) => {
    setExpandedUnits((prev) => ({ ...prev, [unitId]: !prev[unitId] }));
  };

  const setAllUnitsExpanded = (expand) => {
    const next = {};
    analytics.unitBreakdown.forEach((ub) => {
      next[ub.unit.id] = expand;
    });
    setExpandedUnits(next);
  };

  const visibleUnits = analytics.unitBreakdown.filter((ub) =>
    stageFilter === 'all' ? true : ub.unit.stage === stageFilter
  );

  const visibleDraftUnits = (analytics.draftUnits || []).filter((u) =>
    stageFilter === 'all' ? true : u.stage === stageFilter
  );

  const stageTone = (stage) =>
    stage === 'advanced' ? 'purple' : stage === 'intermediate' ? 'cyan' : 'emerald';

  const activeBreadcrumbUnit =
    visibleUnits.find((ub) => expandedUnits[ub.unit.id])?.unit ||
    visibleUnits[0]?.unit ||
    null;

  return (
    <AppShell>
      <div className="space-y-6">
        {/* Breadcrumb: Learning Path -> Language -> Level -> Unit -> Lesson (Module 1.6) */}
        <MotionSection group={0}>
          <nav
            aria-label="Curriculum Breadcrumb"
            className="flex flex-wrap items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400"
          >
            <span className="text-slate-700 dark:text-slate-200 flex items-center gap-1">
              <Compass className="w-3.5 h-3.5 text-quest-purple" />
              Learning Path
            </span>
            <ChevronRight className="w-3.5 h-3.5 opacity-60" />
            <span className="text-quest-purple dark:text-quest-cyanLight">
              {activeLanguageObj.name}
            </span>
            <ChevronRight className="w-3.5 h-3.5 opacity-60" />
            <span className="capitalize">
              {stageFilter === 'all' ? 'All Levels (Beginner → Advanced)' : `${stageFilter} Level`}
            </span>
            {activeBreadcrumbUnit && (
              <>
                <ChevronRight className="w-3.5 h-3.5 opacity-60" />
                <span className="truncate max-w-[220px]">{activeBreadcrumbUnit.title}</span>
              </>
            )}
            {resumeLesson && (
              <>
                <ChevronRight className="w-3.5 h-3.5 opacity-60" />
                <Link
                  to={`/lesson/${activeLanguageObj.id}/${resumeLesson.id}?view=study`}
                  className="truncate max-w-[200px] hover:text-quest-purple underline decoration-dotted"
                >
                  Lesson {resumeLesson.order}: {resumeLesson.title}
                </Link>
              </>
            )}
          </nav>
        </MotionSection>

        {/* Programming Language Cards Overview Grid (Module 1.6) */}
        <MotionSection group={1} className="space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
            <div>
              <Pill tone="cyan" className="mb-1.5">COMPLETE MULTI-LANGUAGE CURRICULUM</Pill>
              <h1 className="text-2xl sm:text-3xl font-display font-extrabold text-slate-900 dark:text-white">
                Programming Learning Paths
              </h1>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-0.5">
                Choose a programming track to explore Beginner, Intermediate, and Advanced units, detailed 12-part lessons, verified YouTube lectures, and hands-on coding labs.
              </p>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {languages.map((lang) => {
              const isSelected = activeLanguageObj.id === lang.id;
              const langAnalytics = getLanguageProgressAnalytics(lang.id, progressMap, user?.uid);
              const langResume = langAnalytics.continueLearningLevel || langAnalytics.currentLevel;

              return (
                <Card
                  key={lang.id}
                  interactive
                  glow={isSelected}
                  onClick={() => handleLanguageSelect(lang)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleLanguageSelect(lang);
                    }
                  }}
                  className={`p-4 cursor-pointer flex flex-col justify-between gap-3 ${
                    isSelected
                      ? 'border-quest-purple ring-2 ring-quest-purple/30'
                      : 'hover:border-quest-cyan/50'
                  }`}
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <span
                          className={`w-10 h-10 rounded-xl bg-gradient-to-br ${
                            lang.accent || 'from-quest-purple to-quest-cyan'
                          } text-white flex items-center justify-center text-xl shadow-sm`}
                        >
                          {lang.icon}
                        </span>
                        <div>
                          <h2 className="font-display font-extrabold text-sm sm:text-base text-slate-900 dark:text-white">
                            {lang.name}
                          </h2>
                          <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                            {lang.unitsCount} Units • {lang.levelsCount} Lessons • ~{lang.estimatedMinutes}m
                          </p>
                        </div>
                      </div>
                      {isSelected && <Pill tone="purple">Selected</Pill>}
                    </div>

                    <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2">
                      {lang.tagline}
                    </p>

                    {/* Beginner / Intermediate / Advanced Tier Indicators */}
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Pill tone="emerald" className="text-[10px]">
                        Beg {langAnalytics.stageStats.beginner.completed}/{langAnalytics.stageStats.beginner.total}
                      </Pill>
                      <Pill tone="cyan" className="text-[10px]">
                        Int {langAnalytics.stageStats.intermediate.completed}/{langAnalytics.stageStats.intermediate.total}
                      </Pill>
                      <Pill tone="purple" className="text-[10px]">
                        Adv {langAnalytics.stageStats.advanced.completed}/{langAnalytics.stageStats.advanced.total}
                      </Pill>
                    </div>
                  </div>

                  <div className="space-y-2 pt-1 border-t border-slate-200/70 dark:border-slate-800/80">
                    <ProgressBar
                      value={langAnalytics.completedLevelsCount}
                      max={Math.max(1, langAnalytics.publishedLevelsCount)}
                      size="sm"
                      tone={langAnalytics.completionPercentage === 100 ? 'emerald' : 'purple'}
                      showLabel
                      label={`${langAnalytics.completedLevelsCount}/${langAnalytics.publishedLevelsCount} Lessons`}
                    />
                    {langResume && (
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                          Next: L{langResume.order} {langResume.title}
                        </span>
                        <Link
                          to={`/lesson/${lang.id}/${langResume.id}?view=study`}
                          onClick={(e) => e.stopPropagation()}
                          className="text-xs font-bold text-quest-purple dark:text-quest-cyanLight hover:underline shrink-0"
                        >
                          {langAnalytics.completedLevelsCount > 0 ? 'Continue →' : 'Start →'}
                        </Link>
                      </div>
                    )}
                  </div>
                </Card>
              );
            })}
          </div>
        </MotionSection>

        {/* Active Language Overview & Continue Learning Banner */}
        <MotionSection group={2}>
          <Card glow className="p-6 space-y-5 bg-gradient-to-r from-quest-purple/15 via-indigo-500/10 to-quest-cyan/15">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <Pill tone={activeLanguageObj.isCompleteCurriculumPublished ? 'emerald' : 'cyan'}>
                    {activeLanguageObj.coverageLabel}
                  </Pill>
                  {analytics.isCourseCompleted && (
                    <Pill tone="amber">🎖️ COMPLETE TRACK MASTERED</Pill>
                  )}
                </div>
                <h2 className="text-xl sm:text-2xl font-display font-extrabold text-slate-900 dark:text-white">
                  {activeLanguageObj.icon} {activeLanguageObj.name} Syllabus
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
                  {analytics.publishedUnitsCount} Published Units ({analytics.completedUnitsCount} Completed) •{' '}
                  {analytics.publishedLevelsCount} Lessons ({analytics.completedLevelsCount} Passed) • ~
                  {activeLanguageObj.estimatedMinutes} min total study time
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {resumeLesson && (
                  <Link to={`/lesson/${activeLanguageObj.id}/${resumeLesson.id}?view=study`}>
                    <Button size="sm" icon={Sparkles}>
                      {analytics.startedLevelsCount > 0 ? 'Continue Learning' : 'Start Lesson 1'}
                    </Button>
                  </Link>
                )}
                <Link to={`/quiz/${activeLanguageObj.id}`}>
                  <Button variant="emerald" size="sm" icon={Play}>
                    30-Q Quiz (45m)
                  </Button>
                </Link>
                <Button variant="secondary" size="xs" onClick={() => setAllUnitsExpanded(true)}>
                  Expand All Units
                </Button>
                <Button variant="ghost" size="xs" onClick={() => setAllUnitsExpanded(false)}>
                  Collapse All
                </Button>
              </div>
            </div>

            <ProgressBar
              value={analytics.completedLevelsCount}
              max={Math.max(1, analytics.publishedLevelsCount)}
              tone="emerald"
              showLabel
              label={`Overall Course Progress: ${analytics.completedLevelsCount} / ${analytics.publishedLevelsCount} Lessons (${analytics.completionPercentage}%)`}
            />

            <div className="grid sm:grid-cols-3 gap-3">
              {['beginner', 'intermediate', 'advanced'].map((stKey) => {
                const st = analytics.stageStats[stKey];
                return (
                  <button
                    key={stKey}
                    type="button"
                    onClick={() => setStageFilter((curr) => (curr === stKey ? 'all' : stKey))}
                    className={`cq-tap text-left p-3 rounded-xl bg-white/80 dark:bg-navy-900/80 border flex items-center justify-between gap-3 ${
                      stageFilter === stKey
                        ? 'border-quest-purple ring-2 ring-quest-purple/30'
                        : 'border-slate-200/80 dark:border-slate-800'
                    }`}
                  >
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200">
                        {st.label} Level
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {st.total > 0
                          ? `${st.completed}/${st.total} Lessons (${st.percentage}%)`
                          : 'In Syllabus Roadmap'}
                      </p>
                    </div>
                    <Pill tone={stageTone(stKey)}>
                      {st.total > 0 ? `${st.percentage}%` : 'Draft'}
                    </Pill>
                  </button>
                );
              })}
            </div>
          </Card>
        </MotionSection>

        {/* Coordinated Level Filter & Study / Play Mode Switcher (Module 1.8 & 3.2) */}
        <MotionSection group={2} className="flex flex-wrap items-center justify-between gap-3">
          <Tabs
            activeTab={stageFilter}
            onChange={setStageFilter}
            tabs={[
              { id: 'all', label: 'All Levels', badge: analytics.publishedLevelsCount },
              { id: 'beginner', label: 'Beginner', badge: analytics.stageStats.beginner.total },
              { id: 'intermediate', label: 'Intermediate', badge: analytics.stageStats.intermediate.total },
              { id: 'advanced', label: 'Advanced', badge: analytics.stageStats.advanced.total },
            ]}
          />

          <Tabs
            activeTab={accessMode}
            onChange={(m) => {
              setAccessMode(m);
              setSearchParams({ lang: activeLanguageObj.id, mode: m });
            }}
            tabs={[
              { id: 'study', label: 'Study Syllabus (Open Access)', icon: BookOpen },
              { id: 'quest', label: 'Quest Map (80%+ Progression)', icon: Crown },
            ]}
          />
        </MotionSection>

        {/* Expandable Multi-Unit Curriculum Sections (Module 1.3) */}
        <MotionSection group={3} className="space-y-5">
          {visibleUnits.map((ub) => {
            const {
              unit,
              levels: unitLevels,
              completedLevels,
              totalLevels,
              estimatedMinutes,
              objectives,
              assessmentStatus,
              percentage,
              isUnlocked,
              isCompleted,
            } = ub;
            const isExpanded = Boolean(expandedUnits[unit.id]);
            const containsCurrentLevel = unitLevels.some(
              (l) => l.id === analytics.currentLevel?.id && !isCompleted
            );

            return (
              <Card
                key={unit.id}
                glow={containsCurrentLevel}
                className={`p-0 overflow-hidden ${
                  containsCurrentLevel ? 'border-quest-purple/60' : ''
                }`}
              >
                {/* Clickable Unit Accordion Header */}
                <button
                  type="button"
                  onClick={() => toggleUnitExpanded(unit.id)}
                  aria-expanded={isExpanded}
                  className="w-full text-left p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-slate-50/70 dark:hover:bg-navy-800/40 transition-colors"
                >
                  <div className="space-y-2 flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <Pill tone={stageTone(unit.stage)}>
                        UNIT {unit.order} • {String(unit.stage).toUpperCase()}
                      </Pill>
                      <Pill tone="slate">
                        {unit.trackCategory === 'specialization' ? 'SPECIALIZATION' : 'CORE SYLLABUS'}
                      </Pill>
                      {isCompleted ? (
                        <Pill tone="emerald">
                          <CheckCircle2 className="w-3.5 h-3.5" /> UNIT COMPLETED ({percentage}%)
                        </Pill>
                      ) : isUnlocked ? (
                        <Pill tone="purple">IN PROGRESS ({percentage}%)</Pill>
                      ) : (
                        <Pill tone="cyan">OPEN FOR STUDY • QUEST LOCKED</Pill>
                      )}
                      <Pill
                        tone={
                          assessmentStatus === 'passed'
                            ? 'emerald'
                            : assessmentStatus === 'attempted'
                            ? 'amber'
                            : 'slate'
                        }
                      >
                        👑 Assessment:{' '}
                        {assessmentStatus === 'passed'
                          ? 'Passed'
                          : assessmentStatus === 'attempted'
                          ? 'In Progress'
                          : 'Ready'}
                      </Pill>
                    </div>

                    <h3 className="text-lg sm:text-xl font-display font-extrabold text-slate-900 dark:text-white">
                      {unit.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
                      {unit.description}
                    </p>

                    {/* Unit Metadata: Total Lessons, Estimated Learning Time, Bonus XP */}
                    <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500 dark:text-slate-400 pt-0.5">
                      <span className="inline-flex items-center gap-1">
                        <Layers className="w-3.5 h-3.5 text-quest-purple" />
                        {totalLevels} {totalLevels === 1 ? 'Lesson' : 'Lessons'}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-quest-cyan" />~{estimatedMinutes} min estimated
                      </span>
                      <span>+{unit.unitBonusXP || 100} XP Unit Bonus</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 shrink-0 md:w-56">
                    <div className="flex-1">
                      <ProgressBar
                        value={completedLevels}
                        max={Math.max(1, totalLevels)}
                        size="sm"
                        tone={isCompleted ? 'emerald' : 'purple'}
                        showLabel
                        label={`${completedLevels}/${totalLevels} (${percentage}%)`}
                      />
                    </div>
                    <div className="p-2 rounded-xl bg-slate-100 dark:bg-navy-800 text-slate-600 dark:text-slate-300">
                      {isExpanded ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                    </div>
                  </div>
                </button>

                {/* Expanded Unit Objectives & Lessons */}
                {isExpanded && (
                  <div className="cq-expand-panel px-5 pb-6 pt-4 border-t border-slate-200/80 dark:border-slate-800/80 bg-slate-50/40 dark:bg-navy-950/40 space-y-5">
                    {/* Unit Learning Objectives */}
                    {objectives.length > 0 && (
                      <div className="max-w-4xl mx-auto p-4 rounded-2xl bg-white/80 dark:bg-navy-900/80 border border-slate-200/80 dark:border-slate-800 space-y-2">
                        <p className="text-xs font-bold uppercase tracking-wider text-quest-purple dark:text-quest-cyanLight">
                          Unit Learning Objectives
                        </p>
                        <ul className="grid sm:grid-cols-2 gap-2 text-xs text-slate-700 dark:text-slate-300">
                          {objectives.map((obj) => (
                            <li key={obj} className="flex items-start gap-2">
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                              <span>{obj}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    <div className="relative max-w-4xl mx-auto pt-1">
                      <div
                        aria-hidden="true"
                        className="hidden sm:block absolute left-9 top-6 bottom-6 w-1 bg-gradient-to-b from-quest-purple via-quest-cyan to-slate-300 dark:to-navy-800 rounded-full"
                      />

                      <div className="space-y-4">
                        {unitLevels.map((lvl) => {
                          const prog = progressMap[`${user?.uid}_${activeLanguageObj.id}_${lvl.id}`];
                          const studyDone = Boolean(studyCompletedMap[`${activeLanguageObj.id}_${lvl.id}`]);
                          const questUnlocked = isLevelUnlocked(pseudoState, {
                            uid: user?.uid,
                            languageId: activeLanguageObj.id,
                            levelId: lvl.id,
                            levelOrder: lvl.order,
                            orderedLevels: analytics.publishedLevels,
                          });

                          let state = 'locked';
                          if (prog?.status === 'completed') state = 'completed';
                          else if (questUnlocked && prog?.status === 'in_progress') state = 'in_progress';
                          else if (questUnlocked) state = 'available';

                          const isCurrentHighlight = state === 'available' || state === 'in_progress';

                          const nodeBadgeStyles = {
                            completed:
                              'bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-glow-emerald border-emerald-300/40',
                            available:
                              'bg-gradient-to-br from-quest-purple to-quest-cyan text-white shadow-glow-purple ring-4 ring-quest-purple/30 border-white/30',
                            in_progress:
                              'bg-gradient-to-br from-amber-500 to-orange-600 text-white ring-4 ring-amber-500/30 border-amber-300/40',
                            locked:
                              accessMode === 'study'
                                ? 'bg-gradient-to-br from-slate-700 to-navy-800 text-cyan-300 border-cyan-500/30'
                                : 'bg-slate-200 dark:bg-navy-800 text-slate-400 dark:text-slate-500 border-slate-300 dark:border-slate-700',
                          };

                          return (
                            <div key={lvl.id} className="relative flex flex-col sm:flex-row items-stretch sm:items-center gap-4">
                              <div className="flex items-center gap-3 sm:block z-10 shrink-0">
                                <div
                                  className={`w-16 h-16 sm:w-[72px] sm:h-[72px] rounded-3xl border-2 flex flex-col items-center justify-center font-display font-extrabold ${nodeBadgeStyles[state]}`}
                                >
                                  {state === 'completed' ? (
                                    <CheckCircle2 className="w-6 h-6" />
                                  ) : state === 'locked' && accessMode === 'quest' ? (
                                    <Lock className="w-5 h-5" />
                                  ) : lvl.isBoss || lvl.isUnitAssessment ? (
                                    <Crown className="w-6 h-6" />
                                  ) : (
                                    <span className="text-lg">L{lvl.order}</span>
                                  )}
                                  <span className="text-[10px] uppercase tracking-wider mt-0.5 opacity-90">
                                    LES {lvl.order}
                                  </span>
                                </div>
                              </div>

                              <Card
                                glow={isCurrentHighlight}
                                className={`flex-1 p-4 sm:p-5 ${
                                  state === 'locked' && accessMode === 'quest' ? 'opacity-75' : ''
                                }`}
                              >
                                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                                  <div className="space-y-1.5 min-w-0">
                                    <div className="flex flex-wrap items-center gap-1.5">
                                      {state === 'completed' && (
                                        <Pill tone="emerald">COMPLETED • BEST {prog.bestScore}%</Pill>
                                      )}
                                      {state === 'available' && (
                                        <Pill tone="purple">AVAILABLE NOW</Pill>
                                      )}
                                      {state === 'in_progress' && (
                                        <Pill tone="amber">IN PROGRESS • LAST {prog.lastScore}% (NEED 80%)</Pill>
                                      )}
                                      {state === 'locked' && (
                                        <Pill tone={accessMode === 'study' ? 'cyan' : 'slate'}>
                                          {accessMode === 'study'
                                            ? 'OPEN STUDY & VIDEO ACCESS'
                                            : `QUEST LOCKED • PASS LESSON ${lvl.order - 1}`}
                                        </Pill>
                                      )}
                                      {studyDone && state !== 'completed' && (
                                        <Pill tone="cyan">📖 Notes Read</Pill>
                                      )}
                                      {lvl.isUnitAssessment && (
                                        <Pill tone="amber">👑 UNIT ASSESSMENT</Pill>
                                      )}
                                    </div>

                                    <h4 className="text-base sm:text-lg font-display font-extrabold text-slate-900 dark:text-white">
                                      Lesson {lvl.order}: {lvl.title}
                                    </h4>
                                    <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
                                      {lvl.subtitle}
                                    </p>

                                    {Array.isArray(lvl.subtopics) && lvl.subtopics.length > 0 && (
                                      <div className="flex flex-wrap gap-1.5 pt-1">
                                        {lvl.subtopics.map((sub) => (
                                          <span
                                            key={sub}
                                            className="text-[11px] px-2 py-0.5 rounded-md bg-slate-100 dark:bg-navy-800 text-slate-600 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700/80"
                                          >
                                            {sub}
                                          </span>
                                        ))}
                                      </div>
                                    )}

                                    <p className="text-xs text-slate-500 dark:text-slate-400 pt-0.5 flex flex-wrap items-center gap-3">
                                      <span>{lvl.questions.length} Assessment Exercises</span>
                                      {lvl.videos?.length > 0 && (
                                        <span className="inline-flex items-center gap-1 text-rose-600 dark:text-rose-400">
                                          <Youtube className="w-3.5 h-3.5" />
                                          {lvl.videos.length} Video Lectures
                                        </span>
                                      )}
                                      <span>~{lvl.estimatedMinutes} min</span>
                                    </p>
                                  </div>

                                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                                    {/* Study Notes & Video Lectures are ALWAYS accessible so advanced topics aren't gated unnecessarily! */}
                                    <Link to={`/lesson/${activeLanguageObj.id}/${lvl.id}?view=study`}>
                                      <Button
                                        variant={questUnlocked && accessMode === 'quest' ? 'secondary' : 'primary'}
                                        size="sm"
                                        icon={BookOpen}
                                      >
                                        Study Lesson
                                      </Button>
                                    </Link>

                                    {questUnlocked ? (
                                      <Link to={`/lesson/${activeLanguageObj.id}/${lvl.id}?view=quiz`}>
                                        <Button
                                          variant={state === 'completed' ? 'secondary' : 'emerald'}
                                          size="sm"
                                          icon={state === 'completed' ? RotateCcw : Play}
                                        >
                                          {state === 'completed'
                                            ? 'Replay Quiz'
                                            : state === 'in_progress'
                                            ? 'Retry Quiz'
                                            : 'Take Quiz'}
                                        </Button>
                                      </Link>
                                    ) : (
                                      accessMode === 'quest' && (
                                        <Button variant="secondary" size="sm" disabled icon={Lock} title={`Pass Lesson ${lvl.order - 1} to unlock graded Quest XP`}>
                                          Quest Locked
                                        </Button>
                                      )
                                    )}

                                    {lvl.codingChallengeId && (
                                      <Link to={`/playground?lang=${activeLanguageObj.id}&challenge=${lvl.codingChallengeId}`}>
                                        <Button variant="outline" size="sm" icon={Terminal} title="Open Practical Coding Lab">
                                          Code Lab
                                        </Button>
                                      </Link>
                                    )}
                                  </div>
                                </div>
                              </Card>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}
              </Card>
            );
          })}
        </MotionSection>

        {/* Optional Specialization & Authoring Pipeline Units (Separated cleanly from Core Topics!) */}
        {visibleDraftUnits.length > 0 && (
          <div className="space-y-3 pt-4">
            <div className="flex items-center gap-2">
              <FileEdit className="w-4 h-4 text-amber-500" />
              <h3 className="font-display font-bold text-base text-slate-900 dark:text-white">
                {activeLanguageObj.name} Optional Specializations &amp; Upcoming Modules (In Authoring)
              </h3>
            </div>
            <div className="grid md:grid-cols-2 gap-4">
              {visibleDraftUnits.map((du) => (
                <Card key={du.id} className="p-4 border-dashed border-2 opacity-85 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <Pill tone={stageTone(du.stage)}>
                        UNIT {du.order} • {String(du.stage).toUpperCase()}
                      </Pill>
                      <Pill tone="cyan">
                        {du.trackCategory === 'specialization' ? 'OPTIONAL SPECIALIZATION' : 'EXPANSION'}
                      </Pill>
                    </div>
                    <Pill tone="slate">IN AUTHORING (NOT COUNTED COMPLETE)</Pill>
                  </div>
                  <h4 className="font-display font-bold text-sm text-slate-900 dark:text-white">
                    {du.title}
                  </h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{du.description}</p>
                </Card>
              ))}
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
