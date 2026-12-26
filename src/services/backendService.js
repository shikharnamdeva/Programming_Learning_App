/**
 * Unified Backend Service Layer (Firebase Cloud / Emulator + Local Persistent Sandbox)
 * Includes non-destructive backward-compatible schema migration (v2 -> v3) and dynamic multi-unit Admin CRUD.
 */

import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
  sendPasswordResetEmail,
  signOut,
  onAuthStateChanged,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  collection,
  query,
  where,
  getDocs,
  orderBy,
  limit,
  serverTimestamp,
} from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import {
  isFirebaseConfigured,
  firebaseAuth,
  firebaseDb,
  firebaseFunctions,
  googleProvider,
} from '../lib/firebase';
import {
  isNeonBackendActive,
  getNeonAuthClient,
} from '../lib/neonAuth';
import {
  clearNeonSessionMemoryCache,
  getNeonSessionMemoryCache,
  setNeonSessionMemoryCache,
  neonCheckUsernameAvailable,
  neonFetchProfileAndSnapshot,
  neonInitializeProfile,
  neonUpdateProfile,
  neonSaveLearnerState,
  neonFetchLeaderboard,
} from './neonApiService';
import { AVATAR_PRESETS } from '../lib/constants';
import { getISTDateKey, getISTWeekWindow } from '../lib/timezone';
import { INITIAL_LANGUAGES } from '../data/languages';
import { INITIAL_BADGES } from '../data/badges';
import {
  registerDynamicAdditionsGetter,
  getCompleteBadgeCatalog,
} from '../data/curriculum';
import {
  applyIdempotentXP,
  processVerifiedQuestion,
  processVerifiedLevelCompletion,
  computeLeaderboardRankings,
  evaluateAndUnlockBadges,
  recordQualifyingStreakActivity,
  evaluateDailyMissions,
} from './gameEngine';

const SANDBOX_DB_KEY = 'codequest_sandbox_db_v2';
const SANDBOX_SESSION_KEY = 'codequest_sandbox_session_v2';

function simpleHash(input) {
  let h1 = 0xdeadbeef ^ input.length;
  let h2 = 0x41c6ce57 ^ input.length;
  for (let i = 0, ch; i < input.length; i += 1) {
    ch = input.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return `sha_sim_${(h2 >>> 0).toString(16).padStart(8, '0')}${(h1 >>> 0).toString(16).padStart(8, '0')}`;
}

function hashPasswordSync(email, password) {
  const salt = `cq_v2_${String(email).trim().toLowerCase()}`;
  return simpleHash(`${salt}::${password}`);
}

function ensureExtendedCollections(state) {
  if (!state || typeof state !== 'object') return state;
  state.customVideos = Array.isArray(state.customVideos) ? state.customVideos : [];
  state.unitStatusOverrides =
    state.unitStatusOverrides && typeof state.unitStatusOverrides === 'object'
      ? state.unitStatusOverrides
      : {};
  state.levelStatusOverrides =
    state.levelStatusOverrides && typeof state.levelStatusOverrides === 'object'
      ? state.levelStatusOverrides
      : {};
  state.learningTelemetry =
    state.learningTelemetry && typeof state.learningTelemetry === 'object'
      ? state.learningTelemetry
      : {};
  state.tournaments =
    state.tournaments && typeof state.tournaments === 'object' ? state.tournaments : {};
  state.tournamentSecrets =
    state.tournamentSecrets && typeof state.tournamentSecrets === 'object'
      ? state.tournamentSecrets
      : {};
  state.tournamentRegistrations =
    state.tournamentRegistrations && typeof state.tournamentRegistrations === 'object'
      ? state.tournamentRegistrations
      : {};
  state.tournamentSessions =
    state.tournamentSessions && typeof state.tournamentSessions === 'object'
      ? state.tournamentSessions
      : {};
  state.tournamentSubmissions =
    state.tournamentSubmissions && typeof state.tournamentSubmissions === 'object'
      ? state.tournamentSubmissions
      : {};
  return state;
}

function resolveAvatar(avatarId = 'cyber-fox') {
  return AVATAR_PRESETS.find((a) => a.id === avatarId) || AVATAR_PRESETS[0];
}

const UNIT2_MIGRATED_LEVEL_IDS = new Set([
  'c_level_06',
  'c_level_07',
  'c_level_08',
  'c_level_09',
  'c_level_10',
]);

/**
 * Non-destructive backward-compatible schema migration (v2 -> v3 -> v4).
 * Preserves 100% of existing users, credentials, XP transactions, streaks, achievements, avatar choices, and progress!
 */
export function migrateSandboxSchema(parsed) {
  if (!parsed || typeof parsed !== 'object') return null;

  const migrated = { ...parsed };
  migrated.credentials = migrated.credentials || {};
  migrated.users = migrated.users || {};
  migrated.publicProfiles = migrated.publicProfiles || {};
  migrated.userProgress = migrated.userProgress || {};
  migrated.userAchievements = migrated.userAchievements || {};
  migrated.xpTransactions = migrated.xpTransactions || {};
  migrated.dailyActivity = migrated.dailyActivity || {};
  migrated.dailyMissions = migrated.dailyMissions || {};
  migrated.friendships = migrated.friendships || {};
  migrated.customLanguages = Array.isArray(migrated.customLanguages) ? migrated.customLanguages : [];
  migrated.customUnits = Array.isArray(migrated.customUnits) ? migrated.customUnits : [];
  migrated.customLevels = Array.isArray(migrated.customLevels) ? migrated.customLevels : [];
  migrated.customQuestions = Array.isArray(migrated.customQuestions) ? migrated.customQuestions : [];
  migrated.contentReports = Array.isArray(migrated.contentReports) ? migrated.contentReports : [];

  // Merge newly added built-in badges (90-level milestone, advanced topic badges, language mastery) without losing custom ones
  const badgeMap = new Map();
  INITIAL_BADGES.forEach((b) => badgeMap.set(b.id, b));
  if (Array.isArray(migrated.badges)) {
    migrated.badges.forEach((b) => {
      if (!badgeMap.has(b.id)) {
        badgeMap.set(b.id, b);
      }
    });
  }
  migrated.badges = Array.from(badgeMap.values());

  // Remap unitId on legacy c_level_06..c_level_10 progress records (now in c_unit_02) without altering completion status or scores
  Object.keys(migrated.userProgress).forEach((key) => {
    const prog = migrated.userProgress[key];
    if (prog && prog.languageId === 'c' && UNIT2_MIGRATED_LEVEL_IDS.has(prog.levelId) && prog.unitId === 'c_unit_01') {
      migrated.userProgress[key] = {
        ...prog,
        unitId: 'c_unit_02',
      };
    }
  });

  // v3 -> v4: Non-destructive avatar schema migration (preserves all existing avatarId/avatarEmoji selections!)
  Object.keys(migrated.users).forEach((uid) => {
    const u = migrated.users[uid];
    if (!u) return;
    const preset = resolveAvatar(u.avatarId);
    migrated.users[uid] = {
      ...u,
      avatarType: u.avatarType === 'custom' && (u.avatarPhotoId || u.avatarPhotoUrl) ? 'custom' : 'preset',
      avatarId: u.avatarId || preset.id,
      avatarEmoji: u.avatarEmoji || preset.emoji,
      avatarPhotoId: u.avatarPhotoId || null,
      avatarPhotoVersion: Number(u.avatarPhotoVersion) || 0,
      avatarPhotoUrl: u.avatarPhotoUrl || null,
    };
  });

  Object.keys(migrated.publicProfiles).forEach((uid) => {
    const p = migrated.publicProfiles[uid];
    if (!p) return;
    const preset = resolveAvatar(p.avatarId);
    migrated.publicProfiles[uid] = {
      ...p,
      avatarType: p.avatarType === 'custom' && (p.avatarPhotoId || p.avatarPhotoUrl) ? 'custom' : 'preset',
      avatarId: p.avatarId || preset.id,
      avatarEmoji: p.avatarEmoji || preset.emoji,
      avatarPhotoId: p.avatarPhotoId || null,
      avatarPhotoVersion: Number(p.avatarPhotoVersion) || 0,
      avatarPhotoUrl: p.avatarPhotoUrl || null,
    };
  });

  ensureExtendedCollections(migrated);
  migrated.version = 4;
  return migrated;
}

function createInitialSandboxState(now = Date.now()) {
  const state = ensureExtendedCollections({
    version: 4,
    credentials: {},
    users: {},
    publicProfiles: {},
    userProgress: {},
    userAchievements: {},
    xpTransactions: {},
    dailyActivity: {},
    dailyMissions: {},
    friendships: {},
    customLanguages: [],
    customUnits: [],
    customLevels: [],
    customQuestions: [],
    badges: [...INITIAL_BADGES],
    contentReports: [],
  });

  const weekWindow = getISTWeekWindow(now);
  const inCurrentWeekTs = Math.min(now - 3600 * 1000, weekWindow.endTimestampMs - 10000);
  const previousWeekTs = weekWindow.startTimestampMs - 3 * 24 * 3600 * 1000;

  const peers = [
    {
      uid: 'peer_aarav',
      username: 'aarav_systems',
      email: 'aarav@learners.codequest.dev',
      avatarId: 'pixel-dragon',
      streak: 14,
      completedLevels: 22,
      historicalXP: 640,
      weeklyXP: 165,
      previousRank: 2,
    },
    {
      uid: 'peer_ananya',
      username: 'ananya_codes',
      email: 'ananya@learners.codequest.dev',
      avatarId: 'code-falcon',
      streak: 11,
      completedLevels: 18,
      historicalXP: 510,
      weeklyXP: 185,
      previousRank: 1,
    },
    {
      uid: 'peer_rohan',
      username: 'rohan_kernel',
      email: 'rohan@learners.codequest.dev',
      avatarId: 'cyber-fox',
      streak: 9,
      completedLevels: 13,
      historicalXP: 320,
      weeklyXP: 120,
      previousRank: 3,
    },
    {
      uid: 'peer_priya',
      username: 'priya_dev',
      email: 'priya@learners.codequest.dev',
      avatarId: 'quantum-owl',
      streak: 6,
      completedLevels: 8,
      historicalXP: 160,
      weeklyXP: 95,
      previousRank: 5,
    },
    {
      uid: 'peer_kabir',
      username: 'kabir_c99',
      email: 'kabir@learners.codequest.dev',
      avatarId: 'astro-bot',
      streak: 4,
      completedLevels: 5,
      historicalXP: 95,
      weeklyXP: 70,
      previousRank: 4,
    },
    {
      uid: 'peer_meera',
      username: 'meera_bits',
      email: 'meera@learners.codequest.dev',
      avatarId: 'phoenix-dev',
      streak: 2,
      completedLevels: 2,
      historicalXP: 30,
      weeklyXP: 45,
      previousRank: 6,
    },
  ];

  peers.forEach((p, idx) => {
    const av = resolveAvatar(p.avatarId);
    state.users[p.uid] = {
      uid: p.uid,
      username: p.username,
      email: p.email,
      avatarId: av.id,
      avatarEmoji: av.emoji,
      totalXP: 0,
      currentStreak: p.streak,
      longestStreak: p.streak,
      selectedLanguage: 'c',
      dailyGoalXP: 50,
      notifications: { streakReminders: true, weeklyDigest: true, friendActivity: true },
      createdAt: previousWeekTs - idx * 86400000,
    };
    state.publicProfiles[p.uid] = {
      uid: p.uid,
      username: p.username,
      avatarId: av.id,
      avatarEmoji: av.emoji,
      totalXP: 0,
      currentStreak: p.streak,
      longestStreak: p.streak,
      completedLevelsCount: p.completedLevels,
      badgesCount: Math.max(1, Math.floor(p.completedLevels / 5)),
      previousRank: p.previousRank,
      createdAt: previousWeekTs - idx * 86400000,
    };

    if (p.historicalXP > 0) {
      applyIdempotentXP(state, {
        uid: p.uid,
        sourceType: 'verified_history',
        sourceId: `hist_${p.uid}`,
        amount: p.historicalXP,
        now: previousWeekTs + idx * 1000,
      });
    }
    if (p.weeklyXP > 0) {
      applyIdempotentXP(state, {
        uid: p.uid,
        sourceType: 'verified_weekly_quest',
        sourceId: `wk_${p.uid}`,
        amount: p.weeklyXP,
        now: Math.max(weekWindow.startTimestampMs + 5000 + idx * 1000, inCurrentWeekTs - idx * 60000),
      });
    }
  });

  const adminUid = 'sandbox_root_admin';
  const adminEmail = 'admin@codequest.local';
  const adminAv = resolveAvatar('astro-bot');
  state.credentials[adminUid] = {
    uid: adminUid,
    email: adminEmail,
    passwordHash: hashPasswordSync(adminEmail, 'CodeQuestAdmin!2026'),
    isAdminClaim: true,
  };
  state.users[adminUid] = {
    uid: adminUid,
    username: 'cq_architect',
    email: adminEmail,
    avatarId: adminAv.id,
    avatarEmoji: adminAv.emoji,
    totalXP: 0,
    currentStreak: 3,
    longestStreak: 5,
    selectedLanguage: 'c',
    dailyGoalXP: 50,
    notifications: { streakReminders: true, weeklyDigest: true, friendActivity: true },
    createdAt: previousWeekTs,
  };
  state.publicProfiles[adminUid] = {
    uid: adminUid,
    username: 'cq_architect',
    avatarId: adminAv.id,
    avatarEmoji: adminAv.emoji,
    totalXP: 0,
    currentStreak: 3,
    longestStreak: 5,
    completedLevelsCount: 1,
    badgesCount: 1,
    previousRank: 7,
    createdAt: previousWeekTs,
  };
  applyIdempotentXP(state, {
    uid: adminUid,
    sourceType: 'verified_weekly_quest',
    sourceId: 'admin_init_l1',
    amount: 55,
    now: Math.max(weekWindow.startTimestampMs + 2000, inCurrentWeekTs - 500000),
  });

  return state;
}

export function loadSandboxDB() {
  try {
    const raw = localStorage.getItem(SANDBOX_DB_KEY);
    if (!raw) {
      const fresh = createInitialSandboxState();
      localStorage.setItem(SANDBOX_DB_KEY, JSON.stringify(fresh));
      return fresh;
    }
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') {
      const fresh = createInitialSandboxState();
      localStorage.setItem(SANDBOX_DB_KEY, JSON.stringify(fresh));
      return fresh;
    }
    if (parsed.version === 2 || parsed.version === 3) {
      const upgraded = migrateSandboxSchema(parsed);
      localStorage.setItem(SANDBOX_DB_KEY, JSON.stringify(upgraded));
      return upgraded;
    }
    if (parsed.version === 4) {
      return ensureExtendedCollections(parsed);
    }
    const fresh = createInitialSandboxState();
    localStorage.setItem(SANDBOX_DB_KEY, JSON.stringify(fresh));
    return fresh;
  } catch {
    return createInitialSandboxState();
  }
}

export function saveSandboxDB(state) {
  localStorage.setItem(SANDBOX_DB_KEY, JSON.stringify(state));
}

export function resetSandboxDBForTests(now = Date.now()) {
  const fresh = createInitialSandboxState(now);
  saveSandboxDB(fresh);
  localStorage.removeItem(SANDBOX_SESSION_KEY);
  return fresh;
}

function sanitizeUsername(raw = '') {
  return String(raw)
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, '')
    .slice(0, 28);
}

const sandboxAuthListeners = new Set();
const neonAuthListeners = new Set();

function notifyNeonAuthListeners(profileOrNull) {
  neonAuthListeners.forEach((cb) => {
    try {
      cb(profileOrNull);
    } catch {
      // ignore listener errors
    }
  });
}

/**
 * Hydrates a lightweight single-user gameEngine state container from Neon PostgreSQL snapshot,
 * runs a verified gameEngine mutation, and persists the resulting state back to Neon PostgreSQL.
 */
async function mutateNeonLearnerState(uid, mutator) {
  let cached = getNeonSessionMemoryCache();
  if (!cached || cached.profile?.uid !== uid) {
    cached = await neonFetchProfileAndSnapshot();
  }
  const profile = { ...cached.profile };
  const snap = cached.snapshot || {};

  const txMap = {};
  (snap.transactions || []).forEach((tx) => {
    if (tx?.id) txMap[tx.id] = { ...tx, uid };
  });

  const achMap = {};
  (snap.achievements || []).forEach((a) => {
    const key = a.id || `${uid}_${a.badgeId}`;
    achMap[key] = { ...a, id: key, uid };
  });

  const actMap = {};
  Object.entries(snap.activityMap || {}).forEach(([dk, val]) => {
    actMap[`${uid}_${dk}`] = { ...val, uid, dateKey: dk };
  });

  const todayKey = getISTDateKey();
  const missionMap = {};
  (snap.completedMissionsToday || []).forEach((mId) => {
    missionMap[`${uid}_${todayKey}_${mId}`] = { uid, dateKey: todayKey, missionId: mId };
  });

  const tempDb = ensureExtendedCollections({
    users: { [uid]: { ...profile } },
    publicProfiles: {
      [uid]: {
        uid,
        username: profile.username,
        avatarId: profile.avatarId,
        avatarEmoji: profile.avatarEmoji,
        totalXP: profile.totalXP || 0,
        currentStreak: profile.currentStreak || 0,
        longestStreak: profile.longestStreak || 0,
        completedLevelsCount: Object.values(snap.progressMap || {}).filter(
          (p) => p?.status === 'completed'
        ).length,
        badgesCount: (snap.achievements || []).length,
      },
    },
    userProgress: { ...(snap.progressMap || {}) },
    userAchievements: achMap,
    xpTransactions: txMap,
    dailyActivity: actMap,
    dailyMissions: missionMap,
    friendships: {},
    badges: [...INITIAL_BADGES],
    learningTelemetry: {
      [uid]: snap.learningTelemetry || {
        lessonsStarted: {},
        studyCompleted: {},
        videosOpened: {},
        lastVisitedLesson: null,
      },
    },
  });

  const outcome = mutator(tempDb);

  const nextProfile = tempDb.users[uid];
  const nextProgressMap = {};
  Object.entries(tempDb.userProgress).forEach(([k, v]) => {
    if (v?.uid === uid) nextProgressMap[k] = v;
  });
  const nextAchievements = Object.values(tempDb.userAchievements).filter((a) => a.uid === uid);
  const nextTransactions = Object.values(tempDb.xpTransactions)
    .filter((t) => t.uid === uid)
    .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  const nextActivityMap = {};
  Object.values(tempDb.dailyActivity).forEach((a) => {
    if (a?.uid === uid && a.dateKey) nextActivityMap[a.dateKey] = a;
  });
  const nextMissionsToday = Object.values(tempDb.dailyMissions)
    .filter((m) => m?.uid === uid && m.dateKey === todayKey)
    .map((m) => m.missionId);
  const nextTelemetry = tempDb.learningTelemetry[uid] || {};

  await neonSaveLearnerState({
    progressMap: nextProgressMap,
    achievements: nextAchievements,
    transactions: nextTransactions,
    activityMap: nextActivityMap,
    completedMissionsToday: nextMissionsToday,
    learningTelemetry: nextTelemetry,
    totalXP: nextProfile.totalXP || 0,
    currentStreak: nextProfile.currentStreak || 0,
    longestStreak: nextProfile.longestStreak || 0,
  });

  const updatedSnapshot = {
    profile: nextProfile,
    progressMap: nextProgressMap,
    achievements: nextAchievements,
    transactions: nextTransactions,
    activityMap: nextActivityMap,
    todayActivity: nextActivityMap[todayKey] || {
      xpEarnedToday: 0,
      correctQuestions: 0,
      codeExercisesSolved: 0,
      lessonsCompleted: 0,
    },
    completedMissionsToday: nextMissionsToday,
    friendships: [],
    learningTelemetry: nextTelemetry,
  };

  setNeonSessionMemoryCache({
    profile: nextProfile,
    snapshot: updatedSnapshot,
  });
  notifyNeonAuthListeners(nextProfile);
  return outcome;
}

function notifySandboxAuthListeners() {
  const sessionUid = localStorage.getItem(SANDBOX_SESSION_KEY);
  const db = loadSandboxDB();
  const user = sessionUid && db.users[sessionUid] ? db.users[sessionUid] : null;
  const isAdmin = Boolean(sessionUid && db.credentials[sessionUid]?.isAdminClaim);
  const payload = user ? { ...user, isAdmin } : null;
  sandboxAuthListeners.forEach((cb) => cb(payload));
}

export function getDynamicCatalogAdditions() {
  if (isFirebaseConfigured) {
    return {
      customLanguages: [],
      customUnits: [],
      customLevels: [],
      customQuestions: [],
      customVideos: [],
      unitStatusOverrides: {},
      levelStatusOverrides: {},
      badges: INITIAL_BADGES,
    };
  }
  const db = loadSandboxDB();
  return {
    customLanguages: db.customLanguages || [],
    customUnits: db.customUnits || [],
    customLevels: db.customLevels || [],
    customQuestions: db.customQuestions || [],
    customVideos: db.customVideos || [],
    unitStatusOverrides: db.unitStatusOverrides || {},
    levelStatusOverrides: db.levelStatusOverrides || {},
    badges: db.badges?.length ? db.badges : INITIAL_BADGES,
  };
}

// Wire dynamic additions into curriculum registry
registerDynamicAdditionsGetter(getDynamicCatalogAdditions);

export function subscribeToAuthChanges(callback) {
  if (isNeonBackendActive()) {
    const authClient = getNeonAuthClient();
    neonAuthListeners.add(callback);
    let cancelled = false;

    (async () => {
      try {
        const sessionRes = await authClient.getSession();
        const authUser = sessionRes?.data?.user || null;
        if (!authUser) {
          clearNeonSessionMemoryCache();
          if (!cancelled) callback(null);
          return;
        }
        const { profile } = await neonFetchProfileAndSnapshot();
        if (!cancelled) callback(profile);
      } catch (err) {
        console.error('[CODEQUEST NEON] Session restore failed:', err);
        clearNeonSessionMemoryCache();
        if (!cancelled) callback(null);
      }
    })();

    return () => {
      cancelled = true;
      neonAuthListeners.delete(callback);
    };
  }

  if (isFirebaseConfigured && firebaseAuth) {
    return onAuthStateChanged(firebaseAuth, async (fbUser) => {
      if (!fbUser) {
        callback(null);
        return;
      }
      try {
        const tokenResult = await fbUser.getIdTokenResult();
        const isAdmin = Boolean(tokenResult?.claims?.admin);
        const userSnap = await getDoc(doc(firebaseDb, 'users', fbUser.uid));
        if (userSnap.exists()) {
          callback({ uid: fbUser.uid, ...userSnap.data(), isAdmin });
        } else {
          const av = resolveAvatar('cyber-fox');
          const fallbackUsername =
            sanitizeUsername(fbUser.displayName || fbUser.email?.split('@')[0]) ||
            `coder_${fbUser.uid.slice(0, 6)}`;
          const newProfile = {
            uid: fbUser.uid,
            username: fallbackUsername,
            email: fbUser.email || '',
            avatarId: av.id,
            avatarEmoji: av.emoji,
            totalXP: 0,
            currentStreak: 0,
            longestStreak: 0,
            selectedLanguage: 'c',
            dailyGoalXP: 50,
            notifications: { streakReminders: true, weeklyDigest: true, friendActivity: true },
            createdAt: Date.now(),
          };
          await setDoc(doc(firebaseDb, 'users', fbUser.uid), {
            ...newProfile,
            createdAt: serverTimestamp(),
          });
          await setDoc(doc(firebaseDb, 'publicProfiles', fbUser.uid), {
            uid: fbUser.uid,
            username: fallbackUsername,
            avatarId: av.id,
            avatarEmoji: av.emoji,
            totalXP: 0,
            currentStreak: 0,
            longestStreak: 0,
            completedLevelsCount: 0,
            badgesCount: 0,
            createdAt: serverTimestamp(),
          });
          callback({ ...newProfile, isAdmin });
        }
      } catch (err) {
        console.error('[CODEQUEST] Profile load failed:', err);
        callback(null);
      }
    });
  }

  sandboxAuthListeners.add(callback);
  notifySandboxAuthListeners();
  return () => {
    sandboxAuthListeners.delete(callback);
  };
}

export async function registerAccount({
  email,
  password,
  username,
  displayName = '',
  bio = '',
  avatarId = 'cyber-fox',
}) {
  const cleanEmail = String(email || '').trim().toLowerCase();
  const cleanUsername = sanitizeUsername(username);
  if (!cleanEmail || !cleanEmail.includes('@')) {
    throw new Error('Please enter a valid email address.');
  }
  if (!cleanUsername || cleanUsername.length < 3) {
    throw new Error('Username must be at least 3 alphanumeric characters.');
  }
  const minPwLen = isNeonBackendActive() ? 8 : 6;
  if (!password || String(password).length < minPwLen) {
    throw new Error(`Password must be at least ${minPwLen} characters long.`);
  }

  const av = resolveAvatar(avatarId);

  if (isNeonBackendActive()) {
    const authClient = getNeonAuthClient();
    const avail = await neonCheckUsernameAvailable(cleanUsername);
    if (!avail?.available) {
      throw new Error(avail?.reason || `Username "@${cleanUsername}" is already taken.`);
    }

    const cleanDisplayName = String(displayName || cleanUsername).trim().slice(0, 60);
    const cleanBio = String(bio || '').trim().slice(0, 500);

    const signUpRes = await authClient.signUp.email({
      email: cleanEmail,
      password: String(password),
      name: cleanDisplayName,
    });

    if (signUpRes?.error) {
      throw new Error(
        signUpRes.error.message || 'Could not create account. Email may already be registered.'
      );
    }

    await neonInitializeProfile({
      username: cleanUsername,
      avatarId: av.id,
      displayName: cleanDisplayName,
      bio: cleanBio,
    });

    const { profile } = await neonFetchProfileAndSnapshot();
    notifyNeonAuthListeners(profile);
    return profile;
  }

  if (isFirebaseConfigured && firebaseAuth) {
    const q = query(
      collection(firebaseDb, 'publicProfiles'),
      where('username', '==', cleanUsername),
      limit(1)
    );
    const existingUsername = await getDocs(q);
    if (!existingUsername.empty) {
      throw new Error(`Username "@${cleanUsername}" is already taken.`);
    }

    const cred = await createUserWithEmailAndPassword(firebaseAuth, cleanEmail, password);
    const uid = cred.user.uid;

    const userDoc = {
      uid,
      username: cleanUsername,
      email: cleanEmail,
      avatarId: av.id,
      avatarEmoji: av.emoji,
      totalXP: 0,
      currentStreak: 0,
      longestStreak: 0,
      selectedLanguage: 'c',
      dailyGoalXP: 50,
      notifications: { streakReminders: true, weeklyDigest: true, friendActivity: true },
      createdAt: serverTimestamp(),
    };

    await setDoc(doc(firebaseDb, 'users', uid), userDoc);
    await setDoc(doc(firebaseDb, 'publicProfiles', uid), {
      uid,
      username: cleanUsername,
      avatarId: av.id,
      avatarEmoji: av.emoji,
      totalXP: 0,
      currentStreak: 0,
      longestStreak: 0,
      completedLevelsCount: 0,
      badgesCount: 0,
      createdAt: serverTimestamp(),
    });

    return { ...userDoc, createdAt: Date.now(), isAdmin: false };
  }

  const db = loadSandboxDB();
  const emailTaken = Object.values(db.credentials).some((c) => c.email === cleanEmail);
  if (emailTaken) {
    throw new Error('An account with this email already exists.');
  }
  const usernameTaken = Object.values(db.publicProfiles).some(
    (p) => p.username.toLowerCase() === cleanUsername
  );
  if (usernameTaken) {
    throw new Error(`Username "@${cleanUsername}" is already taken.`);
  }

  const uid = `user_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const now = Date.now();

  db.credentials[uid] = {
    uid,
    email: cleanEmail,
    passwordHash: hashPasswordSync(cleanEmail, password),
    isAdminClaim: false,
  };

  db.users[uid] = {
    uid,
    username: cleanUsername,
    displayName: String(displayName || cleanUsername).trim().slice(0, 60),
    bio: String(bio || '').trim().slice(0, 500),
    email: cleanEmail,
    avatarId: av.id,
    avatarEmoji: av.emoji,
    totalXP: 0,
    currentStreak: 0,
    longestStreak: 0,
    selectedLanguage: 'c',
    dailyGoalXP: 50,
    notifications: { streakReminders: true, weeklyDigest: true, friendActivity: true },
    createdAt: now,
  };

  db.publicProfiles[uid] = {
    uid,
    username: cleanUsername,
    avatarId: av.id,
    avatarEmoji: av.emoji,
    totalXP: 0,
    currentStreak: 0,
    longestStreak: 0,
    completedLevelsCount: 0,
    badgesCount: 0,
    createdAt: now,
  };

  saveSandboxDB(db);
  localStorage.setItem(SANDBOX_SESSION_KEY, uid);
  notifySandboxAuthListeners();
  return { ...db.users[uid], isAdmin: false };
}

export async function loginWithEmail({ email, password }) {
  const cleanEmail = String(email || '').trim().toLowerCase();
  if (!cleanEmail || !password) {
    throw new Error('Please enter both email and password.');
  }

  if (isNeonBackendActive()) {
    const authClient = getNeonAuthClient();
    const signInRes = await authClient.signIn.email({
      email: cleanEmail,
      password: String(password),
    });
    if (signInRes?.error) {
      throw new Error(signInRes.error.message || 'Invalid email or password.');
    }
    const { profile } = await neonFetchProfileAndSnapshot();
    notifyNeonAuthListeners(profile);
    return profile;
  }

  if (isFirebaseConfigured && firebaseAuth) {
    const cred = await signInWithEmailAndPassword(firebaseAuth, cleanEmail, password);
    const tokenResult = await cred.user.getIdTokenResult();
    const snap = await getDoc(doc(firebaseDb, 'users', cred.user.uid));
    return {
      uid: cred.user.uid,
      ...(snap.exists() ? snap.data() : {}),
      isAdmin: Boolean(tokenResult?.claims?.admin),
    };
  }

  const db = loadSandboxDB();
  const cred = Object.values(db.credentials).find((c) => c.email === cleanEmail);
  if (!cred || cred.passwordHash !== hashPasswordSync(cleanEmail, password)) {
    throw new Error('Invalid email or password.');
  }

  localStorage.setItem(SANDBOX_SESSION_KEY, cred.uid);
  notifySandboxAuthListeners();
  return {
    ...db.users[cred.uid],
    isAdmin: Boolean(cred.isAdminClaim),
  };
}

export async function loginWithGoogle() {
  if (isNeonBackendActive()) {
    const authClient = getNeonAuthClient();
    const callbackURL =
      typeof window !== 'undefined' ? `${window.location.origin}/dashboard` : '/dashboard';
    const res = await authClient.signIn.social({
      provider: 'google',
      callbackURL,
    });
    if (res?.error) {
      throw new Error(res.error.message || 'Google Sign-In failed.');
    }
    return res?.data || { redirecting: true };
  }

  if (!isFirebaseConfigured || !firebaseAuth || !googleProvider) {
    throw new Error(
      'Google Sign-In requires Firebase OAuth credentials in .env. Please register or log in with email & password while running in Local Sandbox Mode.'
    );
  }
  const cred = await signInWithPopup(firebaseAuth, googleProvider);
  const tokenResult = await cred.user.getIdTokenResult();
  return {
    uid: cred.user.uid,
    email: cred.user.email,
    isAdmin: Boolean(tokenResult?.claims?.admin),
  };
}

export async function requestPasswordReset(email) {
  const cleanEmail = String(email || '').trim().toLowerCase();
  if (!cleanEmail || !cleanEmail.includes('@')) {
    throw new Error('Please enter a valid email address.');
  }

  if (isNeonBackendActive()) {
    const authClient = getNeonAuthClient();
    const redirectTo =
      typeof window !== 'undefined' ? `${window.location.origin}/auth?mode=login` : '/auth';
    const res = await authClient.requestPasswordReset({
      email: cleanEmail,
      redirectTo,
    });
    if (res?.error) {
      throw new Error(res.error.message || 'Could not send password reset email.');
    }
    return {
      sent: true,
      message: `Password reset instructions sent to ${cleanEmail} via Neon Managed Auth.`,
    };
  }

  if (isFirebaseConfigured && firebaseAuth) {
    await sendPasswordResetEmail(firebaseAuth, cleanEmail);
    return {
      sent: true,
      message: `Password reset link sent to ${cleanEmail} via Firebase Auth.`,
    };
  }

  const db = loadSandboxDB();
  const cred = Object.values(db.credentials).find((c) => c.email === cleanEmail);
  if (!cred) {
    throw new Error('No local sandbox account found for that email address.');
  }
  return {
    sent: false,
    sandbox: true,
    message:
      'Firebase SMTP is not configured in Local Sandbox Mode. Connect Firebase Auth in .env to deliver live password reset emails.',
  };
}

export async function requestEmailVerification(email) {
  const cleanEmail = String(email || '').trim().toLowerCase();
  if (!cleanEmail || !cleanEmail.includes('@')) {
    throw new Error('Please enter a valid email address.');
  }
  if (isNeonBackendActive()) {
    const authClient = getNeonAuthClient();
    const callbackURL =
      typeof window !== 'undefined' ? `${window.location.origin}/settings` : '/settings';
    const res = await authClient.sendVerificationEmail({
      email: cleanEmail,
      callbackURL,
    });
    if (res?.error) {
      throw new Error(res.error.message || 'Could not send verification email.');
    }
    return {
      sent: true,
      message: `Verification email sent to ${cleanEmail}.`,
    };
  }
  return {
    sent: false,
    message: 'Email verification requires Neon Managed Auth configuration.',
  };
}

export async function logoutAccount() {
  if (isNeonBackendActive()) {
    const authClient = getNeonAuthClient();
    await authClient.signOut();
    clearNeonSessionMemoryCache();
    notifyNeonAuthListeners(null);
    return;
  }
  if (isFirebaseConfigured && firebaseAuth) {
    await signOut(firebaseAuth);
    return;
  }
  localStorage.removeItem(SANDBOX_SESSION_KEY);
  notifySandboxAuthListeners();
}

export async function updatePermittedUserProfile(uid, updates = {}) {
  if (!uid) throw new Error('Unauthorized.');

  const safePatch = {};
  const publicPatch = {};

  if (updates.username !== undefined) {
    const cleanUsername = sanitizeUsername(updates.username);
    if (cleanUsername.length < 3) {
      throw new Error('Username must be at least 3 alphanumeric characters.');
    }
    safePatch.username = cleanUsername;
    publicPatch.username = cleanUsername;
  }

  if (updates.displayName !== undefined) {
    const cleanDisplayName = String(updates.displayName || '').trim().slice(0, 60);
    safePatch.displayName = cleanDisplayName;
    publicPatch.displayName = cleanDisplayName;
  }

  if (updates.bio !== undefined) {
    safePatch.bio = String(updates.bio || '').trim().slice(0, 500);
  }

  if (updates.avatarId !== undefined) {
    const av = resolveAvatar(updates.avatarId);
    safePatch.avatarId = av.id;
    safePatch.avatarEmoji = av.emoji;
    publicPatch.avatarId = av.id;
    publicPatch.avatarEmoji = av.emoji;
  }

  // Centralized avatar selection model fields (never allows raw Base64 blobs or temp blob: URLs)
  if (updates.avatarType !== undefined) {
    const validType = updates.avatarType === 'custom' ? 'custom' : 'preset';
    safePatch.avatarType = validType;
    publicPatch.avatarType = validType;
  }

  if (updates.avatarPhotoId !== undefined) {
    const photoId = updates.avatarPhotoId ? String(updates.avatarPhotoId).slice(0, 200) : null;
    safePatch.avatarPhotoId = photoId;
    publicPatch.avatarPhotoId = photoId;
  }

  if (updates.avatarPhotoVersion !== undefined) {
    const ver = Math.max(0, Number(updates.avatarPhotoVersion) || 0);
    safePatch.avatarPhotoVersion = ver;
    publicPatch.avatarPhotoVersion = ver;
  }

  if (updates.avatarPhotoUrl !== undefined) {
    const urlStr = updates.avatarPhotoUrl ? String(updates.avatarPhotoUrl) : null;
    if (urlStr && (urlStr.startsWith('data:') || urlStr.startsWith('blob:'))) {
      throw new Error('Temporary blob or Base64 data URLs cannot be stored directly in user profiles.');
    }
    safePatch.avatarPhotoUrl = urlStr;
    publicPatch.avatarPhotoUrl = urlStr;
  }

  if (updates.selectedLanguage !== undefined) {
    safePatch.selectedLanguage = String(updates.selectedLanguage);
  }

  if (updates.dailyGoalXP !== undefined) {
    const goal = Math.max(10, Math.min(500, Number(updates.dailyGoalXP) || 50));
    safePatch.dailyGoalXP = goal;
  }

  if (updates.notifications !== undefined && typeof updates.notifications === 'object') {
    safePatch.notifications = {
      streakReminders: Boolean(updates.notifications.streakReminders),
      weeklyDigest: Boolean(updates.notifications.weeklyDigest),
      friendActivity: Boolean(updates.notifications.friendActivity),
    };
  }

  if (isNeonBackendActive()) {
    // Never send short-lived presigned URLs as permanent DB strings; send only verified file UUID reference
    const neonPatch = { ...safePatch };
    delete neonPatch.avatarPhotoUrl;
    const updatedProfile = await neonUpdateProfile(neonPatch);
    notifyNeonAuthListeners(updatedProfile);
    return updatedProfile;
  }

  if (isFirebaseConfigured && firebaseDb) {
    if (safePatch.username) {
      const q = query(
        collection(firebaseDb, 'publicProfiles'),
        where('username', '==', safePatch.username),
        limit(2)
      );
      const snap = await getDocs(q);
      const conflict = snap.docs.some((d) => d.id !== uid);
      if (conflict) throw new Error(`Username "@${safePatch.username}" is already taken.`);
    }
    await updateDoc(doc(firebaseDb, 'users', uid), safePatch);
    if (Object.keys(publicPatch).length > 0) {
      await updateDoc(doc(firebaseDb, 'publicProfiles', uid), publicPatch);
    }
    const refreshed = await getDoc(doc(firebaseDb, 'users', uid));
    return { uid, ...refreshed.data() };
  }

  const db = loadSandboxDB();
  if (!db.users[uid]) throw new Error('User profile not found.');

  if (safePatch.username) {
    const conflict = Object.values(db.publicProfiles).some(
      (p) => p.uid !== uid && p.username.toLowerCase() === safePatch.username
    );
    if (conflict) throw new Error(`Username "@${safePatch.username}" is already taken.`);
  }

  db.users[uid] = { ...db.users[uid], ...safePatch };
  if (db.publicProfiles[uid] && Object.keys(publicPatch).length > 0) {
    db.publicProfiles[uid] = { ...db.publicProfiles[uid], ...publicPatch };
  }
  saveSandboxDB(db);
  notifySandboxAuthListeners();
  return { ...db.users[uid] };
}

export async function fetchLearnerSnapshot(uid) {
  if (!uid) throw new Error('Authentication required.');

  if (isNeonBackendActive()) {
    const { profile, snapshot } = await neonFetchProfileAndSnapshot();
    const todayKey = getISTDateKey();
    const activityMap = snapshot?.activityMap || {};
    return {
      profile,
      progressMap: snapshot?.progressMap || {},
      achievements: snapshot?.achievements || [],
      transactions: snapshot?.transactions || [],
      activityMap,
      todayActivity: activityMap[todayKey] || {
        xpEarnedToday: 0,
        correctQuestions: 0,
        codeExercisesSolved: 0,
        lessonsCompleted: 0,
      },
      completedMissionsToday: snapshot?.completedMissionsToday || [],
      friendships: [],
      learningTelemetry: snapshot?.learningTelemetry || {
        lessonsStarted: {},
        studyCompleted: {},
        videosOpened: {},
        lastVisitedLesson: null,
      },
    };
  }

  if (isFirebaseConfigured && firebaseDb) {
    const [userSnap, progSnap, achSnap, txSnap, actSnap, misSnap, friendsReqSnap, friendsRecSnap] =
      await Promise.all([
        getDoc(doc(firebaseDb, 'users', uid)),
        getDocs(query(collection(firebaseDb, 'userProgress'), where('uid', '==', uid))),
        getDocs(query(collection(firebaseDb, 'userAchievements'), where('uid', '==', uid))),
        getDocs(
          query(
            collection(firebaseDb, 'xpTransactions'),
            where('uid', '==', uid),
            orderBy('createdAt', 'desc'),
            limit(80)
          )
        ),
        getDocs(query(collection(firebaseDb, 'dailyActivity'), where('uid', '==', uid))),
        getDocs(
          query(
            collection(firebaseDb, 'dailyMissions'),
            where('uid', '==', uid),
            where('dateKey', '==', getISTDateKey())
          )
        ),
        getDocs(query(collection(firebaseDb, 'friendships'), where('requesterUid', '==', uid))),
        getDocs(query(collection(firebaseDb, 'friendships'), where('recipientUid', '==', uid))),
      ]);

    const progressMap = {};
    progSnap.forEach((d) => {
      progressMap[d.id] = d.data();
    });
    const achievements = achSnap.docs.map((d) => d.data());
    const transactions = txSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
    const activityMap = {};
    actSnap.forEach((d) => {
      const data = d.data();
      activityMap[data.dateKey] = data;
    });
    const completedMissionsToday = misSnap.docs.map((d) => d.data().missionId);
    const friendships = [
      ...friendsReqSnap.docs.map((d) => ({ id: d.id, ...d.data() })),
      ...friendsRecSnap.docs.map((d) => ({ id: d.id, ...d.data() })),
    ];

    return {
      profile: userSnap.exists() ? { uid, ...userSnap.data() } : null,
      progressMap,
      achievements,
      transactions,
      activityMap,
      todayActivity: activityMap[getISTDateKey()] || {
        xpEarnedToday: 0,
        correctQuestions: 0,
        codeExercisesSolved: 0,
        lessonsCompleted: 0,
      },
      completedMissionsToday,
      friendships,
    };
  }

  const db = loadSandboxDB();
  const profile = db.users[uid] || null;
  const progressMap = {};
  Object.entries(db.userProgress).forEach(([k, v]) => {
    if (v.uid === uid) progressMap[k] = v;
  });

  const achievements = Object.values(db.userAchievements).filter((a) => a.uid === uid);
  const transactions = Object.values(db.xpTransactions)
    .filter((t) => t.uid === uid)
    .sort((a, b) => b.createdAt - a.createdAt);

  const activityMap = {};
  Object.values(db.dailyActivity).forEach((a) => {
    if (a.uid === uid) activityMap[a.dateKey] = a;
  });

  const todayKey = getISTDateKey();
  const completedMissionsToday = Object.values(db.dailyMissions)
    .filter((m) => m.uid === uid && m.dateKey === todayKey)
    .map((m) => m.missionId);

  const friendships = Object.values(db.friendships).filter(
    (f) => f.requesterUid === uid || f.recipientUid === uid
  );

  const learningTelemetry = db.learningTelemetry?.[uid] || {
    lessonsStarted: {},
    studyCompleted: {},
    videosOpened: {},
    lastVisitedLesson: null,
  };

  return {
    profile,
    progressMap,
    achievements,
    transactions,
    activityMap,
    todayActivity: activityMap[todayKey] || {
      xpEarnedToday: 0,
      correctQuestions: 0,
      codeExercisesSolved: 0,
      lessonsCompleted: 0,
    },
    completedMissionsToday,
    friendships,
    learningTelemetry,
  };
}

export async function submitVerifiedQuestionAnswer({
  uid,
  languageId,
  levelId,
  levelOrder,
  orderedLevels,
  question,
  answer,
}) {
  if (!uid) throw new Error('Authentication required.');

  if (isNeonBackendActive()) {
    return mutateNeonLearnerState(uid, (tempDb) =>
      processVerifiedQuestion(tempDb, {
        uid,
        languageId,
        levelId,
        question,
        answer,
        orderedLevels,
        levelOrder,
        now: Date.now(),
      })
    );
  }

  if (isFirebaseConfigured && firebaseFunctions) {
    const fn = httpsCallable(firebaseFunctions, 'submitQuestionAnswer');
    const response = await fn({
      languageId,
      levelId,
      questionId: question.id,
      answer,
    });
    return response.data;
  }

  const db = loadSandboxDB();
  const result = processVerifiedQuestion(db, {
    uid,
    languageId,
    levelId,
    question,
    answer,
    orderedLevels,
    levelOrder,
    now: Date.now(),
  });
  saveSandboxDB(db);
  notifySandboxAuthListeners();
  return result;
}

export async function submitVerifiedLevelCompletion({
  uid,
  languageId,
  unitId,
  level,
  orderedCourseLevels = null,
  orderedUnitLevels = null,
  correctCount,
  totalQuestions,
}) {
  if (!uid) throw new Error('Authentication required.');

  if (isNeonBackendActive()) {
    return mutateNeonLearnerState(uid, (tempDb) =>
      processVerifiedLevelCompletion(tempDb, {
        uid,
        languageId,
        unitId: unitId || level.unitId,
        level,
        orderedCourseLevels,
        orderedUnitLevels,
        correctCount,
        totalQuestions,
        now: Date.now(),
      })
    );
  }

  if (isFirebaseConfigured && firebaseFunctions) {
    const fn = httpsCallable(firebaseFunctions, 'completeLevel');
    const response = await fn({
      languageId,
      unitId: unitId || level.unitId,
      levelId: level.id,
      correctCount,
      totalQuestions,
    });
    return response.data;
  }

  const db = loadSandboxDB();
  const result = processVerifiedLevelCompletion(db, {
    uid,
    languageId,
    unitId: unitId || level.unitId,
    level,
    orderedCourseLevels,
    orderedUnitLevels,
    correctCount,
    totalQuestions,
    now: Date.now(),
  });
  saveSandboxDB(db);
  notifySandboxAuthListeners();
  return result;
}

export async function recordVerifiedCodingChallengePass({ uid, challengeId, languageId = 'c' }) {
  if (!uid || !challengeId) throw new Error('Invalid coding challenge submission.');

  if (isNeonBackendActive()) {
    return mutateNeonLearnerState(uid, (db) => {
      const now = Date.now();
      const tx = applyIdempotentXP(db, {
        uid,
        sourceType: 'coding_challenge',
        sourceId: challengeId,
        amount: 20,
        metadata: { languageId },
        now,
      });
      const todayKey = getISTDateKey(now);
      const actKey = `${uid}_${todayKey}`;
      if (!tx.alreadyClaimed && db.dailyActivity[actKey]) {
        db.dailyActivity[actKey].codeExercisesSolved += 1;
      }
      const streakResult = recordQualifyingStreakActivity(db, { uid, now });
      const missionsUnlocked = evaluateDailyMissions(db, { uid, now });
      const badgesUnlocked = evaluateAndUnlockBadges(db, { uid, now });
      return {
        xpAwarded: tx.awarded,
        alreadyClaimed: tx.alreadyClaimed,
        streakResult,
        missionsUnlocked,
        badgesUnlocked,
      };
    });
  }

  if (isFirebaseConfigured && firebaseFunctions) {
    return null;
  }

  const db = loadSandboxDB();
  const now = Date.now();
  const tx = applyIdempotentXP(db, {
    uid,
    sourceType: 'coding_challenge',
    sourceId: challengeId,
    amount: 20,
    metadata: { languageId },
    now,
  });

  const todayKey = getISTDateKey(now);
  const actKey = `${uid}_${todayKey}`;
  if (!tx.alreadyClaimed && db.dailyActivity[actKey]) {
    db.dailyActivity[actKey].codeExercisesSolved += 1;
  }
  const streakResult = recordQualifyingStreakActivity(db, { uid, now });
  const missionsUnlocked = evaluateDailyMissions(db, { uid, now });
  const badgesUnlocked = evaluateAndUnlockBadges(db, { uid, now });

  saveSandboxDB(db);
  notifySandboxAuthListeners();
  return {
    xpAwarded: tx.awarded,
    alreadyClaimed: tx.alreadyClaimed,
    streakResult,
    missionsUnlocked,
    badgesUnlocked,
  };
}

export async function fetchLeaderboard({
  boardType = 'global',
  friendsScope = 'global',
  currentUid = null,
  page = 1,
  pageSize = 20,
}) {
  if (isNeonBackendActive()) {
    try {
      const remote = await neonFetchLeaderboard();
      const db = loadSandboxDB();
      const merged = {
        ...db,
        publicProfiles: { ...db.publicProfiles },
        xpTransactions: { ...db.xpTransactions },
      };
      (remote?.entries || []).forEach((entry) => {
        merged.publicProfiles[entry.uid] = {
          uid: entry.uid,
          username: entry.username,
          displayName: entry.displayName,
          avatarType: 'preset',
          avatarId: entry.avatarId || 'cyber-fox',
          avatarEmoji: entry.avatarEmoji || '🦊',
          totalXP: entry.totalXP || 0,
          currentStreak: entry.currentStreak || 0,
          longestStreak: entry.longestStreak || 0,
          completedLevelsCount: entry.completedLevelsCount || 0,
          badgesCount: entry.badgesCount || 0,
          createdAt: Date.now(),
        };
        if ((entry.totalXP || 0) > 0) {
          merged.xpTransactions[`neon_lb_${entry.uid}`] = {
            id: `neon_lb_${entry.uid}`,
            uid: entry.uid,
            sourceType: 'verified_neon',
            sourceId: `neon_${entry.uid}`,
            amount: entry.totalXP,
            createdAt: Date.now(),
          };
        }
      });
      return computeLeaderboardRankings(merged, {
        boardType,
        friendsScope,
        currentUid,
        page,
        pageSize,
        now: Date.now(),
      });
    } catch {
      // fall through to local leaderboard view if unauthenticated
    }
  }

  if (isFirebaseConfigured && firebaseFunctions) {
    const fn = httpsCallable(firebaseFunctions, 'getLeaderboard');
    const res = await fn({ boardType, friendsScope, page, pageSize });
    return res.data;
  }

  const db = loadSandboxDB();
  return computeLeaderboardRankings(db, {
    boardType,
    friendsScope,
    currentUid,
    page,
    pageSize,
    now: Date.now(),
  });
}

export async function sendFriendRequestByUsername({ uid, targetUsername }) {
  if (!uid) throw new Error('Authentication required.');
  const cleanTarget = sanitizeUsername(targetUsername);
  if (!cleanTarget) throw new Error('Enter a valid username.');

  if (isFirebaseConfigured && firebaseFunctions) {
    const fn = httpsCallable(firebaseFunctions, 'manageFriendship');
    const res = await fn({ action: 'request', targetUsername: cleanTarget });
    return res.data;
  }

  const db = loadSandboxDB();
  const targetProfile = Object.values(db.publicProfiles).find(
    (p) => p.username.toLowerCase() === cleanTarget
  );
  if (!targetProfile) throw new Error(`No user found with username "@${cleanTarget}".`);
  if (targetProfile.uid === uid) throw new Error('You cannot add yourself as a friend.');

  const pairKey = [uid, targetProfile.uid].sort().join('__');
  const existing = db.friendships[pairKey];
  if (existing?.status === 'accepted') {
    throw new Error(`You are already friends with @${targetProfile.username}.`);
  }

  const autoAcceptPeer = targetProfile.uid.startsWith('peer_');
  db.friendships[pairKey] = {
    id: pairKey,
    requesterUid: uid,
    requesterUsername: db.users[uid]?.username || 'you',
    recipientUid: targetProfile.uid,
    recipientUsername: targetProfile.username,
    recipientAvatar: targetProfile.avatarEmoji,
    status: autoAcceptPeer ? 'accepted' : 'pending',
    createdAt: Date.now(),
  };
  saveSandboxDB(db);
  return db.friendships[pairKey];
}

export async function respondToFriendRequest({ uid, friendshipId, accept = true }) {
  if (!uid) throw new Error('Authentication required.');

  if (isFirebaseConfigured && firebaseFunctions) {
    const fn = httpsCallable(firebaseFunctions, 'manageFriendship');
    const res = await fn({ action: accept ? 'accept' : 'remove', friendshipId });
    return res.data;
  }

  const db = loadSandboxDB();
  const record = db.friendships[friendshipId];
  if (!record) throw new Error('Friendship request not found.');
  if (record.recipientUid !== uid && record.requesterUid !== uid) {
    throw new Error('Unauthorized.');
  }

  if (accept && record.recipientUid === uid) {
    record.status = 'accepted';
    record.acceptedAt = Date.now();
  } else {
    delete db.friendships[friendshipId];
  }
  saveSandboxDB(db);
  return { ok: true };
}

function assertSandboxAdmin(db, uid) {
  if (!uid || !db.credentials[uid]?.isAdminClaim) {
    throw new Error('Forbidden: Server-verified Administrator privileges required.');
  }
}

export async function fetchAdminOverview(uid) {
  if (isFirebaseConfigured && firebaseFunctions) {
    const fn = httpsCallable(firebaseFunctions, 'adminManageContent');
    const res = await fn({ action: 'overview' });
    return res.data;
  }

  const db = loadSandboxDB();
  assertSandboxAdmin(db, uid);

  const users = Object.values(db.users).map((u) => ({
    uid: u.uid,
    username: u.username,
    email: u.email,
    avatarType: u.avatarType || 'preset',
    avatarId: u.avatarId || 'cyber-fox',
    avatarEmoji: u.avatarEmoji,
    avatarPhotoId: u.avatarPhotoId || null,
    avatarPhotoVersion: u.avatarPhotoVersion || 0,
    avatarPhotoUrl: u.avatarPhotoUrl || null,
    totalXP: u.totalXP,
    currentStreak: u.currentStreak,
    selectedLanguage: u.selectedLanguage || 'c',
    completedLevelsCount: db.publicProfiles[u.uid]?.completedLevelsCount || 0,
    badgesCount: db.publicProfiles[u.uid]?.badgesCount || 0,
    isAdmin: Boolean(db.credentials[u.uid]?.isAdminClaim),
    createdAt: u.createdAt,
  }));

  return {
    users,
    totalTransactions: Object.keys(db.xpTransactions).length,
    totalVerifiedXP: Object.values(db.xpTransactions).reduce((acc, t) => acc + (Number(t.amount) || 0), 0),
    customLanguages: db.customLanguages || [],
    customUnits: db.customUnits || [],
    customLevels: db.customLevels || [],
    customQuestions: db.customQuestions || [],
    badges: getCompleteBadgeCatalog(),
    contentReports: db.contentReports || [],
  };
}

export async function adminCreateCustomUnit(uid, unitPayload) {
  if (isFirebaseConfigured && firebaseFunctions) {
    const fn = httpsCallable(firebaseFunctions, 'adminManageContent');
    const res = await fn({ action: 'upsertUnit', payload: unitPayload });
    return res.data;
  }

  const db = loadSandboxDB();
  assertSandboxAdmin(db, uid);

  const id = sanitizeUsername(unitPayload.id || `${unitPayload.languageId}_unit_${Date.now()}`);
  if (!unitPayload.languageId || !unitPayload.title) {
    throw new Error('Language ID and Unit Title are required.');
  }

  const created = {
    id,
    languageId: String(unitPayload.languageId).trim(),
    order: Number(unitPayload.order) || 99,
    stage: unitPayload.stage || 'beginner',
    status: unitPayload.status === 'draft' ? 'draft' : 'published',
    title: String(unitPayload.title).trim(),
    description: String(unitPayload.description || 'Structured learning unit.').trim(),
    unitBonusXP: Math.max(0, Number(unitPayload.unitBonusXP) || 100),
    createdAt: Date.now(),
  };

  const idx = (db.customUnits || []).findIndex((u) => u.id === id);
  if (idx >= 0) db.customUnits[idx] = created;
  else db.customUnits = [...(db.customUnits || []), created];

  saveSandboxDB(db);
  return created;
}

export async function adminCreateCustomLevel(uid, levelPayload) {
  if (isFirebaseConfigured && firebaseFunctions) {
    const fn = httpsCallable(firebaseFunctions, 'adminManageContent');
    const res = await fn({ action: 'upsertLevel', payload: levelPayload });
    return res.data;
  }

  const db = loadSandboxDB();
  assertSandboxAdmin(db, uid);

  if (!levelPayload.languageId || !levelPayload.unitId || !levelPayload.title) {
    throw new Error('Language ID, Unit ID, and Level Title are required.');
  }

  const id = sanitizeUsername(levelPayload.id || `${levelPayload.languageId}_lvl_${Date.now()}`);
  const created = {
    id,
    languageId: String(levelPayload.languageId).trim(),
    unitId: String(levelPayload.unitId).trim(),
    unitOrder: Number(levelPayload.unitOrder) || 99,
    stage: levelPayload.stage || 'beginner',
    status: levelPayload.status === 'published' ? 'published' : 'draft',
    title: String(levelPayload.title).trim(),
    subtitle: String(levelPayload.subtitle || '').trim(),
    topic: String(levelPayload.topic || levelPayload.title).trim(),
    subtopics: Array.isArray(levelPayload.subtopics) ? levelPayload.subtopics : [],
    estimatedMinutes: Number(levelPayload.estimatedMinutes) || 15,
    objectives: Array.isArray(levelPayload.objectives) && levelPayload.objectives.length
      ? levelPayload.objectives
      : ['Master the concepts and interactive exercises in this level.'],
    concepts: Array.isArray(levelPayload.concepts) && levelPayload.concepts.length
      ? levelPayload.concepts
      : [{ heading: levelPayload.title, body: levelPayload.subtitle || 'Concept overview.', code: '' }],
    realWorldApplication: String(levelPayload.realWorldApplication || '').trim(),
    questions: Array.isArray(levelPayload.questions) ? levelPayload.questions : [],
    createdAt: Date.now(),
  };

  // Prevent publishing superficial levels with fewer than 10 exercises (Section 8 quality rule!)
  if (created.status === 'published' && created.questions.length < 10) {
    throw new Error('Published levels require at least 10 verified interactive exercises. Save as "draft" while authoring questions.');
  }

  const idx = (db.customLevels || []).findIndex((l) => l.id === id);
  if (idx >= 0) db.customLevels[idx] = created;
  else db.customLevels = [...(db.customLevels || []), created];

  saveSandboxDB(db);
  return created;
}

export async function adminCreateCustomQuestion(uid, questionPayload) {
  if (isFirebaseConfigured && firebaseFunctions) {
    const fn = httpsCallable(firebaseFunctions, 'adminManageContent');
    const res = await fn({ action: 'createQuestion', payload: questionPayload });
    return res.data;
  }

  const db = loadSandboxDB();
  assertSandboxAdmin(db, uid);

  if (!questionPayload.levelId || !questionPayload.prompt || !questionPayload.explanation) {
    throw new Error('Level ID, prompt, and explanation are required.');
  }

  const newQ = {
    id: `custom_q_${Date.now()}`,
    languageId: questionPayload.languageId || 'c',
    levelId: questionPayload.levelId,
    type: questionPayload.type || 'mcq',
    difficulty: questionPayload.difficulty || 'medium',
    prompt: String(questionPayload.prompt).trim(),
    codeSnippet: questionPayload.codeSnippet ? String(questionPayload.codeSnippet) : '',
    options: Array.isArray(questionPayload.options) ? questionPayload.options : [],
    correctIndex: Number(questionPayload.correctIndex) || 0,
    explanation: String(questionPayload.explanation).trim(),
    hint: String(questionPayload.hint || 'Review the level concept notes carefully.').trim(),
    createdAt: Date.now(),
  };

  db.customQuestions = [...(db.customQuestions || []), newQ];
  saveSandboxDB(db);
  return newQ;
}

export async function adminCreateCustomLanguage(uid, langPayload) {
  if (isFirebaseConfigured && firebaseFunctions) {
    const fn = httpsCallable(firebaseFunctions, 'adminManageContent');
    const res = await fn({ action: 'createLanguage', payload: langPayload });
    return res.data;
  }

  const db = loadSandboxDB();
  assertSandboxAdmin(db, uid);

  const id = sanitizeUsername(langPayload.id || langPayload.name);
  if (!id || !langPayload.name) throw new Error('Language ID and Name are required.');
  const exists = [...INITIAL_LANGUAGES, ...(db.customLanguages || [])].some((l) => l.id === id);
  if (exists) throw new Error(`Language "${id}" already exists.`);

  const created = {
    id,
    name: String(langPayload.name).trim(),
    shortName: String(langPayload.shortName || id.slice(0, 3).toUpperCase()).trim(),
    tagline: String(langPayload.tagline || 'Custom programming curriculum track.').trim(),
    icon: langPayload.icon || '💻',
    accent: 'from-purple-500 to-cyan-500',
    status: langPayload.status || 'coming_soon',
    hasFullAdvancedSyllabusPublished: false,
    difficulty: langPayload.difficulty || 'Beginner to Advanced',
    judge0LanguageId: Number(langPayload.judge0LanguageId) || null,
    monacoLanguage: id,
    defaultStarterCode: '// Write your code here\n',
  };

  db.customLanguages = [...(db.customLanguages || []), created];
  saveSandboxDB(db);
  return created;
}

export async function adminUpsertBadge(uid, badgePayload) {
  if (isFirebaseConfigured && firebaseFunctions) {
    const fn = httpsCallable(firebaseFunctions, 'adminManageContent');
    const res = await fn({ action: 'upsertBadge', payload: badgePayload });
    return res.data;
  }

  const db = loadSandboxDB();
  assertSandboxAdmin(db, uid);

  const id = sanitizeUsername(badgePayload.id || badgePayload.name);
  if (!id || !badgePayload.name) throw new Error('Badge ID and Name are required.');
  const entry = {
    id,
    name: String(badgePayload.name).trim(),
    description: String(badgePayload.description || '').trim(),
    icon: badgePayload.icon || '🏅',
    tier: badgePayload.tier || 'gold',
    category: badgePayload.category || 'milestone',
    conditionType: badgePayload.conditionType || 'levels_completed',
    conditionValue:
      badgePayload.conditionType === 'specific_level'
        ? String(badgePayload.conditionValue)
        : Number(badgePayload.conditionValue) || 1,
    bonusXP: Math.max(0, Number(badgePayload.bonusXP) || 25),
  };

  const existingIdx = (db.badges || []).findIndex((b) => b.id === id);
  if (existingIdx >= 0) {
    db.badges[existingIdx] = entry;
  } else {
    db.badges = [...(db.badges || INITIAL_BADGES), entry];
  }
  saveSandboxDB(db);
  return entry;
}

export async function submitQuestionReport({ uid, questionId, levelId, reason }) {
  if (!uid) throw new Error('Authentication required.');
  if (!reason || String(reason).trim().length < 5) {
    throw new Error('Please describe the issue (at least 5 characters).');
  }

  if (isFirebaseConfigured && firebaseDb) {
    const reportRef = doc(collection(firebaseDb, 'contentReports'));
    await setDoc(reportRef, {
      uid,
      questionId,
      levelId,
      reason: String(reason).trim(),
      status: 'open',
      createdAt: serverTimestamp(),
    });
    return { ok: true };
  }

  const db = loadSandboxDB();
  db.contentReports = [
    {
      id: `rep_${Date.now()}`,
      uid,
      username: db.users[uid]?.username || uid,
      questionId,
      levelId,
      reason: String(reason).trim(),
      status: 'open',
      createdAt: Date.now(),
    },
    ...(db.contentReports || []),
  ];
  saveSandboxDB(db);
  return { ok: true };
}

/**
 * Tracks lesson study engagement (lesson opened, study notes marked read, last unfinished lesson resume)
 * without awarding duplicate XP.
 */
export async function recordLessonStudyActivity({
  uid,
  languageId,
  unitId,
  levelId,
  markStudyCompleted = false,
}) {
  if (!uid || !languageId || !levelId) return null;
  if (isNeonBackendActive()) {
    return mutateNeonLearnerState(uid, (db) => {
      const now = Date.now();
      if (!db.learningTelemetry[uid]) {
        db.learningTelemetry[uid] = {
          lessonsStarted: {},
          studyCompleted: {},
          videosOpened: {},
          lastVisitedLesson: null,
        };
      }
      const tel = db.learningTelemetry[uid];
      const key = `${languageId}_${levelId}`;
      if (!tel.lessonsStarted[key]) tel.lessonsStarted[key] = now;
      if (markStudyCompleted) tel.studyCompleted[key] = now;
      tel.lastVisitedLesson = {
        languageId,
        unitId: unitId || '',
        levelId,
        visitedAt: now,
      };
      return { ...tel };
    });
  }
  if (isFirebaseConfigured) return { ok: true };

  const db = loadSandboxDB();
  const now = Date.now();
  if (!db.learningTelemetry[uid]) {
    db.learningTelemetry[uid] = {
      lessonsStarted: {},
      studyCompleted: {},
      videosOpened: {},
      lastVisitedLesson: null,
    };
  }
  const tel = db.learningTelemetry[uid];
  const key = `${languageId}_${levelId}`;
  if (!tel.lessonsStarted[key]) {
    tel.lessonsStarted[key] = now;
  }
  if (markStudyCompleted) {
    tel.studyCompleted[key] = now;
  }
  tel.lastVisitedLesson = {
    languageId,
    unitId: unitId || '',
    levelId,
    visitedAt: now,
  };
  saveSandboxDB(db);
  return { ...tel };
}

/**
 * Tracks verified YouTube lecture opens per user and lesson.
 */
export async function recordVideoLectureOpened({ uid, languageId, levelId, videoId }) {
  if (!uid || !videoId) return null;
  if (isNeonBackendActive()) {
    return mutateNeonLearnerState(uid, (db) => {
      if (!db.learningTelemetry[uid]) {
        db.learningTelemetry[uid] = {
          lessonsStarted: {},
          studyCompleted: {},
          videosOpened: {},
          lastVisitedLesson: null,
        };
      }
      const key = `${languageId || 'c'}_${levelId || 'lesson'}_${videoId}`;
      db.learningTelemetry[uid].videosOpened[key] = Date.now();
      return { ok: true };
    });
  }
  if (isFirebaseConfigured) return { ok: true };

  const db = loadSandboxDB();
  if (!db.learningTelemetry[uid]) {
    db.learningTelemetry[uid] = {
      lessonsStarted: {},
      studyCompleted: {},
      videosOpened: {},
      lastVisitedLesson: null,
    };
  }
  const key = `${languageId || 'c'}_${levelId || 'lesson'}_${videoId}`;
  db.learningTelemetry[uid].videosOpened[key] = Date.now();
  saveSandboxDB(db);
  return { ok: true };
}

/**
 * Awards idempotent +15 XP when a learner repairs a Debugging Lab defect.
 */
export async function recordDebuggingLabPass({ uid, labId, languageId = 'c' }) {
  if (!uid || !labId) throw new Error('Invalid debugging lab verification.');
  if (isNeonBackendActive()) {
    return mutateNeonLearnerState(uid, (db) => {
      const now = Date.now();
      const tx = applyIdempotentXP(db, {
        uid,
        sourceType: 'debug_lab',
        sourceId: labId,
        amount: 15,
        metadata: { languageId },
        now,
      });
      const todayKey = getISTDateKey(now);
      const actKey = `${uid}_${todayKey}`;
      if (!tx.alreadyClaimed && db.dailyActivity[actKey]) {
        db.dailyActivity[actKey].codeExercisesSolved += 1;
      }
      const streakResult = recordQualifyingStreakActivity(db, { uid, now });
      const missionsUnlocked = evaluateDailyMissions(db, { uid, now });
      const badgesUnlocked = evaluateAndUnlockBadges(db, { uid, now });
      return {
        xpAwarded: tx.awarded,
        alreadyClaimed: tx.alreadyClaimed,
        streakResult,
        missionsUnlocked,
        badgesUnlocked,
      };
    });
  }
  if (isFirebaseConfigured && firebaseFunctions) return null;

  const db = loadSandboxDB();
  const now = Date.now();
  const tx = applyIdempotentXP(db, {
    uid,
    sourceType: 'debug_lab',
    sourceId: labId,
    amount: 15,
    metadata: { languageId },
    now,
  });
  const todayKey = getISTDateKey(now);
  const actKey = `${uid}_${todayKey}`;
  if (!tx.alreadyClaimed && db.dailyActivity[actKey]) {
    db.dailyActivity[actKey].codeExercisesSolved += 1;
  }
  const streakResult = recordQualifyingStreakActivity(db, { uid, now });
  const missionsUnlocked = evaluateDailyMissions(db, { uid, now });
  const badgesUnlocked = evaluateAndUnlockBadges(db, { uid, now });

  saveSandboxDB(db);
  notifySandboxAuthListeners();
  return {
    xpAwarded: tx.awarded,
    alreadyClaimed: tx.alreadyClaimed,
    streakResult,
    missionsUnlocked,
    badgesUnlocked,
  };
}

/**
 * Admin: Attach or replace a verified 11-char YouTube lecture video on a lesson.
 */
export async function adminAttachLessonVideo(uid, { levelId, videoId, title, channelName, instructionLanguage = 'English' }) {
  const db = loadSandboxDB();
  assertSandboxAdmin(db, uid);

  const cleanVid = String(videoId || '').trim();
  if (!/^[a-zA-Z0-9_-]{11}$/.test(cleanVid)) {
    throw new Error('Enter a valid 11-character YouTube video ID.');
  }
  if (!levelId || !title || !channelName) {
    throw new Error('Lesson ID, verified video title, and channel name are required.');
  }

  const record = {
    id: `vid_${levelId}_${cleanVid}`,
    levelId: String(levelId).trim(),
    videoId: cleanVid,
    title: String(title).trim(),
    channelName: String(channelName).trim(),
    instructionLanguage: String(instructionLanguage || 'English').trim(),
    verifiedSource: 'admin_curated',
    createdAt: Date.now(),
  };

  const filtered = (db.customVideos || []).filter((v) => v.id !== record.id);
  db.customVideos = [record, ...filtered];
  saveSandboxDB(db);
  return record;
}

/**
 * Admin: Safely publish or unpublish (draft) a unit or lesson without deleting student progress.
 */
export async function adminSetCurriculumStatus(uid, { targetType, targetId, status }) {
  const db = loadSandboxDB();
  assertSandboxAdmin(db, uid);
  if (!['published', 'draft'].includes(status)) {
    throw new Error('Status must be "published" or "draft".');
  }
  if (targetType === 'unit') {
    db.unitStatusOverrides[targetId] = status;
  } else if (targetType === 'level') {
    db.levelStatusOverrides[targetId] = status;
  } else {
    throw new Error('Invalid targetType.');
  }
  saveSandboxDB(db);
  return { targetType, targetId, status };
}
