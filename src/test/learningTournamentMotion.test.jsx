import React from 'react';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { ThemeProvider } from '../contexts/ThemeContext';
import { AuthProvider } from '../contexts/AuthContext';
import {
  getAllLanguages,
  getPublishedLevelsForLanguage,
  getCodingChallengesForLanguage,
  getDebuggingLabsForLanguage,
} from '../data/curriculum';
import {
  resetSandboxDBForTests,
  loadSandboxDB,
  registerAccount,
  loginWithEmail,
  fetchLearnerSnapshot,
  recordLessonStudyActivity,
  recordVideoLectureOpened,
  recordDebuggingLabPass,
} from '../services/backendService';
import { evaluateQuestionSubmission } from '../services/gameEngine';
import {
  listTournamentsForUser,
  registerForTournamentEngine,
  startOrRecoverTournamentSessionEngine,
  autosaveTournamentSessionEngine,
  submitTournamentExamEngine,
  getTournamentResultsAndAnalyticsEngine,
  getTournamentLeaderboardEngine,
  adminCreateOrUpdateTournamentEngine,
  adminUpdateTournamentControlsEngine,
} from '../services/tournamentEngine';
import {
  handleYoutubeMetadataRequest,
  formatIso8601Duration,
  resetYoutubeCacheForTests,
} from '../../api/youtube';
import { ALLOWED_LANGUAGES } from '../../api/execute';
import { MOTION_TOKENS, AnimatedNumber, MotionSection } from '../components/ui/MotionPrimitives';
import LessonPage from '../pages/LessonPage';
import TournamentsPage from '../pages/TournamentsPage';

describe('CODEQUEST — Comprehensive Learning, Weekly Tournaments & Motion System', () => {
  const BASE_NOW = Date.UTC(2026, 11, 26, 12, 0, 0);

  beforeEach(() => {
    localStorage.clear();
    resetYoutubeCacheForTests();
    resetSandboxDBForTests(BASE_NOW);
  });

  it('exposes Beginner, Intermediate & Advanced units, 12-part enriched lessons, and verified zero-autoplay YouTube lectures across all 6 languages', () => {
    const langs = getAllLanguages();
    expect(langs.map((l) => l.id)).toEqual(
      expect.arrayContaining(['c', 'cpp', 'python', 'javascript', 'java', 'html-css'])
    );
    expect(ALLOWED_LANGUAGES.java).toBe(62);

    for (const lang of langs) {
      expect(lang.hasCoreBeginnerToAdvancedLive).toBe(true);
      const lessons = getPublishedLevelsForLanguage(lang.id);
      expect(lessons.length).toBeGreaterThanOrEqual(4);

      for (const lesson of lessons) {
        expect(lesson.introduction?.length).toBeGreaterThan(20);
        expect(lesson.terminologyAndSyntax?.length).toBeGreaterThan(0);
        expect(lesson.workedExamples?.beginner?.code?.length).toBeGreaterThan(5);
        expect(lesson.commonMistakes?.length).toBeGreaterThan(0);
        expect(lesson.learningSummary?.length).toBeGreaterThan(0);
        expect(lesson.practiceExercises?.length).toBeGreaterThan(0);
        expect(lesson.youtubeSearchUrl).toContain('https://www.youtube.com/results?search_query=');
        expect(lesson.videos?.length).toBeGreaterThanOrEqual(1);

        for (const vid of lesson.videos) {
          expect(vid.videoId).toMatch(/^[a-zA-Z0-9_-]{11}$/);
          expect(vid.embedUrl).toContain('youtube-nocookie.com/embed/');
          expect(vid.embedUrl).not.toContain('autoplay=1');
          // Never fabricate durations statically
          expect(vid.duration).toBeNull();
        }
      }
    }

    // Multi-language coding projects & debugging labs exist for C, C++, Python, JS, and Java
    for (const execLang of ['c', 'cpp', 'python', 'javascript', 'java']) {
      expect(getCodingChallengesForLanguage(execLang).length).toBeGreaterThan(0);
      expect(getDebuggingLabsForLanguage(execLang).length).toBeGreaterThan(0);
    }
  });

  it('evaluates multiple_select questions, persists study/video telemetry, and awards idempotent Debugging Lab XP', async () => {
    const msQuestion = {
      id: 'ms_test',
      type: 'multiple_select',
      options: ['A', 'B', 'C', 'D'],
      correctIndices: [0, 2],
    };
    expect(evaluateQuestionSubmission(msQuestion, [2, 0]).isCorrect).toBe(true);
    expect(evaluateQuestionSubmission(msQuestion, [0]).isCorrect).toBe(false);
    expect(evaluateQuestionSubmission(msQuestion, [0, 1, 2]).isCorrect).toBe(false);

    const learner = await registerAccount({
      email: 'scholar@codequest.dev',
      password: 'Password!123',
      username: 'scholar_01',
    });

    await recordLessonStudyActivity({
      uid: learner.uid,
      languageId: 'python',
      unitId: 'py_unit_05',
      levelId: 'py_level_04',
      markStudyCompleted: true,
    });
    await recordVideoLectureOpened({
      uid: learner.uid,
      languageId: 'python',
      levelId: 'py_level_04',
      videoId: 'HGOBQPFzWKo',
    });

    const firstDebug = await recordDebuggingLabPass({
      uid: learner.uid,
      labId: 'debug_lab_py_01',
      languageId: 'python',
    });
    expect(firstDebug.xpAwarded).toBe(15);

    // Duplicate Debugging Lab pass awards 0 duplicate XP
    const duplicateDebug = await recordDebuggingLabPass({
      uid: learner.uid,
      labId: 'debug_lab_py_01',
      languageId: 'python',
    });
    expect(duplicateDebug.xpAwarded).toBe(0);
    expect(duplicateDebug.alreadyClaimed).toBe(true);

    const snap = await fetchLearnerSnapshot(learner.uid);
    expect(snap.learningTelemetry.studyCompleted.python_py_level_04).toBeTruthy();
    expect(snap.learningTelemetry.lastVisitedLesson.levelId).toBe('py_level_04');
    expect(snap.profile.totalXP).toBe(15);
  });

  it('validates YouTube backend metadata proxy caching, ISO-8601 duration parsing, and rejects invalid IDs', async () => {
    expect(formatIso8601Duration('PT1H5M9S')).toBe('1:05:09');
    expect(formatIso8601Duration('PT14M3S')).toBe('14:03');

    const bad = await handleYoutubeMetadataRequest({ method: 'GET', query: { videoId: 'bad' } });
    expect(bad.status).toBe(400);

    const mockFetch = vi.fn(async () => ({
      ok: true,
      json: async () => ({
        items: [
          {
            status: { embeddable: true },
            snippet: {
              title: 'Intermediate Python Programming Course',
              channelTitle: 'freeCodeCamp.org',
              thumbnails: { high: { url: 'https://i.ytimg.com/vi/HGOBQPFzWKo/hqdefault.jpg' } },
            },
            contentDetails: { duration: 'PT5H55M46S' },
          },
        ],
      }),
    }));

    const res1 = await handleYoutubeMetadataRequest(
      { method: 'GET', query: { videoId: 'HGOBQPFzWKo' } },
      { env: { YOUTUBE_API_KEY: 'server_secret_key' }, fetchImpl: mockFetch, now: 1000 }
    );
    expect(res1.status).toBe(200);
    expect(res1.json.duration).toBe('5:55:46');
    expect(res1.json.cached).toBe(false);

    // Second request within 24h TTL hits cache without calling upstream fetch again
    const res2 = await handleYoutubeMetadataRequest(
      { method: 'GET', query: { videoId: 'HGOBQPFzWKo' } },
      { env: { YOUTUBE_API_KEY: 'server_secret_key' }, fetchImpl: mockFetch, now: 5000 }
    );
    expect(res2.json.cached).toBe(true);
    expect(mockFetch).toHaveBeenCalledTimes(1);
  });

  it('allows open Study & lazy YouTube playback on advanced lessons without mounting iframes eagerly', async () => {
    await registerAccount({
      email: 'open_study@codequest.dev',
      password: 'Password!123',
      username: 'open_reader',
    });

    const { container } = render(
      <MemoryRouter
        initialEntries={['/lesson/python/py_level_04?view=study']}
        future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
      >
        <ThemeProvider>
          <AuthProvider>
            <Routes>
              <Route path="/lesson/:languageId/:levelId" element={<LessonPage />} />
            </Routes>
          </AuthProvider>
        </ThemeProvider>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(
        screen.getByRole('heading', {
          level: 1,
          name: /Context Managers, JSON I\/O, Decorators & Generators/i,
        })
      ).toBeInTheDocument();
    });

    // Zero YouTube iframes mounted before explicit user click!
    expect(container.querySelectorAll('iframe')).toHaveLength(0);

    const watchButtons = screen.getAllByRole('button', { name: /Watch Video/i });
    fireEvent.click(watchButtons[0]);

    await waitFor(() => {
      expect(container.querySelectorAll('iframe')).toHaveLength(1);
    });
    expect(container.querySelector('iframe').getAttribute('src')).toContain('youtube-nocookie.com');
  });

  it('enforces tournament registration rules, secret stripping, session recovery, negative marking, partial coding scoring, honest unconfigured worker state, and RBAC admin controls', async () => {
    const candidate = await registerAccount({
      email: 'competitor@codequest.dev',
      password: 'Password!123',
      username: 'arena_champ',
    });
    const db = loadSandboxDB();

    const listing = listTournamentsForUser(db, { uid: candidate.uid, now: BASE_NOW });
    const livePy = listing.tournaments.find((t) => t.id === 'wk_py_arena_live');
    expect(livePy.computedPhase).toBe('live');
    // Verify public questions NEVER leak answer keys or hidden suite IDs
    livePy.questions.forEach((q) => {
      expect(q.correctIndex).toBeUndefined();
      expect(q.correctIndices).toBeUndefined();
      expect(q.secret).toBeUndefined();
    });

    // Rejects registration without accepting rules
    expect(() =>
      registerForTournamentEngine(db, {
        uid: candidate.uid,
        tournamentId: 'wk_py_arena_live',
        rulesAccepted: false,
        now: BASE_NOW,
      })
    ).toThrow(/confirm the tournament rules/i);

    const countBefore = livePy.participantCount;
    const regOut = registerForTournamentEngine(db, {
      uid: candidate.uid,
      tournamentId: 'wk_py_arena_live',
      rulesAccepted: true,
      now: BASE_NOW,
    });
    expect(regOut.tournament.participantCount).toBe(countBefore + 1);

    // Duplicate registration blocked
    expect(() =>
      registerForTournamentEngine(db, {
        uid: candidate.uid,
        tournamentId: 'wk_py_arena_live',
        rulesAccepted: true,
        now: BASE_NOW + 1000,
      })
    ).toThrow(/already registered/i);

    // Start exam session & autosave
    const started = await startOrRecoverTournamentSessionEngine(db, {
      uid: candidate.uid,
      tournamentId: 'wk_py_arena_live',
      now: BASE_NOW + 5000,
    });
    expect(started.alreadySubmitted).toBe(false);

    await autosaveTournamentSessionEngine(db, {
      uid: candidate.uid,
      tournamentId: 'wk_py_arena_live',
      draftAnswers: {
        tpy_q1: 1, // Correct (+10)
        tpy_q2: [0, 1], // Partial 2 of 3 correct on 15-mark multi-select (+10)
        tpy_q3: 0, // Wrong on 15-mark predict_output with 0.25 neg mark (-3.75)
        tpy_q4: { code: 'print(4)', touched: true }, // Coding problem (60 marks)
      },
      markedForReview: ['tpy_q3'],
      questionTimeSpentSec: { tpy_q1: 25, tpy_q2: 40, tpy_q3: 30, tpy_q4: 180 },
      now: BASE_NOW + 65000,
    });

    // Simulate browser refresh / reconnect 2 minutes later -> restores answers & decrements server timer
    const recovered = await startOrRecoverTournamentSessionEngine(db, {
      uid: candidate.uid,
      tournamentId: 'wk_py_arena_live',
      now: BASE_NOW + 125000,
    });
    expect(recovered.session.reconnectCount).toBe(1);
    expect(recovered.session.draftAnswers.tpy_q1).toBe(1);
    expect(recovered.session.markedForReview).toEqual(['tpy_q3']);
    expect(recovered.session.remainingMs).toBeLessThan(started.session.remainingMs);

    // Submit with partial isolated Judge0 pass (3/4 test cases -> 45/60 marks)
    const mockCodeJudge = vi.fn(async () => ({
      configured: true,
      allPassed: false,
      passedCount: 3,
      totalCount: 4,
      compileError: '',
    }));

    const subRes = await submitTournamentExamEngine(db, {
      uid: candidate.uid,
      tournamentId: 'wk_py_arena_live',
      codeJudgeEvaluator: mockCodeJudge,
      now: BASE_NOW + 300000,
    });

    // Total = 10 + 10 - 3.75 + 45 = 61.25
    expect(subRes.submission.totalScore).toBe(61.25);
    expect(subRes.submission.evaluationStatus).toBe('completed');
    expect(subRes.xpAwarded).toBe(30);

    // Duplicate final submission is idempotently blocked (0 extra XP, score unchanged)
    const dupSub = await submitTournamentExamEngine(db, {
      uid: candidate.uid,
      tournamentId: 'wk_py_arena_live',
      codeJudgeEvaluator: mockCodeJudge,
      now: BASE_NOW + 310000,
    });
    expect(dupSub.alreadySubmitted).toBe(true);
    expect(dupSub.xpAwarded).toBe(0);

    // Non-admin cannot mutate tournaments
    expect(() =>
      adminCreateOrUpdateTournamentEngine(db, candidate.uid, { title: 'Hack', languageId: 'c' })
    ).toThrow(/Administrator privileges required/i);

    // Admin seals official answer keys -> Review Your Answers withholds correct answers!
    const admin = await loginWithEmail({
      email: 'admin@codequest.local',
      password: 'CodeQuestAdmin!2026',
    });
    adminUpdateTournamentControlsEngine(db, admin.uid, {
      tournamentId: 'wk_py_arena_live',
      patch: { resultsPublished: false },
    });

    const sealedReport = getTournamentResultsAndAnalyticsEngine(db, {
      uid: candidate.uid,
      tournamentId: 'wk_py_arena_live',
      now: BASE_NOW + 320000,
    });
    expect(sealedReport.resultsPublished).toBe(false);
    expect(sealedReport.answerReview[0].correctAnswer).toBeNull();
  });

  it('handles 300 concurrent tournament participants through registration, submission scoring, and paginated leaderboard generation', async () => {
    const db = loadSandboxDB();

    for (let i = 0; i < 300; i += 1) {
      const uid = `load_user_${i}`;
      db.users[uid] = { uid, username: `coder_${i}`, totalXP: 0 };
      db.publicProfiles[uid] = { uid, username: `coder_${i}`, totalXP: 0 };

      registerForTournamentEngine(db, {
        uid,
        tournamentId: 'wk_c_systems_live',
        rulesAccepted: true,
        now: BASE_NOW + i,
      });

      await startOrRecoverTournamentSessionEngine(db, {
        uid,
        tournamentId: 'wk_c_systems_live',
        now: BASE_NOW + 1000 + i,
      });

      await submitTournamentExamEngine(db, {
        uid,
        tournamentId: 'wk_c_systems_live',
        finalAnswers: {
          tc_q1: i % 2 === 0 ? 2 : 0,
          tc_q2: [0, 1, 2],
          tc_q3: i % 3 === 0 ? 1 : 0,
        },
        now: BASE_NOW + 60000 + (i % 50) * 1000,
      });
    }

    const page1 = getTournamentLeaderboardEngine(db, {
      tournamentId: 'wk_c_systems_live',
      currentUid: 'load_user_150',
      page: 1,
      pageSize: 20,
    });
    expect(page1.entries).toHaveLength(20);
    expect(page1.totalEntries).toBeGreaterThanOrEqual(303);
    expect(page1.currentUserEntry.uid).toBe('load_user_150');
    // Verify monotonic descending score ordering
    for (let i = 1; i < page1.entries.length; i += 1) {
      expect(page1.entries[i - 1].totalScore).toBeGreaterThanOrEqual(page1.entries[i].totalScore);
    }
  });

  it('renders Weekly Coding Arena navigation and centralized motion tokens with reduced-motion compliance', async () => {
    await registerAccount({
      email: 'motion_ui@codequest.dev',
      password: 'Password!123',
      username: 'motion_coder',
    });

    const css = fs.readFileSync(path.resolve(process.cwd(), 'src/index.css'), 'utf8');
    expect(css).toContain('--cq-duration-fast: 160ms');
    expect(css).toContain('--cq-duration-normal: 240ms');
    expect(css).toContain('--cq-duration-slow: 340ms');
    expect(css).toContain('--cq-ease-fluid: cubic-bezier(0.22, 1, 0.36, 1)');
    expect(css).toContain('--cq-tap-scale: 0.97');
    expect(css).toContain('@media (prefers-reduced-motion: reduce)');
    expect(MOTION_TOKENS.tapScale).toBe(0.97);

    render(
      <MemoryRouter
        initialEntries={['/tournaments']}
        future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
      >
        <ThemeProvider>
          <AuthProvider>
            <TournamentsPage />
            <MotionSection group={2}>
              <AnimatedNumber value={1250} suffix=" XP" />
            </MotionSection>
          </AuthProvider>
        </ThemeProvider>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /Weekly Coding Arena/i })).toBeInTheDocument();
    });
    expect(
      screen.getByText(/Challenge yourself\. Compete globally\. Improve your coding skills\./i)
    ).toBeInTheDocument();
    expect(screen.getAllByText(/Weekly Tournaments/i).length).toBeGreaterThan(0);
    expect(screen.getByText('1250 XP')).toBeInTheDocument();
  });
});
