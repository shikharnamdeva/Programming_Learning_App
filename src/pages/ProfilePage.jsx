import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Sparkles,
  Trophy,
  Flame,
  Award,
  CheckCircle2,
  Settings,
  Clock,
  Calendar,
  Layers,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { AppShell } from '../components/layout/AppShell';
import { Button, Card, Pill, ProgressBar, StatCard } from '../components/ui/DesignSystem';
import { AnimatedNumber, MotionSection } from '../components/ui/MotionPrimitives';
import { ProfileAvatar } from '../components/avatar/ProfileAvatar';
import { getLeagueForXP } from '../lib/constants';
import { getRecentISTDateKeys } from '../lib/timezone';
import {
  getAllLanguages,
  getCompleteBadgeCatalog,
  getLanguageProgressAnalytics,
  isUnitBadge,
} from '../data/curriculum';
import { fetchLeaderboard } from '../services/backendService';

export default function ProfilePage() {
  const { user, snapshot } = useAuth();
  const [globalRank, setGlobalRank] = useState(null);
  const [weeklyRank, setWeeklyRank] = useState(null);

  const languages = getAllLanguages();
  const activeLangId = user?.selectedLanguage || 'c';
  const activeLang = languages.find((l) => l.id === activeLangId) || languages[0];

  const badgeCatalog = getCompleteBadgeCatalog();
  const badgeMap = new Map(badgeCatalog.map((b) => [b.id, b]));
  const achievements = (snapshot?.achievements || []).filter(
    (a) => !isUnitBadge(a.badgeSnapshot || a.badgeId)
  );
  const transactions = snapshot?.transactions || [];
  const progressMap = snapshot?.progressMap || {};
  const progressList = Object.values(progressMap);
  const completedLevels = progressList.filter((p) => p.status === 'completed');

  const activeAnalytics = getLanguageProgressAnalytics(activeLang.id, progressMap, user?.uid);
  const perLanguageAnalytics = languages.map((lang) => ({
    lang,
    analytics: getLanguageProgressAnalytics(lang.id, progressMap, user?.uid),
  }));

  const avgBestScore =
    completedLevels.length > 0
      ? Math.round(
          completedLevels.reduce((acc, p) => acc + (Number(p.bestScore) || 0), 0) /
            completedLevels.length
        )
      : 0;

  useEffect(() => {
    if (!user?.uid) return;
    fetchLeaderboard({ boardType: 'global', currentUid: user.uid }).then((res) =>
      setGlobalRank(res.currentUserEntry)
    );
    fetchLeaderboard({ boardType: 'weekly', currentUid: user.uid }).then((res) =>
      setWeeklyRank(res.currentUserEntry)
    );
  }, [user?.uid, user?.totalXP]);

  const league = getLeagueForXP(user?.totalXP || 0);
  const recent28Days = getRecentISTDateKeys(28);
  const earnedBadges = achievements.map(
    (a) =>
      badgeMap.get(a.badgeId) ||
      a.badgeSnapshot || {
        id: a.badgeId,
        name: a.badgeId,
        icon: '🏅',
        bonusXP: a.bonusXpAwarded || 0,
      }
  );

  return (
    <AppShell>
      <div className="space-y-6">
        {/* Profile Header Card */}
        <MotionSection group={0} mode="scale">
        <Card glow className="p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div className="flex items-center gap-5">
            <ProfileAvatar profile={user} size="xl" shape="circle" ring eager />
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl sm:text-3xl font-display font-extrabold text-slate-900 dark:text-white">
                  {user?.displayName && user.displayName !== user?.username
                    ? `${user.displayName} (@${user?.username})`
                    : `@${user?.username}`}
                </h1>
                <Pill tone="purple">{league.name}</Pill>
              </div>
              {user?.bio && (
                <p className="text-sm text-slate-700 dark:text-slate-300 max-w-xl">
                  {user.bio}
                </p>
              )}
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                Primary Track: {activeLang.icon} {activeLang.name} • Joined{' '}
                {user?.createdAt
                  ? new Date(user.createdAt).toLocaleDateString('en-IN', {
                      month: 'short',
                      year: 'numeric',
                    })
                  : 'Recently'}
              </p>
            </div>
          </div>

          <Link to="/settings">
            <Button variant="secondary" icon={Settings}>
              Edit Profile
            </Button>
          </Link>
        </Card>
        </MotionSection>

        {/* Stats Row */}
        <MotionSection group={1} className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <StatCard
            icon={Sparkles}
            label="Lifetime Verified XP"
            value={
              <span>
                <AnimatedNumber value={user?.totalXP || 0} /> XP
              </span>
            }
            subtext={`This week (IST): ${weeklyRank?.xp || 0} XP`}
            tone="purple"
          />
          <StatCard
            icon={Trophy}
            label="Global / Weekly Rank"
            value={globalRank ? `#${globalRank.rank}` : '—'}
            subtext={weeklyRank ? `Weekly Rank: #${weeklyRank.rank}` : 'Ranked by verified XP'}
            tone="cyan"
          />
          <StatCard
            icon={Flame}
            label="Current / Best Streak"
            value={`${user?.currentStreak || 0}d / ${user?.longestStreak || 0}d`}
            subtext="Asia/Kolkata qualifying days"
            tone="amber"
          />
          <StatCard
            icon={CheckCircle2}
            label="Mastery Accuracy"
            value={completedLevels.length ? `${avgBestScore}%` : '—'}
            subtext={`${completedLevels.length} total levels • ${activeAnalytics.completedLevelsCount}/${activeAnalytics.publishedLevelsCount} ${activeLang.shortName}`}
            tone="emerald"
          />
        </MotionSection>

        {/* Independent Progress Across Languages */}
        <Card className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-bold text-lg text-slate-900 dark:text-white flex items-center gap-2">
              <Layers className="w-5 h-5 text-quest-cyan" />
              Independent Progress by Language Track
            </h2>
            <Link to="/learn" className="text-xs font-bold text-quest-purple dark:text-quest-cyanLight hover:underline">
              Explore All Tracks →
            </Link>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {perLanguageAnalytics.map(({ lang, analytics }) => (
              <Link
                key={lang.id}
                to={`/learn?lang=${lang.id}`}
                className="p-4 rounded-2xl bg-slate-50 dark:bg-navy-800/60 border border-slate-200 dark:border-slate-800 hover:border-quest-purple/50 transition-all space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display font-bold text-sm text-slate-900 dark:text-white">
                    {lang.icon} {lang.name}
                  </span>
                  <Pill tone={analytics.isCourseCompleted ? 'emerald' : analytics.completedLevelsCount > 0 ? 'purple' : 'slate'}>
                    {analytics.completedLevelsCount}/{analytics.publishedLevelsCount} Lvls
                  </Pill>
                </div>
                <ProgressBar
                  value={analytics.completedLevelsCount}
                  max={Math.max(1, analytics.publishedLevelsCount)}
                  size="sm"
                  tone={analytics.isCourseCompleted ? 'emerald' : 'cyan'}
                />
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {analytics.publishedUnitsCount} Published Unit{analytics.publishedUnitsCount === 1 ? '' : 's'}
                  {analytics.draftUnitsCount > 0 ? ` • ${analytics.draftUnitsCount} Draft Expansion` : ' • Complete Curriculum'}
                </p>
              </Link>
            ))}
          </div>
        </Card>

        <div className="grid lg:grid-cols-12 gap-6">
          {/* 28-Day Activity Heatmap & Earned Badges */}
          <div className="lg:col-span-6 space-y-6">
            <Card className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display font-bold text-lg text-slate-900 dark:text-white flex items-center gap-2">
                  <Calendar className="w-5 h-5 text-quest-cyan" />
                  28-Day Learning Activity (IST)
                </h2>
              </div>

              <div className="grid grid-cols-7 gap-2">
                {recent28Days.map((dk) => {
                  const act = snapshot?.activityMap?.[dk];
                  const xp = act?.xpEarnedToday || 0;
                  let cellTone = 'bg-slate-100 dark:bg-navy-800 border-slate-200 dark:border-slate-700 text-slate-400';
                  if (xp >= 50) cellTone = 'bg-emerald-500/30 border-emerald-500/50 text-emerald-700 dark:text-emerald-200';
                  else if (xp > 0) cellTone = 'bg-quest-purple/25 border-quest-purple/40 text-purple-700 dark:text-purple-200';

                  return (
                    <div
                      key={dk}
                      title={`${dk}: ${xp} XP`}
                      className={`p-2 rounded-xl border text-center text-xs font-mono ${cellTone}`}
                    >
                      <div>{dk.slice(8, 10)}</div>
                      <div className="text-[10px] font-bold">{xp > 0 ? `+${xp}` : '·'}</div>
                    </div>
                  );
                })}
              </div>
            </Card>

            <Card className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display font-bold text-lg text-slate-900 dark:text-white flex items-center gap-2">
                  <Award className="w-5 h-5 text-amber-400" />
                  Unlocked Achievements ({earnedBadges.length})
                </h2>
                <Link to="/achievements" className="text-xs font-bold text-quest-purple hover:underline">
                  View All →
                </Link>
              </div>

              {earnedBadges.length === 0 ? (
                <p className="text-sm text-slate-500 py-4">
                  Complete Level 1 to unlock your first achievement badge!
                </p>
              ) : (
                <div className="grid sm:grid-cols-2 gap-3">
                  {earnedBadges.map((b) => (
                    <div
                      key={b.id}
                      className="p-3.5 rounded-xl bg-slate-50 dark:bg-navy-800/80 border border-slate-200 dark:border-slate-700 flex items-center gap-3"
                    >
                      <span className="text-3xl">{b.icon}</span>
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-slate-900 dark:text-white truncate">{b.name}</p>
                        <p className="text-xs text-emerald-500 font-semibold">+{b.bonusXP} Bonus XP</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>

          {/* Complete Verified XP Transaction History */}
          <div className="lg:col-span-6">
            <Card className="space-y-4 h-full">
              <div className="flex items-center justify-between">
                <h2 className="font-display font-bold text-lg text-slate-900 dark:text-white flex items-center gap-2">
                  <Clock className="w-5 h-5 text-quest-purple" />
                  Activity &amp; XP Transaction History
                </h2>
                <Pill tone="slate">{transactions.length} Records</Pill>
              </div>

              {transactions.length === 0 ? (
                <p className="text-sm text-slate-500 py-6 text-center">
                  Your verified XP ledger is currently empty. Start a level to record your first transaction!
                </p>
              ) : (
                <div className="space-y-2.5 max-h-[540px] overflow-y-auto pr-1">
                  {transactions.map((tx) => (
                    <div
                      key={tx.id}
                      className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-navy-800/60 border border-slate-200 dark:border-slate-800 text-xs sm:text-sm"
                    >
                      <div className="min-w-0 pr-3">
                        <p className="font-bold text-slate-900 dark:text-white capitalize truncate">
                          {String(tx.sourceType).replace(/_/g, ' ')}
                        </p>
                        <p className="text-xs text-slate-500 font-mono truncate">
                          ID: {tx.sourceId} • {tx.istDateKey}
                        </p>
                      </div>
                      <Pill tone="emerald">+{tx.amount} XP</Pill>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
