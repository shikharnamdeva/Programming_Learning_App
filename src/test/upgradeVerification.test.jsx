import React from 'react';
import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { ThemeProvider } from '../contexts/ThemeContext';
import { AuthProvider } from '../contexts/AuthContext';
import AuthPage from '../pages/AuthPage';
import AchievementsPage from '../pages/AchievementsPage';
import CodingPlaygroundPage from '../pages/CodingPlaygroundPage';
import {
  buildOneCompilerEmbedUrl,
  ONECOMPILER_LANGUAGE_CONFIG,
} from '../components/compiler/EmbeddedCompiler';
import { buildBalancedAssessmentPool } from '../data/curriculum/quizBankBuilder';
import { getAllLanguages, getCompleteBadgeCatalog, isUnitBadge } from '../data/curriculum';
import { listTournamentsForUser } from '../services/tournamentEngine';
import { evaluateAndUnlockBadges } from '../services/gameEngine';
import { loadSandboxDB, resetSandboxDBForTests, registerAccount } from '../services/backendService';

describe('CODEQUEST — Phase 1..7 Upgrade Verification', () => {
  beforeEach(() => {
    localStorage.clear();
    resetSandboxDBForTests(Date.UTC(2026, 11, 26, 12, 0, 0));
  });

  it('Phase 1: toggles password visibility via accessible eye/eye-off button on login and registration', () => {
    render(
      <MemoryRouter
        initialEntries={['/auth?mode=login']}
        future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
      >
        <ThemeProvider>
          <AuthProvider>
            <AuthPage />
          </AuthProvider>
        </ThemeProvider>
      </MemoryRouter>
    );

    const pwInput = screen.getByLabelText(/^Password$/i);
    expect(pwInput).toHaveAttribute('type', 'password');

    const toggleBtn = screen.getByRole('button', { name: /Show password/i });
    fireEvent.click(toggleBtn);
    expect(pwInput).toHaveAttribute('type', 'text');

    const hideBtn = screen.getByRole('button', { name: /Hide password/i });
    fireEvent.click(hideBtn);
    expect(pwInput).toHaveAttribute('type', 'password');
  });

  it('Phase 2: builds >= 30 unique balanced questions for every language Quiz and every 45-min Tournament with zero leaked answers', () => {
    for (const lang of getAllLanguages()) {
      const pool = buildBalancedAssessmentPool(lang.id, { targetCount: 30, idPrefix: `t_${lang.id}` });
      expect(pool.publicQuestions.length, `${lang.id} quiz < 30 questions`).toBeGreaterThanOrEqual(30);

      const prompts = new Set();
      for (const q of pool.publicQuestions) {
        const norm = q.prompt.trim().toLowerCase();
        expect(prompts.has(norm), `Duplicate quiz prompt in ${lang.id}: ${q.prompt}`).toBe(false);
        prompts.add(norm);
        expect(q.correctIndex).toBeUndefined();
        expect(q.correctIndices).toBeUndefined();
        expect(q.explanation).toBeUndefined();
        expect(pool.secretsById[q.id]).toBeTruthy();
      }
    }

    const db = loadSandboxDB();
    const { tournaments } = listTournamentsForUser(db, { now: Date.UTC(2026, 11, 26, 12, 0, 0) });
    expect(tournaments.length).toBeGreaterThanOrEqual(5);
    for (const t of tournaments) {
      expect(t.durationMinutes).toBe(45);
      expect(t.questionCount, `${t.id} has < 30 questions`).toBeGreaterThanOrEqual(30);
      expect(t.questions.length).toBeGreaterThanOrEqual(30);
      t.questions.forEach((q) => {
        expect(q.correctIndex).toBeUndefined();
        expect(q.correctIndices).toBeUndefined();
        expect(q.explanation).toBeUndefined();
      });
    }
  });

  it('Phase 3: configures official OneCompiler embed URLs for C, C++, Python, Java, JS, and HTML/CSS with zero API keys AND keeps Verify Bug Fix unchanged', async () => {
    for (const id of ['c', 'cpp', 'python', 'java', 'javascript', 'html-css']) {
      expect(ONECOMPILER_LANGUAGE_CONFIG[id]).toBeTruthy();
      const url = buildOneCompilerEmbedUrl(id, 'dark');
      expect(url).toContain(`https://onecompiler.com/embed/${ONECOMPILER_LANGUAGE_CONFIG[id].ocLang}`);
      expect(url).toContain('listenToEvents=true');
      expect(url).toContain('codeChangeEvent=true');
      expect(url).not.toMatch(/api[_-]?key/i);
    }

    await registerAccount({
      email: 'playground@codequest.dev',
      password: 'Password!123',
      username: 'coder_pg',
    });

    render(
      <MemoryRouter
        initialEntries={['/playground?lang=python&tab=challenges']}
        future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
      >
        <ThemeProvider>
          <AuthProvider>
            <CodingPlaygroundPage />
          </AuthProvider>
        </ThemeProvider>
      </MemoryRouter>
    );

    await waitFor(() => {
      const iframe = screen.getByTitle(/CODEQUEST Live Python Online Compiler/i);
      expect(iframe).toHaveAttribute('src', expect.stringContaining('onecompiler.com/embed/python'));
    });

    // Switch to Debugging Lab and verify the EXACT existing "Verify Bug Fix" button remains untouched!
    fireEvent.click(screen.getByRole('button', { name: /Debugging Lab/i }));
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Verify Bug Fix/i })).toBeInTheDocument();
    });
  });

  it('Phase 4: removes all unit badges while awarding cumulative cross-language 10-level milestone badges idempotently', async () => {
    const catalog = getCompleteBadgeCatalog();
    expect(catalog.some((b) => isUnitBadge(b))).toBe(false);

    const db = resetSandboxDBForTests();
    db.users.poly = { uid: 'poly', username: 'polyglot', totalXP: 0, currentStreak: 0, longestStreak: 0 };
    db.publicProfiles.poly = { uid: 'poly', username: 'polyglot', totalXP: 0 };

    // 4 C levels + 3 Python levels + 3 JavaScript levels = 10 CUMULATIVE levels across languages!
    const crossLang = [
      ['c', 'c_level_01'], ['c', 'c_level_02'], ['c', 'c_level_03'], ['c', 'c_level_04'],
      ['python', 'py_level_01'], ['python', 'py_level_02'], ['python', 'py_level_03'],
      ['javascript', 'js_level_01'], ['javascript', 'js_level_02'], ['javascript', 'js_level_03'],
    ];
    crossLang.forEach(([lang, lvl]) => {
      db.userProgress[`poly_${lang}_${lvl}`] = {
        uid: 'poly',
        languageId: lang,
        levelId: lvl,
        status: 'completed',
        bestScore: 90,
      };
    });

    const unlocked = evaluateAndUnlockBadges(db, { uid: 'poly' });
    const ids = unlocked.map((b) => b.id);
    expect(ids).toContain('code_explorer'); // 10-level cumulative milestone!
    expect(unlocked.some((b) => isUnitBadge(b))).toBe(false);

    // Calling again awards zero duplicates
    expect(evaluateAndUnlockBadges(db, { uid: 'poly' })).toHaveLength(0);

    // Achievements UI must NOT render a Unit Badges filter tab
    await registerAccount({ email: 'ach@codequest.dev', password: 'Password!123', username: 'ach_view' });
    render(
      <MemoryRouter initialEntries={['/achievements']} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <ThemeProvider>
          <AuthProvider>
            <AchievementsPage />
          </AuthProvider>
        </ThemeProvider>
      </MemoryRouter>
    );
    await waitFor(() => {
      expect(screen.getByText(/Every 10 Levels/i)).toBeInTheDocument();
    });
    expect(screen.queryByRole('button', { name: /Unit Badges/i })).not.toBeInTheDocument();
  });
});
