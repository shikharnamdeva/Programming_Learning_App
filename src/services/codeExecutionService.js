/**
 * Client Code Execution Service
 * Routes all Run & Submit requests through the trusted backend (/api/execute or Firebase Cloud Function).
 * Strictly reports `configured: false` when Judge0 backend credentials are absent — NEVER simulates compilation.
 */

import { httpsCallable } from 'firebase/functions';
import { isFirebaseConfigured, firebaseFunctions } from '../lib/firebase';

const API_BASE =
  (typeof import.meta !== 'undefined' && import.meta.env?.VITE_BACKEND_API_URL) || '/api';

export async function runCodeOnTrustedBackend({ language = 'c', sourceCode, stdin = '' }) {
  try {
    if (isFirebaseConfigured && firebaseFunctions) {
      const fn = httpsCallable(firebaseFunctions, 'executeCode');
      const res = await fn({ mode: 'run', language, sourceCode, stdin });
      return res.data;
    }

    const response = await fetch(`${API_BASE}/execute`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mode: 'run', language, sourceCode, stdin }),
    });

    const contentType = response.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      return {
        configured: false,
        message:
          'Code Execution Backend (/api/execute or Firebase Cloud Function executeCode) is not configured in this local Vite static session. Configure JUDGE0_API_URL & JUDGE0_API_KEY on Vercel or Firebase Cloud Functions to run real C compilation.',
      };
    }

    const data = await response.json();
    if (response.status === 503 || data.configured === false) {
      return {
        configured: false,
        message:
          data.message ||
          'Judge0 Code Execution credentials (JUDGE0_API_URL / JUDGE0_API_KEY) are not configured on the backend.',
      };
    }
    if (!response.ok) {
      throw new Error(data.error || `Execution failed (HTTP ${response.status}).`);
    }
    return data;
  } catch (err) {
    if (err?.message && !err.message.includes('Failed to fetch')) {
      throw err;
    }
    return {
      configured: false,
      message:
        'Isolated Code Execution Service (Judge0) is not configured. See Setup Instructions to connect Judge0 CE via RapidAPI or self-hosted Docker.',
    };
  }
}

export async function submitChallengeOnTrustedBackend({
  language = 'c',
  sourceCode,
  challengeId,
}) {
  try {
    if (isFirebaseConfigured && firebaseFunctions) {
      const fn = httpsCallable(firebaseFunctions, 'submitCodingChallenge');
      const res = await fn({ language, sourceCode, challengeId });
      return res.data;
    }

    const response = await fetch(`${API_BASE}/execute`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        mode: 'submit',
        language,
        sourceCode,
        challengeId,
      }),
    });

    const contentType = response.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      return {
        configured: false,
        message:
          'Judge0 Backend Verification Endpoint is not configured. Configure JUDGE0_API_URL & JUDGE0_API_KEY on your backend to evaluate public & hidden C test cases.',
      };
    }

    const data = await response.json();
    if (response.status === 503 || data.configured === false) {
      return {
        configured: false,
        message:
          data.message ||
          'Judge0 Code Execution service is not configured on the backend.',
      };
    }
    if (!response.ok) {
      throw new Error(data.error || `Submission verification failed (HTTP ${response.status}).`);
    }
    return data;
  } catch (err) {
    if (err?.message && !err.message.includes('Failed to fetch')) {
      throw err;
    }
    return {
      configured: false,
      message:
        'Judge0 Code Execution service is not configured. Configure JUDGE0_API_URL on the backend — CODEQUEST never simulates fake compilation.',
    };
  }
}
