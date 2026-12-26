import React, { useState } from 'react';
import { Award, Lock, CheckCircle2, Sparkles, Flame } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { AppShell } from '../components/layout/AppShell';
import { Card, Pill, ProgressBar, Tabs } from '../components/ui/DesignSystem';
import { getDynamicCatalogAdditions } from '../services/backendService';

export default function AchievementsPage() {
  const { user, snapshot } = useAuth();
  const [filter, setFilter] = useState('all');

  const { badges } = getDynamicCatalogAdditions();
  const earnedList = snapshot?.achievements || [];
  const earnedMap = new Map(earnedList.map((a) => [a.badgeId, a]));

  const completedLevels = Object.values(snapshot?.progressMap || {}).filter(
    (p) => p.status === 'completed'
  );
  const completedCount = completedLevels.length;
  const bestStreak = Math.max(Number(user?.currentStreak) || 0, Number(user?.longestStreak) || 0);
  const hasPerfect = completedLevels.some((p) => Number(p.bestScore) === 100);
  const bossDone = completedLevels.some((p) => p.levelId === 'c_level_10');

  const filteredBadges = badges.filter((b) => {
    const isUnlocked = earnedMap.has(b.id);
    if (filter === 'unlocked') return isUnlocked;
    if (filter === 'unit1') return b.availableInRelease;
    if (filter === 'roadmap') return !b.availableInRelease;
    return true;
  });

  const tierStyles = {
    bronze: 'from-amber-700/20 to-orange-600/20 border-amber-500/40',
    silver: 'from-slate-400/20 to-slate-600/20 border-slate-400/40',
    gold: 'from-yellow-400/20 to-amber-500/20 border-yellow-400/50',
    diamond: 'from-cyan-400/20 to-indigo-500/20 border-cyan-400/50',
    legendary: 'from-quest-purple/30 to-quest-cyan/30 border-purple-400/60',
  };

  function getProgressForBadge(badge) {
    switch (badge.conditionType) {
      case 'levels_completed': {
        const target = Number(badge.conditionValue) || 1;
        return { current: Math.min(target, completedCount), target, label: `${Math.min(target, completedCount)}/${target} Levels` };
      }
      case 'streak_days': {
        const target = Number(badge.conditionValue) || 3;
        return { current: Math.min(target, bestStreak), target, label: `${Math.min(target, bestStreak)}/${target} Streak Days` };
      }
      case 'perfect_level':
        return { current: hasPerfect ? 1 : 0, target: 1, label: hasPerfect ? '1/1 Perfect Level' : '0/1 Perfect Level' };
      case 'specific_level':
        return { current: bossDone ? 1 : 0, target: 1, label: bossDone ? 'Boss Defeated' : 'Complete Level 10 Boss' };
      default:
        return { current: 0, target: 1, label: 'Locked' };
    }
  }

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <Pill tone="amber" className="mb-2">ACHIEVEMENT GALLERY</Pill>
            <h1 className="text-2xl sm:text-3xl font-display font-extrabold text-slate-900 dark:text-white">
              Badges &amp; Mastery Milestones
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
              Every badge is server-verified and grants a one-time idempotent Bonus XP reward upon unlock.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <Pill tone="emerald">
              <Award className="w-3.5 h-3.5" />
              {earnedMap.size} / {badges.length} Unlocked
            </Pill>
            <Pill tone="amber">
              <Flame className="w-3.5 h-3.5" />
              Best Streak: {bestStreak}d
            </Pill>
          </div>
        </div>

        <Tabs
          activeTab={filter}
          onChange={setFilter}
          tabs={[
            { id: 'all', label: 'All Badges', badge: badges.length },
            { id: 'unlocked', label: 'Unlocked', badge: earnedMap.size },
            { id: 'unit1', label: 'Unit 1 Active', badge: badges.filter((b) => b.availableInRelease).length },
            { id: 'roadmap', label: 'Levels 20–100 Milestones', badge: badges.filter((b) => !b.availableInRelease).length },
          ]}
        />

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredBadges.map((badge) => {
            const record = earnedMap.get(badge.id);
            const unlocked = Boolean(record);
            const prog = getProgressForBadge(badge);

            return (
              <Card
                key={badge.id}
                glow={unlocked}
                className={`flex flex-col justify-between gap-4 transition-all ${
                  unlocked ? '' : 'opacity-80'
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div
                      className={`w-14 h-14 rounded-2xl bg-gradient-to-br border flex items-center justify-center text-3xl ${
                        unlocked
                          ? tierStyles[badge.tier] || tierStyles.gold
                          : 'from-slate-200 to-slate-300 dark:from-navy-800 dark:to-navy-900 border-slate-300 dark:border-slate-700 grayscale'
                      }`}
                    >
                      {badge.icon}
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      {unlocked ? (
                        <Pill tone="emerald">
                          <CheckCircle2 className="w-3.5 h-3.5" /> UNLOCKED
                        </Pill>
                      ) : (
                        <Pill tone="slate">
                          <Lock className="w-3 h-3" /> LOCKED
                        </Pill>
                      )}
                      <Pill tone="purple">
                        <Sparkles className="w-3 h-3" /> +{badge.bonusXP} XP
                      </Pill>
                    </div>
                  </div>

                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      {badge.tier} • {badge.category}
                    </p>
                    <h2 className="text-lg font-display font-extrabold text-slate-900 dark:text-white mt-0.5">
                      {badge.name}
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-1">
                      {badge.description}
                    </p>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-200 dark:border-slate-800">
                  {unlocked ? (
                    <p className="text-xs text-emerald-600 dark:text-emerald-400 font-semibold">
                      Unlocked on {new Date(record.unlockedAt).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </p>
                  ) : (
                    <ProgressBar
                      value={prog.current}
                      max={prog.target}
                      size="sm"
                      showLabel
                      label={prog.label}
                    />
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      </div>
    </AppShell>
  );
}
