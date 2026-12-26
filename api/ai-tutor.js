/**
 * Trusted Backend AI Programming Tutor Proxy (Vercel Serverless Function)
 *
 * Enforces Section 16 Rules:
 * - Never reveals the complete answer immediately when a hint is requested.
 * - Adapts explanations to beginner, intermediate, or advanced learners.
 * - Never invents compiler output.
 * - Keeps AI_TUTOR_API_KEY strictly on the backend with per-IP rate & token controls.
 * - Clearly returns configured: false (HTTP 503) when AI_TUTOR_API_KEY is absent.
 */

const RATE_WINDOW_MS = 60 * 1000;
const MAX_TUTOR_CALLS_PER_MIN = 10;
const tutorRateMap = new Map();

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  const apiKey = process.env.AI_TUTOR_API_KEY || '';
  const model = process.env.AI_TUTOR_MODEL || 'gemini-2.5-flash';

  if (!apiKey) {
    return res.status(503).json({
      configured: false,
      message:
        'AI Tutor provider is not configured on the backend. Add AI_TUTOR_API_KEY to backend environment variables to activate progressive AI tutoring.',
    });
  }

  const ip =
    req.headers['x-forwarded-for']?.split(',')[0]?.trim() ||
    req.headers['x-real-ip'] ||
    'local_client';
  const now = Date.now();
  const bucket = (tutorRateMap.get(ip) || []).filter((ts) => now - ts < RATE_WINDOW_MS);
  if (bucket.length >= MAX_TUTOR_CALLS_PER_MIN) {
    return res.status(429).json({
      error: 'AI Tutor rate limit reached (max 10 requests/minute). Please take a moment to try the hint!',
    });
  }
  bucket.push(now);
  tutorRateMap.set(ip, bucket);

  const {
    mode = 'hint',
    hintStage = 1,
    learnerLevel = 'beginner',
    levelTitle = 'C Programming',
    questionPrompt = '',
    codeSnippet = '',
    compilerError = '',
    userAttempt = '',
  } = req.body || {};

  const systemInstruction = [
    'You are the CODEQUEST AI C Programming Tutor.',
    `Adapt your explanation for a ${learnerLevel} learner studying "${levelTitle}".`,
    'CRITICAL PEDAGOGICAL RULES:',
    '1. NEVER reveal the final answer or write out the complete solution code for the student.',
    '2. Give a progressive hint matching Stage 1 (gentle conceptual nudge), Stage 2 (point to the specific C rule/line), or Stage 3 (walk through the reasoning step-by-step while leaving the final answer step to the learner).',
    '3. NEVER invent or guess compiler output; only explain actual compiler diagnostics provided.',
    '4. Keep responses concise (under 110 words).',
  ].join('\n');

  const userPrompt = [
    `Mode: ${mode} (Progressive Stage ${hintStage}/3)`,
    questionPrompt ? `Exercise: ${questionPrompt}` : '',
    codeSnippet ? `Code:\n${codeSnippet.slice(0, 2000)}` : '',
    compilerError ? `Actual Compiler Diagnostic:\n${compilerError.slice(0, 1000)}` : '',
    userAttempt ? `Student Current Attempt:\n${userAttempt.slice(0, 500)}` : '',
  ]
    .filter(Boolean)
    .join('\n\n');

  try {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      model
    )}:generateContent?key=${encodeURIComponent(apiKey)}`;

    const upstream = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemInstruction }] },
        contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
        generationConfig: {
          maxOutputTokens: 240,
          temperature: 0.35,
        },
      }),
    });

    if (!upstream.ok) {
      return res.status(502).json({
        configured: true,
        error: `AI provider returned HTTP ${upstream.status}.`,
      });
    }

    const payload = await upstream.json();
    const reply =
      payload?.candidates?.[0]?.content?.parts?.[0]?.text ||
      'Focus on the data types and operator rules in this lesson.';

    return res.status(200).json({
      configured: true,
      reply,
    });
  } catch (err) {
    return res.status(502).json({
      configured: true,
      error: err?.message || 'AI Tutor request failed.',
    });
  }
}
