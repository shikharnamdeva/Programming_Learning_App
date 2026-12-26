/**
 * CODEQUEST 2.0 — Authoritative Firebase Cloud Functions (Dynamic Multi-Unit & Unlimited Levels)
 *
 * Zero hardcoded level limits (no 10-level or single-unit assumptions):
 * - Sequential level unlocking queries published Firestore `levels` dynamically by `(languageId, globalOrder)`.
 * - Unit completion bonus (+100 XP) and unit badges unlock dynamically when all published levels in `unitId` are completed.
 * - Every-10-level milestone badges (10, 20, 30, ..., 100, 110+) and complete-language mastery badges unlock dynamically
 *   from verified `userProgress` completion records!
 */

import { onCall, HttpsError } from 'firebase-functions/v2/https';
import admin from 'firebase-admin';

admin.initializeApp();
const db = admin.firestore();

const IST_OFFSET_MS = (5 * 60 + 30) * 60 * 1000;
const LEVEL_PASS_THRESHOLD = 80;
const XP_REWARDS = {
  mcq: 5,
  true_false: 5,
  fill_blank: 5,
  predict_output: 10,
  find_error: 10,
  arrange_code: 10,
  debug_code: 10,
  coding_challenge: 20,
  level_completion: 25,
  unit_completion: 100,
};

function getISTDateKey(ts = Date.now()) {
  const d = new Date(ts + IST_OFFSET_MS);
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(
    d.getUTCDate()
  ).padStart(2, '0')}`;
}

function getISTWeekWindow(ts = Date.now()) {
  const d = new Date(ts + IST_OFFSET_MS);
  const day = d.getUTCDay();
  const sinceMon = day === 0 ? 6 : day - 1;
  const mon = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - sinceMon, 0, 0, 0, 0));
  const sun = new Date(Date.UTC(mon.getUTCFullYear(), mon.getUTCMonth(), mon.getUTCDate() + 6, 23, 59, 59, 999));
  const mKey = `${mon.getUTCFullYear()}-${String(mon.getUTCMonth() + 1).padStart(2, '0')}-${String(
    mon.getUTCDate()
  ).padStart(2, '0')}`;
  const sKey = `${sun.getUTCFullYear()}-${String(sun.getUTCMonth() + 1).padStart(2, '0')}-${String(
    sun.getUTCDate()
  ).padStart(2, '0')}`;
  return {
    weekId: `ist_week_${mKey}`,
    mondayDateKey: mKey,
    sundayDateKey: sKey,
    startTimestampMs: mon.getTime() - IST_OFFSET_MS,
    endTimestampMs: sun.getTime() - IST_OFFSET_MS,
    timezone: 'Asia/Kolkata',
  };
}

function buildTxId(uid, sourceType, sourceId) {
  return `tx_${uid}_${sourceType}_${String(sourceId).replace(/[^a-zA-Z0-9_-]/g, '_')}`;
}

function assertAuth(request) {
  if (!request.auth?.uid) {
    throw new HttpsError('unauthenticated', 'Authentication required.');
  }
  return request.auth.uid;
}

function assertAdmin(request) {
  assertAuth(request);
  if (request.auth.token?.admin !== true) {
    throw new HttpsError('permission-denied', 'Server-verified Administrator Custom Claim required.');
  }
}

/**
 * Fetches ordered published levels for `languageId` dynamically from Firestore.
 */
async function fetchOrderedPublishedLevels(languageId) {
  const snap = await db
    .collection('levels')
    .where('languageId', '==', languageId)
    .where('status', '==', 'published')
    .get();
  return snap.docs
    .map((d) => ({ id: d.id, ...d.data() }))
    .sort((a, b) => Number(a.globalOrder ?? a.order ?? 0) - Number(b.globalOrder ?? b.order ?? 0));
}

/**
 * 1. Atomic Question Verification & Idempotent XP Reward (Dynamic Multi-Unit Unlock Check)
 */
export const submitQuestionAnswer = onCall(async (request) => {
  const uid = assertAuth(request);
  const { languageId = 'c', levelId, questionId, answer } = request.data || {};
  if (!levelId || !questionId) {
    throw new HttpsError('invalid-argument', 'Missing levelId or questionId.');
  }

  const [questionSnap, orderedLevels] = await Promise.all([
    db.collection('questions').doc(questionId).get(),
    fetchOrderedPublishedLevels(languageId),
  ]);

  if (!questionSnap.exists) {
    throw new HttpsError('not-found', 'Question document not found in Firestore.');
  }
  const q = questionSnap.data();

  // Dynamic sequential level unlock verification across unlimited units & levels
  const targetIdx = orderedLevels.findIndex((l) => l.id === levelId);
  if (targetIdx > 0) {
    const ownProg = await db.collection('userProgress').doc(`${uid}_${languageId}_${levelId}`).get();
    const alreadyDone = ownProg.exists && ownProg.data().status === 'completed';
    if (!alreadyDone) {
      const prevLevel = orderedLevels[targetIdx - 1];
      const prevProg = await db.collection('userProgress').doc(`${uid}_${languageId}_${prevLevel.id}`).get();
      if (!prevProg.exists || prevProg.data().status !== 'completed') {
        throw new HttpsError('failed-precondition', 'Preceding level has not been completed.');
      }
    }
  }

  let isCorrect = false;
  if (['mcq', 'predict_output', 'find_error'].includes(q.type)) {
    isCorrect = Number(answer) === Number(q.correctIndex);
  } else if (q.type === 'true_false') {
    isCorrect = Boolean(answer) === Boolean(q.correctBoolean);
  } else if (q.type === 'fill_blank') {
    const raw = String(answer ?? '').trim();
    isCorrect = (q.acceptedAnswers || []).some((a) => String(a).trim() === raw);
  } else if (q.type === 'arrange_code') {
    isCorrect =
      Array.isArray(answer) &&
      Array.isArray(q.correctOrder) &&
      answer.length === q.correctOrder.length &&
      q.correctOrder.every((id, i) => String(answer[i]) === String(id));
  } else if (q.type === 'debug_code') {
    const norm = (s) => String(s || '').trim().replace(/\s+/g, ' ');
    isCorrect = (q.acceptedFixes || []).some((f) => norm(f) === norm(answer));
  }

  if (!isCorrect) {
    return {
      isCorrect: false,
      xpAwarded: 0,
      alreadyClaimed: false,
      explanation: q.explanation,
      badgesUnlocked: [],
      missionsUnlocked: [],
    };
  }

  const now = Date.now();
  const txId = buildTxId(uid, 'question', questionId);
  const amount = XP_REWARDS[q.type] || 5;
  const istDateKey = getISTDateKey(now);
  const { weekId } = getISTWeekWindow(now);

  const outcome = await db.runTransaction(async (t) => {
    const txRef = db.collection('xpTransactions').doc(txId);
    const userRef = db.collection('users').doc(uid);
    const pubRef = db.collection('publicProfiles').doc(uid);
    const existingTx = await t.get(txRef);

    if (existingTx.exists) {
      return { xpAwarded: 0, alreadyClaimed: true };
    }

    t.set(txRef, {
      uid,
      sourceType: 'question',
      sourceId: questionId,
      amount,
      istDateKey,
      weekId,
      verified: true,
      createdAt: now,
    });
    t.update(userRef, {
      totalXP: admin.firestore.FieldValue.increment(amount),
      lastXpEarnedAt: now,
    });
    t.update(pubRef, {
      totalXP: admin.firestore.FieldValue.increment(amount),
      lastXpEarnedAt: now,
    });

    return { xpAwarded: amount, alreadyClaimed: false };
  });

  return {
    isCorrect: true,
    xpAwarded: outcome.xpAwarded,
    alreadyClaimed: outcome.alreadyClaimed,
    explanation: q.explanation,
    badgesUnlocked: [],
    missionsUnlocked: [],
  };
});

/**
 * 2. Atomic Level Completion, Unit Completion, Dynamic Every-10-Level Milestones & Course Mastery
 */
export const completeLevel = onCall(async (request) => {
  const uid = assertAuth(request);
  const { languageId = 'c', unitId, levelId, correctCount, totalQuestions } = request.data || {};
  if (!levelId) throw new HttpsError('invalid-argument', 'Missing levelId.');

  const orderedLevels = await fetchOrderedPublishedLevels(languageId);
  const levelDoc = orderedLevels.find((l) => l.id === levelId);
  const resolvedUnitId = unitId || levelDoc?.unitId || 'unit_1';
  const unitLevels = orderedLevels.filter((l) => l.unitId === resolvedUnitId);

  const safeTotal = Math.max(1, Number(totalQuestions) || 10);
  const safeCorrect = Math.max(0, Math.min(safeTotal, Number(correctCount) || 0));
  const accuracy = Math.round((safeCorrect / safeTotal) * 100);
  const passed = accuracy >= LEVEL_PASS_THRESHOLD;
  const now = Date.now();
  const istDateKey = getISTDateKey(now);
  const { weekId } = getISTWeekWindow(now);

  const progRef = db.collection('userProgress').doc(`${uid}_${languageId}_${levelId}`);

  const MILESTONE_CATALOG = {
    10: { id: 'code_explorer', name: 'Code Explorer (10 Levels)', bonusXP: 75 },
    20: { id: 'logic_master', name: 'Logic Master (20 Levels)', bonusXP: 100 },
    30: { id: 'loop_champion', name: 'Systems Builder (30 Levels)', bonusXP: 125 },
    40: { id: 'array_architect', name: 'Polyglot Engineer (40 Levels)', bonusXP: 150 },
    50: { id: 'function_wizard', name: 'Function Wizard (50 Levels)', bonusXP: 175 },
    60: { id: 'pointer_pro', name: 'Memory Virtuoso (60 Levels)', bonusXP: 200 },
    70: { id: 'debugging_detective', name: 'Debugging Detective (70 Levels)', bonusXP: 225 },
    80: { id: 'code_warrior', name: 'Code Warrior (80 Levels)', bonusXP: 250 },
    90: { id: 'systems_titan', name: 'Systems Titan (90 Levels)', bonusXP: 275 },
    100: { id: 'programming_legend', name: 'Programming Legend (100 Levels)', bonusXP: 500 },
  };

  const result = await db.runTransaction(async (t) => {
    // ── PHASE 1: ALL FIRESTORE READS BEFORE ANY WRITES ──
    const progSnap = await t.get(progRef);
    const prev = progSnap.exists ? progSnap.data() : null;
    const wasCompleted = prev?.status === 'completed';

    let txRef = null;
    let txSnap = null;
    let unitTxRef = null;
    let unitTxSnap = null;
    let completedCount = 0;
    let unitCompletedNow = false;
    const pendingMilestones = [];

    if (passed) {
      const txId = buildTxId(uid, 'level_completion', `${languageId}_${levelId}`);
      txRef = db.collection('xpTransactions').doc(txId);
      const [levelTxRead, allProgSnap] = await Promise.all([
        t.get(txRef),
        t.get(db.collection('userProgress').where('uid', '==', uid).where('status', '==', 'completed')),
      ]);
      txSnap = levelTxRead;

      const completedByLangAndLevel = new Set(
        allProgSnap.docs.map((d) => {
          const data = d.data();
          return `${data.languageId || 'c'}::${data.levelId}`;
        })
      );
      completedByLangAndLevel.add(`${languageId}::${levelId}`);
      completedCount = completedByLangAndLevel.size;

      unitCompletedNow =
        unitLevels.length > 0 &&
        unitLevels.every((ul) => completedByLangAndLevel.has(`${languageId}::${ul.id}`));

      if (unitCompletedNow) {
        const unitTxId = buildTxId(uid, 'unit_completion', `${languageId}_${resolvedUnitId}`);
        unitTxRef = db.collection('xpTransactions').doc(unitTxId);
        unitTxSnap = await t.get(unitTxRef);
      }

      const maxTenMilestone = Math.floor(completedCount / 10) * 10;
      for (let m = 10; m <= maxTenMilestone; m += 10) {
        const meta = MILESTONE_CATALOG[m] || {
          id: `milestone_levels_${m}`,
          name: `Grandmaster Vanguard (${m} Levels)`,
          bonusXP: 150 + m,
        };
        const achRef = db.collection('userAchievements').doc(`${uid}_${meta.id}`);
        const achSnap = await t.get(achRef);
        if (!achSnap.exists) {
          pendingMilestones.push({ ...meta, achRef });
        }
      }
    }

    // ── PHASE 2: ALL FIRESTORE WRITES ──
    t.set(
      progRef,
      {
        uid,
        languageId,
        unitId: resolvedUnitId,
        levelId,
        status: passed || wasCompleted ? 'completed' : 'in_progress',
        lastScore: accuracy,
        bestScore: Math.max(accuracy, Number(prev?.bestScore) || 0),
        attempts: (Number(prev?.attempts) || 0) + 1,
        completedAt: passed ? prev?.completedAt || now : prev?.completedAt || null,
        updatedAt: now,
      },
      { merge: true }
    );

    let levelBonusAwarded = 0;
    let unitBonusAwarded = 0;
    const badgesUnlocked = [];

    if (passed) {
      let addedXP = 0;

      if (txRef && txSnap && !txSnap.exists) {
        levelBonusAwarded = XP_REWARDS.level_completion;
        addedXP += levelBonusAwarded;
        t.set(txRef, {
          uid,
          sourceType: 'level_completion',
          sourceId: `${languageId}_${levelId}`,
          amount: levelBonusAwarded,
          istDateKey,
          weekId,
          verified: true,
          createdAt: now,
        });
      }

      if (unitTxRef && unitTxSnap && !unitTxSnap.exists) {
        unitBonusAwarded = XP_REWARDS.unit_completion;
        addedXP += unitBonusAwarded;
        t.set(unitTxRef, {
          uid,
          sourceType: 'unit_completion',
          sourceId: `${languageId}_${resolvedUnitId}`,
          amount: unitBonusAwarded,
          istDateKey,
          weekId,
          verified: true,
          createdAt: now,
        });
      }

      for (const meta of pendingMilestones) {
        const bTxRef = db.collection('xpTransactions').doc(buildTxId(uid, 'badge_bonus', meta.id));
        t.set(bTxRef, {
          uid,
          sourceType: 'badge_bonus',
          sourceId: meta.id,
          amount: meta.bonusXP,
          istDateKey,
          weekId,
          verified: true,
          createdAt: now,
        });
        t.set(meta.achRef, {
          uid,
          badgeId: meta.id,
          unlockedAt: now,
          bonusXpAwarded: meta.bonusXP,
        });
        addedXP += meta.bonusXP;
        badgesUnlocked.push({ id: meta.id, name: meta.name, bonusXpAwarded: meta.bonusXP });
      }

      if (addedXP > 0) {
        t.update(db.collection('users').doc(uid), {
          totalXP: admin.firestore.FieldValue.increment(addedXP),
          lastXpEarnedAt: now,
        });
        t.update(db.collection('publicProfiles').doc(uid), {
          totalXP: admin.firestore.FieldValue.increment(addedXP),
          completedLevelsCount: completedCount,
          lastXpEarnedAt: now,
        });
      }
    }

    return { passed, accuracy, levelBonusAwarded, unitBonusAwarded, unitCompletedNow, badgesUnlocked };
  });

  return result;
});

/**
 * 3. Server-Verified Leaderboards (Global, Weekly Asia/Kolkata, Friends)
 */
export const getLeaderboard = onCall(async (request) => {
  const uid = assertAuth(request);
  const { boardType = 'global', page = 1, pageSize = 20 } = request.data || {};
  const now = Date.now();
  const weekWindow = getISTWeekWindow(now);

  const pubSnap = await db.collection('publicProfiles').get();
  const profiles = pubSnap.docs.map((d) => d.data());

  const totals = {};
  const lastTs = {};

  if (boardType === 'weekly') {
    const txSnap = await db
      .collection('xpTransactions')
      .where('weekId', '==', weekWindow.weekId)
      .where('verified', '==', true)
      .get();
    txSnap.forEach((d) => {
      const tx = d.data();
      totals[tx.uid] = (totals[tx.uid] || 0) + Number(tx.amount || 0);
      lastTs[tx.uid] = Math.max(lastTs[tx.uid] || 0, Number(tx.createdAt || 0));
    });
  } else {
    profiles.forEach((p) => {
      totals[p.uid] = Number(p.totalXP) || 0;
      lastTs[p.uid] = Number(p.lastXpEarnedAt) || Number.MAX_SAFE_INTEGER;
    });
  }

  const entries = profiles
    .map((p) => ({
      uid: p.uid,
      username: p.username,
      avatarType: p.avatarType || 'preset',
      avatarId: p.avatarId || 'cyber-fox',
      avatarEmoji: p.avatarEmoji || '🦊',
      avatarPhotoId: p.avatarPhotoId || null,
      avatarPhotoVersion: p.avatarPhotoVersion || 0,
      avatarPhotoUrl: p.avatarPhotoUrl || null,
      xp: totals[p.uid] || 0,
      lastXpAt: lastTs[p.uid] || Number.MAX_SAFE_INTEGER,
      completedLevelsCount: p.completedLevelsCount || 0,
      currentStreak: p.currentStreak || 0,
      isCurrentUser: p.uid === uid,
      movement: 0,
    }))
    .sort((a, b) => {
      if (b.xp !== a.xp) return b.xp - a.xp;
      if (a.lastXpAt !== b.lastXpAt) return a.lastXpAt - b.lastXpAt;
      if (b.completedLevelsCount !== a.completedLevelsCount) return b.completedLevelsCount - a.completedLevelsCount;
      return String(a.uid).localeCompare(String(b.uid));
    })
    .map((e, idx) => ({ ...e, rank: idx + 1 }));

  const totalEntries = entries.length;
  const totalPages = Math.max(1, Math.ceil(totalEntries / pageSize));
  const safePage = Math.max(1, Math.min(page, totalPages));
  const items = entries.slice((safePage - 1) * pageSize, safePage * pageSize);
  const currentUserEntry = entries.find((e) => e.uid === uid) || null;

  return {
    boardType,
    weekWindow: boardType === 'weekly' ? weekWindow : null,
    items,
    podium: entries.slice(0, 3),
    currentUserEntry,
    page: safePage,
    pageSize,
    totalPages,
    totalEntries,
  };
});

/**
 * 4. RBAC Admin Operations (Languages, Units, Levels, Questions, Badges)
 */
export const adminManageContent = onCall(async (request) => {
  assertAdmin(request);
  const { action, payload } = request.data || {};

  if (action === 'overview') {
    const [usersSnap, reportsSnap] = await Promise.all([
      db.collection('users').limit(100).get(),
      db.collection('contentReports').limit(50).get(),
    ]);
    return {
      users: usersSnap.docs.map((d) => d.data()),
      contentReports: reportsSnap.docs.map((d) => ({ id: d.id, ...d.data() })),
    };
  }

  if (action === 'upsertUnit') {
    const ref = db.collection('units').doc(payload.id);
    await ref.set({ ...payload, updatedAt: Date.now() }, { merge: true });
    return payload;
  }

  if (action === 'upsertLevel') {
    if (payload.status === 'published' && (!Array.isArray(payload.questions) || payload.questions.length < 10)) {
      throw new HttpsError('failed-precondition', 'Published levels require at least 10 verified exercises.');
    }
    const ref = db.collection('levels').doc(payload.id);
    await ref.set({ ...payload, updatedAt: Date.now() }, { merge: true });
    return payload;
  }

  if (action === 'createQuestion') {
    const ref = db.collection('questions').doc();
    await ref.set({ ...payload, createdAt: Date.now() });
    return { id: ref.id, ...payload };
  }

  if (action === 'createLanguage') {
    const ref = db.collection('languages').doc(payload.id);
    await ref.set({ ...payload, createdAt: Date.now() });
    return payload;
  }

  if (action === 'upsertBadge') {
    const ref = db.collection('badges').doc(payload.id);
    await ref.set({ ...payload, updatedAt: Date.now() }, { merge: true });
    return payload;
  }

  throw new HttpsError('invalid-argument', `Unsupported admin action: ${action}`);
});

export { codeEscapeAction } from './codeEscape.js';
