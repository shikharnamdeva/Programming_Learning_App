/**
 * Authoritative Game Mechanics, Idempotent XP Ledger, Streak, Badge & Leaderboard Engine
 * Shared deterministic domain rules across client sandbox, automated tests, and Cloud Functions logic.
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
import { INITIAL_BADGES } from '../data/badges';

export function buildTransactionId(uid, sourceType, sourceId) {
  const cleanSource = String(sourceId).replace(/[^a-zA-Z0-9_-]/g, '_');
  return `tx_${uid}_${sourceType}_${cleanSource}`;
}

/**
 * Normalizes C snippet whitespace around tokens so equivalent C fixes like `a == 10;` and `a==10;` match cleanly.
 */
export function normalizeCodeToken(str = '') {
  return String(str)
    .trim()
    .replace(/\s+/g, ' ')
    .replace(/\s*([();,=+\-*/<>!&|{}[\]])\s*/g, '$1');
}

/**
 * Evaluates a user's answer payload against a question schema without ambiguity.
 */
export function evaluateQuestionSubmission(question, answer) {
  if (!question) return { isCorrect: false, reason: 'Invalid question' };

  switch (question.type) {
    case 'mcq':
    case 'predict_output':
    case 'find_error': {
      const isCorrect = Number(answer) === Number(question.correctIndex);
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

/**
 * Records an idempotent XP transaction into state. Returns { awarded: number, alreadyClaimed: boolean, transaction }.
 * Mutates a cloned state transactionally inside repository operations.
 */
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

  // Track XP earned today in dailyActivity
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

/**
 * Updates daily qualifying streak in Asia/Kolkata timezone and awards idempotent streak milestone XP.
 * Only called on genuine learning progress (correct exercise, coding challenge pass, or level pass), NEVER on login alone.
 */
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
      // Already counted qualifying streak today
      streakUpdated = false;
    } else if (diff === 1) {
      user.currentStreak = (Number(user.currentStreak) || 0) + 1;
      user.longestStreak = Math.max(user.currentStreak, Number(user.longestStreak) || 0);
      user.lastQualifyingDateIST = todayKey;
      streakUpdated = true;
    } else if (diff > 1) {
      // Streak reset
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

  // Check streak milestones (3, 7, 15, 30 days) — idempotent per milestone cycle or lifetime milestone
  let milestoneAwarded = null;
  for (const m of STREAK_MILESTONES) {
    if (user.currentStreak >= m.days) {
      const res = applyIdempotentXP(state, {
        uid,
        sourceType: 'streak_milestone',
        sourceId: `streak_${m.days}d_${todayKey}`,
        // Also guard against duplicate same-milestone within same streak run using streak start anchor
        amount: 0,
        now,
      });
      void res;
      // Award each milestone once per streak chain (anchored by streakChainStartKey)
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

/**
 * Evaluates and auto-awards any newly satisfied Daily Missions for today (IST).
 */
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
 * Evaluates all badges against user's verified progress & streaks, unlocking and awarding bonus XP once.
 */
export function evaluateAndUnlockBadges(state, { uid, latestLevelAccuracy = 0, now = Date.now() }) {
  const user = state.users[uid];
  if (!user) return [];

  const catalog = Array.isArray(state.badges) && state.badges.length > 0 ? state.badges : INITIAL_BADGES;

  const userCompletedLevels = Object.values(state.userProgress || {}).filter(
    (p) => p.uid === uid && p.status === 'completed'
  );
  const completedCount = userCompletedLevels.length;
  const completedLevelIds = new Set(userCompletedLevels.map((p) => p.levelId));
  const hasPerfect =
    latestLevelAccuracy === 100 ||
    userCompletedLevels.some((p) => Number(p.bestScore) === 100);

  const newlyUnlocked = [];

  for (const badge of catalog) {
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
        metadata: { badgeName: badge.name },
        now,
      });

      const record = {
        id: achievementKey,
        uid,
        badgeId: badge.id,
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
 * Checks whether a level is unlocked for a user given ordered unit levels.
 * Level 1 (order === 1) is always available; Level N requires Level N-1 completed.
 */
export function isLevelUnlocked(state, { uid, languageId, levelOrder, orderedLevels }) {
  if (levelOrder <= 1) return true;
  const prevLevel = orderedLevels.find((l) => Number(l.order) === Number(levelOrder) - 1);
  if (!prevLevel) return true;
  const prevKey = `${uid}_${languageId}_${prevLevel.id}`;
  return state.userProgress?.[prevKey]?.status === 'completed';
}

/**
 * Processes a single verified question submission atomically.
 */
export function processVerifiedQuestion(state, { uid, languageId, levelId, question, answer, orderedLevels, levelOrder, now = Date.now() }) {
  if (!state.users[uid]) {
    throw new Error('Authenticated user not found.');
  }
  if (!isLevelUnlocked(state, { uid, languageId, levelOrder, orderedLevels })) {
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

  // Update daily activity counters only on first-time claim so replaying 1 question 5x cannot farm missions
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
 * Processes end-of-level completion attempt atomically.
 * Requires >= 80% accuracy to pass, unlock the next level, and award level/unit bonuses & badges.
 */
export function processVerifiedLevelCompletion(
  state,
  { uid, languageId, unitId, level, orderedUnitLevels, correctCount, totalQuestions, now = Date.now() }
) {
  if (!state.users[uid]) {
    throw new Error('Authenticated user not found.');
  }
  if (!isLevelUnlocked(state, { uid, languageId, levelOrder: level.order, orderedLevels: orderedUnitLevels })) {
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
    unitId,
    levelId: level.id,
    levelOrder: level.order,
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
  let streakResult = null;
  let missionsUnlocked = [];
  let badgesUnlocked = [];

  if (passed) {
    const levelTx = applyIdempotentXP(state, {
      uid,
      sourceType: 'level_completion',
      sourceId: level.id,
      amount: XP_REWARDS.level_completion,
      metadata: { languageId, unitId, accuracy },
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

    // Check if every level in this unit is now completed
    const allUnitCompleted = orderedUnitLevels.every(
      (ul) => state.userProgress[`${uid}_${languageId}_${ul.id}`]?.status === 'completed'
    );
    if (allUnitCompleted) {
      const unitTx = applyIdempotentXP(state, {
        uid,
        sourceType: 'unit_completion',
        sourceId: unitId,
        amount: XP_REWARDS.unit_completion,
        metadata: { languageId, unitId },
        now,
      });
      unitBonusAwarded = unitTx.awarded;
    }

    streakResult = recordQualifyingStreakActivity(state, { uid, now });
    missionsUnlocked = evaluateDailyMissions(state, { uid, now });
    badgesUnlocked = evaluateAndUnlockBadges(state, {
      uid,
      latestLevelAccuracy: accuracy,
      now,
    });
  }

  // Update public profile completed levels count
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
    streakResult,
    missionsUnlocked,
    badgesUnlocked,
    progress: state.userProgress[progressKey],
  };
}

/**
 * Computes Global, Weekly (Asia/Kolkata Monday-to-Sunday), or Friends Leaderboards
 * strictly from verified XP transactions with deterministic tie-breaking.
 */
export function computeLeaderboardRankings(
  state,
  { boardType = 'global', friendsScope = 'global', currentUid = null, page = 1, pageSize = 20, now = Date.now() }
) {
  const weekWindow = getISTWeekWindow(now);
  const useWeekly =
    boardType === 'weekly' || (boardType === 'friends' && friendsScope === 'weekly');

  // Aggregate verified XP per user directly from verified xpTransactions ledger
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

  // Filter eligible users (for 'friends' board, include currentUid + accepted friends)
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
      avatarId: pub.avatarId || 'cyber-fox',
      avatarEmoji: pub.avatarEmoji || '🦊',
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

  // Deterministic Tie-Breaking Sort:
  // 1. Verified XP descending
  // 2. Earliest timestamp reaching that XP ascending
  // 3. Higher completedLevelsCount descending
  // 4. Lexical uid ascending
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
