/**
 * Dynamic Multi-Unit, Unlimited-Level Curriculum Registry
 *
 * Supports:
 * - Multiple languages with independent syllabi across Beginner, Intermediate & Advanced
 * - Core curriculum vs Optional Specialization unit classification
 * - Rich 12-part lesson structure + live-verified YouTube lectures + topic search fallbacks
 * - Multi-language Coding Challenges, Practical Projects & Debugging Lab scenarios
 * - Dynamic computation of global sequential order, Beginner/Intermediate/Advanced progress,
 *   estimated learning minutes, unit assessment status, and full-course mastery status
 * - Seamless merging of Admin-authored custom languages, units, levels, videos, and questions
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
import { PYTHON_EXPANDED_LEVELS } from './tracks/pythonExpanded';
import { PYTHON_FULL_EXPANSION_LEVELS } from './tracks/pythonFullExpansion';
import { CPP_EXPANDED_LEVELS } from './tracks/cppExpanded';
import { CPP_FULL_EXPANSION_LEVELS } from './tracks/cppFullExpansion';
import { JAVASCRIPT_EXPANDED_LEVELS } from './tracks/javascriptExpanded';
import { JAVASCRIPT_FULL_EXPANSION_LEVELS } from './tracks/javascriptFullExpansion';
import { JAVA_EXPANDED_LEVELS } from './tracks/javaExpanded';
import { JAVA_FULL_EXPANSION_LEVELS } from './tracks/javaFullExpansion';
import { WEB_EXPANDED_LEVELS } from './tracks/webExpanded';
import { WEB_FULL_EXPANSION_LEVELS } from './tracks/webFullExpansion';
import { enrichPublishedLesson } from './lessonEnrichment';
import {
  MULTI_LANG_CODING_CHALLENGES,
  DEBUGGING_LAB_SCENARIOS,
} from './multiLangProjectsAndLabs';

// Export C_UNIT_01 alias for any legacy callers
export const C_UNIT_01 = C_UNIT_01_DEF;

const ALL_CODING_CHALLENGES = [
  ...ALL_C_CODING_CHALLENGES.map((c) => ({ ...c, languageId: c.languageId || 'c', category: c.category || 'challenge' })),
  ...MULTI_LANG_CODING_CHALLENGES,
];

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
  cpp: [...(MULTI_LANGUAGE_LEVELS.cpp || []), ...CPP_EXPANDED_LEVELS, ...CPP_FULL_EXPANSION_LEVELS],
  python: [...(MULTI_LANGUAGE_LEVELS.python || []), ...PYTHON_EXPANDED_LEVELS, ...PYTHON_FULL_EXPANSION_LEVELS],
  javascript: [...(MULTI_LANGUAGE_LEVELS.javascript || []), ...JAVASCRIPT_EXPANDED_LEVELS, ...JAVASCRIPT_FULL_EXPANSION_LEVELS],
  java: [...(MULTI_LANGUAGE_LEVELS.java || []), ...JAVA_EXPANDED_LEVELS, ...JAVA_FULL_EXPANSION_LEVELS],
  'html-css': [...(MULTI_LANGUAGE_LEVELS['html-css'] || []), ...WEB_EXPANDED_LEVELS, ...WEB_FULL_EXPANSION_LEVELS],
};

// Optional hook injected by backendService to merge dynamic Admin additions without circular init issues
let dynamicAdditionsGetter = () => ({
  customLanguages: [],
  customUnits: [],
  customLevels: [],
  customQuestions: [],
  customVideos: [],
  unitStatusOverrides: {},
  levelStatusOverrides: {},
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
  const { customUnits = [], unitStatusOverrides = {} } = dynamicAdditionsGetter();
  const base = BUILTIN_UNITS_BY_LANG[languageId] || [];
  const extra = customUnits.filter((u) => u.languageId === languageId);
  const merged = [...base, ...extra]
    .map((u) => ({
      ...u,
      trackCategory: u.trackCategory || 'core',
      status: unitStatusOverrides[u.id] || u.status || 'published',
    }))
    .sort((a, b) => Number(a.order) - Number(b.order));

  return includeDrafts
    ? merged
    : merged.filter((u) => (u.status || 'published') === 'published');
}

/**
 * Returns all published levels for a language in sequential course order (`order: 1..N`),
 * enriched with 12-part lesson sections, verified YouTube videos, and dynamic Admin additions.
 */
export function getPublishedLevelsForLanguage(languageId = 'c', { includeDrafts = false } = {}) {
  const {
    customLevels = [],
    customQuestions = [],
    customVideos = [],
    levelStatusOverrides = {},
  } = dynamicAdditionsGetter();
  const units = getUnitsForLanguage(languageId, { includeDrafts });
  const unitMap = new Map(units.map((u) => [u.id, u]));

  const baseLevels = BUILTIN_LEVELS_BY_LANG[languageId] || [];
  const extraLevels = customLevels.filter((l) => l.languageId === languageId);
  const rawLevels = [...baseLevels, ...extraLevels]
    .map((lvl) => ({
      ...lvl,
      status: levelStatusOverrides[lvl.id] || lvl.status || 'published',
    }))
    .filter((lvl) => {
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

  // Assign dynamic sequential `order` (1..N across the entire language course) and enrich 12-part lesson sections
  return rawLevels.map((lvl, idx) => {
    const unit = unitMap.get(lvl.unitId);
    const extraQs = customQuestions.filter((q) => q.levelId === lvl.id);
    const mergedLevel = {
      ...lvl,
      stage: lvl.stage || unit?.stage || 'beginner',
      unitTitle: unit?.title || '',
      unitOrderIndex: unit?.order || 1,
      order: idx + 1,
      questions: extraQs.length > 0 ? [...lvl.questions, ...extraQs] : lvl.questions,
    };
    return enrichPublishedLesson(mergedLevel, customVideos);
  });
}

/**
 * Returns ordered levels belonging to a specific unit (with their global sequential `order` preserved).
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
 * Checks whether a language's ENTIRE syllabus (including optional specialization units) is 100% published.
 * Never returns true when draft specialization units remain in authoring!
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
 * Checks whether a language has published units across all three core tiers (Beginner, Intermediate & Advanced).
 */
export function hasAllCoreStagesPublished(languageId = 'c') {
  const publishedLevels = getPublishedLevelsForLanguage(languageId);
  const stages = new Set(publishedLevels.map((l) => l.stage));
  return stages.has('beginner') && stages.has('intermediate') && stages.has('advanced');
}

/**
 * Returns all languages enriched with LIVE dynamic counts of units, levels, estimated minutes, exercises, and coverage status.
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
    const totalEstimatedMinutes = publishedLevels.reduce(
      (sum, l) => sum + (Number(l.estimatedMinutes) || 15),
      0
    );
    const challengesCount = ALL_CODING_CHALLENGES.filter((c) => c.languageId === lang.id).length;
    const completePublished = isLanguageCompleteCurriculumPublished(lang.id);
    const coreStagesLive = hasAllCoreStagesPublished(lang.id);

    return {
      ...lang,
      status: publishedLevels.length > 0 ? 'available' : lang.status || 'coming_soon',
      totalSyllabusUnitsCount: allUnits.length,
      unitsCount: publishedUnits.length,
      draftUnitsCount: draftUnits,
      levelsCount: publishedLevels.length,
      estimatedMinutes: totalEstimatedMinutes,
      challengesCount,
      exercisesCount: interactiveCount + challengesCount,
      isCompleteCurriculumPublished: completePublished,
      hasCoreBeginnerToAdvancedLive: coreStagesLive,
      coverageLabel: completePublished
        ? `Complete Track Live (${publishedUnits.length} Units • ${publishedLevels.length} Lessons)`
        : coreStagesLive
        ? `Core Beginner → Advanced Live (${publishedUnits.length} Units • ${publishedLevels.length} Lessons • ${draftUnits} Optional Specialization${draftUnits === 1 ? '' : 's'} in Draft)`
        : publishedLevels.length > 0
        ? `Foundation Live (${publishedLevels.length} Lesson${publishedLevels.length === 1 ? '' : 's'} Published • ${draftUnits} Units in Draft)`
        : 'Curriculum in Draft',
    };
  });
}

/**
 * Helper to identify deprecated unit-completion badges so they are excluded everywhere
 * without altering user progress, level unlocking, or course completion.
 */
export function isUnitBadge(badgeOrId) {
  if (!badgeOrId) return false;
  if (typeof badgeOrId === 'string') {
    return /^badge_(?:[a-z0-9-]+_)?unit_/i.test(badgeOrId);
  }
  return (
    badgeOrId.category === 'unit' ||
    badgeOrId.conditionType === 'unit_complete' ||
    /^badge_(?:[a-z0-9-]+_)?unit_/i.test(String(badgeOrId.id || badgeOrId.badgeId || ''))
  );
}

/**
 * Returns the complete dynamic badge catalog (built-in milestones, advanced, mastery & admin badges).
 * Unit completion badges are intentionally excluded per product policy.
 */
export function getCompleteBadgeCatalog() {
  const { badges: storedBadges = INITIAL_BADGES } = dynamicAdditionsGetter();
  const seen = new Set();
  const catalog = [];
  for (const b of storedBadges) {
    if (!b || isUnitBadge(b) || seen.has(b.id)) continue;
    seen.add(b.id);
    catalog.push(b);
  }
  return catalog;
}

/**
 * Computes comprehensive dynamic progress analytics for a learner in a selected language.
 */
export function getLanguageProgressAnalytics(languageId = 'c', progressMap = {}, uid = '') {
  const allUnits = getUnitsForLanguage(languageId, { includeDrafts: true });
  const publishedUnits = allUnits.filter((u) => (u.status || 'published') === 'published');
  const draftUnits = allUnits.filter((u) => (u.status || 'published') !== 'published');
  const publishedLevels = getPublishedLevelsForLanguage(languageId);

  const getProg = (lvl) => progressMap[`${uid}_${languageId}_${lvl.id}`] || null;
  const isCompleted = (lvl) => getProg(lvl)?.status === 'completed';

  const isUnlocked = (lvl, idx) => {
    if (idx === 0 || lvl.order <= 1) return true;
    if (isCompleted(lvl)) return true;
    const prev = publishedLevels[idx - 1];
    return prev ? isCompleted(prev) : true;
  };

  let completedLevelsCount = 0;
  let startedLevelsCount = 0;
  let availableLevelsCount = 0;
  let lockedLevelsCount = 0;
  let currentLevel = null;
  let lastUnfinishedLevel = null;
  let lastUnfinishedTs = -1;

  const stageStats = {
    beginner: { stage: 'beginner', label: 'Beginner', total: 0, completed: 0, percentage: 0 },
    intermediate: { stage: 'intermediate', label: 'Intermediate', total: 0, completed: 0, percentage: 0 },
    advanced: { stage: 'advanced', label: 'Advanced', total: 0, completed: 0, percentage: 0 },
  };

  publishedLevels.forEach((lvl, idx) => {
    const st = stageStats[lvl.stage] ? lvl.stage : 'beginner';
    stageStats[st].total += 1;

    const prog = getProg(lvl);
    const done = prog?.status === 'completed';
    const unlocked = isUnlocked(lvl, idx);

    if (prog) {
      startedLevelsCount += 1;
      if (!done) {
        const ts = Number(prog.updatedAt || prog.lastVisitedAt || 0);
        if (ts >= lastUnfinishedTs) {
          lastUnfinishedTs = ts;
          lastUnfinishedLevel = lvl;
        }
      }
    }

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

  const continueLearningLevel = lastUnfinishedLevel || currentLevel;

  const unitBreakdown = publishedUnits.map((unit) => {
    const uLevels = publishedLevels.filter((l) => l.unitId === unit.id);
    const uCompleted = uLevels.filter((l) => isCompleted(l)).length;
    const firstLevelIdx = uLevels.length > 0 ? publishedLevels.findIndex((l) => l.id === uLevels[0].id) : -1;
    const unitUnlocked =
      uLevels.length > 0 ? isUnlocked(uLevels[0], firstLevelIdx) || uCompleted > 0 : false;
    const unitCompleted = uLevels.length > 0 && uCompleted === uLevels.length;

    const estimatedMinutes = uLevels.reduce(
      (sum, l) => sum + (Number(l.estimatedMinutes) || 15),
      0
    );
    const unitObjectives =
      Array.isArray(unit.objectives) && unit.objectives.length > 0
        ? unit.objectives
        : uLevels.flatMap((l) => (l.objectives || []).slice(0, 1)).slice(0, 4);

    const assessmentLevel =
      uLevels.find((l) => l.isUnitAssessment || l.isBoss) || uLevels[uLevels.length - 1] || null;
    const assessmentProg = assessmentLevel ? getProg(assessmentLevel) : null;
    const assessmentStatus =
      assessmentProg?.status === 'completed'
        ? 'passed'
        : assessmentProg?.status === 'in_progress'
        ? 'attempted'
        : 'pending';

    return {
      unit,
      levels: uLevels,
      totalLevels: uLevels.length,
      completedLevels: uCompleted,
      estimatedMinutes,
      objectives: unitObjectives,
      assessmentLevel,
      assessmentStatus,
      percentage: uLevels.length > 0 ? Math.round((uCompleted / uLevels.length) * 100) : 0,
      isUnlocked: unitUnlocked,
      isCompleted: unitCompleted,
    };
  });

  const completedUnitsCount = unitBreakdown.filter((u) => u.isCompleted).length;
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
    completedUnitsCount,
    draftUnitsCount: draftUnits.length,
    draftUnits,
    publishedLevels,
    publishedLevelsCount: totalPublished,
    startedLevelsCount,
    completedLevelsCount,
    availableLevelsCount,
    lockedLevelsCount,
    completionPercentage,
    currentLevel,
    continueLearningLevel,
    stageStats,
    unitBreakdown,
    isCompleteCurriculumPublished: fullCurriculumPublished,
    isCourseCompleted,
  };
}

export function getCodingChallengesForLanguage(languageId = null) {
  if (!languageId) return ALL_CODING_CHALLENGES;
  return ALL_CODING_CHALLENGES.filter((c) => (c.languageId || 'c') === languageId);
}

export function getCodingChallengeById(challengeId) {
  return (
    ALL_CODING_CHALLENGES.find((c) => c.id === challengeId) ||
    ALL_CODING_CHALLENGES[0]
  );
}

export function getDebuggingLabsForLanguage(languageId = null) {
  if (!languageId || languageId === 'all') return DEBUGGING_LAB_SCENARIOS;
  return DEBUGGING_LAB_SCENARIOS.filter((d) => d.languageId === languageId);
}
