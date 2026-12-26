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
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { AppShell } from '../components/layout/AppShell';
import { Button, Card, Pill, ProgressBar, StatCard } from '../components/ui/DesignSystem';
import { DAILY_MISSIONS_CATALOG, getLeagueForXP } from '../lib/constants';
import { getRecentISTDateKeys, getISTDateKey } from '../lib/timezone';
import { getLevelsForUnit } from '../data/curriculum';
import { INITIAL_BADGES } from '../data/badges';
import { fetchLeaderboard } from '../services/backendService';

export default function DashboardPage() {
  const { user, snapshot } = useAuth();
  const [boardPreview, setBoardPreview] = useState(null);

  const levels = getLevelsForUnit('c', 'c_unit_01');
  const progressMap = snapshot?.progressMap || {};
  const achievements = snapshot?.achievements || [];
  const transactions = snapshot?.transactions || [];
  const todayActivity = snapshot?.todayActivity || {
    xpEarnedToday: 0,
    correctQuestions: 0,
    codeExercisesSolved: 0,
    lessonsCompleted: 0,
  };
  const completedMissionsToday = new Set(snapshot?.completedMissionsToday || []);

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
  }, [user?.uid, user?.totalXP]);

  const completedLevelsCount = levels.filter(
    (lvl) => progressMap[`${user?.uid}_c_${lvl.id}`]?.status === 'completed'
  ).length;

  // Determine next recommended level (first non-completed level)
  const recommendedLevel =
    levels.find((lvl) => progressMap[`${user?.uid}_c_${lvl.id}`]?.status !== 'completed') ||
    levels[levels.length - 1];

  const dailyGoalXP = user?.dailyGoalXP || 50;
  const league = getLeagueForXP(user?.totalXP || 0);
  const currentRank = boardPreview?.currentUserEntry?.rank;

  const recent14Days = getRecentISTDateKeys(14);
  const todayKey = getISTDateKey();

  const earnedBadgeObjects = INITIAL_BADGES.filter((b) =>
    achievements.some((a) => a.badgeId === b.id)
  );

  return (
    <AppShell>
      <div className="space-y-6">
        {/* Welcome & Continue Learning Hero Banner */}
        <Card glow className="p-6 sm:p-8 bg-gradient-to-br from-white via-purple-50/40 to-cyan-50/40 dark:from-navy-900 dark:via-navy-900 dark:to-indigo-950/60">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <Pill tone="purple">{league.name}</Pill>
                <Pill tone="cyan">Unit 1 • C Programming</Pill>
              </div>
              <h1 className="text-2xl sm:text-3xl font-display font-extrabold text-slate-900 dark:text-white">
                Welcome back, @{user?.username || 'coder'}! {user?.avatarEmoji || '🦊'}
              </h1>
              <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 max-w-2xl">
                {completedLevelsCount === 10
                  ? 'You conquered all 10 levels of C Programming Fundamentals! Replay quests for 100% perfection or sharpen your skills in the C Coding Playground.'
                  : `Up next: Level ${recommendedLevel.order} — ${recommendedLevel.title}. Pass with 80%+ accuracy to unlock the next stage!`}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <Link to={`/lesson/c/${recommendedLevel.id}`}>
                <Button size="lg" icon={Sparkles}>
                  {completedLevelsCount === 0 ? 'Start Level 1' : 'Continue Learning'}
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </Link>
              <Link to="/playground">
                <Button variant="secondary" size="lg" icon={Terminal}>
                  C Playground
                </Button>
              </Link>
            </div>
          </div>
        </Card>

        {/* Top 4 Stat Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <StatCard
            icon={Sparkles}
            label="Total Verified XP"
            value={`${user?.totalXP || 0} XP`}
            subtext={league.name}
            tone="purple"
          />
          <StatCard
            icon={Trophy}
            label="Global Rank"
            value={currentRank ? `#${currentRank}` : '—'}
            subtext={
              boardPreview?.totalEntries
                ? `Among ${boardPreview.totalEntries} active coders`
                : 'Verified XP Leaderboard'
            }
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
            icon={Award}
            label="Levels & Badges"
            value={`${completedLevelsCount}/10 Levels`}
            subtext={`${achievements.length} achievements unlocked`}
            tone="emerald"
          />
        </div>

        {/* Middle Grid: Unit Progress + Streak Calendar + Daily Goal & Missions */}
        <div className="grid lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 space-y-6">
            {/* Course Progress & Recommended Lesson */}
            <Card className="space-y-5">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-display font-bold text-lg text-slate-900 dark:text-white">
                    Unit 1: C Programming Fundamentals
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Complete all 10 levels to claim the Code Explorer badge &amp; +100 XP Unit Bonus
                  </p>
                </div>
                <Link to="/learn" className="text-xs font-bold text-quest-purple dark:text-quest-cyanLight hover:underline">
                  Full Map →
                </Link>
              </div>

              <ProgressBar
                value={completedLevelsCount}
                max={levels.length}
                showLabel
                label={`${completedLevelsCount} of ${levels.length} Levels Completed`}
              />

              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-navy-800/80 border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-start gap-3.5">
                  <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-quest-purple to-quest-cyan text-white font-display font-extrabold flex items-center justify-center shrink-0">
                    L{recommendedLevel.order}
                  </div>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-quest-purple dark:text-quest-cyanLight">
                      Recommended Lesson
                    </p>
                    <h3 className="font-display font-bold text-slate-900 dark:text-white">
                      {recommendedLevel.title}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {recommendedLevel.questions.length} interactive exercises • ~{recommendedLevel.estimatedMinutes} min
                    </p>
                  </div>
                </div>
                <Link to={`/lesson/c/${recommendedLevel.id}`}>
                  <Button size="sm" icon={BookOpen}>
                    Launch
                  </Button>
                </Link>
              </div>
            </Card>

            {/* 14-Day Asia/Kolkata Activity Streak Strip */}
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

              <div className="grid grid-cols-7 sm:grid-cols-14 gap-2">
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

            {/* Recent Verified XP Activity */}
            <Card className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display font-bold text-lg text-slate-900 dark:text-white">
                  Recent Verified XP Ledger
                </h2>
                <Link to="/profile" className="text-xs font-bold text-quest-purple dark:text-quest-cyanLight hover:underline">
                  Full History →
                </Link>
              </div>

              {transactions.length === 0 ? (
                <p className="text-sm text-slate-500 dark:text-slate-400 py-4 text-center">
                  No XP transactions yet — solve your first exercise in Level 1 to start earning verified XP!
                </p>
              ) : (
                <div className="space-y-2.5">
                  {transactions.slice(0, 5).map((tx) => (
                    <div
                      key={tx.id}
                      className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-navy-800/60 border border-slate-200/80 dark:border-slate-800 text-sm"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <Clock className="w-4 h-4 text-quest-cyan shrink-0" />
                        <div className="min-w-0">
                          <p className="font-semibold text-slate-800 dark:text-slate-100 capitalize truncate">
                            {String(tx.sourceType).replace(/_/g, ' ')}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400 font-mono truncate">
                            {tx.sourceId} • {tx.istDateKey}
                          </p>
                        </div>
                      </div>
                      <Pill tone="emerald">+{tx.amount} XP</Pill>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>

          {/* Right Column: Daily Goal & Missions + Earned Badges + Leaderboard Preview */}
          <div className="lg:col-span-5 space-y-6">
            {/* Daily Learning Goal & Daily Missions */}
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

            {/* Earned Badges Showcase */}
            <Card className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display font-bold text-lg text-slate-900 dark:text-white">
                  Earned Badges ({earnedBadgeObjects.length})
                </h2>
                <Link to="/achievements" className="text-xs font-bold text-quest-purple dark:text-quest-cyanLight hover:underline">
                  Gallery →
                </Link>
              </div>

              {earnedBadgeObjects.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400 py-3">
                  Complete Level 1 with 80%+ accuracy to unlock your first badge (<strong>First Steps</strong>)!
                </p>
              ) : (
                <div className="grid grid-cols-2 gap-2.5">
                  {earnedBadgeObjects.slice(0, 4).map((b) => (
                    <div
                      key={b.id}
                      className="p-3 rounded-xl bg-quest-purple/10 border border-quest-purple/25 flex items-center gap-2.5"
                    >
                      <span className="text-2xl">{b.icon}</span>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-900 dark:text-white truncate">{b.name}</p>
                        <p className="text-[11px] text-emerald-500 font-semibold">+{b.bonusXP} XP</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>

            {/* Leaderboard Preview */}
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
                      <span className="text-base">{item.avatarEmoji}</span>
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
            </Card>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
