# CODEQUEST 2.0

> **Learn to Code. Play to Win. Level Up.**
> A dynamic, multi-unit, unlimited-level gamified programming platform — built so learners master an entire language from **absolute Beginner → Intermediate → Advanced**, with zero arbitrary 10-level caps.

---

## 1. Architecture & Verified Curriculum Coverage Matrix

| Track / Module | Status | Published Coverage (Dynamic — No Hardcoded Level Limits) |
|---|---|---|
| **C Programming** | ✅ Complete Published Track | **9 Published Units • 36 Levels • 360 Interactive Exercises + 22 Graded C Coding Labs (382 total quests)** across Beginner (U1–U3), Intermediate (U4–U6), and Advanced (U7–U9) |
| **C++** | 🟡 Foundation Live + Expansion Drafts | **Unit 1 Published** (Modern C++ streams, references, `std::string`, 10 verified exercises) + **5 Draft Expansion Units** (OOP/RAII, STL, Templates/Exceptions, Smart Pointers/Move, Concurrency/DSA) |
| **Python** | 🟡 Foundation Live + Expansion Drafts | **Unit 1 Published** (Syntax, dynamic objects, slicing, f-strings, 10 verified exercises) + **5 Draft Expansion Units** (Collections, Functions/Hints, OOP/Dataclasses, File/JSON/Testing, Decorators/Generators/Asyncio) |
| **JavaScript** | 🟡 Foundation Live + Expansion Drafts | **Unit 1 Published** (ES6+ scope, `===`, `??`, template literals, 10 verified exercises) + **4 Draft Expansion Units** (Arrays/Objects, Closures/DOM, Event Loop/Promises/Fetch, Modules/Projects) |
| **Java** | 🟡 Foundation Live + Expansion Drafts | **Unit 1 Published** (JVM bytecode, strict types, `.equals()`, `StringBuilder`, 10 verified exercises) + **3 Draft Expansion Units** (OOP/Records, Collections/Generics/Exceptions, Streams/Concurrency/JVM) |
| **HTML & CSS** | 🟡 Foundation Live + Expansion Drafts | **Unit 1 Published** (Semantic HTML5 landmarks, accessible forms, WCAG, `border-box`, 10 verified exercises) + **3 Draft Expansion Units** (Cascade/Variables, Flexbox/Grid, Responsive/Motion Capstones) |
| **Authentication & Route Protection** | ✅ Completed | Firebase Auth (`Email/Password`, `Google OAuth`, `Password Reset`) + automatic Local Persistent Sandbox fallback when `.env` is unconfigured |
| **Dynamic Progression & Migration** | ✅ Completed | Unlimited units & levels, 80% accuracy gate, sequential cross-unit unlocking, independent per-language progress, non-destructive `v2 → v3` schema migration |
| **XP, Streaks, Missions & Badges** | ✅ Completed | Idempotent XP ledger, every-10-level milestone badges (`10, 20, ..., 100` + dynamic `110, 120+`), unit completion badges, advanced topic honors, and `language_complete` mastery badges |
| **Global, Weekly (IST) & Friends Leaderboards** | ✅ Completed | Top-3 podium, Monday–Sunday `Asia/Kolkata` weekly ledger filter, deterministic 4-tier tie-breaking, pagination, sticky user rank |
| **Monaco Coding Playground** | ✅ Completed (Judge0 key required for live compilation) | Monaco IDE + **22 C Coding Labs** + rate-limited server-isolated Judge0 proxy (`api/execute.js`). Never simulates compilation when unconfigured |
| **Optional AI Programming Tutor** | ✅ Completed (API key required for live AI hints) | 3-stage progressive hint proxy (`api/ai-tutor.js`) with 0 XP impact; clearly marked `Not Configured` when no API key is set |
| **RBAC Admin Console & Security Rules** | ✅ Completed | Create/manage Languages, Units, Draft/Published Levels (enforcing 10+ verified Qs before publish), Questions, and Badges; `firestore.rules`, `firestore.indexes.json`, `functions/index.js` |

---

## 2. C Programming Complete Curriculum Outline (9 Units • 36 Levels)

- **Beginner (Units 1–3, 15 Levels):**
  - **Unit 1 — C Foundations, Toolchain & Formatted I/O (6 Levels):** Intro to Programming & C, Installation & Development Environment (`gcc`/`clang`/`-Wall -Wextra -std=c11`), Structure of a C Program, Variables & Constants, Data Types & ASCII/`sizeof`, Input/Output & Unit 1 Assessment.
  - **Unit 2 — Operators, Expressions & Decision Branching (5 Levels):** Operators & Expressions, Conditional Statements, If-Else & Nested Conditions, Switch Statements, Control Flow & Fundamentals Unit Assessment.
  - **Unit 3 — Iteration, Modular Functions, Arrays & Strings (4 Levels):** Loops (`while`, `do-while`, `for`), Nested Loops & 2D Grids, Functions Fundamentals, Arrays & Null-Terminated Strings Intro (Unit 3 Assessment).
- **Intermediate (Units 4–6, 10 Levels):**
  - **Unit 4 — Function Contracts, Recursion & Storage Lifetime (3 Levels):** Pass-by-Value & Array Decay, Recursion & Call Stack Mechanics, Storage Classes (`static`, `extern`, scope & lifetime).
  - **Unit 5 — Pointers, Memory Addressing & String Engineering (3 Levels):** Pointers Fundamentals, Pointer Arithmetic & Array Duality, Strings & `<string.h>` Safe Handling.
  - **Unit 6 — Structs, Heap Memory, Headers & File/CLI Systems (4 Levels):** Structures, Unions & Enumerations, Dynamic Memory Allocation (`malloc`/`calloc`/`realloc`/`free`), Preprocessor Directives & Header Guards, File Handling & CLI `argc`/`argv`.
- **Advanced (Units 7–9, 11 Levels):**
  - **Unit 7 — Function Pointers, Bitwise Systems & Modular Architecture (4 Levels):** Pointers to Structures & Function Pointers (`qsort`), Advanced Memory Management (`T **`, FAM), Bitwise Programming, Multi-File Projects & Opaque Pointers.
  - **Unit 8 — Classic Data Structures in C (3 Levels):** Linked Lists (Singly & Doubly), Stacks & Circular Queues, Trees/BSTs & Graph Representations.
  - **Unit 9 — Algorithms, Systems Optimization & Capstone Mastery (4 Levels):** Searching & Sorting Algorithms, Algorithmic Problem Solving (`prefix sums`, `sliding window`, `64-bit math`), Debugging/Sanitizers & Cache Locality, Practical C Capstone Projects & Final Mastery Assessment.

---

## 3. Hierarchical Data Architecture

```text
Programming Language
  → Learning Units (published | draft, unique unitId, stage, unitBonusXP, unit badge)
    → Levels (published | draft, unique levelId, dynamic global sequential order 1..N)
      → Lessons (topic, subtopics, objectives, concepts, code examples, real-world impact)
        → Interactive Exercises (10+ per published level across 7 formats)
          → Coding Challenges (Monaco + Judge0 public/hidden test suites)
            → Unit & Full-Language Assessments
```

- **No Hardcoded Level Limits:** All level counts, unit counts, Beginner/Intermediate/Advanced progress breakdowns, every-10-level milestones (`10, 20...100, 110+`), and course completion status are computed dynamically from published curriculum records.
- **Safe Schema Migration (`v2 → v3`):** Existing learner accounts, XP transactions, streaks, and achievements are preserved untouched; legacy `c_level_06..c_level_10` progress docs are cleanly remapped to `c_unit_02` while maintaining completion status and best scores.
- **Content Honesty:** Languages with `draft` expansion units clearly display draft status and **never** falsely report complete-track mastery until all units are published with 10+ verified exercises per level.

---

## 4. Quick Start & Verification

```bash
cd codequest
npm install
npm run dev      # Start local dev server (Sandbox mode works immediately with no .env keys)
npm test         # Verify all 410+ exercises, progression, badges, migration, security & UI
npm run build    # Produce code-split production bundle
```

- **Sandbox Admin Account (local testing):** `admin@codequest.local` / `CodeQuestAdmin!2026`
- See [DEPLOYMENT_CHECKLIST.md](./DEPLOYMENT_CHECKLIST.md) for Firebase Cloud Functions, Firestore rules/indexes, Judge0, AI Tutor, and Vercel deployment steps.

---

## 5. Neon Cloud Backend Integration (Managed Better Auth + Postgres RLS + Object Storage + Functions)

CodeQuest integrates a full Neon cloud backend (`neon.ts`) alongside its existing UI:

- **Authentication:** Neon Managed Better Auth (`@neon/auth` in `src/lib/neonAuth.js`) with email/password registration, username collection, persistent sessions across page refresh, password reset, email verification, and Google OAuth.
- **Database & Row-Level Security:** Neon Lakebase PostgreSQL (`migrations/001_neon_auth_profiles_storage_rls.sql`) storing `public.profiles`, `public.user_files`, `public.user_learner_state`, and `public.leaderboard_profiles` linked via `UUID` foreign keys to `neon_auth."user"(id)`. All user-owned tables enforce `ENABLE ROW LEVEL SECURITY`, `FORCE ROW LEVEL SECURITY`, and transaction-scoped `SET LOCAL ROLE codequest_app_user` (`NOBYPASSRLS`).
- **Private Profile Picture Storage:** Neon Object Storage private `avatars` bucket with short-lived presigned `PUT`/`GET` URLs, server-side JPEG/PNG/WEBP magic-byte & 20-MP validation, ownership checks in `public.user_files`, and post-commit cleanup of replaced avatars.
- **Backend API:** Deployed as a Node.js 24 Neon Function (`neon-functions/codequest-api/index.js`) verifying Ed25519 JWTs via `NEON_AUTH_JWKS_URL`.

### Neon Setup & Verification Commands

```bash
# 1. Link your Neon project & pull branch server variables into gitignored .env.local
npx neon@latest link

# 2. Provision Neon Auth, private `avatars` bucket, and `codequestapi` Neon Function
npx neon@latest deploy

# 3. Apply PostgreSQL tables, indexes, least-privilege role, and forced RLS policies
npm run db:migrate

# 4. Set public Vite frontend endpoints in .env.local (placeholders shown in .env.example)
# VITE_NEON_AUTH_URL=https://<your-auth-endpoint>.neonauth.<region>.aws.neon.tech/<dbname>/auth
# VITE_NEON_API_URL=https://<your-branch-id>-codequestapi.compute.<cell>.<region>.aws.neon.tech

# 5. Run unit tests, production build, and live Neon E2E & bundle secret audit
npm test
npm run build
npm run verify:neon
```
