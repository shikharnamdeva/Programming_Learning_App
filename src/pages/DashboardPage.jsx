import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Sparkles,
  Flame,
  Trophy,
  Award,
  Target,
  ArrowRight,
  CheckCircle2,
  Clock,
  Crown,
  Terminal,
  BookOpen,
  Layers,
  Lock,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { AppShell } from '../components/layout/AppShell';
import { Button, Card, Pill, ProgressBar, StatCard } from '../components/ui/DesignSystem';
import { AnimatedNumber, MotionSection } from '../components/ui/MotionPrimitives';
import { ProfileAvatar } from '../components/avatar/ProfileAvatar';
import { DAILY_MISSIONS_CATALOG, getLeagueForXP } from '../lib/constants';
import { getRecentISTDateKeys, getISTDateKey } from '../lib/timezone';
import {
  getAllLanguages,
  getCompleteBadgeCatalog,
  getLanguageProgressAnalytics,
  isUnitBadge,
} from '../data/curriculum';
import { fetchLeaderboard } from '../services/backendService';

export default function DashboardPage() {
  const { user, snapshot, updateProfile } = useAuth();
  const [boardPreview, setBoardPreview] = useState(null);

  const languages = getAllLanguages();
  const activeLangId = user?.selectedLanguage || 'c';
  const activeLang = languages.find((l) => l.id === activeLangId) || languages[0];

  const progressMap = snapshot?.progressMap || {};
  const achievements = (snapshot?.achievements || []).filter(
    (a) => !isUnitBadge(a.badgeSnapshot || a.badgeId)
  );
  const transactions = snapshot?.transactions || [];
  const todayActivity = snapshot?.todayActivity || {
    xpEarnedToday: 0,
    correctQuestions: 0,
    codeExercisesSolved: 0,
    lessonsCompleted: 0,
  };
  const completedMissionsToday = new Set(snapshot?.completedMissionsToday || []);

  const analytics = getLanguageProgressAnalytics(activeLang.id, progressMap, user?.uid);
  const lastVisitedInActiveLang =
    snapshot?.learningTelemetry?.lastVisitedLesson?.languageId === activeLang.id
      ? analytics.publishedLevels.find(
          (l) => l.id === snapshot.learningTelemetry.lastVisitedLesson.levelId
        )
      : null;
  const recommendedLevel =
    lastVisitedInActiveLang || analytics.continueLearningLevel || analytics.currentLevel;

  useEffect(() => {
    let mounted = true;
    fetchLeaderboard({ boardType: 'global', currentUid: user?.uid, page: 1, pageSize: 5 })
      .then((res) => {
        if (mounted) setBoardPreview(res);
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, [user?.uid, user?.totalXP, user?.avatarType, user?.avatarId, user?.avatarPhotoVersion]);

  const dailyGoalXP = user?.dailyGoalXP || 50;
  const league = getLeagueForXP(user?.totalXP || 0);
  const currentRank = boardPreview?.currentUserEntry?.rank;

  const recent14Days = getRecentISTDateKeys(14);
  const todayKey = getISTDateKey();

  const badgeCatalogMap = new Map(getCompleteBadgeCatalog().map((b) => [b.id, b]));
  const earnedBadgeObjects = achievements.map((a) => {
    const cat = badgeCatalogMap.get(a.badgeId);
    return cat || a.badgeSnapshot || { id: a.badgeId, name: a.badgeId, icon: '🏅', bonusXP: a.bonusXpAwarded || 0 };
  });

  const handleQuickLangChange = async (langId) => {
    if (langId === activeLang.id) return;
    try {
      await updateProfile({ selectedLanguage: langId });
    } catch {
      // Non-critical UI preference sync
    }
  };

  return (
    <AppShell>
      <div className="space-y-6">
        {/* Welcome & Continue Learning Hero Banner (Coordinated Scale Group 0) */}
        <MotionSection group={0} mode="scale">
        <Card glow className="p-6 sm:p-8 bg-gradient-to-br from-white via-purple-50/40 to-cyan-50/40 dark:from-navy-900 dark:via-navy-900 dark:to-indigo-950/60 space-y-5">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <Pill tone="purple">{league.name}</Pill>
                <Pill tone="cyan">
                  {activeLang.icon} {activeLang.name} • {analytics.publishedUnitsCount} Published Unit{analytics.publishedUnitsCount === 1 ? '' : 's'} ({analytics.publishedLevelsCount} Levels)
                </Pill>
                {analytics.isCourseCompleted && (
                  <Pill tone="emerald">🏆 COMPLETE LANGUAGE MASTERED</Pill>
                )}
              </div>

              <div className="flex items-center gap-3.5">
                <ProfileAvatar profile={user} size="lg" shape="circle" ring eager />
                <h1 className="text-2xl sm:text-3xl font-display font-extrabold text-slate-900 dark:text-white">
                  Welcome back, @{user?.username || 'coder'}!
                </h1>
              </div>

              <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 max-w-2xl">
                {analytics.isCourseCompleted
                  ? `You have conquered all ${analytics.publishedLevelsCount} published levels across every unit of ${activeLang.name}! Explore another language track or sharpen your skills in the Coding Playground.`
                  : recommendedLevel
                  ? `Current Level: Level ${recommendedLevel.order} — ${recommendedLevel.title} (${recommendedLevel.unitTitle}). Pass with 80%+ accuracy to unlock the next challenge!`
                  : `Select a published curriculum track below to begin your quest.`}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              {recommendedLevel && (
                <Link to={`/lesson/${activeLang.id}/${recommendedLevel.id}`}>
                  <Button size="lg" icon={Sparkles}>
                    {analytics.completedLevelsCount === 0 ? 'Start Level 1' : 'Continue Learning'}
                    <ArrowRight className="w-4 h-4" />
                  </Button>
                </Link>
              )}
              <Link to="/tournaments">
                <Button variant="outline" size="lg" icon={Trophy}>
                  Weekly Arena
                </Button>
              </Link>
              <Link to="/playground">
                <Button variant="secondary" size="lg" icon={Terminal}>
                  Coding Lab
                </Button>
              </Link>
            </div>
          </div>

          {/* Quick Language Switcher Strip */}
          <div className="pt-4 border-t border-slate-200/80 dark:border-slate-800/80 flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500 mr-1">
              Active Track:
            </span>
            {languages.map((lang) => (
              <button
                key={lang.id}
                type="button"
                onClick={() => handleQuickLangChange(lang.id)}
                className={`cq-tap inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border ${
                  lang.id === activeLang.id
                    ? 'border-quest-purple bg-quest-purple/15 text-quest-purple dark:text-white'
                    : 'border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-navy-900/70 text-slate-600 dark:text-slate-400 hover:border-quest-cyan/50'
                }`}
              >
                <span>{lang.icon}</span>
                <span>{lang.shortName}</span>
                <span className="opacity-70 font-mono">({lang.levelsCount}L)</span>
              </button>
            ))}
          </div>
        </Card>
        </MotionSection>

        {/* Top 4 Stat Cards (Coordinated Parallel Group 1) */}
        <MotionSection group={1} className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <StatCard
            icon={Sparkles}
            label="Total Verified XP"
            value={
              <span>
                <AnimatedNumber value={user?.totalXP || 0} /> XP
              </span>
            }
            subtext={league.name}
            tone="purple"
          />
          <StatCard
            icon={Layers}
            label={`${activeLang.shortName} Course Completion`}
            value={`${analytics.completionPercentage}%`}
            subtext={`${analytics.completedLevelsCount}/${analytics.publishedLevelsCount} Done • ${analytics.lockedLevelsCount} Locked`}
            tone="cyan"
          />
          <StatCard
            icon={Flame}
            label="Learning Streak"
            value={`${user?.currentStreak || 0} Days`}
            subtext={`Best streak: ${user?.longestStreak || 0} days (IST)`}
            tone="amber"
          />
          <StatCard
            icon={Trophy}
            label="Global Rank & Badges"
            value={currentRank ? `#${currentRank}` : '—'}
            subtext={`${achievements.length} verified badges earned`}
            tone="emerald"
          />
        </MotionSection>

        {/* Middle Grid (Coordinated Parallel Group 2) */}
        <MotionSection group={2} className="grid lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 space-y-6">
            {/* Overall + Beginner / Intermediate / Advanced Progress */}
            <Card className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-display font-bold text-lg text-slate-900 dark:text-white">
                    {activeLang.name} Mastery Breakdown
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {analytics.publishedUnitsCount} Published Units ({analytics.totalSyllabusUnits} Total Syllabus Units) • {analytics.completedLevelsCount} Completed • {analytics.availableLevelsCount} Available • {analytics.lockedLevelsCount} Locked
                  </p>
                </div>
                <Link
                  to={`/learn?lang=${activeLang.id}`}
                  className="text-xs font-bold text-quest-purple dark:text-quest-cyanLight hover:underline"
                >
                  Open Multi-Unit Map →
                </Link>
              </div>

              <ProgressBar
                value={analytics.completedLevelsCount}
                max={Math.max(1, analytics.publishedLevelsCount)}
                showLabel
                label={`Overall Published Curriculum (${analytics.completedLevelsCount}/${analytics.publishedLevelsCount} Levels)`}
              />

              {/* Beginner / Intermediate / Advanced Stage Bars */}
              <div className="grid sm:grid-cols-3 gap-3 pt-1">
                {[
                  { key: 'beginner', tone: 'emerald' },
                  { key: 'intermediate', tone: 'cyan' },
                  { key: 'advanced', tone: 'purple' },
                ].map(({ key, tone }) => {
                  const st = analytics.stageStats[key];
                  return (
                    <div
                      key={key}
                      className="p-3.5 rounded-2xl bg-slate-50 dark:bg-navy-800/70 border border-slate-200 dark:border-slate-800 space-y-2"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200">
                          {st.label}
                        </span>
                        <Pill tone={tone}>
                          {st.completed}/{st.total}
                        </Pill>
                      </div>
                      <ProgressBar
                        value={st.completed}
                        max={Math.max(1, st.total)}
                        size="sm"
                        tone={tone}
                      />
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        {st.total > 0 ? `${st.percentage}% mastered` : 'Expansion stage in draft'}
                      </p>
                    </div>
                  );
                })}
              </div>

              {/* Next Recommended Lesson Card */}
              {recommendedLevel && (
                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-navy-800/80 border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-start gap-3.5">
                    <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-quest-purple to-quest-cyan text-white font-display font-extrabold flex items-center justify-center shrink-0">
                      L{recommendedLevel.order}
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-xs font-semibold uppercase tracking-wider text-quest-purple dark:text-quest-cyanLight">
                          Next Recommended Lesson
                        </span>
                        <Pill tone="slate">{recommendedLevel.stage}</Pill>
                      </div>
                      <h3 className="font-display font-bold text-slate-900 dark:text-white mt-0.5">
                        {recommendedLevel.title}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        {recommendedLevel.unitTitle} • {recommendedLevel.questions.length} interactive exercises • ~{recommendedLevel.estimatedMinutes} min
                      </p>
                    </div>
                  </div>
                  <Link to={`/lesson/${activeLang.id}/${recommendedLevel.id}`}>
                    <Button size="sm" icon={BookOpen}>
                      Launch
                    </Button>
                  </Link>
                </div>
              )}
            </Card>

            {/* Unit-Wise Progress Overview */}
            <Card className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display font-bold text-lg text-slate-900 dark:text-white">
                  Unit-Wise Progress ({analytics.unitBreakdown.length} Published Units)
                </h2>
                <Link
                  to={`/learn?lang=${activeLang.id}`}
                  className="text-xs font-bold text-quest-purple dark:text-quest-cyanLight hover:underline"
                >
                  Expand Units →
                </Link>
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                {analytics.unitBreakdown.map((ub) => (
                  <Link
                    key={ub.unit.id}
                    to={`/learn?lang=${activeLang.id}&unit=${ub.unit.id}`}
                    className="p-3.5 rounded-2xl bg-slate-50 dark:bg-navy-800/60 border border-slate-200 dark:border-slate-800 hover:border-quest-purple/50 transition-all space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <Pill
                        tone={
                          ub.unit.stage === 'advanced'
                            ? 'purple'
                            : ub.unit.stage === 'intermediate'
                            ? 'cyan'
                            : 'emerald'
                        }
                      >
                        U{ub.unit.order} • {ub.unit.stage}
                      </Pill>
                      {ub.isCompleted ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                      ) : !ub.isUnlocked ? (
                        <Lock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      ) : (
                        <span className="text-xs font-mono font-bold text-quest-cyan">
                          {ub.completedLevels}/{ub.totalLevels}
                        </span>
                      )}
                    </div>
                    <p className="text-xs font-bold text-slate-900 dark:text-white line-clamp-1">
                      {ub.unit.title}
                    </p>
                    <ProgressBar
                      value={ub.completedLevels}
                      max={Math.max(1, ub.totalLevels)}
                      size="sm"
                      tone={ub.isCompleted ? 'emerald' : 'purple'}
                    />
                  </Link>
                ))}
              </div>
            </Card>

            {/* 14-Day Asia/Kolkata Streak Calendar */}
            <Card className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-display font-bold text-lg text-slate-900 dark:text-white">
                    14-Day Streak Calendar (Asia/Kolkata)
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Milestones: 3d (+20 XP) • 7d (+50 XP) • 15d (+100 XP) • 30d (+250 XP)
                  </p>
                </div>
                <Pill tone="amber">
                  <Flame className="w-3.5 h-3.5" /> {user?.currentStreak || 0}d
                </Pill>
              </div>

              <div className="grid grid-cols-7 gap-2">
                {recent14Days.map((dateKey) => {
                  const act = snapshot?.activityMap?.[dateKey];
                  const active = Boolean(act?.qualifyingActivity);
                  const isToday = dateKey === todayKey;
                  const dayNum = dateKey.slice(8, 10);
                  return (
                    <div
                      key={dateKey}
                      title={`${dateKey}: ${act?.xpEarnedToday || 0} XP`}
                      className={`p-2 rounded-xl border text-center flex flex-col items-center justify-center gap-1 ${
                        active
                          ? 'bg-amber-500/15 border-amber-500/40 text-amber-600 dark:text-amber-300'
                          : isToday
                          ? 'border-quest-purple/50 bg-quest-purple/5 text-slate-600 dark:text-slate-300'
                          : 'border-slate-200 dark:border-slate-800 text-slate-400'
                      }`}
                    >
                      <span className="text-[10px] font-mono">{dayNum}</span>
                      <span className="text-xs">{active ? '🔥' : '·'}</span>
                    </div>
                  );
                })}
              </div>
            </Card>
          </div>

          {/* Right Column */}
          <div className="lg:col-span-5 space-y-6">
            {/* Daily Goal & Missions */}
            <Card className="space-y-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Target className="w-5 h-5 text-quest-cyan" />
                  <h2 className="font-display font-bold text-lg text-slate-900 dark:text-white">
                    Daily Goal &amp; Missions
                  </h2>
                </div>
                <Pill tone={todayActivity.xpEarnedToday >= dailyGoalXP ? 'emerald' : 'cyan'}>
                  {todayActivity.xpEarnedToday}/{dailyGoalXP} XP
                </Pill>
              </div>

              <ProgressBar
                value={todayActivity.xpEarnedToday}
                max={dailyGoalXP}
                tone="emerald"
                showLabel
                label="Today's XP Target"
              />

              <div className="space-y-3 pt-1">
                {DAILY_MISSIONS_CATALOG.map((m) => {
                  const target = m.id === 'earn_daily_xp_goal' ? dailyGoalXP : m.target;
                  const current = Math.min(target, Number(todayActivity[m.metric]) || 0);
                  const done = completedMissionsToday.has(m.id) || current >= target;
                  return (
                    <div
                      key={m.id}
                      className={`p-3 rounded-xl border ${
                        done
                          ? 'bg-emerald-500/10 border-emerald-500/30'
                          : 'bg-slate-50 dark:bg-navy-800/60 border-slate-200 dark:border-slate-800'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-1.5">
                        <div className="flex items-center gap-2">
                          {done ? (
                            <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                          ) : (
                            <span className="w-4 h-4 rounded-full border-2 border-slate-400 shrink-0" />
                          )}
                          <span className="text-xs font-bold text-slate-900 dark:text-white">
                            {m.title}
                          </span>
                        </div>
                        <Pill tone={done ? 'emerald' : 'purple'}>+{m.xpReward} XP</Pill>
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mb-2">{m.description}</p>
                      <ProgressBar value={current} max={target} size="sm" tone={done ? 'emerald' : 'purple'} />
                    </div>
                  );
                })}
              </div>
            </Card>

            {/* Earned Milestone & Unit Badges */}
            <Card className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display font-bold text-lg text-slate-900 dark:text-white flex items-center gap-2">
                  <Award className="w-5 h-5 text-amber-400" />
                  Earned Badges ({earnedBadgeObjects.length})
                </h2>
                <Link to="/achievements" className="text-xs font-bold text-quest-purple dark:text-quest-cyanLight hover:underline">
                  All Badges →
                </Link>
              </div>

              {earnedBadgeObjects.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400 py-3">
                  Complete Level 1 for <strong>First Steps</strong>, finish units for Unit Badges, and hit every 10 levels (10, 20, 30...100+) for Milestone Badges!
                </p>
              ) : (
                <div className="grid grid-cols-2 gap-2.5">
                  {earnedBadgeObjects.slice(0, 6).map((b) => (
                    <div
                      key={b.id}
                      className="p-3 rounded-xl bg-quest-purple/10 border border-quest-purple/25 flex items-center gap-2.5"
                    >
                      <span className="text-2xl">{b.icon || '🏅'}</span>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-900 dark:text-white truncate">{b.name}</p>
                        <p className="text-[11px] text-emerald-500 font-semibold">+{b.bonusXP} XP</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>

            {/* Leaderboard Preview & Recent Ledger */}
            <Card className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display font-bold text-lg text-slate-900 dark:text-white">
                  Global Standings
                </h2>
                <Link to="/leaderboard" className="text-xs font-bold text-quest-purple dark:text-quest-cyanLight hover:underline">
                  All Leagues →
                </Link>
              </div>

              <div className="space-y-2">
                {(boardPreview?.items || []).map((item) => (
                  <div
                    key={item.uid}
                    className={`flex items-center justify-between p-2.5 rounded-xl border text-xs ${
                      item.isCurrentUser
                        ? 'bg-quest-purple/15 border-quest-purple/40'
                        : 'bg-slate-50 dark:bg-navy-800/60 border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="w-6 text-center font-display font-bold">
                        {item.rank === 1 ? <Crown className="w-4 h-4 text-amber-400 mx-auto" /> : `#${item.rank}`}
                      </span>
                      <ProfileAvatar
                        profile={item.isCurrentUser ? user : item}
                        size="xs"
                        shape="circle"
                      />
                      <span className="font-bold text-slate-900 dark:text-white truncate">
                        @{item.username}
                      </span>
                    </div>
                    <span className="font-mono font-bold text-quest-purple dark:text-quest-cyanLight">
                      {item.xp} XP
                    </span>
                  </div>
                ))}
              </div>

              {transactions.length > 0 && (
                <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-500">Latest Verified XP</span>
                    <Link to="/profile" className="text-quest-purple dark:text-quest-cyanLight hover:underline">
                      Ledger →
                    </Link>
                  </div>
                  {transactions.slice(0, 3).map((tx) => (
                    <div key={tx.id} className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-300">
                      <span className="inline-flex items-center gap-1.5 truncate">
                        <Clock className="w-3.5 h-3.5 text-quest-cyan shrink-0" />
                        <span className="capitalize truncate">{String(tx.sourceType).replace(/_/g, ' ')}</span>
                      </span>
                      <span className="font-mono font-bold text-emerald-500">+{tx.amount} XP</span>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>
        </MotionSection>
      </div>
    </AppShell>
  );
}
