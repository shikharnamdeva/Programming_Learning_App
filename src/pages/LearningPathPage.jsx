import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Lock,
  CheckCircle2,
  Play,
  RotateCcw,
  Terminal,
  Crown,
  Sparkles,
  Award,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { AppShell } from '../components/layout/AppShell';
import { Button, Card, Pill, ProgressBar } from '../components/ui/DesignSystem';
import { C_UNIT_01, getAllLanguages, getLevelsForUnit } from '../data/curriculum';
import { isLevelUnlocked } from '../services/gameEngine';

export default function LearningPathPage() {
  const { user, snapshot, updateProfile } = useAuth();
  const languages = getAllLanguages();
  const [selectedLang, setSelectedLang] = useState(user?.selectedLanguage || 'c');

  const levels = getLevelsForUnit('c', 'c_unit_01');
  const progressMap = snapshot?.progressMap || {};

  const pseudoState = { userProgress: progressMap };

  const completedCount = levels.filter(
    (l) => progressMap[`${user?.uid}_c_${l.id}`]?.status === 'completed'
  ).length;

  const handleLanguageSelect = async (lang) => {
    setSelectedLang(lang.id);
    if (lang.status === 'available' && user?.selectedLanguage !== lang.id) {
      try {
        await updateProfile({ selectedLanguage: lang.id });
      } catch {
        // Ignore non-critical preference sync error
      }
    }
  };

  const activeLanguageObj = languages.find((l) => l.id === selectedLang) || languages[0];

  return (
    <AppShell>
      <div className="space-y-8">
        {/* Language Switcher Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <Pill tone="cyan" className="mb-2">PROGRESSION MAP</Pill>
            <h1 className="text-2xl sm:text-3xl font-display font-extrabold text-slate-900 dark:text-white">
              Interactive Learning Path
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
              Pass each level with at least <strong>80% accuracy</strong> to unlock the next challenge.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {languages.map((lang) => {
              const active = selectedLang === lang.id;
              return (
                <button
                  key={lang.id}
                  type="button"
                  onClick={() => handleLanguageSelect(lang)}
                  className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border text-xs font-bold transition-all ${
                    active
                      ? 'border-quest-purple bg-quest-purple/15 text-quest-purple dark:text-white ring-2 ring-quest-purple/30'
                      : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-navy-900 text-slate-600 dark:text-slate-400'
                  }`}
                >
                  <span>{lang.icon}</span>
                  <span>{lang.name}</span>
                  {lang.status !== 'available' && <Lock className="w-3 h-3 opacity-60" />}
                </button>
              );
            })}
          </div>
        </div>

        {activeLanguageObj.status !== 'available' ? (
          <Card className="p-10 text-center max-w-2xl mx-auto space-y-4">
            <div className="text-5xl">{activeLanguageObj.icon}</div>
            <Pill tone="amber">MODULAR EXPANSION TRACK</Pill>
            <h2 className="text-2xl font-display font-extrabold text-slate-900 dark:text-white">
              {activeLanguageObj.name} Track Coming in Next Curriculum Release
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              {activeLanguageObj.tagline} CODEQUEST&apos;s modular engine is already wired for {activeLanguageObj.name}. Start with our complete 10-level <strong>C Programming Fundamentals</strong> unit today!
            </p>
            <Button onClick={() => setSelectedLang('c')} icon={Sparkles}>
              Switch to C Programming (10 Levels Live)
            </Button>
          </Card>
        ) : (
          <>
            {/* Unit 1 Header Banner */}
            <Card glow className="p-6 bg-gradient-to-r from-quest-purple/15 via-indigo-500/10 to-quest-cyan/15">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <Pill tone="purple">UNIT 1</Pill>
                    <Pill tone="emerald">+100 XP Unit Completion Bonus</Pill>
                  </div>
                  <h2 className="text-xl sm:text-2xl font-display font-extrabold text-slate-900 dark:text-white">
                    {C_UNIT_01.title}
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-1">
                    {C_UNIT_01.description}
                  </p>
                </div>
                <div className="flex items-center gap-2.5 shrink-0">
                  <div className="w-12 h-12 rounded-2xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-2xl">
                    🧭
                  </div>
                  <div className="text-xs">
                    <p className="font-bold text-slate-900 dark:text-white">Unit Badge</p>
                    <p className="text-amber-600 dark:text-amber-300 font-semibold">Code Explorer</p>
                  </div>
                </div>
              </div>

              <ProgressBar
                value={completedCount}
                max={levels.length}
                tone="emerald"
                showLabel
                label={`Unit Mastery: ${completedCount}/${levels.length} Levels`}
              />
            </Card>

            {/* Visually Connected Progression Path */}
            <div className="relative max-w-3xl mx-auto py-4">
              {/* Vertical Connector Spine */}
              <div
                aria-hidden="true"
                className="hidden sm:block absolute left-10 top-8 bottom-8 w-1 bg-gradient-to-b from-quest-purple via-quest-cyan to-slate-300 dark:to-navy-800 rounded-full"
              />

              <div className="space-y-5">
                {levels.map((lvl) => {
                  const prog = progressMap[`${user?.uid}_c_${lvl.id}`];
                  const unlocked = isLevelUnlocked(pseudoState, {
                    uid: user?.uid,
                    languageId: 'c',
                    levelOrder: lvl.order,
                    orderedLevels: levels,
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
                      {/* Connected Node Medallion */}
                      <div className="flex items-center gap-3 sm:block z-10 shrink-0">
                        <div
                          className={`w-16 h-16 sm:w-20 sm:h-20 rounded-3xl border-2 flex flex-col items-center justify-center font-display font-extrabold transition-all ${nodeBadgeStyles[state]}`}
                        >
                          {state === 'completed' ? (
                            <CheckCircle2 className="w-7 h-7" />
                          ) : state === 'locked' ? (
                            <Lock className="w-6 h-6" />
                          ) : lvl.isBoss ? (
                            <Crown className="w-7 h-7" />
                          ) : (
                            <span className="text-xl">L{lvl.order}</span>
                          )}
                          <span className="text-[10px] uppercase tracking-wider mt-0.5 opacity-90">
                            {lvl.isBoss ? 'BOSS' : `LVL ${lvl.order}`}
                          </span>
                        </div>
                      </div>

                      {/* Level Card */}
                      <Card
                        glow={isCurrentHighlight}
                        className={`flex-1 p-5 transition-all ${
                          state === 'locked' ? 'opacity-70' : ''
                        } ${isCurrentHighlight ? 'border-quest-purple/60 dark:border-quest-purple/60' : ''}`}
                      >
                        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                          <div className="space-y-1.5">
                            <div className="flex flex-wrap items-center gap-2">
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
                                <Pill tone="slate">LOCKED • PASS LEVEL {lvl.order - 1} FIRST</Pill>
                              )}
                              {lvl.isBoss && <Pill tone="amber">👑 BOSS CHALLENGE</Pill>}
                            </div>

                            <h3 className="text-lg font-display font-extrabold text-slate-900 dark:text-white">
                              Level {lvl.order}: {lvl.title}
                            </h3>
                            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
                              {lvl.subtitle}
                            </p>
                            <p className="text-xs text-slate-500 dark:text-slate-400 pt-0.5">
                              {lvl.questions.length} Interactive Quests • +25 XP Completion Bonus • ~{lvl.estimatedMinutes} min
                            </p>
                          </div>

                          <div className="flex flex-wrap items-center gap-2 shrink-0">
                            {unlocked ? (
                              <>
                                <Link to={`/lesson/c/${lvl.id}`}>
                                  <Button
                                    variant={state === 'completed' ? 'secondary' : 'primary'}
                                    size="sm"
                                    icon={state === 'completed' ? RotateCcw : Play}
                                  >
                                    {state === 'completed'
                                      ? 'Replay'
                                      : state === 'in_progress'
                                      ? 'Retry Level'
                                      : 'Start Level'}
                                  </Button>
                                </Link>
                                <Link to={`/playground?challenge=${lvl.codingChallengeId}`}>
                                  <Button variant="outline" size="sm" icon={Terminal} title="Open C Coding Challenge">
                                    Code Lab
                                  </Button>
                                </Link>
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

                {/* Unit 2 Preview Node */}
                <Card className="p-6 border-dashed border-2 border-slate-300 dark:border-slate-800 text-center space-y-2 opacity-80">
                  <div className="w-12 h-12 rounded-2xl bg-slate-200 dark:bg-navy-800 mx-auto flex items-center justify-center text-slate-500">
                    <Award className="w-6 h-6" />
                  </div>
                  <Pill tone={completedCount === 10 ? 'emerald' : 'slate'}>
                    {completedCount === 10 ? 'UNIT 1 MASTERED • READY FOR UNIT 2' : 'UNLOCKS AFTER LEVEL 10'}
                  </Pill>
                  <h3 className="font-display font-bold text-lg text-slate-900 dark:text-white">
                    Unit 2: Loops, Arrays, Functions &amp; Pointers (Expansion Module)
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                    {completedCount === 10
                      ? 'Congratulations on completing Unit 1! Administrators can publish Unit 2 levels directly from the Admin Console.'
                      : 'Complete all 10 levels in Unit 1 with 80%+ accuracy to earn the Code Explorer badge and unlock Unit 2.'}
                  </p>
                </Card>
              </div>
            </div>
          </>
        )}
      </div>
    </AppShell>
  );
}
