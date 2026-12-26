/**
 * C PROGRAMMING — UNIT 2: Operators & Decision Control Flow (Beginner)
 * 5 Levels (50 verified interactive exercises)
 * Reuses & enriches c_level_06..c_level_10 preserving existing user progress IDs.
 */

import { C_LEVELS_04_TO_06 } from '../levels04_06';
import { C_LEVELS_07_TO_09 } from '../levels07_09';
import { C_LEVEL_10_BOSS } from '../level10_boss';

const baseL06 = C_LEVELS_04_TO_06[2];
const [baseL07, baseL08, baseL09] = C_LEVELS_07_TO_09;

export const C_UNIT_02_DEF = {
  id: 'c_unit_02',
  languageId: 'c',
  order: 2,
  stage: 'beginner',
  status: 'published',
  title: 'Unit 2: Operators, Expressions & Decision Branching',
  description:
    'Master arithmetic conversion rules, precedence, short-circuit logic, relational guards, if-else ladders, switch jump tables, and synthesis debugging.',
  unitBonusXP: 100,
  badge: {
    id: 'badge_c_unit_02',
    name: 'Control Flow Tactician',
    icon: '🔀',
    tier: 'bronze',
    bonusXP: 50,
    description: 'Complete Unit 2: Operators, Expressions & Decision Branching.',
  },
};

export const C_UNIT_02_LEVELS = [
  {
    ...baseL06,
    unitId: 'c_unit_02',
    unitOrder: 1,
    stage: 'beginner',
    status: 'published',
    topic: 'Operators and Expressions',
    subtopics: ['Integer Division & Casting', 'Modulo (%)', 'Pre/Post Increment', 'Short-Circuit Logic'],
  },
  {
    ...baseL07,
    unitId: 'c_unit_02',
    unitOrder: 2,
    stage: 'beginner',
    status: 'published',
    topic: 'Conditional Statements',
    subtopics: ['0 vs Non-Zero Truthiness', '<stdbool.h>', 'Compound Range Checks', 'Assignment (=) vs Equality (==)'],
  },
  {
    ...baseL08,
    unitId: 'c_unit_02',
    unitOrder: 3,
    stage: 'beginner',
    status: 'published',
    topic: 'If-Else and Nested Conditions',
    subtopics: ['Ordered else-if Ladders', 'Nested Guards', 'Dangling-Else Rule', 'Ternary Operator (?:)'],
  },
  {
    ...baseL09,
    unitId: 'c_unit_02',
    unitOrder: 4,
    stage: 'beginner',
    status: 'published',
    topic: 'Switch Statements',
    subtopics: ['Integer & Char Dispatch', 'Compile-Time Case Constants', 'Fall-Through & break', 'default Label'],
  },
  {
    ...C_LEVEL_10_BOSS,
    unitId: 'c_unit_02',
    unitOrder: 5,
    stage: 'beginner',
    status: 'published',
    isBoss: true,
    isUnitAssessment: true,
    title: 'Control Flow & Fundamentals Unit Assessment',
    topic: 'Unit 2 Synthesis Assessment',
    subtopics: ['Short-Circuit Side Effects', 'Macro Precedence', 'Switch + ASCII', 'sizeof Compile-Time Evaluation'],
  },
];
