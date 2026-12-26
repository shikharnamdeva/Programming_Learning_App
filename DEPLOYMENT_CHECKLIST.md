# CODEQUEST 2.0 — Production Deployment Checklist (GitHub + Firebase + Vercel)

Use this checklist before marking a production deployment live.

## 1. Pre-Deployment Verification
- [x] `npm test` passes all automated curriculum, XP idempotency, leaderboard (`Asia/Kolkata`), Judge0 security proxy, RBAC admin, and 18-step user journey tests.
- [x] `npm run build` succeeds cleanly with route lazy-loading and vendor chunk splitting.
- [x] `.gitignore` excludes `.env`, `.env.*` (except `.env.example`), `serviceAccountKey.json`, `node_modules/`, and `dist/`.

## 2. Firebase Production Setup
- [ ] Create a Firebase project in the Firebase Console.
- [ ] Enable **Authentication** providers: **Email/Password** and **Google**.
- [ ] Create a **Cloud Firestore** database in production mode (`asia-south1` Mumbai recommended for Indian audience).
- [ ] Deploy Firestore Security Rules, Storage Rules, and Composite Indexes:
  ```bash
  firebase use <your-firebase-project-id>
  firebase deploy --only firestore:rules,firestore:indexes,storage
  ```
- [ ] Upgrade Firebase project to Blaze plan (required by Google Cloud for Cloud Functions) and deploy functions:
  ```bash
  cd functions && npm install && cd ..
  firebase deploy --only functions
  ```
- [ ] Seed initial Administrator Custom Claim (`admin: true`):
  ```bash
  GOOGLE_APPLICATION_CREDENTIALS=./serviceAccountKey.json node functions/scripts/grantAdmin.js <admin-email>
  ```

## 3. Vercel Deployment Setup
- [ ] Push `codequest` repository to GitHub (after user authorization) and import into Vercel with Root Directory set to `codequest` (if pushing monorepo) or `/` (if pushing `codequest` standalone).
- [ ] Configure **Frontend** Environment Variables in Vercel Project Settings:
  - `VITE_FIREBASE_API_KEY`
  - `VITE_FIREBASE_AUTH_DOMAIN`
  - `VITE_FIREBASE_PROJECT_ID`
  - `VITE_FIREBASE_STORAGE_BUCKET`
  - `VITE_FIREBASE_MESSAGING_SENDER_ID`
  - `VITE_FIREBASE_APP_ID`
- [ ] Configure **Server-Only** Environment Variables in Vercel Project Settings (never prefix these with `VITE_`):
  - `JUDGE0_API_URL` (e.g., `https://judge0-ce.p.rapidapi.com`)
  - `JUDGE0_API_KEY`
  - `JUDGE0_API_HOST` (`judge0-ce.p.rapidapi.com`)
  - `AI_TUTOR_API_KEY` (optional, enables progressive AI hints)
  - `AI_TUTOR_MODEL` (`gemini-2.5-flash`)
- [ ] Add your Vercel production domain (e.g., `codequest.vercel.app`) to **Firebase Console → Authentication → Settings → Authorized domains**.

## 4. Post-Deployment Smoke Test
- [ ] Register a new learner account on the deployed Vercel URL and verify Firestore `users/{uid}` and `publicProfiles/{uid}` documents are created with `totalXP: 0`.
- [ ] Complete Level 1 with `>= 80%` accuracy, refresh the browser, and confirm XP, streak, `First Steps` badge, and Level 2 unlock persist.
- [ ] Replay Level 1 Question 1 and verify `0 XP` is awarded on replay.
- [ ] Run and Submit Quest 1 in the Monaco C Coding Playground and confirm Judge0 compiles and passes public + hidden test cases.
- [ ] Verify Global and Weekly (`Asia/Kolkata`) leaderboards display verified scores on both desktop and mobile viewports.
