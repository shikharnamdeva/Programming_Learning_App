/**
 * Optional AI Programming Tutor Client Service (Section 16)
 *
 * Strict Integrity Rules:
 * - Never exposes API keys on the frontend (calls trusted backend /api/ai-tutor or Cloud Function).
 * - Never awards XP for asking hints or explanations.
 * - Requests progressive hints (Level 1 -> Level 2 -> Level 3) rather than spoiling answers.
 * - If no backend AI provider is configured, transparently marks the feature as Not Configured
 *   and NEVER generates fake or canned "pretend AI" responses.
 */

import { httpsCallable } from 'firebase/functions';
import { isFirebaseConfigured, firebaseFunctions } from '../lib/firebase';

const API_BASE =
  (typeof import.meta !== 'undefined' && import.meta.env?.VITE_BACKEND_API_URL) || '/api';

export async function requestAiTutorHelp({
  mode = 'hint', // 'hint' | 'concept' | 'error_help'
  hintStage = 1, // 1 (nudge), 2 (concept pointer), 3 (step-by-step guidance without giving answer)
  learnerLevel = 'beginner', // 'beginner' | 'intermediate' | 'advanced'
  levelTitle = '',
  questionPrompt = '',
  codeSnippet = '',
  compilerError = '',
  userAttempt = '',
}) {
  try {
    if (isFirebaseConfigured && firebaseFunctions) {
      const fn = httpsCallable(firebaseFunctions, 'askAiTutor');
      const res = await fn({
        mode,
        hintStage,
        learnerLevel,
        levelTitle,
        questionPrompt,
        codeSnippet,
        compilerError,
        userAttempt,
      });
      return res.data;
    }

    const response = await fetch(`${API_BASE}/ai-tutor`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        mode,
        hintStage,
        learnerLevel,
        levelTitle,
        questionPrompt,
        codeSnippet,
        compilerError,
        userAttempt,
      }),
    });

    const contentType = response.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      return {
        configured: false,
        message:
          'AI Tutor backend provider is not configured. Set AI_TUTOR_API_KEY in your backend environment (Vercel Environment Variables or functions/.env) to enable live progressive AI tutoring.',
      };
    }

    const data = await response.json();
    if (response.status === 503 || data.configured === false) {
      return {
        configured: false,
        message:
          data.message ||
          'AI Tutor provider is not configured on the backend (missing AI_TUTOR_API_KEY).',
      };
    }
    if (!response.ok) {
      throw new Error(data.error || 'AI Tutor request failed.');
    }

    return {
      configured: true,
      reply: data.reply,
      hintStage,
    };
  } catch {
    return {
      configured: false,
      message:
        'AI Tutor provider is not configured. Configure AI_TUTOR_API_KEY on the backend (/api/ai-tutor or Firebase Cloud Function askAiTutor) to activate live AI explanations. Built-in curriculum hints remain available on every exercise.',
    };
  }
}
