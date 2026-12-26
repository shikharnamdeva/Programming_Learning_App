/**
 * Client/Backend Tournament Service with Resilient Offline Autosave Recovery
 * Integrates `tournamentEngine` with Local Sandbox / Firebase Cloud Functions and isolated Judge0 execution.
 */

import { httpsCallable } from 'firebase/functions';
import { isFirebaseConfigured, firebaseFunctions } from '../lib/firebase';
import { loadSandboxDB, saveSandboxDB } from './backendService';
import { submitChallengeOnTrustedBackend } from './codeExecutionService';
import {
  listTournamentsForUser,
  registerForTournamentEngine,
  startOrRecoverTournamentSessionEngine,
  autosaveTournamentSessionEngine,
  submitTournamentExamEngine,
  evaluateQueuedSubmission,
  getTournamentResultsAndAnalyticsEngine,
  getTournamentLeaderboardEngine,
  getUserTournamentHistoryEngine,
  adminCreateOrUpdateTournamentEngine,
  adminAddTournamentQuestionEngine,
  adminUpdateTournamentControlsEngine,
  fetchAdminTournamentAnalyticsEngine,
} from './tournamentEngine';

const OFFLINE_BUFFER_PREFIX = 'codequest_exam_offline_buf_';

function getOfflineBufferKey(uid, tournamentId) {
  return `${OFFLINE_BUFFER_PREFIX}${tournamentId}_${uid}`;
}

export function saveOfflineExamBackup(uid, tournamentId, payload) {
  try {
    if (!uid || !tournamentId) return;
    localStorage.setItem(
      getOfflineBufferKey(uid, tournamentId),
      JSON.stringify({ ...payload, bufferedAt: Date.now() })
    );
  } catch {
    // Non-fatal quota guard
  }
}

export function readOfflineExamBackup(uid, tournamentId) {
  try {
    const raw = localStorage.getItem(getOfflineBufferKey(uid, tournamentId));
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function clearOfflineExamBackup(uid, tournamentId) {
  try {
    localStorage.removeItem(getOfflineBufferKey(uid, tournamentId));
  } catch {
    // Non-fatal
  }
}

export async function fetchTournamentsHub({ uid = null, languageFilter = 'all' } = {}) {
  if (isFirebaseConfigured && firebaseFunctions) {
    try {
      const fn = httpsCallable(firebaseFunctions, 'tournamentAction');
      const res = await fn({ action: 'list', languageFilter });
      return res.data;
    } catch {
      // Fall through to local verified engine if Cloud Function not yet deployed
    }
  }
  const db = loadSandboxDB();
  const out = listTournamentsForUser(db, { uid, languageFilter, now: Date.now() });
  saveSandboxDB(db);
  return out;
}

export async function registerForTournament({ uid, tournamentId, rulesAccepted }) {
  const db = loadSandboxDB();
  const out = registerForTournamentEngine(db, {
    uid,
    tournamentId,
    rulesAccepted,
    now: Date.now(),
  });
  saveSandboxDB(db);
  return out;
}

export async function startOrRecoverTournamentExam({ uid, tournamentId }) {
  const db = loadSandboxDB();
  const out = await startOrRecoverTournamentSessionEngine(db, {
    uid,
    tournamentId,
    codeJudgeEvaluator: submitChallengeOnTrustedBackend,
    now: Date.now(),
  });

  // Merge any newer offline-buffered answers recovered after a network drop!
  if (!out.alreadySubmitted && out.session) {
    const offline = readOfflineExamBackup(uid, tournamentId);
    if (offline && Number(offline.bufferedAt) > Number(out.session.lastAutosavedAtMs || 0)) {
      const merged = await autosaveTournamentSessionEngine(db, {
        uid,
        tournamentId,
        draftAnswers: offline.draftAnswers || {},
        markedForReview: offline.markedForReview || [],
        questionTimeSpentSec: offline.questionTimeSpentSec || {},
        codeJudgeEvaluator: submitChallengeOnTrustedBackend,
        now: Date.now(),
      });
      if (!merged.alreadySubmitted) {
        out.session.draftAnswers = {
          ...(out.session.draftAnswers || {}),
          ...(offline.draftAnswers || {}),
        };
        out.session.markedForReview = offline.markedForReview || out.session.markedForReview;
      }
      clearOfflineExamBackup(uid, tournamentId);
    }
  }

  saveSandboxDB(db);
  return out;
}

export async function autosaveTournamentExam({
  uid,
  tournamentId,
  draftAnswers,
  markedForReview,
  questionTimeSpentSec,
}) {
  // Always stage locally first so sudden network drops never lose keystrokes
  saveOfflineExamBackup(uid, tournamentId, {
    draftAnswers,
    markedForReview,
    questionTimeSpentSec,
  });

  const db = loadSandboxDB();
  const out = await autosaveTournamentSessionEngine(db, {
    uid,
    tournamentId,
    draftAnswers,
    markedForReview,
    questionTimeSpentSec,
    codeJudgeEvaluator: submitChallengeOnTrustedBackend,
    now: Date.now(),
  });
  saveSandboxDB(db);
  clearOfflineExamBackup(uid, tournamentId);
  return out;
}

export async function submitTournamentExam({
  uid,
  tournamentId,
  finalAnswers,
  questionTimeSpentSec,
  codeJudgeEvaluator = submitChallengeOnTrustedBackend,
}) {
  const db = loadSandboxDB();
  const out = await submitTournamentExamEngine(db, {
    uid,
    tournamentId,
    finalAnswers,
    questionTimeSpentSec,
    codeJudgeEvaluator,
    now: Date.now(),
  });
  saveSandboxDB(db);
  clearOfflineExamBackup(uid, tournamentId);
  return out;
}

export async function retryPendingTournamentEvaluation({ uid, tournamentId }) {
  const db = loadSandboxDB();
  const subKey = `sub_${tournamentId}_${uid}`;
  const out = await evaluateQueuedSubmission(db, {
    submissionId: subKey,
    codeJudgeEvaluator: submitChallengeOnTrustedBackend,
    now: Date.now(),
  });
  saveSandboxDB(db);
  return out;
}

export async function fetchTournamentResults({ uid, tournamentId }) {
  const db = loadSandboxDB();
  const out = getTournamentResultsAndAnalyticsEngine(db, {
    uid,
    tournamentId,
    now: Date.now(),
  });
  saveSandboxDB(db);
  return out;
}

export async function fetchTournamentLeaderboard({
  tournamentId,
  currentUid = null,
  page = 1,
  pageSize = 15,
}) {
  const db = loadSandboxDB();
  const out = getTournamentLeaderboardEngine(db, {
    tournamentId,
    currentUid,
    page,
    pageSize,
    now: Date.now(),
  });
  saveSandboxDB(db);
  return out;
}

export async function fetchMyTournamentHistory(uid) {
  const db = loadSandboxDB();
  const out = getUserTournamentHistoryEngine(db, { uid, now: Date.now() });
  saveSandboxDB(db);
  return out;
}

export async function adminUpsertTournament(adminUid, payload) {
  const db = loadSandboxDB();
  const out = adminCreateOrUpdateTournamentEngine(db, adminUid, payload, Date.now());
  saveSandboxDB(db);
  return out;
}

export async function adminAddTournamentQuestion(adminUid, payload) {
  const db = loadSandboxDB();
  const out = adminAddTournamentQuestionEngine(db, adminUid, payload, Date.now());
  saveSandboxDB(db);
  return out;
}

export async function adminUpdateTournamentControls(adminUid, payload) {
  const db = loadSandboxDB();
  const out = adminUpdateTournamentControlsEngine(db, adminUid, payload, Date.now());
  saveSandboxDB(db);
  return out;
}

export async function fetchAdminTournamentAnalytics(adminUid) {
  const db = loadSandboxDB();
  const out = fetchAdminTournamentAnalyticsEngine(db, adminUid, Date.now());
  saveSandboxDB(db);
  return out;
}
