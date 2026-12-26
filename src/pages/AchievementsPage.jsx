import React, { useState } from 'react';
import { Award, Lock, CheckCircle2, Sparkles, Flame, Trophy } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { AppShell } from '../components/layout/AppShell';
import { Card, Pill, ProgressBar, Tabs } from '../components/ui/DesignSystem';
import { MotionSection } from '../components/ui/MotionPrimitives';
import {
  getCompleteBadgeCatalog,
  getLevelsForUnit,
  getPublishedLevelsForLanguage,
  isLanguageCompleteCurriculumPublished,
} from '../data/curriculum';

export default function AchievementsPage() {
  const { user, snapshot } = useAuth();
  const [filter, setFilter] = useState('all');

  const badges = getCompleteBadgeCatalog();
  const earnedList = snapshot?.achievements || [];
  const earnedMap = new Map(earnedList.map((a) => [a.badgeId, a]));

  // Include any dynamically unlocked milestone badges beyond 100 (e.g., 110, 120...)
  const allDisplayBadges = [...badges];
  const catalogIds = new Set(badges.map((b) => b.id));
  earnedList.forEach((a) => {
    if (!catalogIds.has(a.badgeId) && a.badgeSnapshot) {
      allDisplayBadges.push({
        id: a.badgeId,
        conditionType: 'levels_completed',
        ...a.badgeSnapshot,
      });
    }
  });

  const completedLevels = Object.values(snapshot?.progressMap || {}).filter(
    (p) => p.status === 'completed'
  );
  const completedCount = completedLevels.length;
  const completedLevelIds = new Set(completedLevels.map((p) => p.levelId));
  const completedByLangAndLevel = new Set(
    completedLevels.map((p) => `${p.languageId || 'c'}::${p.levelId}`)
  );
  const bestStreak = Math.max(Number(user?.currentStreak) || 0, Number(user?.longestStreak) || 0);
  const hasPerfect = completedLevels.some((p) => Number(p.bestScore) === 100);

  const nextTenMilestone = Math.max(10, (Math.floor(completedCount / 10) + 1) * 10);

  const filteredBadges = allDisplayBadges.filter((b) => {
    const isUnlocked = earnedMap.has(b.id);
    if (filter === 'unlocked') return isUnlocked;
    if (filter === 'milestone') return b.category === 'milestone';
    if (filter === 'unit') return b.category === 'unit';
    if (filter === 'advanced') return b.category === 'advanced' || b.category === 'language_mastery';
    if (filter === 'mastery') return b.category === 'starter' || b.category === 'mastery' || b.category === 'streak';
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
        return {
          current: Math.min(target, completedCount),
          target,
          label: `${Math.min(target, completedCount)}/${target} Levels`,
        };
      }
      case 'streak_days': {
        const target = Number(badge.conditionValue) || 3;
        return {
          current: Math.min(target, bestStreak),
          target,
          label: `${Math.min(target, bestStreak)}/${target} Streak Days`,
        };
      }
      case 'perfect_level':
        return {
          current: hasPerfect ? 1 : 0,
          target: 1,
          label: hasPerfect ? '1/1 Perfect Level' : '0/1 Perfect Level',
        };
      case 'specific_level': {
        const done = completedLevelIds.has(String(badge.conditionValue));
        return {
          current: done ? 1 : 0,
          target: 1,
          label: done ? 'Assessment Conquered' : `Complete ${badge.conditionValue}`,
        };
      }
      case 'all_specific_levels': {
        const reqs = Array.isArray(badge.conditionLevels) ? badge.conditionLevels : [];
        const doneCount = reqs.filter((id) => completedLevelIds.has(String(id))).length;
        return {
          current: doneCount,
          target: Math.max(1, reqs.length),
          label: `${doneCount}/${reqs.length} Required Topics`,
        };
      }
      case 'unit_complete': {
        const langId = badge.conditionLanguageId || 'c';
        const uLevels = getLevelsForUnit(langId, badge.conditionUnitId);
        const doneCount = uLevels.filter((ul) =>
          completedByLangAndLevel.has(`${langId}::${ul.id}`)
        ).length;
        return {
          current: doneCount,
          target: Math.max(1, uLevels.length),
          label: `${doneCount}/${uLevels.length} Unit Levels`,
        };
      }
      case 'language_complete': {
        const langId = badge.conditionLanguageId || 'c';
        const fullyPublished = isLanguageCompleteCurriculumPublished(langId);
        const pubLevels = getPublishedLevelsForLanguage(langId);
        const doneCount = pubLevels.filter((pl) =>
          completedByLangAndLevel.has(`${langId}::${pl.id}`)
        ).length;
        return {
          current: doneCount,
          target: Math.max(1, pubLevels.length),
          label: fullyPublished
            ? `${doneCount}/${pubLevels.length} Full Course Levels`
            : `${doneCount}/${pubLevels.length} Published (Track Expanding)`,
        };
      }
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
              Calculated from verified completed levels: earn a milestone badge every <strong>10 levels</strong> (10, 20, 30...100, 110+), unit badges, advanced topic honors, and full-language mastery awards.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Pill tone="emerald">
              <Award className="w-3.5 h-3.5" />
              {earnedMap.size} / {allDisplayBadges.length} Unlocked
            </Pill>
            <Pill tone="purple">
              <Trophy className="w-3.5 h-3.5" />
              Next Milestone: {nextTenMilestone} Levels ({completedCount}/{nextTenMilestone})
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
            { id: 'all', label: 'All Badges', badge: allDisplayBadges.length },
            { id: 'unlocked', label: 'Unlocked', badge: earnedMap.size },
            {
              id: 'milestone',
              label: 'Every 10 Levels',
              badge: allDisplayBadges.filter((b) => b.category === 'milestone').length,
            },
            {
              id: 'unit',
              label: 'Unit Badges',
              badge: allDisplayBadges.filter((b) => b.category === 'unit').length,
            },
            {
              id: 'advanced',
              label: 'Advanced & Mastery',
              badge: allDisplayBadges.filter(
                (b) => b.category === 'advanced' || b.category === 'language_mastery'
              ).length,
            },
            {
              id: 'mastery',
              label: 'Starter & Streaks',
              badge: allDisplayBadges.filter(
                (b) => b.category === 'starter' || b.category === 'mastery' || b.category === 'streak'
              ).length,
            },
          ]}
        />

        <MotionSection group={2} className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredBadges.map((badge) => {
            const record = earnedMap.get(badge.id);
            const unlocked = Boolean(record);
            const prog = getProgressForBadge(badge);

            return (
              <Card
                key={badge.id}
                interactive
                glow={unlocked}
                className={`flex flex-col justify-between gap-4 ${
                  unlocked ? '' : 'opacity-85'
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
                      {badge.tier} • {String(badge.category).replace(/_/g, ' ')}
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
                      Unlocked on{' '}
                      {new Date(record.unlockedAt).toLocaleDateString('en-IN', {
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
        </MotionSection>
      </div>
    </AppShell>
  );
}
