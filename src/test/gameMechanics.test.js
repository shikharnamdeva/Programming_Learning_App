import { describe, it, expect, beforeEach } from 'vitest';
import {
  resetSandboxDBForTests,
  registerAccount,
  loginWithEmail,
  logoutAccount,
  fetchLearnerSnapshot,
  submitVerifiedQuestionAnswer,
  submitVerifiedLevelCompletion,
} from '../services/backendService';
import { getLevelsForUnit } from '../data/curriculum';
import {
  processVerifiedQuestion,
  recordQualifyingStreakActivity,
  isLevelUnlocked,
} from '../services/gameEngine';

function getCorrectAnswerForQuestion(q) {
  switch (q.type) {
    case 'mcq':
    case 'predict_output':
    case 'find_error':
      return q.correctIndex;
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

describe('CODEQUEST 2.0 — Curriculum Integrity & Authoritative Game Mechanics', () => {
  beforeEach(() => {
    localStorage.clear();
    resetSandboxDBForTests(Date.UTC(2026, 11, 26, 6, 30, 0)); // 2026-12-26 12:00 IST
  });

  it('validates all 10 C Programming levels have 10+ unambiguous exercises whose reference answers pass evaluation', async () => {
    const levels = getLevelsForUnit('c', 'c_unit_01');
    expect(levels).toHaveLength(10);

    const user = await registerAccount({
      email: 'curriculum_test@example.com',
      password: 'Password123!',
      username: 'curriculum_tester',
      avatarId: 'cyber-fox',
    });

    for (const level of levels) {
      expect(level.questions.length).toBeGreaterThanOrEqual(10);
      expect(level.objectives.length).toBeGreaterThan(0);

      let correctCount = 0;
      for (const q of level.questions) {
        const answer = getCorrectAnswerForQuestion(q);
        const res = await submitVerifiedQuestionAnswer({
          uid: user.uid,
          languageId: 'c',
          levelId: level.id,
          levelOrder: level.order,
          orderedLevels: levels,
          question: q,
          answer,
        });
        expect(res.isCorrect, `Question ${q.id} (${q.type}) failed reference answer`).toBe(true);
        expect(res.xpAwarded).toBeGreaterThan(0);
        correctCount += 1;
      }

      const summary = await submitVerifiedLevelCompletion({
        uid: user.uid,
        languageId: 'c',
        unitId: 'c_unit_01',
        level,
        orderedUnitLevels: levels,
        correctCount,
        totalQuestions: level.questions.length,
      });

      expect(summary.passed).toBe(true);
      expect(summary.accuracy).toBe(100);
      expect(summary.levelBonusAwarded).toBe(25);
    }

    const snap = await fetchLearnerSnapshot(user.uid);
    const unlockedBadgeIds = snap.achievements.map((a) => a.badgeId);
    expect(unlockedBadgeIds).toContain('first_steps');
    expect(unlockedBadgeIds).toContain('code_explorer');
    expect(unlockedBadgeIds).toContain('boss_challenger');
    expect(unlockedBadgeIds).toContain('perfectionist');

    // Verify Unit 1 +100 XP bonus transaction exists once
    const unitBonusTxs = snap.transactions.filter((t) => t.sourceType === 'unit_completion');
    expect(unitBonusTxs).toHaveLength(1);
    expect(unitBonusTxs[0].amount).toBe(100);
  });

  it('prevents duplicate XP rewards on question & level replays and persists across logout/login', async () => {
    const levels = getLevelsForUnit('c', 'c_unit_01');
    const level1 = levels[0];
    const q1 = level1.questions[0];

    const user = await registerAccount({
      email: 'mayank@example.com',
      password: 'SecurePass123',
      username: 'mayank_it',
    });

    const firstAttempt = await submitVerifiedQuestionAnswer({
      uid: user.uid,
      languageId: 'c',
      levelId: level1.id,
      levelOrder: 1,
      orderedLevels: levels,
      question: q1,
      answer: getCorrectAnswerForQuestion(q1),
    });
    expect(firstAttempt.isCorrect).toBe(true);
    expect(firstAttempt.xpAwarded).toBe(5);
    expect(firstAttempt.alreadyClaimed).toBe(false);

    // Replay the exact same question -> 0 XP awarded!
    const replayAttempt = await submitVerifiedQuestionAnswer({
      uid: user.uid,
      languageId: 'c',
      levelId: level1.id,
      levelOrder: 1,
      orderedLevels: levels,
      question: q1,
      answer: getCorrectAnswerForQuestion(q1),
    });
    expect(replayAttempt.isCorrect).toBe(true);
    expect(replayAttempt.xpAwarded).toBe(0);
    expect(replayAttempt.alreadyClaimed).toBe(true);

    // Fail Level 1 with 70% (< 80%) -> Level 2 must remain locked!
    const failCompletion = await submitVerifiedLevelCompletion({
      uid: user.uid,
      languageId: 'c',
      unitId: 'c_unit_01',
      level: level1,
      orderedUnitLevels: levels,
      correctCount: 7,
      totalQuestions: 10,
    });
    expect(failCompletion.passed).toBe(false);
    expect(failCompletion.levelBonusAwarded).toBe(0);

    let snap = await fetchLearnerSnapshot(user.uid);
    expect(
      isLevelUnlocked(
        { userProgress: snap.progressMap },
        { uid: user.uid, languageId: 'c', levelOrder: 2, orderedLevels: levels }
      )
    ).toBe(false);

    // Pass Level 1 with 80% -> unlocks Level 2 and awards +25 XP once
    const passCompletion = await submitVerifiedLevelCompletion({
      uid: user.uid,
      languageId: 'c',
      unitId: 'c_unit_01',
      level: level1,
      orderedUnitLevels: levels,
      correctCount: 8,
      totalQuestions: 10,
    });
    expect(passCompletion.passed).toBe(true);
    expect(passCompletion.levelBonusAwarded).toBe(25);

    // Replaying Level 1 again does NOT award +25 XP a second time
    const replayLevelCompletion = await submitVerifiedLevelCompletion({
      uid: user.uid,
      languageId: 'c',
      unitId: 'c_unit_01',
      level: level1,
      orderedUnitLevels: levels,
      correctCount: 9,
      totalQuestions: 10,
    });
    expect(replayLevelCompletion.passed).toBe(true);
    expect(replayLevelCompletion.levelBonusAwarded).toBe(0);

    const xpBeforeLogout = (await fetchLearnerSnapshot(user.uid)).profile.totalXP;
    await logoutAccount();
    const relogged = await loginWithEmail({
      email: 'mayank@example.com',
      password: 'SecurePass123',
    });
    expect(relogged.totalXP).toBe(xpBeforeLogout);
  });

  it('blocks locked-level submission attempts and tracks consecutive Asia/Kolkata daily streaks + 3-day reward', async () => {
    const db = resetSandboxDBForTests(Date.UTC(2026, 11, 20, 10, 0, 0));
    const levels = getLevelsForUnit('c', 'c_unit_01');
    const level2 = levels[1];

    db.users.u1 = { uid: 'u1', username: 'streaker', totalXP: 0, currentStreak: 0, longestStreak: 0 };
    db.publicProfiles.u1 = { uid: 'u1', username: 'streaker', totalXP: 0 };

    // Attempting to submit an answer to locked Level 2 must throw
    expect(() =>
      processVerifiedQuestion(db, {
        uid: 'u1',
        languageId: 'c',
        levelId: level2.id,
        levelOrder: 2,
        orderedLevels: levels,
        question: level2.questions[0],
        answer: getCorrectAnswerForQuestion(level2.questions[0]),
      })
    ).toThrow(/locked/i);

    // Simulate 3 consecutive days in Asia/Kolkata
    const day1 = Date.UTC(2026, 11, 21, 10, 0, 0);
    const day2 = Date.UTC(2026, 11, 22, 10, 0, 0);
    const day3 = Date.UTC(2026, 11, 23, 10, 0, 0);

    expect(recordQualifyingStreakActivity(db, { uid: 'u1', now: day1 }).currentStreak).toBe(1);
    // Same day again should not increment streak
    expect(recordQualifyingStreakActivity(db, { uid: 'u1', now: day1 + 3600000 }).currentStreak).toBe(1);
    expect(recordQualifyingStreakActivity(db, { uid: 'u1', now: day2 }).currentStreak).toBe(2);

    const day3Res = recordQualifyingStreakActivity(db, { uid: 'u1', now: day3 });
    expect(day3Res.currentStreak).toBe(3);
    expect(day3Res.milestoneAwarded?.xpAwarded).toBe(20); // 3-day streak milestone +20 XP!

    // Calling again on day 3 must NOT duplicate the 3-day +20 XP reward
    const day3Repeat = recordQualifyingStreakActivity(db, { uid: 'u1', now: day3 + 7200000 });
    expect(day3Repeat.milestoneAwarded).toBeNull();
  });
});
