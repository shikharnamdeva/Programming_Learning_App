# CODEQUEST 2.0

> **Learn to Code. Play to Win. Level Up.**
> A gamified programming education platform inspired by Duolingo — combining structured computer science pedagogy, server-authoritative XP rewards, sequential 80% mastery progression, achievement badges, `Asia/Kolkata` daily streaks & weekly leaderboards, and an isolated Monaco C Coding Playground.

---

## 1. Architecture & Feature Status Matrix

| Module | Status | Implementation Notes |
|---|---|---|
| **Landing Page & Gaming UI System** | ✅ Completed | Dark/Light mode, reduced-motion accessibility, responsive desktop/tablet/mobile shell |
| **Authentication & Route Protection** | ✅ Completed | Firebase Auth (`Email/Password`, `Google OAuth`, `Password Reset`) + automatic Local Persistent Sandbox fallback when `.env` is unconfigured |
| **C Programming Curriculum (Unit 1)** | ✅ Completed | 10 sequential levels, 100 verified interactive exercises (7 formats) + 10 C Coding Lab challenges (110 total quests) |
| **Authoritative XP & Reward Ledger** | ✅ Completed | Deterministic transaction IDs (`tx_{uid}_{sourceType}_{sourceId}`), idempotency, replay duplicate protection |
| **Sequential Level Unlocking (80% Gate)** | ✅ Completed | Level `N` requires Level `N-1` passed with `>= 80%` accuracy; persists across refresh/logout |
| **Badges & Achievement Engine** | ✅ Completed | 15 badges (`First Steps` L1, `Code Explorer` L10, `Fundamentals Boss Slayer`, `Flawless Compiler`, Streaks, L20–L100 milestones) + celebration modal |
| **Daily Streaks & Daily Missions** | ✅ Completed | `Asia/Kolkata` (IST) qualifying activity policy, 3/7/15/30-day milestone rewards, 4 auto-verified daily missions |
| **Global, Weekly (IST) & Friends Leaderboards** | ✅ Completed | Top-3 podium, Monday–Sunday `Asia/Kolkata` weekly ledger filter, deterministic 4-tier tie-breaking, pagination, sticky user rank |
| **Monaco C Coding Playground** | ✅ Completed (Requires `JUDGE0_API_URL` for live C compilation) | Full Monaco IDE + backend Judge0 proxy (`api/execute.js`) with 2s CPU limit, 128 MB RAM cap, rate limiting, and hidden test isolation. Never simulates compilation when unconfigured |
| **Optional AI Programming Tutor** | ✅ Completed (Requires `AI_TUTOR_API_KEY` for live LLM hints) | 3-stage progressive hint architecture (`api/ai-tutor.js`) with 0 XP impact; transparently marked `Not Configured` when no API key is set |
| **RBAC Admin Dashboard & Security Rules** | ✅ Completed | `firestore.rules`, `firestore.indexes.json`, `functions/index.js`, Custom Claims admin script (`functions/scripts/grantAdmin.js`) |

---

## 2. Project Structure

```text
codequest/
├── api/                          # Vercel Serverless Backend Endpoints (Server-Only Secrets)
│   ├── _challengesServerCatalog.js # Public + Server-Isolated Hidden C Test Suites
│   ├── execute.js                # Judge0 Code Execution Proxy (rate-limited, sandboxed)
│   └── ai-tutor.js               # Optional Progressive AI Tutor Proxy
├── functions/                    # Firebase Cloud Functions (Authoritative Game Backend)
│   ├── index.js                  # Atomic XP transactions, level completion, leaderboards, RBAC admin
│   ├── package.json
│   └── scripts/grantAdmin.js     # Firebase Admin SDK Custom Claims setup script
├── src/
│   ├── components/
│   │   ├── layout/               # Navbar, AppShell, ProtectedRoute, AdminRoute, BadgeCelebrationModal
│   │   ├── quiz/                 # QuestionRenderer (MCQ, T/F, Fill-Blank, Output, Error, Arrange, Debug)
│   │   └── ui/                   # Reusable Design System (Button, Card, Modal, ProgressBar, Tabs, Toast)
│   ├── contexts/                 # ThemeContext (Dark/Light + Reduced Motion), AuthContext
│   ├── data/
│   │   ├── badges.js             # 15 Progression, Mastery & Streak Badges
│   │   ├── languages.js          # Modular Multi-Language Registry (C live; C++, Python, JS, Java, Web ready)
│   │   └── curriculum/           # Unit 1 C Fundamentals: Levels 1–10 + 10 Coding Challenges
│   ├── lib/                      # constants.js, timezone.js (Asia/Kolkata), firebase.js
│   ├── pages/                    # All 11 Application Pages (Landing, Auth, Dashboard, Path, Lesson, Playground, Achievements, Leaderboard, Profile, Settings, Admin)
│   ├── services/                 # gameEngine.js, backendService.js, codeExecutionService.js, aiTutorService.js
│   └── test/                     # Vitest Automated Suites (Curriculum, XP, Leaderboards, Judge0 Proxy, Security, 18-Step E2E)
├── firestore.rules               # Strict Firestore Security Rules (client write-locked XP/progress/badges)
├── firestore.indexes.json        # Composite Firestore Indexes
├── firebase.json                 # Firebase CLI & Emulator Suite Configuration
├── vercel.json                   # Vercel SPA Rewrites, /api/* Routing & Security Headers
└── .env.example                  # Documented Environment Variable Template
```

---

## 3. Quick Start (Local Development)

```bash
cd codequest
npm install
npm run dev
```

- **Out-of-the-Box Local Persistent Sandbox Mode:** If `.env` has no Firebase credentials yet, CODEQUEST runs automatically in **Local Persistent Sandbox Mode** (transparently badged in the UI) using the exact same idempotent transaction ledger, 80% accuracy gating, `Asia/Kolkata` weekly leaderboard math, and multi-account storage so you can register, play all 10 C levels, earn badges, and test leaderboards immediately.
- **Sandbox Root Administrator Login (for local Admin Console testing):**
  - Email: `admin@codequest.local`
  - Password: `CodeQuestAdmin!2026`

### Run Automated Tests & Production Build

```bash
npm test          # Runs all Vitest unit, security, proxy, and 18-step E2E integration tests
npm run build     # Builds code-split production bundle into dist/
```

---

## 4. Configuring External Services

1. Copy `.env.example` to `.env` (never commit `.env`!).
2. **Firebase Cloud Mode:** Fill in `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_STORAGE_BUCKET`, `VITE_FIREBASE_MESSAGING_SENDER_ID`, and `VITE_FIREBASE_APP_ID`.
   - Deploy rules, indexes, and functions:
     ```bash
     firebase deploy --only firestore:rules,firestore:indexes,functions
     ```
   - Grant initial administrator Custom Claim:
     ```bash
     GOOGLE_APPLICATION_CREDENTIALS=./serviceAccountKey.json node functions/scripts/grantAdmin.js admin@yourdomain.com
     ```
3. **Judge0 C Code Execution (Backend Only):** Set `JUDGE0_API_URL`, `JUDGE0_API_KEY`, and `JUDGE0_API_HOST` in Vercel Environment Variables (or `functions/.env`).
4. **Optional AI Tutor (Backend Only):** Set `AI_TUTOR_API_KEY` and `AI_TUTOR_MODEL` in Vercel Environment Variables.

See [DEPLOYMENT_CHECKLIST.md](./DEPLOYMENT_CHECKLIST.md) for the complete production deployment verification checklist.
