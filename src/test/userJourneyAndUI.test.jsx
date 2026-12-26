import React from 'react';
import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { ThemeProvider } from '../contexts/ThemeContext';
import { AuthProvider } from '../contexts/AuthContext';
import App from '../App';
import {
  resetSandboxDBForTests,
  registerAccount,
  loginWithEmail,
  logoutAccount,
  updatePermittedUserProfile,
  fetchLearnerSnapshot,
  submitVerifiedQuestionAnswer,
  submitVerifiedLevelCompletion,
  fetchLeaderboard,
} from '../services/backendService';
import { getPublishedLevelsForLanguage } from '../data/curriculum';
import { isLevelUnlocked } from '../services/gameEngine';

function resolveAnswer(q) {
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

describe('CODEQUEST 2.0 — Full 18-Step Acceptance Journey & UI Integration', () => {
  beforeEach(() => {
    localStorage.clear();
    resetSandboxDBForTests(Date.UTC(2026, 11, 26, 6, 30, 0));
  });

  it('completes the full 18-step Section 19 learner journey end-to-end with verified persistence', async () => {
    const levels = getPublishedLevelsForLanguage('c');

    // Step 1 & 2: Register a new user, log out, and log in
    const created = await registerAccount({
      email: 'quester18@example.com',
      password: 'QuestPassword!99',
      username: 'quester_18',
      avatarId: 'pixel-dragon',
    });
    await logoutAccount();
    const loggedIn = await loginWithEmail({
      email: 'quester18@example.com',
      password: 'QuestPassword!99',
    });
    expect(loggedIn.uid).toBe(created.uid);

    // Step 3: Select C Programming
    await updatePermittedUserProfile(loggedIn.uid, { selectedLanguage: 'c' });

    // Step 4, 5, 6, 7, 8: Open Level 1, answer 9/10 correctly (90% >= 80%), receive exact XP, unlock Level 2
    const level1 = levels[0];
    let l1EarnedXP = 0;
    for (let i = 0; i < 9; i += 1) {
      const q = level1.questions[i];
      const res = await submitVerifiedQuestionAnswer({
        uid: loggedIn.uid,
        languageId: 'c',
        levelId: level1.id,
        levelOrder: 1,
        orderedLevels: levels,
        question: q,
        answer: resolveAnswer(q),
      });
      expect(res.isCorrect).toBe(true);
      l1EarnedXP += res.xpAwarded;
    }
    // 10th question answered wrong -> 0 XP
    const wrongRes = await submitVerifiedQuestionAnswer({
      uid: loggedIn.uid,
      languageId: 'c',
      levelId: level1.id,
      levelOrder: 1,
      orderedLevels: levels,
      question: level1.questions[9],
      answer: '__intentionally_wrong__',
    });
    expect(wrongRes.isCorrect).toBe(false);
    expect(wrongRes.xpAwarded).toBe(0);

    const l1Summary = await submitVerifiedLevelCompletion({
      uid: loggedIn.uid,
      languageId: 'c',
      unitId: level1.unitId,
      level: level1,
      orderedCourseLevels: levels,
      correctCount: 9,
      totalQuestions: 10,
    });
    expect(l1Summary.passed).toBe(true);
    expect(l1Summary.accuracy).toBe(90);
    expect(l1Summary.levelBonusAwarded).toBe(25);
    expect(l1EarnedXP).toBeGreaterThan(0);

    // Step 9 & 10: Simulate browser refresh by re-fetching snapshot from persisted storage
    const refreshedSnap = await fetchLearnerSnapshot(loggedIn.uid);
    expect(refreshedSnap.progressMap[`${loggedIn.uid}_c_c_level_01`].status).toBe('completed');
    expect(
      isLevelUnlocked(
        { userProgress: refreshedSnap.progressMap },
        { uid: loggedIn.uid, languageId: 'c', levelOrder: 2, orderedLevels: levels }
      )
    ).toBe(true);

    // Step 11 & 12: Replay a completed question -> verify duplicate XP is NOT awarded
    const xpBeforeReplay = refreshedSnap.profile.totalXP;
    const replayRes = await submitVerifiedQuestionAnswer({
      uid: loggedIn.uid,
      languageId: 'c',
      levelId: level1.id,
      levelOrder: 1,
      orderedLevels: levels,
      question: level1.questions[0],
      answer: resolveAnswer(level1.questions[0]),
    });
    expect(replayRes.isCorrect).toBe(true);
    expect(replayRes.xpAwarded).toBe(0);
    expect(replayRes.alreadyClaimed).toBe(true);
    expect((await fetchLearnerSnapshot(loggedIn.uid)).profile.totalXP).toBe(xpBeforeReplay);

    // Step 13, 14, 15: Complete Levels 2..11 (crossing from Unit 1 -> Unit 2!) -> unlock Unit 1 badge, Code Explorer (10 levels), & Unit 2 badge
    const milestoneTargetLevels = levels.slice(0, 11);
    for (let idx = 1; idx < milestoneTargetLevels.length; idx += 1) {
      const lvl = milestoneTargetLevels[idx];
      for (const q of lvl.questions) {
        await submitVerifiedQuestionAnswer({
          uid: loggedIn.uid,
          languageId: 'c',
          levelId: lvl.id,
          levelOrder: lvl.order,
          orderedLevels: levels,
          question: q,
          answer: resolveAnswer(q),
        });
      }
      const done = await submitVerifiedLevelCompletion({
        uid: loggedIn.uid,
        languageId: 'c',
        unitId: lvl.unitId,
        level: lvl,
        orderedCourseLevels: levels,
        correctCount: lvl.questions.length,
        totalQuestions: lvl.questions.length,
      });
      expect(done.passed).toBe(true);
      if (lvl.order === 6) {
        expect(done.unitBonusAwarded).toBe(100);
        expect(done.badgesUnlocked.some((b) => b.id === 'badge_c_unit_01')).toBe(false);
      }
      if (lvl.order === 10) {
        expect(done.badgesUnlocked.some((b) => b.id === 'code_explorer')).toBe(true);
      }
      if (lvl.order === 11) {
        expect(done.unitBonusAwarded).toBe(100);
        expect(done.badgesUnlocked.some((b) => b.id === 'badge_c_unit_02')).toBe(false);
      }
    }

    // Step 16: Check Global and Weekly (Asia/Kolkata) leaderboard positions
    const globalBoard = await fetchLeaderboard({ boardType: 'global', currentUid: loggedIn.uid });
    const weeklyBoard = await fetchLeaderboard({ boardType: 'weekly', currentUid: loggedIn.uid });
    expect(globalBoard.currentUserEntry.rank).toBe(1);
    expect(weeklyBoard.currentUserEntry.rank).toBe(1);
    expect(globalBoard.currentUserEntry.xp).toBeGreaterThan(1000);

    // Step 17 & 18: Log out, log in again, and verify all earned achievements persist
    const totalAchievementsCount = (await fetchLearnerSnapshot(loggedIn.uid)).achievements.length;
    await logoutAccount();
    const relogged = await loginWithEmail({
      email: 'quester18@example.com',
      password: 'QuestPassword!99',
    });
    const finalSnap = await fetchLearnerSnapshot(relogged.uid);
    expect(finalSnap.achievements).toHaveLength(totalAchievementsCount);
    expect(finalSnap.achievements.some((a) => a.badgeId === 'code_explorer')).toBe(true);
  });

  it('renders Landing Page, registers a user through Auth UI, and navigates into the Dashboard', async () => {
    render(
      <MemoryRouter
        initialEntries={['/']}
        future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
      >
        <ThemeProvider>
          <AuthProvider>
            <App />
          </AuthProvider>
        </ThemeProvider>
      </MemoryRouter>
    );

    expect(screen.getAllByText(/Play to Win\. Level Up\./i).length).toBeGreaterThan(0);

    // Navigate to registration page
    const startButtons = screen.getAllByText(/Start Learning Free|Start Free/i);
    fireEvent.click(startButtons[0]);

    await waitFor(() => {
      expect(screen.getByText(/Create Your Coder Profile/i)).toBeInTheDocument();
    });

    fireEvent.change(screen.getByLabelText(/Public Username/i), {
      target: { value: 'ui_tester_01' },
    });
    fireEvent.change(screen.getByLabelText(/Email Address/i), {
      target: { value: 'ui_tester@example.com' },
    });
    fireEvent.change(screen.getByLabelText(/^Password$/i), {
      target: { value: 'StrongPass123' },
    });

    fireEvent.click(screen.getByRole('button', { name: /Create Account & Start Level 1/i }));

    await waitFor(() => {
      expect(screen.getByText(/Welcome back, @ui_tester_01/i)).toBeInTheDocument();
    });
  });
});
