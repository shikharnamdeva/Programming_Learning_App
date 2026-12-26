/**
 * Authoritative Game Mechanics, Dynamic Multi-Unit Progression, Idempotent XP Ledger,
 * Unlimited Milestone Badges (10, 20, ..., 100, 110+), Unit/Mastery Achievements & Leaderboards
 */

import {
  XP_REWARDS,
  LEVEL_PASS_THRESHOLD,
  STREAK_MILESTONES,
  DAILY_MISSIONS_CATALOG,
} from '../lib/constants';
import {
  getISTDateKey,
  diffISTDateKeys,
  getISTWeekWindow,
} from '../lib/timezone';
import {
  INITIAL_BADGES,
  buildDynamicTenLevelMilestoneBadge,
} from '../data/badges';
import {
  getCompleteBadgeCatalog,
  getLevelsForUnit,
  getPublishedLevelsForLanguage,
  isLanguageCompleteCurriculumPublished,
} from '../data/curriculum';

export function buildTransactionId(uid, sourceType, sourceId) {
  const cleanSource = String(sourceId).replace(/[^a-zA-Z0-9_-]/g, '_');
  return `tx_${uid}_${sourceType}_${cleanSource}`;
}

export function normalizeCodeToken(str = '') {
  return String(str)
    .trim()
    .replace(/\s+/g, ' ')
    .replace(/\s*([();,=+\-*/<>!&|{}[\]])\s*/g, '$1');
}

export function evaluateQuestionSubmission(question, answer) {
  if (!question) return { isCorrect: false, reason: 'Invalid question' };

  switch (question.type) {
    case 'mcq':
    case 'predict_output':
    case 'find_error': {
      if (answer === null || answer === undefined || answer === '') {
        return { isCorrect: false };
      }
      const isCorrect = Number(answer) === Number(question.correctIndex);
      return { isCorrect };
    }

    case 'multiple_select': {
      if (!Array.isArray(answer) || !Array.isArray(question.correctIndices)) {
        return { isCorrect: false };
      }
      const cleanActual = Array.from(new Set(answer.map((n) => Number(n)))).sort((a, b) => a - b);
      const cleanExpected = Array.from(new Set(question.correctIndices.map((n) => Number(n)))).sort(
        (a, b) => a - b
      );
      if (cleanActual.length === 0 || cleanActual.length !== cleanExpected.length) {
        return { isCorrect: false };
      }
      const isCorrect = cleanActual.every((val, idx) => val === cleanExpected[idx]);
      return { isCorrect };
    }

    case 'true_false': {
      const normalized =
        typeof answer === 'boolean'
          ? answer
          : String(answer).toLowerCase() === 'true';
      return { isCorrect: normalized === Boolean(question.correctBoolean) };
    }

    case 'fill_blank': {
      const raw = String(answer ?? '').trim();
      if (!raw) return { isCorrect: false };
      const accepted = Array.isArray(question.acceptedAnswers)
        ? question.acceptedAnswers
        : [question.correctAnswer];
      const caseInsensitive = Boolean(question.caseInsensitive);
      const isCorrect = accepted.some((candidate) => {
        const c = String(candidate ?? '').trim();
        return caseInsensitive
          ? raw.toLowerCase() === c.toLowerCase()
          : raw === c;
      });
      return { isCorrect };
    }

    case 'arrange_code': {
      if (!Array.isArray(answer) || !Array.isArray(question.correctOrder)) {
        return { isCorrect: false };
      }
      if (answer.length !== question.correctOrder.length) {
        return { isCorrect: false };
      }
      const isCorrect = question.correctOrder.every(
        (id, idx) => String(answer[idx]) === String(id)
      );
      return { isCorrect };
    }

    case 'debug_code': {
      const raw = String(answer ?? '').trim();
      if (!raw) return { isCorrect: false };
      const accepted = Array.isArray(question.acceptedFixes)
        ? question.acceptedFixes
        : [question.correctFix];
      const normUser = normalizeCodeToken(raw);
      const isCorrect = accepted.some(
        (fix) => normalizeCodeToken(fix) === normUser
      );
      return { isCorrect };
    }

    default:
      return { isCorrect: false, reason: `Unsupported type: ${question.type}` };
  }
}

export function applyIdempotentXP(state, { uid, sourceType, sourceId, amount, metadata = {}, now = Date.now() }) {
  const numericAmount = Number(amount) || 0;
  if (!uid || numericAmount <= 0) {
    return { awarded: 0, alreadyClaimed: false, transaction: null };
  }

  const txId = buildTransactionId(uid, sourceType, sourceId);
  if (state.xpTransactions[txId]) {
    return {
      awarded: 0,
      alreadyClaimed: true,
      transaction: state.xpTransactions[txId],
    };
  }

  const istDateKey = getISTDateKey(now);
  const { weekId } = getISTWeekWindow(now);

  const tx = {
    id: txId,
    uid,
    sourceType,
    sourceId,
    amount: numericAmount,
    istDateKey,
    weekId,
    metadata,
    verified: true,
    createdAt: now,
  };

  state.xpTransactions[txId] = tx;

  const user = state.users[uid];
  if (user) {
    user.totalXP = (Number(user.totalXP) || 0) + numericAmount;
    user.lastXpEarnedAt = now;
  }

  const pub = state.publicProfiles[uid];
  if (pub) {
    pub.totalXP = user ? user.totalXP : (Number(pub.totalXP) || 0) + numericAmount;
    pub.lastXpEarnedAt = now;
  }

  const activityKey = `${uid}_${istDateKey}`;
  if (!state.dailyActivity[activityKey]) {
    state.dailyActivity[activityKey] = {
      uid,
      dateKey: istDateKey,
      xpEarnedToday: 0,
      correctQuestions: 0,
      codeExercisesSolved: 0,
      lessonsCompleted: 0,
      qualifyingActivity: false,
      updatedAt: now,
    };
  }
  state.dailyActivity[activityKey].xpEarnedToday += numericAmount;
  state.dailyActivity[activityKey].updatedAt = now;

  return { awarded: numericAmount, alreadyClaimed: false, transaction: tx };
}

export function recordQualifyingStreakActivity(state, { uid, now = Date.now() }) {
  const user = state.users[uid];
  if (!user) return { streakUpdated: false, currentStreak: 0, milestoneAwarded: null };

  const todayKey = getISTDateKey(now);
  const activityKey = `${uid}_${todayKey}`;
  if (!state.dailyActivity[activityKey]) {
    state.dailyActivity[activityKey] = {
      uid,
      dateKey: todayKey,
      xpEarnedToday: 0,
      correctQuestions: 0,
      codeExercisesSolved: 0,
      lessonsCompleted: 0,
      qualifyingActivity: true,
      updatedAt: now,
    };
  } else {
    state.dailyActivity[activityKey].qualifyingActivity = true;
    state.dailyActivity[activityKey].updatedAt = now;
  }

  const lastDate = user.lastQualifyingDateIST || null;
  let streakUpdated = false;

  if (!lastDate) {
    user.currentStreak = 1;
    user.longestStreak = Math.max(1, Number(user.longestStreak) || 0);
    user.lastQualifyingDateIST = todayKey;
    streakUpdated = true;
  } else {
    const diff = diffISTDateKeys(lastDate, todayKey);
    if (diff === 0) {
      streakUpdated = false;
    } else if (diff === 1) {
      user.currentStreak = (Number(user.currentStreak) || 0) + 1;
      user.longestStreak = Math.max(user.currentStreak, Number(user.longestStreak) || 0);
      user.lastQualifyingDateIST = todayKey;
      streakUpdated = true;
    } else if (diff > 1) {
      user.currentStreak = 1;
      user.longestStreak = Math.max(1, Number(user.longestStreak) || 0);
      user.lastQualifyingDateIST = todayKey;
      streakUpdated = true;
    }
  }

  if (state.publicProfiles[uid]) {
    state.publicProfiles[uid].currentStreak = user.currentStreak;
    state.publicProfiles[uid].longestStreak = user.longestStreak;
  }

  let milestoneAwarded = null;
  for (const m of STREAK_MILESTONES) {
    if (user.currentStreak >= m.days) {
      if (!user.streakChainStartKey || (streakUpdated && user.currentStreak === 1)) {
        user.streakChainStartKey = todayKey;
      }
      const chainAnchor = user.streakChainStartKey || todayKey;
      const streakTx = applyIdempotentXP(state, {
        uid,
        sourceType: 'streak_reward',
        sourceId: `${chainAnchor}_${m.days}d`,
        amount: m.xp,
        metadata: { streakDays: m.days, label: m.label },
        now,
      });
      if (streakTx.awarded > 0) {
        milestoneAwarded = { ...m, xpAwarded: streakTx.awarded };
      }
    }
  }

  return {
    streakUpdated,
    currentStreak: user.currentStreak,
    longestStreak: user.longestStreak,
    milestoneAwarded,
  };
}

export function evaluateDailyMissions(state, { uid, now = Date.now() }) {
  const todayKey = getISTDateKey(now);
  const activityKey = `${uid}_${todayKey}`;
  const activity = state.dailyActivity[activityKey] || {
    xpEarnedToday: 0,
    correctQuestions: 0,
    codeExercisesSolved: 0,
    lessonsCompleted: 0,
  };
  const userGoal = state.users[uid]?.dailyGoalXP || 50;

  const newlyCompletedMissions = [];

  for (const mission of DAILY_MISSIONS_CATALOG) {
    const target = mission.id === 'earn_daily_xp_goal' ? userGoal : mission.target;
    const progress = Number(activity[mission.metric]) || 0;
    if (progress >= target) {
      const missionDocKey = `${uid}_${todayKey}_${mission.id}`;
      if (!state.dailyMissions[missionDocKey]) {
        const tx = applyIdempotentXP(state, {
          uid,
          sourceType: 'daily_mission',
          sourceId: `${todayKey}_${mission.id}`,
          amount: mission.xpReward,
          metadata: { missionTitle: mission.title },
          now,
        });
        state.dailyMissions[missionDocKey] = {
          uid,
          dateKey: todayKey,
          missionId: mission.id,
          completedAt: now,
          xpAwarded: tx.awarded,
        };
        if (tx.awarded > 0) {
          newlyCompletedMissions.push({ ...mission, xpAwarded: tx.awarded });
        }
      }
    }
  }

  return newlyCompletedMissions;
}

/**
 * Evaluates all verified badges dynamically:
 * - Every-10-levels milestones (10, 20, ..., 100 AND automatic 110, 120, 130... without limit!)
 * - Unit completion badges (all published levels in that unit completed)
 * - Advanced topic mastery badges (`all_specific_levels`)
 * - Complete Language Mastery badges (`language_complete` across all published levels of a complete track)
 * - Streak and Perfectionist badges
 */
export function evaluateAndUnlockBadges(state, { uid, latestLevelAccuracy = 0, now = Date.now() }) {
  const user = state.users[uid];
  if (!user) return [];

  const baseCatalog = getCompleteBadgeCatalog();
  const stateBadges = Array.isArray(state.badges) ? state.badges : INITIAL_BADGES;

  // Merge state/admin custom badges with dynamic unit badges
  const mergedMap = new Map();
  baseCatalog.forEach((b) => mergedMap.set(b.id, b));
  stateBadges.forEach((b) => mergedMap.set(b.id, b));

  const userCompletedLevels = Object.values(state.userProgress || {}).filter(
    (p) => p.uid === uid && p.status === 'completed'
  );
  const completedCount = userCompletedLevels.length;
  const completedLevelIds = new Set(userCompletedLevels.map((p) => p.levelId));
  const completedByLangAndLevel = new Set(
    userCompletedLevels.map((p) => `${p.languageId || 'c'}::${p.levelId}`)
  );
  const hasPerfect =
    latestLevelAccuracy === 100 ||
    userCompletedLevels.some((p) => Number(p.bestScore) === 100);

  // Dynamically inject any 10-level milestone badges beyond 100 (110, 120, 130...) if reached!
  const highestTenMultiple = Math.floor(completedCount / 10) * 10;
  const coveredMilestones = new Set(
    Array.from(mergedMap.values())
      .filter((b) => b.conditionType === 'levels_completed')
      .map((b) => Number(b.conditionValue))
  );
  for (let m = 10; m <= highestTenMultiple; m += 10) {
    if (!coveredMilestones.has(m)) {
      const dynBadge = buildDynamicTenLevelMilestoneBadge(m);
      mergedMap.set(dynBadge.id, dynBadge);
    }
  }

  const newlyUnlocked = [];

  for (const badge of mergedMap.values()) {
    const achievementKey = `${uid}_${badge.id}`;
    if (state.userAchievements[achievementKey]) continue;

    let eligible = false;
    switch (badge.conditionType) {
      case 'levels_completed':
        eligible = completedCount >= Number(badge.conditionValue);
        break;

      case 'specific_level':
        eligible = completedLevelIds.has(String(badge.conditionValue));
        break;

      case 'all_specific_levels':
        eligible =
          Array.isArray(badge.conditionLevels) &&
          badge.conditionLevels.length > 0 &&
          badge.conditionLevels.every((lvlId) => completedLevelIds.has(String(lvlId)));
        break;

      case 'unit_complete': {
        const langId = badge.conditionLanguageId || 'c';
        const unitLevels = getLevelsForUnit(langId, badge.conditionUnitId);
        eligible =
          unitLevels.length > 0 &&
          unitLevels.every((ul) => completedByLangAndLevel.has(`${langId}::${ul.id}`));
        break;
      }

      case 'language_complete': {
        const langId = badge.conditionLanguageId || 'c';
        if (isLanguageCompleteCurriculumPublished(langId)) {
          const allPubLevels = getPublishedLevelsForLanguage(langId);
          eligible =
            allPubLevels.length > 0 &&
            allPubLevels.every((pl) => completedByLangAndLevel.has(`${langId}::${pl.id}`));
        }
        break;
      }

      case 'perfect_level':
        eligible = hasPerfect;
        break;

      case 'streak_days':
        eligible =
          Math.max(Number(user.currentStreak) || 0, Number(user.longestStreak) || 0) >=
          Number(badge.conditionValue);
        break;

      default:
        eligible = false;
    }

    if (eligible) {
      const tx = applyIdempotentXP(state, {
        uid,
        sourceType: 'badge_bonus',
        sourceId: badge.id,
        amount: badge.bonusXP,
        metadata: { badgeName: badge.name, category: badge.category },
        now,
      });

      const record = {
        id: achievementKey,
        uid,
        badgeId: badge.id,
        badgeSnapshot: {
          name: badge.name,
          description: badge.description,
          icon: badge.icon,
          tier: badge.tier,
          category: badge.category,
          bonusXP: badge.bonusXP,
        },
        unlockedAt: now,
        bonusXpAwarded: tx.awarded,
      };
      state.userAchievements[achievementKey] = record;
      newlyUnlocked.push({
        ...badge,
        unlockedAt: now,
        bonusXpAwarded: tx.awarded,
      });
    }
  }

  if (state.publicProfiles[uid]) {
    const totalBadges = Object.values(state.userAchievements).filter((a) => a.uid === uid).length;
    state.publicProfiles[uid].badgesCount = totalBadges;
    state.publicProfiles[uid].completedLevelsCount = completedCount;
  }

  return newlyUnlocked;
}

/**
 * Dynamic Sequential Level Unlock Check (Supports unlimited units & levels per language,
 * AND preserves unlocked status for any level already completed prior to curriculum updates).
 */
export function isLevelUnlocked(state, { uid, languageId = 'c', levelId = null, levelOrder, orderedLevels }) {
  const courseLevels =
    Array.isArray(orderedLevels) && orderedLevels.length > 0
      ? orderedLevels
      : getPublishedLevelsForLanguage(languageId);

  let targetIdx = -1;
  if (levelId) {
    targetIdx = courseLevels.findIndex((l) => l.id === levelId);
  }
  if (targetIdx === -1 && levelOrder !== undefined) {
    targetIdx = courseLevels.findIndex((l) => Number(l.order) === Number(levelOrder));
  }

  if (targetIdx <= 0) return true; // Level 1 of any language is always available

  const targetLevel = courseLevels[targetIdx];
  // Never re-lock a level the user already completed before a curriculum migration!
  if (targetLevel && state.userProgress?.[`${uid}_${languageId}_${targetLevel.id}`]?.status === 'completed') {
    return true;
  }

  const prevLevel = courseLevels[targetIdx - 1];
  if (!prevLevel) return true;
  const prevKey = `${uid}_${languageId}_${prevLevel.id}`;
  return state.userProgress?.[prevKey]?.status === 'completed';
}

export function processVerifiedQuestion(
  state,
  { uid, languageId = 'c', levelId, question, answer, orderedLevels, levelOrder, now = Date.now() }
) {
  if (!state.users[uid]) {
    throw new Error('Authenticated user not found.');
  }
  const fullCourseLevels =
    Array.isArray(orderedLevels) && orderedLevels.length > 0
      ? orderedLevels
      : getPublishedLevelsForLanguage(languageId);

  if (
    !isLevelUnlocked(state, {
      uid,
      languageId,
      levelId,
      levelOrder,
      orderedLevels: fullCourseLevels,
    })
  ) {
    throw new Error('This level is currently locked. Complete the preceding level first.');
  }

  const evaluation = evaluateQuestionSubmission(question, answer);
  const todayKey = getISTDateKey(now);
  const activityKey = `${uid}_${todayKey}`;

  if (!evaluation.isCorrect) {
    return {
      isCorrect: false,
      xpAwarded: 0,
      alreadyClaimed: false,
      explanation: question.explanation,
      streakResult: null,
      missionsUnlocked: [],
      badgesUnlocked: [],
    };
  }

  const rewardAmount = XP_REWARDS[question.type] ?? 5;
  const txResult = applyIdempotentXP(state, {
    uid,
    sourceType: 'question',
    sourceId: question.id,
    amount: rewardAmount,
    metadata: { levelId, languageId, questionType: question.type },
    now,
  });

  if (!txResult.alreadyClaimed) {
    if (!state.dailyActivity[activityKey]) {
      state.dailyActivity[activityKey] = {
        uid,
        dateKey: todayKey,
        xpEarnedToday: 0,
        correctQuestions: 0,
        codeExercisesSolved: 0,
        lessonsCompleted: 0,
        qualifyingActivity: true,
        updatedAt: now,
      };
    }
    state.dailyActivity[activityKey].correctQuestions += 1;
    if (['predict_output', 'find_error', 'arrange_code', 'debug_code', 'coding_challenge'].includes(question.type)) {
      state.dailyActivity[activityKey].codeExercisesSolved += 1;
    }
  }

  const streakResult = recordQualifyingStreakActivity(state, { uid, now });
  const missionsUnlocked = evaluateDailyMissions(state, { uid, now });
  const badgesUnlocked = evaluateAndUnlockBadges(state, { uid, now });

  return {
    isCorrect: true,
    xpAwarded: txResult.awarded,
    alreadyClaimed: txResult.alreadyClaimed,
    explanation: question.explanation,
    streakResult,
    missionsUnlocked,
    badgesUnlocked,
  };
}

/**
 * Processes end-of-level completion across dynamic multi-unit curricula.
 * - Requires >= 80% accuracy to pass and unlock the next sequential level (within the unit or into the next unit!).
 * - Awards +25 XP level bonus once.
 * - Awards +100 XP unit bonus once when ALL published levels in `unitId` are completed.
 * - Evaluates all every-10-level milestones, unit badges, advanced topic badges, and complete language mastery!
 */
export function processVerifiedLevelCompletion(
  state,
  {
    uid,
    languageId = 'c',
    unitId,
    level,
    orderedCourseLevels = null,
    orderedUnitLevels = null,
    correctCount,
    totalQuestions,
    now = Date.now(),
  }
) {
  if (!state.users[uid]) {
    throw new Error('Authenticated user not found.');
  }

  const fullCourseLevels =
    Array.isArray(orderedCourseLevels) && orderedCourseLevels.length > 0
      ? orderedCourseLevels
      : getPublishedLevelsForLanguage(languageId);

  const resolvedUnitId = unitId || level.unitId;
  const currentUnitLevels =
    Array.isArray(orderedUnitLevels) && orderedUnitLevels.length > 0 && orderedUnitLevels.every((l) => l.unitId === resolvedUnitId)
      ? orderedUnitLevels
      : fullCourseLevels.filter((l) => l.unitId === resolvedUnitId);

  if (
    !isLevelUnlocked(state, {
      uid,
      languageId,
      levelId: level.id,
      levelOrder: level.order,
      orderedLevels: fullCourseLevels,
    })
  ) {
    throw new Error('Cannot complete a locked level.');
  }

  const safeTotal = Math.max(1, Number(totalQuestions) || 1);
  const safeCorrect = Math.max(0, Math.min(safeTotal, Number(correctCount) || 0));
  const accuracy = Math.round((safeCorrect / safeTotal) * 100);
  const passed = accuracy >= LEVEL_PASS_THRESHOLD;

  const progressKey = `${uid}_${languageId}_${level.id}`;
  const existing = state.userProgress[progressKey];
  const wasAlreadyCompleted = existing?.status === 'completed';

  state.userProgress[progressKey] = {
    uid,
    languageId,
    unitId: resolvedUnitId,
    levelId: level.id,
    levelOrder: level.order,
    stage: level.stage || 'beginner',
    status: passed || wasAlreadyCompleted ? 'completed' : 'in_progress',
    lastScore: accuracy,
    bestScore: Math.max(accuracy, Number(existing?.bestScore) || 0),
    attempts: (Number(existing?.attempts) || 0) + 1,
    completedAt: passed
      ? existing?.completedAt || now
      : existing?.completedAt || null,
    updatedAt: now,
  };

  let levelBonusAwarded = 0;
  let unitBonusAwarded = 0;
  let unitCompletedNow = false;
  let courseCompletedNow = false;
  let streakResult = null;
  let missionsUnlocked = [];
  let badgesUnlocked = [];

  if (passed) {
    const levelTx = applyIdempotentXP(state, {
      uid,
      sourceType: 'level_completion',
      sourceId: `${languageId}_${level.id}`,
      amount: XP_REWARDS.level_completion,
      metadata: { languageId, unitId: resolvedUnitId, accuracy },
      now,
    });
    levelBonusAwarded = levelTx.awarded;

    const todayKey = getISTDateKey(now);
    const activityKey = `${uid}_${todayKey}`;
    if (!levelTx.alreadyClaimed && state.dailyActivity[activityKey]) {
      state.dailyActivity[activityKey].lessonsCompleted += 1;
    } else if (!levelTx.alreadyClaimed) {
      state.dailyActivity[activityKey] = {
        uid,
        dateKey: todayKey,
        xpEarnedToday: 0,
        correctQuestions: 0,
        codeExercisesSolved: 0,
        lessonsCompleted: 1,
        qualifyingActivity: true,
        updatedAt: now,
      };
    }

    // Check if every published level in THIS unit is now completed
    const allUnitCompleted =
      currentUnitLevels.length > 0 &&
      currentUnitLevels.every(
        (ul) => state.userProgress[`${uid}_${languageId}_${ul.id}`]?.status === 'completed'
      );

    if (allUnitCompleted) {
      unitCompletedNow = true;
      const unitTx = applyIdempotentXP(state, {
        uid,
        sourceType: 'unit_completion',
        sourceId: `${languageId}_${resolvedUnitId}`,
        amount: XP_REWARDS.unit_completion,
        metadata: { languageId, unitId: resolvedUnitId },
        now,
      });
      unitBonusAwarded = unitTx.awarded;
    }

    // Check dynamic full-course completion (based strictly on published curriculum — NO hardcoded level 10 or 20!)
    if (isLanguageCompleteCurriculumPublished(languageId) && fullCourseLevels.length > 0) {
      courseCompletedNow = fullCourseLevels.every(
        (cl) => state.userProgress[`${uid}_${languageId}_${cl.id}`]?.status === 'completed'
      );
    }

    streakResult = recordQualifyingStreakActivity(state, { uid, now });
    missionsUnlocked = evaluateDailyMissions(state, { uid, now });
    badgesUnlocked = evaluateAndUnlockBadges(state, {
      uid,
      latestLevelAccuracy: accuracy,
      now,
    });
  }

  const completedCount = Object.values(state.userProgress).filter(
    (p) => p.uid === uid && p.status === 'completed'
  ).length;
  if (state.publicProfiles[uid]) {
    state.publicProfiles[uid].completedLevelsCount = completedCount;
  }

  return {
    passed,
    accuracy,
    threshold: LEVEL_PASS_THRESHOLD,
    wasAlreadyCompleted,
    levelBonusAwarded,
    unitBonusAwarded,
    unitCompletedNow,
    courseCompletedNow,
    streakResult,
    missionsUnlocked,
    badgesUnlocked,
    progress: state.userProgress[progressKey],
  };
}

export function computeLeaderboardRankings(
  state,
  { boardType = 'global', friendsScope = 'global', currentUid = null, page = 1, pageSize = 20, now = Date.now() }
) {
  const weekWindow = getISTWeekWindow(now);
  const useWeekly =
    boardType === 'weekly' || (boardType === 'friends' && friendsScope === 'weekly');

  const ledgerTotals = {};
  const ledgerLastTimestamp = {};

  for (const tx of Object.values(state.xpTransactions || {})) {
    if (!tx || !tx.verified || Number(tx.amount) <= 0) continue;
    if (useWeekly) {
      const ts = Number(tx.createdAt) || 0;
      if (ts < weekWindow.startTimestampMs || ts > weekWindow.endTimestampMs) {
        continue;
      }
    }
    const uid = tx.uid;
    ledgerTotals[uid] = (ledgerTotals[uid] || 0) + Number(tx.amount);
    ledgerLastTimestamp[uid] = Math.max(ledgerLastTimestamp[uid] || 0, Number(tx.createdAt) || 0);
  }

  let allowedUids = null;
  if (boardType === 'friends') {
    allowedUids = new Set();
    if (currentUid) allowedUids.add(currentUid);
    for (const f of Object.values(state.friendships || {})) {
      if (f.status !== 'accepted') continue;
      if (f.requesterUid === currentUid) allowedUids.add(f.recipientUid);
      if (f.recipientUid === currentUid) allowedUids.add(f.requesterUid);
    }
  }

  const profiles = Object.values(state.publicProfiles || {}).filter((pub) => {
    if (!pub || !pub.uid) return false;
    if (allowedUids && !allowedUids.has(pub.uid)) return false;
    return true;
  });

  const entries = profiles.map((pub) => {
    const xp = ledgerTotals[pub.uid] || 0;
    const lastXpAt = ledgerLastTimestamp[pub.uid] || Number.MAX_SAFE_INTEGER;
    return {
      uid: pub.uid,
      username: pub.username,
      avatarType: pub.avatarType || 'preset',
      avatarId: pub.avatarId || 'cyber-fox',
      avatarEmoji: pub.avatarEmoji || '🦊',
      avatarPhotoId: pub.avatarPhotoId || null,
      avatarPhotoVersion: pub.avatarPhotoVersion || 0,
      avatarPhotoUrl: pub.avatarPhotoUrl || null,
      xp,
      lifetimeXP: ledgerTotals[pub.uid] !== undefined && !useWeekly ? xp : pub.totalXP || 0,
      currentStreak: pub.currentStreak || 0,
      completedLevelsCount: pub.completedLevelsCount || 0,
      badgesCount: pub.badgesCount || 0,
      lastXpAt,
      previousRank: pub.previousRank || null,
      isCurrentUser: pub.uid === currentUid,
    };
  });

  entries.sort((a, b) => {
    if (b.xp !== a.xp) return b.xp - a.xp;
    if (a.lastXpAt !== b.lastXpAt) return a.lastXpAt - b.lastXpAt;
    if (b.completedLevelsCount !== a.completedLevelsCount) {
      return b.completedLevelsCount - a.completedLevelsCount;
    }
    return String(a.uid).localeCompare(String(b.uid));
  });

  const ranked = entries.map((entry, idx) => {
    const rank = idx + 1;
    const movement =
      entry.previousRank && entry.previousRank > 0
        ? entry.previousRank - rank
        : 0;
    return {
      ...entry,
      rank,
      movement,
    };
  });

  const totalEntries = ranked.length;
  const totalPages = Math.max(1, Math.ceil(totalEntries / pageSize));
  const safePage = Math.max(1, Math.min(page, totalPages));
  const startIdx = (safePage - 1) * pageSize;
  const items = ranked.slice(startIdx, startIdx + pageSize);
  const currentUserEntry = currentUid ? ranked.find((r) => r.uid === currentUid) || null : null;

  return {
    boardType,
    weekWindow: useWeekly ? weekWindow : null,
    items,
    podium: ranked.slice(0, 3),
    currentUserEntry,
    page: safePage,
    pageSize,
    totalPages,
    totalEntries,
  };
}
