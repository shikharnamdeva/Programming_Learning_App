import { describe, it, expect, beforeEach } from 'vitest';
import {
  resetSandboxDBForTests,
  registerAccount,
  fetchLearnerSnapshot,
  submitVerifiedQuestionAnswer,
  submitVerifiedLevelCompletion,
  migrateSandboxSchema,
  adminCreateCustomUnit,
  adminCreateCustomLevel,
  loginWithEmail,
} from '../services/backendService';
import {
  getAllLanguages,
  getUnitsForLanguage,
  getPublishedLevelsForLanguage,
  getLanguageProgressAnalytics,
  isLanguageCompleteCurriculumPublished,
} from '../data/curriculum';
import { evaluateAndUnlockBadges, evaluateQuestionSubmission, isLevelUnlocked } from '../services/gameEngine';

function getCorrectAnswer(q) {
  switch (q.type) {
    case 'mcq':
    case 'predict_output':
    case 'find_error':
      return q.correctIndex;
    case 'multiple_select':
      return [...q.correctIndices];
    case 'true_false':
      return q.correctBoolean;
    case 'fill_blank':
      return q.acceptedAnswers[0];
    case 'arrange_code':
      return [...q.correctOrder];
    case 'debug_code':
      return q.acceptedFixes[0];
    default:
      return null;
  }
}

describe('CODEQUEST 2.0 — Dynamic Multi-Unit, Unlimited-Level Curriculum & Migration', () => {
  beforeEach(() => {
    localStorage.clear();
    resetSandboxDBForTests(Date.UTC(2026, 11, 26, 6, 30, 0));
  });

  it('verifies ALL published languages, units, levels (36 C + 5 other tracks = 41 published levels, 410 exercises) have unique IDs, no duplicate prompts, and passing reference answers', () => {
    const langs = getAllLanguages();
    expect(langs.length).toBeGreaterThanOrEqual(6);

    const seenUnitIds = new Set();
    const seenLevelIds = new Set();
    const seenQuestionIds = new Set();
    const seenPrompts = new Set();

    let totalPublishedLevels = 0;
    let totalQuestions = 0;

    for (const lang of langs) {
      const units = getUnitsForLanguage(lang.id, { includeDrafts: true });
      expect(units.length).toBeGreaterThanOrEqual(4);
      units.forEach((u) => {
        expect(seenUnitIds.has(u.id), `Duplicate unit ID: ${u.id}`).toBe(false);
        seenUnitIds.add(u.id);
      });

      const pubLevels = getPublishedLevelsForLanguage(lang.id);
      expect(pubLevels.length).toBeGreaterThanOrEqual(1);

      for (const lvl of pubLevels) {
        totalPublishedLevels += 1;
        expect(seenLevelIds.has(lvl.id), `Duplicate level ID: ${lvl.id}`).toBe(false);
        seenLevelIds.add(lvl.id);

        expect(lvl.questions.length, `Level ${lvl.id} has < 10 questions`).toBeGreaterThanOrEqual(10);
        expect(lvl.objectives?.length, `Level ${lvl.id} missing objectives`).toBeGreaterThan(0);
        expect(lvl.concepts?.length, `Level ${lvl.id} missing concepts`).toBeGreaterThan(0);
        expect(['beginner', 'intermediate', 'advanced']).toContain(lvl.stage);

        for (const q of lvl.questions) {
          totalQuestions += 1;
          expect(seenQuestionIds.has(q.id), `Duplicate question ID: ${q.id}`).toBe(false);
          seenQuestionIds.add(q.id);

          const normPrompt = `${lang.id}::${String(q.prompt).trim().toLowerCase()}`;
          expect(seenPrompts.has(normPrompt), `Duplicate prompt in ${lvl.id}: ${q.prompt}`).toBe(false);
          seenPrompts.add(normPrompt);

          const ans = getCorrectAnswer(q);
          expect(ans, `No reference answer resolved for ${q.id}`).not.toBeNull();
          expect(evaluateQuestionSubmission(q, ans).isCorrect, `Reference answer failed evaluation on ${q.id} (${q.type})`).toBe(true);
          expect(q.explanation?.length, `Missing explanation on ${q.id}`).toBeGreaterThan(10);
        }
      }
    }

    // Complete C track spans 9 published units & 36 published levels (Beginner + Intermediate + Advanced)
    const cLevels = getPublishedLevelsForLanguage('c');
    expect(getUnitsForLanguage('c')).toHaveLength(9);
    expect(cLevels).toHaveLength(36);
    expect(isLanguageCompleteCurriculumPublished('c')).toBe(true);

    // Other language tracks have published Core Beginner -> Intermediate -> Advanced units PLUS optional draft specialization units,
    // so they MUST NOT falsely report 100% specialization completion while draft units exist!
    for (const id of ['cpp', 'python', 'javascript', 'java', 'html-css']) {
      expect(isLanguageCompleteCurriculumPublished(id), `${id} should not claim full completion while draft units exist`).toBe(false);
      const stages = new Set(getPublishedLevelsForLanguage(id).map((l) => l.stage));
      expect(stages.has('beginner'), `${id} missing beginner stage`).toBe(true);
      expect(stages.has('intermediate'), `${id} missing intermediate stage`).toBe(true);
      expect(stages.has('advanced'), `${id} missing advanced stage`).toBe(true);
    }

    expect(totalPublishedLevels).toBe(56);
    expect(totalQuestions).toBeGreaterThanOrEqual(560);
  });

  it('progresses sequentially through ALL 9 C units (36 levels) unlocking every-10-level, unit, advanced, and final mastery badges', async () => {
    const cLevels = getPublishedLevelsForLanguage('c');
    const user = await registerAccount({
      email: 'grandmaster_c@example.com',
      password: 'StrongPassword!123',
      username: 'c_grandmaster',
      avatarId: 'pixel-dragon',
    });

    for (let idx = 0; idx < cLevels.length; idx += 1) {
      const lvl = cLevels[idx];
      let correct = 0;

      for (const q of lvl.questions) {
        const res = await submitVerifiedQuestionAnswer({
          uid: user.uid,
          languageId: 'c',
          levelId: lvl.id,
          levelOrder: lvl.order,
          orderedLevels: cLevels,
          question: q,
          answer: getCorrectAnswer(q),
        });
        expect(res.isCorrect, `Failed ${lvl.id} -> ${q.id}`).toBe(true);
        correct += 1;
      }

      const summary = await submitVerifiedLevelCompletion({
        uid: user.uid,
        languageId: 'c',
        unitId: lvl.unitId,
        level: lvl,
        orderedCourseLevels: cLevels,
        correctCount: correct,
        totalQuestions: lvl.questions.length,
      });

      expect(summary.passed).toBe(true);
      expect(summary.levelBonusAwarded).toBe(25);

      if (idx + 1 < cLevels.length) {
        const snapMid = await fetchLearnerSnapshot(user.uid);
        expect(
          isLevelUnlocked(
            { userProgress: snapMid.progressMap },
            { uid: user.uid, languageId: 'c', levelId: cLevels[idx + 1].id, orderedLevels: cLevels }
          )
        ).toBe(true);
      }

      if (idx === cLevels.length - 1) {
        expect(summary.courseCompletedNow).toBe(true);
      }
    }

    const finalSnap = await fetchLearnerSnapshot(user.uid);
    const unlockedIds = new Set(finalSnap.achievements.map((a) => a.badgeId));

    // Every-10-level milestones (10, 20, 30)
    expect(unlockedIds.has('code_explorer')).toBe(true);
    expect(unlockedIds.has('logic_master')).toBe(true);
    expect(unlockedIds.has('loop_champion')).toBe(true);

    // All 9 C Unit completion badges
    for (let u = 1; u <= 9; u += 1) {
      expect(unlockedIds.has(`badge_c_unit_0${u}`), `Missing badge_c_unit_0${u}`).toBe(true);
    }

    // Special Advanced Topic Badges + Complete C Language Grandmaster
    expect(unlockedIds.has('adv_pointers_memory')).toBe(true);
    expect(unlockedIds.has('adv_bitwise_modular')).toBe(true);
    expect(unlockedIds.has('adv_dsa_conqueror')).toBe(true);
    expect(unlockedIds.has('adv_capstone_engineer')).toBe(true);
    expect(unlockedIds.has('mastery_c_complete')).toBe(true);

    // Verify 9 unique unit completion XP bonus transactions (+100 each)
    const unitBonusTxs = finalSnap.transactions.filter((t) => t.sourceType === 'unit_completion');
    expect(unitBonusTxs).toHaveLength(9);

    // Verify analytics shows 100% across Beginner, Intermediate, and Advanced
    const analytics = getLanguageProgressAnalytics('c', finalSnap.progressMap, user.uid);
    expect(analytics.completionPercentage).toBe(100);
    expect(analytics.stageStats.beginner.percentage).toBe(100);
    expect(analytics.stageStats.intermediate.percentage).toBe(100);
    expect(analytics.stageStats.advanced.percentage).toBe(100);
    expect(analytics.isCourseCompleted).toBe(true);

    // Cross-language independence: Python progress must still be 0%!
    const pyAnalytics = getLanguageProgressAnalytics('python', finalSnap.progressMap, user.uid);
    expect(pyAnalytics.completedLevelsCount).toBe(0);
    expect(pyAnalytics.completionPercentage).toBe(0);
  }, 30000);

  it('automatically awards unlimited dynamic 10-level milestone badges beyond 100 (e.g. 110, 120 levels)', () => {
    const db = resetSandboxDBForTests();
    db.users.ultra = { uid: 'ultra', username: 'ultra', totalXP: 0, currentStreak: 0, longestStreak: 0 };
    db.publicProfiles.ultra = { uid: 'ultra', username: 'ultra', totalXP: 0 };

    for (let i = 1; i <= 120; i += 1) {
      db.userProgress[`ultra_lang_${i}`] = {
        uid: 'ultra',
        languageId: `lang_${Math.floor(i / 40)}`,
        levelId: `lvl_${i}`,
        status: 'completed',
        bestScore: 95,
      };
    }

    const newly = evaluateAndUnlockBadges(db, { uid: 'ultra' });
    const ids = new Set(newly.map((b) => b.id));
    expect(ids.has('programming_legend')).toBe(true); // 100
    expect(ids.has('milestone_levels_110')).toBe(true); // Dynamic 110!
    expect(ids.has('milestone_levels_120')).toBe(true); // Dynamic 120!

    // Calling again awards ZERO duplicates
    expect(evaluateAndUnlockBadges(db, { uid: 'ultra' })).toHaveLength(0);
  });

  it('performs non-destructive backward-compatible migration from v2 -> v3 preserving existing XP & remapping unitId', () => {
    const legacyV2 = {
      version: 2,
      credentials: { u1: { uid: 'u1', email: 'old@example.com', passwordHash: 'hash', isAdminClaim: false } },
      users: { u1: { uid: 'u1', username: 'old_learner', totalXP: 420, currentStreak: 5, longestStreak: 5 } },
      publicProfiles: { u1: { uid: 'u1', username: 'old_learner', totalXP: 420, completedLevelsCount: 6 } },
      userProgress: {
        u1_c_c_level_01: { uid: 'u1', languageId: 'c', unitId: 'c_unit_01', levelId: 'c_level_01', status: 'completed', bestScore: 90 },
        u1_c_c_level_06: { uid: 'u1', languageId: 'c', unitId: 'c_unit_01', levelId: 'c_level_06', status: 'completed', bestScore: 100 },
        u1_c_c_level_10: { uid: 'u1', languageId: 'c', unitId: 'c_unit_01', levelId: 'c_level_10', status: 'completed', bestScore: 80 },
      },
      userAchievements: { u1_first_steps: { id: 'u1_first_steps', uid: 'u1', badgeId: 'first_steps', unlockedAt: 1000 } },
      xpTransactions: { tx_u1_legacy: { id: 'tx_u1_legacy', uid: 'u1', amount: 420, verified: true, createdAt: 1000 } },
      dailyActivity: {},
      dailyMissions: {},
      friendships: {},
      customLanguages: [],
      customQuestions: [],
      badges: [{ id: 'custom_legacy', name: 'Legacy Custom Badge', conditionType: 'levels_completed', conditionValue: 3, bonusXP: 25 }],
    };

    const migrated = migrateSandboxSchema(legacyV2);
    // Chains cleanly through v3 (dynamic units/levels) -> v4 (custom profile picture fields)
    expect(migrated.version).toBe(4);
    expect(migrated.users.u1.totalXP).toBe(420);
    expect(migrated.xpTransactions.tx_u1_legacy.amount).toBe(420);
    expect(migrated.userAchievements.u1_first_steps.badgeId).toBe('first_steps');
    expect(migrated.userProgress.u1_c_c_level_01.unitId).toBe('c_unit_01');
    // Remapped seamlessly to c_unit_02 while preserving completion status and scores!
    expect(migrated.userProgress.u1_c_c_level_06.unitId).toBe('c_unit_02');
    expect(migrated.userProgress.u1_c_c_level_06.bestScore).toBe(100);
    expect(migrated.userProgress.u1_c_c_level_10.unitId).toBe('c_unit_02');
    expect(migrated.badges.some((b) => b.id === 'custom_legacy')).toBe(true);
    expect(migrated.badges.some((b) => b.id === 'mastery_c_complete')).toBe(true);
  });

  it('enforces >= 10 exercise quality gate when an Admin tries to publish a new level', async () => {
    const admin = await loginWithEmail({
      email: 'admin@codequest.local',
      password: 'CodeQuestAdmin!2026',
    });

    const newUnit = await adminCreateCustomUnit(admin.uid, {
      id: 'c_unit_10_posix',
      languageId: 'c',
      order: 10,
      stage: 'advanced',
      status: 'draft',
      title: 'Unit 10: POSIX Processes & Sockets',
    });
    expect(newUnit.status).toBe('draft');

    // Attempting to publish with < 10 questions MUST throw!
    await expect(
      adminCreateCustomLevel(admin.uid, {
        languageId: 'c',
        unitId: newUnit.id,
        title: 'Fork & Exec',
        status: 'published',
        questions: [],
      })
    ).rejects.toThrow(/at least 10 verified interactive exercises/i);

    // Saving as draft is allowed during authoring
    const draftLvl = await adminCreateCustomLevel(admin.uid, {
      languageId: 'c',
      unitId: newUnit.id,
      title: 'Fork & Exec',
      status: 'draft',
      questions: [],
    });
    expect(draftLvl.status).toBe('draft');
  });
});
