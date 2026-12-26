/**
 * Central Modular Curriculum Registry
 * Supports multi-language expansion and merges Admin-authored custom questions/languages seamlessly.
 */

import { INITIAL_LANGUAGES } from '../languages';
import { C_LEVELS_01_TO_03 } from './levels01_03';
import { C_LEVELS_04_TO_06 } from './levels04_06';
import { C_LEVELS_07_TO_09 } from './levels07_09';
import { C_LEVEL_10_BOSS, C_CODING_CHALLENGES } from './level10_boss';
import { getDynamicCatalogAdditions } from '../../services/backendService';

export const C_UNIT_01 = {
  id: 'c_unit_01',
  languageId: 'c',
  order: 1,
  title: 'Unit 1: C Programming Fundamentals',
  description:
    'Master compilation, program structure, variables, types, formatted I/O, expressions, branching, switch dispatch, and the Fundamentals Boss Challenge.',
  completionBadgeId: 'code_explorer',
  unitBonusXP: 100,
};

const BASE_C_LEVELS = [
  ...C_LEVELS_01_TO_03,
  ...C_LEVELS_04_TO_06,
  ...C_LEVELS_07_TO_09,
  C_LEVEL_10_BOSS,
].sort((a, b) => a.order - b.order);

export function getAllLanguages() {
  const { customLanguages } = getDynamicCatalogAdditions();
  return [...INITIAL_LANGUAGES, ...(customLanguages || [])];
}

export function getUnitsForLanguage(languageId = 'c') {
  if (languageId === 'c') {
    return [C_UNIT_01];
  }
  return [];
}

export function getLevelsForUnit(languageId = 'c', unitId = 'c_unit_01') {
  if (languageId !== 'c' || unitId !== 'c_unit_01') return [];
  const { customQuestions } = getDynamicCatalogAdditions();

  return BASE_C_LEVELS.map((lvl) => {
    const extra = (customQuestions || []).filter((q) => q.levelId === lvl.id);
    return extra.length > 0
      ? { ...lvl, questions: [...lvl.questions, ...extra] }
      : lvl;
  });
}

export function getLevelById(languageId = 'c', levelId) {
  const levels = getLevelsForUnit(languageId, 'c_unit_01');
  return levels.find((l) => l.id === levelId) || null;
}

export function getCodingChallengesForLanguage(languageId = 'c') {
  if (languageId === 'c') return C_CODING_CHALLENGES;
  return [];
}

export function getCodingChallengeById(challengeId) {
  return C_CODING_CHALLENGES.find((c) => c.id === challengeId) || C_CODING_CHALLENGES[0];
}
