import { describe, it, expect, beforeEach } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import {
  resetSandboxDBForTests,
  registerAccount,
  loginWithEmail,
  updatePermittedUserProfile,
  fetchLearnerSnapshot,
  fetchAdminOverview,
  adminCreateCustomQuestion,
  adminUpsertBadge,
} from '../services/backendService';
import { getLevelsForUnit } from '../data/curriculum';

describe('CODEQUEST 2.0 — Security, Anti-Tamper XP Protection & RBAC Admin Authorization', () => {
  beforeEach(() => {
    localStorage.clear();
    resetSandboxDBForTests();
  });

  it('prevents users from manipulating totalXP, streaks, or admin roles via profile updates', async () => {
    const attacker = await registerAccount({
      email: 'attacker@example.com',
      password: 'Password123!',
      username: 'sneaky_user',
    });

    // Attempt privilege escalation and XP tampering through updatePermittedUserProfile
    await updatePermittedUserProfile(attacker.uid, {
      username: 'sneaky_renamed',
      totalXP: 999999,
      currentStreak: 365,
      longestStreak: 365,
      isAdmin: true,
      role: 'admin',
    });

    const snap = await fetchLearnerSnapshot(attacker.uid);
    expect(snap.profile.username).toBe('sneaky_renamed');
    expect(snap.profile.totalXP).toBe(0);
    expect(snap.profile.currentStreak).toBe(0);
    expect(snap.profile.isAdmin).toBeUndefined();

    // Non-admin learner must be rejected by server/service RBAC check on admin endpoints
    await expect(fetchAdminOverview(attacker.uid)).rejects.toThrow(/Administrator privileges required/i);
    await expect(
      adminCreateCustomQuestion(attacker.uid, {
        levelId: 'c_level_01',
        prompt: 'Fake question',
        explanation: 'Fake',
      })
    ).rejects.toThrow(/Administrator privileges required/i);
  });

  it('allows server-verified Admin claim holder to publish verified curriculum exercises and badges', async () => {
    const adminUser = await loginWithEmail({
      email: 'admin@codequest.local',
      password: 'CodeQuestAdmin!2026',
    });
    expect(adminUser.isAdmin).toBe(true);

    const overview = await fetchAdminOverview(adminUser.uid);
    expect(overview.users.length).toBeGreaterThan(0);

    const createdQ = await adminCreateCustomQuestion(adminUser.uid, {
      levelId: 'c_level_01',
      type: 'mcq',
      difficulty: 'easy',
      prompt: 'Which extension is standard for C source files?',
      options: ['.py', '.c', '.java', '.rs'],
      correctIndex: 1,
      hint: 'Single lowercase letter c.',
      explanation: '.c is the standard extension for C source code files.',
    });
    expect(createdQ.id).toMatch(/^custom_q_/);

    const level1 = getLevelsForUnit('c', 'c_unit_01')[0];
    expect(level1.questions.some((q) => q.id === createdQ.id)).toBe(true);

    const badge = await adminUpsertBadge(adminUser.uid, {
      id: 'early_bird',
      name: 'Early Bird',
      description: 'Complete 2 levels.',
      conditionType: 'levels_completed',
      conditionValue: 2,
      bonusXP: 20,
    });
    expect(badge.id).toBe('early_bird');
  });

  it('enforces client write-locks on xpTransactions, userProgress, and userAchievements in firestore.rules', () => {
    const rulesPath = path.resolve(process.cwd(), 'firestore.rules');
    const rules = fs.readFileSync(rulesPath, 'utf8');

    expect(rules).toContain('request.auth.token.admin == true');
    expect(rules).toContain('match /xpTransactions/{transactionId}');
    expect(rules).toContain('match /userProgress/{progressId}');
    expect(rules).toContain('match /userAchievements/{achievementId}');
    // Ensure client cannot alter totalXP during user profile update
    expect(rules).toContain('request.resource.data.totalXP == resource.data.totalXP');
  });
});
