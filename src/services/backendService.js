/**
 * Unified Backend Service Layer (Firebase Cloud / Emulator + Local Persistent Sandbox)
 *
 * Security & Integrity Principles:
 * - In Firebase mode: Authentication uses Firebase Auth; privileged XP/level/badge/admin mutations
 *   execute exclusively through Firebase Cloud Functions (`httpsCallable`), while Firestore Security Rules
 *   block direct client manipulation of XP, transactions, badges, or admin roles.
 * - In Local Sandbox mode (when Firebase .env credentials are not configured): Runs the exact same
 *   transactional `gameEngine.js` ledger rules against persistent local storage so all features can be
 *   tested end-to-end without faking external cloud connectivity.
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
import { AVATAR_PRESETS } from '../lib/constants';
import { getISTDateKey, getISTWeekWindow } from '../lib/timezone';
import { INITIAL_LANGUAGES } from '../data/languages';
import { INITIAL_BADGES } from '../data/badges';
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

function resolveAvatar(avatarId = 'cyber-fox') {
  return AVATAR_PRESETS.find((a) => a.id === avatarId) || AVATAR_PRESETS[0];
}

function createInitialSandboxState(now = Date.now()) {
  const state = {
    version: 2,
    credentials: {}, // uid -> { email, passwordHash, isAdminClaim }
    users: {}, // uid -> private profile
    publicProfiles: {}, // uid -> public leaderboard-safe profile
    userProgress: {}, // uid_lang_levelId -> progress doc
    userAchievements: {}, // uid_badgeId -> achievement doc
    xpTransactions: {}, // txId -> verified transaction doc
    dailyActivity: {}, // uid_YYYY-MM-DD -> daily stats
    dailyMissions: {}, // uid_YYYY-MM-DD_missionId -> completion doc
    friendships: {}, // pairKey -> { id, requesterUid, recipientUid, status, createdAt }
    customLanguages: [],
    customUnits: [],
    customLevels: [],
    customQuestions: [],
    badges: [...INITIAL_BADGES],
    contentReports: [],
  };

  // Seed realistic peer learners with genuine verified XP transaction histories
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
      completedLevels: 8,
      historicalXP: 320,
      weeklyXP: 165,
      previousRank: 2,
    },
    {
      uid: 'peer_ananya',
      username: 'ananya_codes',
      email: 'ananya@learners.codequest.dev',
      avatarId: 'code-falcon',
      streak: 11,
      completedLevels: 7,
      historicalXP: 290,
      weeklyXP: 185,
      previousRank: 1,
    },
    {
      uid: 'peer_rohan',
      username: 'rohan_kernel',
      email: 'rohan@learners.codequest.dev',
      avatarId: 'cyber-fox',
      streak: 9,
      completedLevels: 6,
      historicalXP: 215,
      weeklyXP: 120,
      previousRank: 3,
    },
    {
      uid: 'peer_priya',
      username: 'priya_dev',
      email: 'priya@learners.codequest.dev',
      avatarId: 'quantum-owl',
      streak: 6,
      completedLevels: 4,
      historicalXP: 140,
      weeklyXP: 95,
      previousRank: 5,
    },
    {
      uid: 'peer_kabir',
      username: 'kabir_c99',
      email: 'kabir@learners.codequest.dev',
      avatarId: 'astro-bot',
      streak: 4,
      completedLevels: 3,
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
      completedLevels: 1,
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
      badgesCount: p.completedLevels >= 5 ? 2 : 1,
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

  // Seed initial documented Sandbox Administrator account (cannot be self-assigned via editable profile fields)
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
    if (!parsed || parsed.version !== 2) {
      const fresh = createInitialSandboxState();
      localStorage.setItem(SANDBOX_DB_KEY, JSON.stringify(fresh));
      return fresh;
    }
    return parsed;
  } catch {
    return createInitialSandboxState();
  }
}

function saveSandboxDB(state) {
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
    .replace(/[^a-z0-9_]/g, '')
    .slice(0, 22);
}

// Auth listeners registry for Local Sandbox mode
const sandboxAuthListeners = new Set();

function notifySandboxAuthListeners() {
  const sessionUid = localStorage.getItem(SANDBOX_SESSION_KEY);
  const db = loadSandboxDB();
  const user = sessionUid && db.users[sessionUid] ? db.users[sessionUid] : null;
  const isAdmin = Boolean(sessionUid && db.credentials[sessionUid]?.isAdminClaim);
  const payload = user ? { ...user, isAdmin } : null;
  sandboxAuthListeners.forEach((cb) => cb(payload));
}

/**
 * Subscribe to authentication session changes (works seamlessly across Firebase & Local Sandbox).
 */
export function subscribeToAuthChanges(callback) {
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
          // Auto-provision initial profile if Google login happened for first time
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

/**
 * Register a new user account with unique username, email, password, and avatar.
 */
export async function registerAccount({ email, password, username, avatarId = 'cyber-fox' }) {
  const cleanEmail = String(email || '').trim().toLowerCase();
  const cleanUsername = sanitizeUsername(username);
  if (!cleanEmail || !cleanEmail.includes('@')) {
    throw new Error('Please enter a valid email address.');
  }
  if (!cleanUsername || cleanUsername.length < 3) {
    throw new Error('Username must be at least 3 alphanumeric characters.');
  }
  if (!password || String(password).length < 6) {
    throw new Error('Password must be at least 6 characters long.');
  }

  const av = resolveAvatar(avatarId);

  if (isFirebaseConfigured && firebaseAuth) {
    // Check username uniqueness in publicProfiles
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

  // Local Persistent Sandbox Mode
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

/**
 * Sign in with email and password.
 */
export async function loginWithEmail({ email, password }) {
  const cleanEmail = String(email || '').trim().toLowerCase();
  if (!cleanEmail || !password) {
    throw new Error('Please enter both email and password.');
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

/**
 * Sign in with Google OAuth (Firebase Popup when configured; clear error notice when Firebase is unconfigured).
 */
export async function loginWithGoogle() {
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

/**
 * Request a password reset email (or verify account existence in Sandbox mode).
 */
export async function requestPasswordReset(email) {
  const cleanEmail = String(email || '').trim().toLowerCase();
  if (!cleanEmail || !cleanEmail.includes('@')) {
    throw new Error('Please enter a valid email address.');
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

/**
 * Log out current user.
 */
export async function logoutAccount() {
  if (isFirebaseConfigured && firebaseAuth) {
    await signOut(firebaseAuth);
    return;
  }
  localStorage.removeItem(SANDBOX_SESSION_KEY);
  notifySandboxAuthListeners();
}

/**
 * Update permitted user profile fields ONLY (username, avatarId, selectedLanguage, dailyGoalXP, notifications).
 * Explicitly ignores any attempt to pass totalXP, currentStreak, role, or isAdmin.
 */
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

  if (updates.avatarId !== undefined) {
    const av = resolveAvatar(updates.avatarId);
    safePatch.avatarId = av.id;
    safePatch.avatarEmoji = av.emoji;
    publicPatch.avatarId = av.id;
    publicPatch.avatarEmoji = av.emoji;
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

/**
 * Fetch complete learner dashboard & progress snapshot for the signed-in user ONLY.
 */
export async function fetchLearnerSnapshot(uid) {
  if (!uid) throw new Error('Authentication required.');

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
            limit(50)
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
  };
}

/**
 * Authoritative Question Answer Submission.
 */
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

/**
 * Authoritative Level Completion Submission.
 */
export async function submitVerifiedLevelCompletion({
  uid,
  languageId,
  unitId,
  level,
  orderedUnitLevels,
  correctCount,
  totalQuestions,
}) {
  if (!uid) throw new Error('Authentication required.');

  if (isFirebaseConfigured && firebaseFunctions) {
    const fn = httpsCallable(firebaseFunctions, 'completeLevel');
    const response = await fn({
      languageId,
      unitId,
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
    unitId,
    level,
    orderedUnitLevels,
    correctCount,
    totalQuestions,
    now: Date.now(),
  });
  saveSandboxDB(db);
  notifySandboxAuthListeners();
  return result;
}

/**
 * Record a backend-verified Coding Challenge pass (+20 XP idempotently).
 * Only called after the isolated code execution backend verifies all test cases passed.
 */
export async function recordVerifiedCodingChallengePass({ uid, challengeId, languageId = 'c' }) {
  if (!uid || !challengeId) throw new Error('Invalid coding challenge submission.');

  if (isFirebaseConfigured && firebaseFunctions) {
    // In Cloud Functions mode, `submitCodingChallenge` executes Judge0 & awards XP in one server call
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

/**
 * Fetch Global, Weekly (Asia/Kolkata Monday-to-Sunday), or Friends Leaderboards.
 */
export async function fetchLeaderboard({
  boardType = 'global',
  friendsScope = 'global',
  currentUid = null,
  page = 1,
  pageSize = 20,
}) {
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

/**
 * Friends Management (Send Friend Request by username, Accept Request, Remove Friend).
 */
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

  // Seeded peer learners auto-accept so learners can immediately test the Friends Leaderboard;
  // real local accounts stay 'pending' until the recipient accepts!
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

/**
 * Dynamic Curriculum & Admin Management Operations (RBAC Protected).
 */
export function getDynamicCatalogAdditions() {
  if (isFirebaseConfigured) {
    return {
      customLanguages: [],
      customUnits: [],
      customLevels: [],
      customQuestions: [],
      badges: INITIAL_BADGES,
    };
  }
  const db = loadSandboxDB();
  return {
    customLanguages: db.customLanguages || [],
    customUnits: db.customUnits || [],
    customLevels: db.customLevels || [],
    customQuestions: db.customQuestions || [],
    badges: db.badges?.length ? db.badges : INITIAL_BADGES,
  };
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
    avatarEmoji: u.avatarEmoji,
    totalXP: u.totalXP,
    currentStreak: u.currentStreak,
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
    customLevels: db.customLevels || [],
    customQuestions: db.customQuestions || [],
    badges: db.badges || INITIAL_BADGES,
    contentReports: db.contentReports || [],
  };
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
    difficulty: langPayload.difficulty || 'Beginner',
    unitsCount: 1,
    levelsCount: 10,
    exercisesCount: 100,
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
    category: badgePayload.category || 'progression',
    conditionType: badgePayload.conditionType || 'levels_completed',
    conditionValue:
      badgePayload.conditionType === 'specific_level'
        ? String(badgePayload.conditionValue)
        : Number(badgePayload.conditionValue) || 1,
    bonusXP: Math.max(0, Number(badgePayload.bonusXP) || 25),
    availableInRelease: true,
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
