/**
 * Dynamic Multi-Unit, Unlimited-Level Curriculum Registry
 *
 * Supports:
 * - Multiple languages with independent syllabi (never copied)
 * - Unlimited units and unlimited levels per language
 * - Published vs. Draft unit/level filtering
 * - Dynamic computation of global sequential order, Beginner/Intermediate/Advanced progress,
 *   unit-wise completion, and full-course mastery status
 * - Seamless merging of Admin-authored custom languages, units, levels, and questions
 */

import { INITIAL_LANGUAGES } from '../languages';
import { INITIAL_BADGES } from '../badges';
import { C_UNIT_01_DEF, C_UNIT_01_LEVELS } from './c/unit01_foundations';
import { C_UNIT_02_DEF, C_UNIT_02_LEVELS } from './c/unit02_control_flow';
import { C_UNIT_03_DEF, C_UNIT_03_LEVELS } from './c/unit03_loops_arrays';
import { C_UNIT_04_DEF, C_UNIT_04_LEVELS } from './c/unit04_functions_scope';
import { C_UNIT_05_DEF, C_UNIT_05_LEVELS } from './c/unit05_pointers_strings';
import { C_UNIT_06_DEF, C_UNIT_06_LEVELS } from './c/unit06_structs_memory_io';
import { C_UNIT_07_DEF, C_UNIT_07_LEVELS } from './c/unit07_advanced_systems';
import { C_UNIT_08_DEF, C_UNIT_08_LEVELS } from './c/unit08_data_structures';
import { C_UNIT_09_DEF, C_UNIT_09_LEVELS } from './c/unit09_algorithms_projects';
import { ALL_C_CODING_CHALLENGES } from './c/c_coding_challenges';
import { MULTI_LANGUAGE_UNITS, MULTI_LANGUAGE_LEVELS } from './tracks/multiLanguageTracks';

// Export C_UNIT_01 alias for any legacy callers
export const C_UNIT_01 = C_UNIT_01_DEF;

const BUILTIN_UNITS_BY_LANG = {
  c: [
    C_UNIT_01_DEF,
    C_UNIT_02_DEF,
    C_UNIT_03_DEF,
    C_UNIT_04_DEF,
    C_UNIT_05_DEF,
    C_UNIT_06_DEF,
    C_UNIT_07_DEF,
    C_UNIT_08_DEF,
    C_UNIT_09_DEF,
  ],
  ...MULTI_LANGUAGE_UNITS,
};

const BUILTIN_LEVELS_BY_LANG = {
  c: [
    ...C_UNIT_01_LEVELS,
    ...C_UNIT_02_LEVELS,
    ...C_UNIT_03_LEVELS,
    ...C_UNIT_04_LEVELS,
    ...C_UNIT_05_LEVELS,
    ...C_UNIT_06_LEVELS,
    ...C_UNIT_07_LEVELS,
    ...C_UNIT_08_LEVELS,
    ...C_UNIT_09_LEVELS,
  ],
  ...MULTI_LANGUAGE_LEVELS,
};

// Optional hook injected by backendService to merge dynamic Admin additions without circular init issues
let dynamicAdditionsGetter = () => ({
  customLanguages: [],
  customUnits: [],
  customLevels: [],
  customQuestions: [],
  badges: INITIAL_BADGES,
});

export function registerDynamicAdditionsGetter(fn) {
  if (typeof fn === 'function') {
    dynamicAdditionsGetter = fn;
  }
}

/**
 * Returns all units for a language ordered by `unit.order`.
 */
export function getUnitsForLanguage(languageId = 'c', { includeDrafts = false } = {}) {
  const { customUnits = [] } = dynamicAdditionsGetter();
  const base = BUILTIN_UNITS_BY_LANG[languageId] || [];
  const extra = customUnits.filter((u) => u.languageId === languageId);
  const merged = [...base, ...extra].sort((a, b) => Number(a.order) - Number(b.order));

  return includeDrafts
    ? merged
    : merged.filter((u) => (u.status || 'published') === 'published');
}

/**
 * Returns all published levels for a language in sequential course order (`order: 1..N`),
 * merging any Admin-created custom levels and custom questions dynamically.
 */
export function getPublishedLevelsForLanguage(languageId = 'c', { includeDrafts = false } = {}) {
  const { customLevels = [], customQuestions = [] } = dynamicAdditionsGetter();
  const units = getUnitsForLanguage(languageId, { includeDrafts });
  const unitMap = new Map(units.map((u) => [u.id, u]));

  const baseLevels = BUILTIN_LEVELS_BY_LANG[languageId] || [];
  const extraLevels = customLevels.filter((l) => l.languageId === languageId);
  const rawLevels = [...baseLevels, ...extraLevels].filter((lvl) => {
    if (!unitMap.has(lvl.unitId)) return false;
    const lvlStatus = lvl.status || 'published';
    return includeDrafts ? true : lvlStatus === 'published';
  });

  // Sort deterministically by (unit.order, level.unitOrder ?? level.order)
  rawLevels.sort((a, b) => {
    const ua = unitMap.get(a.unitId);
    const ub = unitMap.get(b.unitId);
    if (Number(ua.order) !== Number(ub.order)) {
      return Number(ua.order) - Number(ub.order);
    }
    const oa = Number(a.unitOrder ?? a.order ?? 1);
    const ob = Number(b.unitOrder ?? b.order ?? 1);
    return oa - ob;
  });

  // Assign dynamic sequential `order` (1..N across the entire language course) and merge custom questions
  return rawLevels.map((lvl, idx) => {
    const unit = unitMap.get(lvl.unitId);
    const extraQs = customQuestions.filter((q) => q.levelId === lvl.id);
    return {
      ...lvl,
      stage: lvl.stage || unit?.stage || 'beginner',
      unitTitle: unit?.title || '',
      unitOrderIndex: unit?.order || 1,
      order: idx + 1, // Dynamic global course level number (1..N — NEVER capped at 10!)
      questions: extraQs.length > 0 ? [...lvl.questions, ...extraQs] : lvl.questions,
    };
  });
}

/**
 * Returns ordered levels belonging to a specific unit (with their global sequential `order` preserved).
 * Backward-compatible: if `unitId` is omitted, returns all published levels for `languageId`.
 */
export function getLevelsForUnit(languageId = 'c', unitId = null, options = {}) {
  const allLangLevels = getPublishedLevelsForLanguage(languageId, options);
  if (!unitId) return allLangLevels;
  return allLangLevels.filter((l) => l.unitId === unitId);
}

/**
 * Resolves any level by ID across ALL units of `languageId`.
 */
export function getLevelById(languageId = 'c', levelId, options = {}) {
  const allLangLevels = getPublishedLevelsForLanguage(languageId, options);
  return allLangLevels.find((l) => l.id === levelId) || null;
}

/**
 * Checks whether a language's complete Beginner -> Intermediate -> Advanced syllabus is fully published
 * (i.e. zero draft units, has published levels across Beginner, Intermediate, and Advanced).
 */
export function isLanguageCompleteCurriculumPublished(languageId = 'c') {
  const allUnits = getUnitsForLanguage(languageId, { includeDrafts: true });
  if (allUnits.length === 0) return false;
  const hasDraftUnit = allUnits.some((u) => (u.status || 'published') !== 'published');
  if (hasDraftUnit) return false;

  const publishedLevels = getPublishedLevelsForLanguage(languageId);
  const stages = new Set(publishedLevels.map((l) => l.stage));
  return stages.has('beginner') && stages.has('intermediate') && stages.has('advanced');
}

/**
 * Returns all languages enriched with LIVE dynamic counts of units, levels, exercises, and coverage status.
 */
export function getAllLanguages() {
  const { customLanguages = [] } = dynamicAdditionsGetter();
  const baseList = [...INITIAL_LANGUAGES, ...customLanguages];

  return baseList.map((lang) => {
    const allUnits = getUnitsForLanguage(lang.id, { includeDrafts: true });
    const publishedUnits = allUnits.filter((u) => (u.status || 'published') === 'published');
    const draftUnits = allUnits.length - publishedUnits.length;
    const publishedLevels = getPublishedLevelsForLanguage(lang.id);
    const interactiveCount = publishedLevels.reduce(
      (sum, l) => sum + (l.questions?.length || 0),
      0
    );
    const challengesCount = lang.id === 'c' ? ALL_C_CODING_CHALLENGES.length : 0;
    const completePublished = isLanguageCompleteCurriculumPublished(lang.id);

    return {
      ...lang,
      status: publishedLevels.length > 0 ? 'available' : lang.status || 'coming_soon',
      totalSyllabusUnitsCount: allUnits.length,
      unitsCount: publishedUnits.length,
      draftUnitsCount: draftUnits,
      levelsCount: publishedLevels.length,
      exercisesCount: interactiveCount + challengesCount,
      isCompleteCurriculumPublished: completePublished,
      coverageLabel: completePublished
        ? `Complete Track Live (${publishedUnits.length} Units • ${publishedLevels.length} Levels)`
        : publishedLevels.length > 0
        ? `Foundation Live (${publishedLevels.length} Level${publishedLevels.length === 1 ? '' : 's'} Published • ${draftUnits} Expansion Units in Draft)`
        : 'Curriculum in Draft',
    };
  });
}

/**
 * Returns the complete dynamic badge catalog (built-in + unit completion badges + admin badges).
 */
export function getCompleteBadgeCatalog() {
  const { badges: storedBadges = INITIAL_BADGES } = dynamicAdditionsGetter();
  const catalog = [...storedBadges];
  const existingIds = new Set(catalog.map((b) => b.id));

  // Dynamically append Unit Completion Badges from every published unit across all languages
  const langs = getAllLanguages();
  for (const lang of langs) {
    const pubUnits = getUnitsForLanguage(lang.id, { includeDrafts: false });
    for (const unit of pubUnits) {
      const b = unit.badge || {
        id: `badge_unit_${unit.id}`,
        name: `${unit.title.split(':')[0]} Conqueror`,
        description: `Complete all levels in ${unit.title} (${lang.name}).`,
        icon: '🏅',
        tier: unit.stage === 'advanced' ? 'diamond' : unit.stage === 'intermediate' ? 'gold' : 'silver',
        bonusXP: 50,
      };
      if (!existingIds.has(b.id)) {
        catalog.push({
          ...b,
          category: 'unit',
          conditionType: 'unit_complete',
          conditionLanguageId: lang.id,
          conditionUnitId: unit.id,
        });
        existingIds.add(b.id);
      }
    }
  }

  return catalog;
}

/**
 * Computes comprehensive dynamic progress analytics for a learner in a selected language:
 * - Total units, published levels, completed/available/locked counts, overall %
 * - Beginner / Intermediate / Advanced stage breakdowns
 * - Unit-wise progress & unlock states
 * - Recommended next lesson
 */
export function getLanguageProgressAnalytics(languageId = 'c', progressMap = {}, uid = '') {
  const allUnits = getUnitsForLanguage(languageId, { includeDrafts: true });
  const publishedUnits = allUnits.filter((u) => (u.status || 'published') === 'published');
  const draftUnits = allUnits.filter((u) => (u.status || 'published') !== 'published');
  const publishedLevels = getPublishedLevelsForLanguage(languageId);

  const isCompleted = (lvl) =>
    progressMap[`${uid}_${languageId}_${lvl.id}`]?.status === 'completed';

  const isUnlocked = (lvl, idx) => {
    if (idx === 0 || lvl.order <= 1) return true;
    if (isCompleted(lvl)) return true; // Preserve access to previously completed levels after migrations
    const prev = publishedLevels[idx - 1];
    return prev ? isCompleted(prev) : true;
  };

  let completedLevelsCount = 0;
  let availableLevelsCount = 0;
  let lockedLevelsCount = 0;
  let currentLevel = null;

  const stageStats = {
    beginner: { stage: 'beginner', label: 'Beginner', total: 0, completed: 0, percentage: 0 },
    intermediate: { stage: 'intermediate', label: 'Intermediate', total: 0, completed: 0, percentage: 0 },
    advanced: { stage: 'advanced', label: 'Advanced', total: 0, completed: 0, percentage: 0 },
  };

  publishedLevels.forEach((lvl, idx) => {
    const st = stageStats[lvl.stage] ? lvl.stage : 'beginner';
    stageStats[st].total += 1;

    const done = isCompleted(lvl);
    const unlocked = isUnlocked(lvl, idx);

    if (done) {
      completedLevelsCount += 1;
      stageStats[st].completed += 1;
    } else if (unlocked) {
      availableLevelsCount += 1;
      if (!currentLevel) currentLevel = lvl;
    } else {
      lockedLevelsCount += 1;
    }
  });

  Object.values(stageStats).forEach((s) => {
    s.percentage = s.total > 0 ? Math.round((s.completed / s.total) * 100) : 0;
  });

  if (!currentLevel && publishedLevels.length > 0) {
    currentLevel = publishedLevels[publishedLevels.length - 1];
  }

  const unitBreakdown = publishedUnits.map((unit) => {
    const uLevels = publishedLevels.filter((l) => l.unitId === unit.id);
    const uCompleted = uLevels.filter((l) => isCompleted(l)).length;
    const firstLevelIdx = uLevels.length > 0 ? publishedLevels.findIndex((l) => l.id === uLevels[0].id) : -1;
    const unitUnlocked =
      uLevels.length > 0 ? isUnlocked(uLevels[0], firstLevelIdx) || uCompleted > 0 : false;
    const unitCompleted = uLevels.length > 0 && uCompleted === uLevels.length;

    return {
      unit,
      levels: uLevels,
      totalLevels: uLevels.length,
      completedLevels: uCompleted,
      percentage: uLevels.length > 0 ? Math.round((uCompleted / uLevels.length) * 100) : 0,
      isUnlocked: unitUnlocked,
      isCompleted: unitCompleted,
    };
  });

  const totalPublished = publishedLevels.length;
  const completionPercentage =
    totalPublished > 0 ? Math.round((completedLevelsCount / totalPublished) * 100) : 0;
  const fullCurriculumPublished = isLanguageCompleteCurriculumPublished(languageId);
  const isCourseCompleted =
    fullCurriculumPublished && totalPublished > 0 && completedLevelsCount === totalPublished;

  return {
    languageId,
    totalSyllabusUnits: allUnits.length,
    publishedUnitsCount: publishedUnits.length,
    draftUnitsCount: draftUnits.length,
    draftUnits,
    publishedLevels,
    publishedLevelsCount: totalPublished,
    completedLevelsCount,
    availableLevelsCount,
    lockedLevelsCount,
    completionPercentage,
    currentLevel,
    stageStats,
    unitBreakdown,
    isCompleteCurriculumPublished: fullCurriculumPublished,
    isCourseCompleted,
  };
}

export function getCodingChallengesForLanguage(languageId = 'c') {
  if (languageId === 'c') return ALL_C_CODING_CHALLENGES;
  return [];
}

export function getCodingChallengeById(challengeId) {
  return (
    ALL_C_CODING_CHALLENGES.find((c) => c.id === challengeId) ||
    ALL_C_CODING_CHALLENGES[0]
  );
}
