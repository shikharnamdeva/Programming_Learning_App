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
  Layers,
  FileEdit,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { AppShell } from '../components/layout/AppShell';
import { Button, Card, Pill, ProgressBar, Tabs } from '../components/ui/DesignSystem';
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
  const [expandedUnits, setExpandedUnits] = useState({});

  const progressMap = snapshot?.progressMap || {};
  const pseudoState = { userProgress: progressMap };

  const activeLanguageObj = languages.find((l) => l.id === selectedLang) || languages[0];
  const analytics = getLanguageProgressAnalytics(activeLanguageObj.id, progressMap, user?.uid);

  // Auto-expand either requested ?unit=... or the user's currently active unit (preventing an overcrowded flat list!)
  useEffect(() => {
    const paramUnit = searchParams.get('unit');
    if (paramUnit) {
      setExpandedUnits((prev) => ({ ...prev, [paramUnit]: true }));
      return;
    }
    const activeUnitId =
      analytics.currentLevel?.unitId || analytics.unitBreakdown[0]?.unit.id;
    if (activeUnitId) {
      setExpandedUnits({ [activeUnitId]: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeLanguageObj.id]);

  const handleLanguageSelect = async (lang) => {
    setSelectedLang(lang.id);
    setStageFilter('all');
    setSearchParams({ lang: lang.id });
    if (lang.levelsCount > 0 && user?.selectedLanguage !== lang.id) {
      try {
        await updateProfile({ selectedLanguage: lang.id });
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

  return (
    <AppShell>
      <div className="space-y-6">
        {/* Top Header & Language Selector */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div>
            <Pill tone="cyan" className="mb-2">MULTI-UNIT PROGRESSION MAP</Pill>
            <h1 className="text-2xl sm:text-3xl font-display font-extrabold text-slate-900 dark:text-white">
              {activeLanguageObj.name} Learning Path
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
              Pass each level with <strong>80%+ accuracy</strong> to unlock the next level sequentially across Beginner, Intermediate, and Advanced units.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {languages.map((lang) => {
              const active = activeLanguageObj.id === lang.id;
              return (
                <button
                  key={lang.id}
                  type="button"
                  onClick={() => handleLanguageSelect(lang)}
                  className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border text-xs font-bold transition-all ${
                    active
                      ? 'border-quest-purple bg-quest-purple/15 text-quest-purple dark:text-white ring-2 ring-quest-purple/30'
                      : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-navy-900 text-slate-600 dark:text-slate-400 hover:border-quest-cyan/50'
                  }`}
                >
                  <span>{lang.icon}</span>
                  <span>{lang.name}</span>
                  <span className="font-mono opacity-75">({lang.levelsCount}L)</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Course Summary & Beginner/Intermediate/Advanced Overview Banner */}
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
              <h2 className="text-xl font-display font-extrabold text-slate-900 dark:text-white">
                {activeLanguageObj.tagline}
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                {analytics.publishedUnitsCount} Published Units • {analytics.publishedLevelsCount} Published Levels • {analytics.completedLevelsCount} Completed • {analytics.lockedLevelsCount} Locked
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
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
            label={`Overall Published Progress: ${analytics.completedLevelsCount} / ${analytics.publishedLevelsCount} Levels (${analytics.completionPercentage}%)`}
          />

          <div className="grid sm:grid-cols-3 gap-3">
            {['beginner', 'intermediate', 'advanced'].map((stKey) => {
              const st = analytics.stageStats[stKey];
              return (
                <div
                  key={stKey}
                  className="p-3 rounded-xl bg-white/75 dark:bg-navy-900/75 border border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-3"
                >
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200">
                      {st.label}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {st.total > 0 ? `${st.completed}/${st.total} Levels (${st.percentage}%)` : 'In Syllabus Roadmap'}
                    </p>
                  </div>
                  <Pill tone={stageTone(stKey)}>
                    {st.total > 0 ? `${st.percentage}%` : 'Draft'}
                  </Pill>
                </div>
              );
            })}
          </div>
        </Card>

        {/* Stage Filter Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Tabs
            activeTab={stageFilter}
            onChange={setStageFilter}
            tabs={[
              { id: 'all', label: 'All Stages', badge: analytics.publishedLevelsCount },
              { id: 'beginner', label: 'Beginner', badge: analytics.stageStats.beginner.total },
              { id: 'intermediate', label: 'Intermediate', badge: analytics.stageStats.intermediate.total },
              { id: 'advanced', label: 'Advanced', badge: analytics.stageStats.advanced.total },
            ]}
          />
          <span className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
            <Layers className="w-3.5 h-3.5 text-quest-cyan" />
            Click any Unit header to expand or collapse its levels
          </span>
        </div>

        {/* Expandable Multi-Unit Progression Sections */}
        <div className="space-y-5">
          {visibleUnits.map((ub) => {
            const { unit, levels: unitLevels, completedLevels, totalLevels, percentage, isUnlocked, isCompleted } = ub;
            const isExpanded = Boolean(expandedUnits[unit.id]);
            const containsCurrentLevel = unitLevels.some(
              (l) => l.id === analytics.currentLevel?.id && !isCompleted
            );

            return (
              <Card
                key={unit.id}
                glow={containsCurrentLevel}
                className={`p-0 overflow-hidden transition-all ${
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
                      {isCompleted ? (
                        <Pill tone="emerald">
                          <CheckCircle2 className="w-3.5 h-3.5" /> UNIT COMPLETED
                        </Pill>
                      ) : isUnlocked ? (
                        <Pill tone="purple">ACTIVE UNIT</Pill>
                      ) : (
                        <Pill tone="slate">
                          <Lock className="w-3 h-3" /> COMPLETE UNIT {unit.order - 1} TO UNLOCK
                        </Pill>
                      )}
                      <Pill tone="amber">+{unit.unitBonusXP || 100} XP Unit Bonus</Pill>
                      {unit.badge && (
                        <Pill tone="cyan">
                          {unit.badge.icon} {unit.badge.name}
                        </Pill>
                      )}
                    </div>

                    <h3 className="text-lg sm:text-xl font-display font-extrabold text-slate-900 dark:text-white">
                      {unit.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
                      {unit.description}
                    </p>
                  </div>

                  <div className="flex items-center gap-4 shrink-0 md:w-56">
                    <div className="flex-1">
                      <ProgressBar
                        value={completedLevels}
                        max={Math.max(1, totalLevels)}
                        size="sm"
                        tone={isCompleted ? 'emerald' : 'purple'}
                        showLabel
                        label={`${completedLevels}/${totalLevels} Lvls`}
                      />
                    </div>
                    <div className="p-2 rounded-xl bg-slate-100 dark:bg-navy-800 text-slate-600 dark:text-slate-300">
                      {isExpanded ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                    </div>
                  </div>
                </button>

                {/* Expanded Unit Levels Map */}
                {isExpanded && (
                  <div className="px-5 pb-6 pt-2 border-t border-slate-200/80 dark:border-slate-800/80 bg-slate-50/40 dark:bg-navy-950/40">
                    <div className="relative max-w-3xl mx-auto pt-3">
                      <div
                        aria-hidden="true"
                        className="hidden sm:block absolute left-9 top-6 bottom-6 w-1 bg-gradient-to-b from-quest-purple via-quest-cyan to-slate-300 dark:to-navy-800 rounded-full"
                      />

                      <div className="space-y-4">
                        {unitLevels.map((lvl) => {
                          const prog = progressMap[`${user?.uid}_${activeLanguageObj.id}_${lvl.id}`];
                          const unlocked = isLevelUnlocked(pseudoState, {
                            uid: user?.uid,
                            languageId: activeLanguageObj.id,
                            levelId: lvl.id,
                            levelOrder: lvl.order,
                            orderedLevels: analytics.publishedLevels,
                          });

                          let state = 'locked';
                          if (prog?.status === 'completed') state = 'completed';
                          else if (unlocked && prog?.status === 'in_progress') state = 'in_progress';
                          else if (unlocked) state = 'available';

                          const isCurrentHighlight = state === 'available' || state === 'in_progress';

                          const nodeBadgeStyles = {
                            completed:
                              'bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-glow-emerald border-emerald-300/40',
                            available:
                              'bg-gradient-to-br from-quest-purple to-quest-cyan text-white shadow-glow-purple ring-4 ring-quest-purple/30 animate-pulse-slow border-white/30',
                            in_progress:
                              'bg-gradient-to-br from-amber-500 to-orange-600 text-white ring-4 ring-amber-500/30 border-amber-300/40',
                            locked:
                              'bg-slate-200 dark:bg-navy-800 text-slate-400 dark:text-slate-500 border-slate-300 dark:border-slate-700',
                          };

                          return (
                            <div key={lvl.id} className="relative flex flex-col sm:flex-row items-stretch sm:items-center gap-4">
                              <div className="flex items-center gap-3 sm:block z-10 shrink-0">
                                <div
                                  className={`w-16 h-16 sm:w-[72px] sm:h-[72px] rounded-3xl border-2 flex flex-col items-center justify-center font-display font-extrabold transition-all ${nodeBadgeStyles[state]}`}
                                >
                                  {state === 'completed' ? (
                                    <CheckCircle2 className="w-6 h-6" />
                                  ) : state === 'locked' ? (
                                    <Lock className="w-5 h-5" />
                                  ) : lvl.isBoss || lvl.isUnitAssessment ? (
                                    <Crown className="w-6 h-6" />
                                  ) : (
                                    <span className="text-lg">L{lvl.order}</span>
                                  )}
                                  <span className="text-[10px] uppercase tracking-wider mt-0.5 opacity-90">
                                    LVL {lvl.order}
                                  </span>
                                </div>
                              </div>

                              <Card
                                glow={isCurrentHighlight}
                                className={`flex-1 p-4 sm:p-5 transition-all ${
                                  state === 'locked' ? 'opacity-70' : ''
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
                                        <Pill tone="slate">LOCKED • PASS LEVEL {lvl.order - 1}</Pill>
                                      )}
                                      {lvl.isUnitAssessment && (
                                        <Pill tone="amber">👑 UNIT ASSESSMENT</Pill>
                                      )}
                                    </div>

                                    <h4 className="text-base sm:text-lg font-display font-extrabold text-slate-900 dark:text-white">
                                      Level {lvl.order}: {lvl.title}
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

                                    <p className="text-xs text-slate-500 dark:text-slate-400 pt-0.5">
                                      {lvl.questions.length} Interactive Quests • +25 XP Level Bonus • ~{lvl.estimatedMinutes} min
                                    </p>
                                  </div>

                                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                                    {unlocked ? (
                                      <>
                                        <Link to={`/lesson/${activeLanguageObj.id}/${lvl.id}`}>
                                          <Button
                                            variant={state === 'completed' ? 'secondary' : 'primary'}
                                            size="sm"
                                            icon={state === 'completed' ? RotateCcw : Play}
                                          >
                                            {state === 'completed'
                                              ? 'Replay'
                                              : state === 'in_progress'
                                              ? 'Retry'
                                              : 'Start'}
                                          </Button>
                                        </Link>
                                        {lvl.codingChallengeId && (
                                          <Link to={`/playground?challenge=${lvl.codingChallengeId}`}>
                                            <Button variant="outline" size="sm" icon={Terminal} title="Open Practical Coding Lab">
                                              Code Lab
                                            </Button>
                                          </Link>
                                        )}
                                      </>
                                    ) : (
                                      <Button variant="secondary" size="sm" disabled icon={Lock}>
                                        Locked
                                      </Button>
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
        </div>

        {/* Transparent Display of Draft / In-Expansion Language Syllabus Units (Section 7 & 8) */}
        {visibleDraftUnits.length > 0 && (
          <div className="space-y-3 pt-4">
            <div className="flex items-center gap-2">
              <FileEdit className="w-4 h-4 text-amber-500" />
              <h3 className="font-display font-bold text-base text-slate-900 dark:text-white">
                {activeLanguageObj.name} Syllabus Expansion Units (Draft / Authoring Pipeline)
              </h3>
            </div>
            <div className="grid md:grid-cols-2 gap-4">
              {visibleDraftUnits.map((du) => (
                <Card key={du.id} className="p-4 border-dashed border-2 opacity-80 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <Pill tone={stageTone(du.stage)}>
                      UNIT {du.order} • {String(du.stage).toUpperCase()}
                    </Pill>
                    <Pill tone="slate">DRAFT SYLLABUS UNIT</Pill>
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
