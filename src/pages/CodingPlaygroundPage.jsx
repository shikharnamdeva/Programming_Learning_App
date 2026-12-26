import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import Editor from '@monaco-editor/react';
import {
  Play,
  Send,
  RotateCcw,
  Terminal,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Wrench,
  Bot,
  Lock,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { AppShell } from '../components/layout/AppShell';
import { Button, Card, Modal, Pill } from '../components/ui/DesignSystem';
import { INITIAL_LANGUAGES } from '../data/languages';
import { getCodingChallengesForLanguage, getCodingChallengeById } from '../data/curriculum';
import {
  runCodeOnTrustedBackend,
  submitChallengeOnTrustedBackend,
} from '../services/codeExecutionService';
import { recordVerifiedCodingChallengePass } from '../services/backendService';
import { buildTransactionId } from '../services/gameEngine';
import { requestAiTutorHelp } from '../services/aiTutorService';

const EXECUTION_LANGUAGES = INITIAL_LANGUAGES.filter((l) =>
  ['c', 'cpp', 'python', 'javascript'].includes(l.id)
);

export default function CodingPlaygroundPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { user, snapshot, refreshSnapshot, pushToast, enqueueBadgeCelebrations } = useAuth();
  const { theme } = useTheme();

  const challenges = getCodingChallengesForLanguage('c');
  const initialChallengeId = searchParams.get('challenge') || challenges[0].id;

  const [selectedLangId, setSelectedLangId] = useState('c');
  const [selectedChallengeId, setSelectedChallengeId] = useState(initialChallengeId);
  const [code, setCode] = useState('');
  const [stdin, setStdin] = useState('');
  const [running, setRunning] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [outputState, setOutputState] = useState(null);
  const [setupModalOpen, setSetupModalOpen] = useState(false);

  // Optional AI Compiler Error explanation
  const [aiErrorNote, setAiErrorNote] = useState(null);
  const [aiLoading, setAiLoading] = useState(false);

  const activeChallenge = getCodingChallengeById(selectedChallengeId);
  const activeLang =
    EXECUTION_LANGUAGES.find((l) => l.id === selectedLangId) || EXECUTION_LANGUAGES[0];

  useEffect(() => {
    if (selectedLangId === 'c' && activeChallenge) {
      setCode(activeChallenge.starterCode);
      setStdin(activeChallenge.sampleInput || '');
      setOutputState(null);
      setAiErrorNote(null);
    } else {
      setCode(activeLang.defaultStarterCode);
      setStdin('');
      setOutputState(null);
      setAiErrorNote(null);
    }
  }, [selectedChallengeId, selectedLangId, activeChallenge, activeLang]);

  const claimedTxSet = new Set((snapshot?.transactions || []).map((t) => t.id));
  const isChallengeRewardClaimed =
    selectedLangId === 'c' &&
    activeChallenge &&
    claimedTxSet.has(buildTransactionId(user?.uid, 'coding_challenge', activeChallenge.id));

  const handleChallengeChange = (newId) => {
    setSelectedChallengeId(newId);
    setSearchParams({ challenge: newId });
  };

  const handleRunCode = async () => {
    setRunning(true);
    setAiErrorNote(null);
    try {
      const res = await runCodeOnTrustedBackend({
        language: selectedLangId,
        sourceCode: code,
        stdin,
      });
      setOutputState(res);
    } catch (err) {
      setOutputState({
        configured: true,
        mode: 'run',
        error: err?.message || 'Execution error.',
      });
    } finally {
      setRunning(false);
    }
  };

  const handleSubmitChallenge = async () => {
    if (selectedLangId !== 'c') {
      pushToast('Graded test-case challenges currently target the complete C Programming track (22 quests).', 'info');
      return;
    }
    setSubmitting(true);
    setAiErrorNote(null);
    try {
      const res = await submitChallengeOnTrustedBackend({
        language: 'c',
        sourceCode: code,
        challengeId: activeChallenge.id,
      });
      setOutputState(res);

      if (res.configured && res.allPassed) {
        // Award idempotent +20 XP if not already awarded by Cloud Function
        const localReward = await recordVerifiedCodingChallengePass({
          uid: user.uid,
          challengeId: activeChallenge.id,
          languageId: 'c',
        });
        const xpWon = res.xpAwarded ?? localReward?.xpAwarded ?? 0;
        if (xpWon > 0) {
          pushToast(`All Test Cases Verified! +${xpWon} XP Awarded!`, 'xp');
        } else {
          pushToast('All Test Cases Passed! (XP previously claimed)', 'success');
        }
        if (localReward?.badgesUnlocked?.length) {
          enqueueBadgeCelebrations(localReward.badgesUnlocked);
        }
        await refreshSnapshot(user.uid);
      }
    } catch (err) {
      setOutputState({
        configured: true,
        mode: 'submit',
        error: err?.message || 'Submission failed.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleExplainCompilerError = async (diagnosticText) => {
    setAiLoading(true);
    const res = await requestAiTutorHelp({
      mode: 'error_help',
      hintStage: 2,
      learnerLevel: 'beginner',
      levelTitle: activeChallenge?.title || 'C Coding Playground',
      codeSnippet: code,
      compilerError: diagnosticText,
    });
    setAiErrorNote(res);
    setAiLoading(false);
  };

  return (
    <AppShell>
      <div className="space-y-5">
        {/* Header Bar */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-1.5">
              <Pill tone="cyan">ISOLATED MONACO IDE</Pill>
              <Pill tone="purple">BACKEND-VERIFIED JUDGE0 ARCHITECTURE</Pill>
            </div>
            <h1 className="text-2xl sm:text-3xl font-display font-extrabold text-slate-900 dark:text-white">
              Coding Playground &amp; Test Arena
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              aria-label="Select programming language"
              value={selectedLangId}
              onChange={(e) => setSelectedLangId(e.target.value)}
              className="px-3.5 py-2 rounded-xl bg-white dark:bg-navy-900 border border-slate-300 dark:border-slate-700 text-sm font-bold"
            >
              {EXECUTION_LANGUAGES.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.icon} {l.name} {l.id === 'c' ? `(${challenges.length} Graded Labs)` : '(Sandbox Ready)'}
                </option>
              ))}
            </select>

            {selectedLangId === 'c' && (
              <select
                aria-label="Select C coding challenge"
                value={selectedChallengeId}
                onChange={(e) => handleChallengeChange(e.target.value)}
                className="px-3.5 py-2 rounded-xl bg-white dark:bg-navy-900 border border-slate-300 dark:border-slate-700 text-sm font-semibold max-w-xs"
              >
                {challenges.map((ch) => (
                  <option key={ch.id} value={ch.id}>
                    [{String(ch.stage || 'beginner').toUpperCase()}] Q{ch.order}: {ch.title}
                  </option>
                ))}
              </select>
            )}

            <Button variant="outline" size="sm" icon={Wrench} onClick={() => setSetupModalOpen(true)}>
              Judge0 Setup Guide
            </Button>
          </div>
        </div>

        {/* Main Split Workspace */}
        <div className="grid lg:grid-cols-12 gap-5 items-start">
          {/* Left: Problem Statement & Sample I/O */}
          <div className="lg:col-span-4 space-y-4">
            {selectedLangId === 'c' && activeChallenge ? (
              <Card className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <Pill
                    tone={
                      activeChallenge.difficulty === 'hard'
                        ? 'rose'
                        : activeChallenge.difficulty === 'medium'
                        ? 'amber'
                        : 'emerald'
                    }
                  >
                    {activeChallenge.difficulty.toUpperCase()}
                  </Pill>
                  {isChallengeRewardClaimed ? (
                    <Pill tone="emerald">
                      <CheckCircle2 className="w-3.5 h-3.5" /> +20 XP CLAIMED
                    </Pill>
                  ) : (
                    <Pill tone="purple">
                      <Sparkles className="w-3.5 h-3.5" /> +{activeChallenge.xpReward} XP
                    </Pill>
                  )}
                </div>

                <h2 className="text-lg font-display font-extrabold text-slate-900 dark:text-white">
                  {activeChallenge.title}
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {activeChallenge.description}
                </p>

                {activeChallenge.constraints?.length > 0 && (
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-navy-800/80 border border-slate-200 dark:border-slate-800 text-xs space-y-1">
                    <p className="font-bold uppercase tracking-wider text-slate-500">Constraints</p>
                    {activeChallenge.constraints.map((c) => (
                      <p key={c} className="font-mono text-slate-700 dark:text-slate-300">
                        • {c}
                      </p>
                    ))}
                  </div>
                )}

                <div className="grid grid-cols-2 gap-2.5 text-xs font-mono">
                  <div className="p-3 rounded-xl bg-slate-950 text-slate-200 border border-slate-800">
                    <p className="text-[10px] uppercase text-slate-400 mb-1">Sample Input</p>
                    <pre className="whitespace-pre-wrap">{activeChallenge.sampleInput || '(empty)'}</pre>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-950 text-emerald-300 border border-slate-800">
                    <p className="text-[10px] uppercase text-slate-400 mb-1">Expected Output</p>
                    <pre className="whitespace-pre-wrap">{activeChallenge.sampleOutput}</pre>
                  </div>
                </div>

                <p className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5 text-quest-cyan shrink-0" />
                  Submissions evaluate both visible and backend-isolated hidden test cases.
                </p>
              </Card>
            ) : (
              <Card className="space-y-3">
                <Pill tone="cyan">MULTI-LANGUAGE ARCHITECTURE</Pill>
                <h2 className="text-lg font-display font-bold">{activeLang.name} Sandbox</h2>
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  Experiment freely with {activeLang.name} (Judge0 Language ID {activeLang.judge0LanguageId}). Switch back to C Programming to submit graded Unit 1 quests.
                </p>
              </Card>
            )}

            {/* Custom Standard Input (stdin) */}
            <Card className="space-y-2">
              <label htmlFor="playground-stdin" className="block text-xs font-bold uppercase tracking-wider text-slate-500">
                Custom Standard Input (stdin for Run)
              </label>
              <textarea
                id="playground-stdin"
                rows={3}
                value={stdin}
                onChange={(e) => setStdin(e.target.value)}
                placeholder="Enter custom stdin values..."
                className="w-full p-3 rounded-xl bg-slate-950 text-slate-100 border border-slate-800 font-mono text-xs focus:outline-none focus:border-quest-cyan"
              />
            </Card>
          </div>

          {/* Right: Monaco Editor + Action Toolbar + Console Output */}
          <div className="lg:col-span-8 space-y-4">
            <Card className="p-0 overflow-hidden">
              <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 bg-slate-50 dark:bg-navy-900">
                <div className="flex items-center gap-2 text-xs font-mono text-slate-500">
                  <Terminal className="w-4 h-4 text-quest-cyan" />
                  <span>
                    main.{selectedLangId === 'python' ? 'py' : selectedLangId === 'javascript' ? 'js' : selectedLangId}
                  </span>
                  <span className="text-[10px] opacity-75">• Timeout: 2.0s • Mem: 128 MB</span>
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    variant="ghost"
                    size="xs"
                    icon={RotateCcw}
                    onClick={() =>
                      setCode(
                        selectedLangId === 'c' && activeChallenge
                          ? activeChallenge.starterCode
                          : activeLang.defaultStarterCode
                      )
                    }
                  >
                    Reset
                  </Button>
                  <Button
                    variant="cyan"
                    size="sm"
                    disabled={running || submitting}
                    icon={Play}
                    onClick={handleRunCode}
                  >
                    {running ? 'Running...' : 'Run Code'}
                  </Button>
                  {selectedLangId === 'c' && (
                    <Button
                      variant="emerald"
                      size="sm"
                      disabled={running || submitting}
                      icon={Send}
                      onClick={handleSubmitChallenge}
                    >
                      {submitting ? 'Judging...' : 'Submit Solution'}
                    </Button>
                  )}
                </div>
              </div>

              <div className="h-[380px] w-full">
                <Editor
                  height="100%"
                  language={activeLang.monacoLanguage}
                  theme={theme === 'dark' ? 'vs-dark' : 'light'}
                  value={code}
                  onChange={(val) => setCode(val ?? '')}
                  options={{
                    minimap: { enabled: false },
                    fontSize: 14,
                    fontFamily: 'JetBrains Mono, Fira Code, Consolas, monospace',
                    scrollBeyondLastLine: false,
                    automaticLayout: true,
                    tabSize: 4,
                    padding: { top: 14, bottom: 14 },
                  }}
                />
              </div>
            </Card>

            {/* Execution Console & Test Case Results */}
            <Card className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-display font-bold text-sm uppercase tracking-wider text-slate-600 dark:text-slate-300">
                  Execution Console &amp; Test Results
                </h3>
                {outputState?.time && (
                  <span className="text-xs font-mono text-slate-500">
                    Time: {outputState.time}s • Mem: {outputState.memory || 0} KB
                  </span>
                )}
              </div>

              {!outputState && (
                <p className="text-xs text-slate-500 py-4 font-mono">
                  Click &quot;Run Code&quot; to test with custom stdin, or &quot;Submit Solution&quot; to verify against all challenge test cases.
                </p>
              )}

              {/* Unconfigured Judge0 Honest Disclosure Banner */}
              {outputState && outputState.configured === false && (
                <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/35 space-y-3">
                  <div className="flex items-start gap-3">
                    <AlertTriangle className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
                    <div className="space-y-1">
                      <p className="text-sm font-bold text-amber-800 dark:text-amber-200">
                        Code Execution Service Not Configured (No Fake Compilation)
                      </p>
                      <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                        {outputState.message}
                      </p>
                    </div>
                  </div>
                  <Button size="xs" variant="secondary" icon={Wrench} onClick={() => setSetupModalOpen(true)}>
                    View Step-by-Step Judge0 Setup Instructions
                  </Button>
                </div>
              )}

              {/* Configured Error */}
              {outputState?.configured && outputState.error && (
                <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs font-mono text-rose-600 dark:text-rose-300">
                  {outputState.error}
                </div>
              )}

              {/* Single Run Results */}
              {outputState?.configured && outputState.mode === 'run' && !outputState.error && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <Pill tone={outputState.statusId === 3 ? 'emerald' : 'rose'}>
                      Status: {outputState.statusDescription}
                    </Pill>
                    {(outputState.compileOutput || outputState.stderr) && (
                      <Button
                        size="xs"
                        variant="ghost"
                        icon={Bot}
                        disabled={aiLoading}
                        onClick={() =>
                          handleExplainCompilerError(outputState.compileOutput || outputState.stderr)
                        }
                      >
                        {aiLoading ? 'Analyzing...' : 'Explain Error With AI Tutor'}
                      </Button>
                    )}
                  </div>

                  {outputState.compileOutput && (
                    <div className="p-3.5 rounded-xl bg-rose-950/90 border border-rose-500/40 text-rose-200 font-mono text-xs whitespace-pre-wrap">
                      <div className="text-[10px] uppercase font-bold text-rose-400 mb-1">
                        Compilation Error (GCC)
                      </div>
                      {outputState.compileOutput}
                    </div>
                  )}

                  {outputState.stderr && (
                    <div className="p-3.5 rounded-xl bg-amber-950/90 border border-amber-500/40 text-amber-200 font-mono text-xs whitespace-pre-wrap">
                      <div className="text-[10px] uppercase font-bold text-amber-400 mb-1">
                        Runtime Diagnostics (stderr)
                      </div>
                      {outputState.stderr}
                    </div>
                  )}

                  <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 text-emerald-300 font-mono text-xs whitespace-pre-wrap">
                    <div className="text-[10px] uppercase font-bold text-slate-400 mb-1">
                      Standard Output (stdout)
                    </div>
                    {outputState.stdout || '(empty stdout)'}
                  </div>
                </div>
              )}

              {/* Submit Test-Case Results */}
              {outputState?.configured && outputState.mode === 'submit' && !outputState.error && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <Pill tone={outputState.allPassed ? 'emerald' : 'amber'}>
                      {outputState.allPassed
                        ? `ALL ${outputState.totalCount} TEST CASES PASSED`
                        : `PASSED ${outputState.passedCount} OF ${outputState.totalCount} TEST CASES`}
                    </Pill>
                    {outputState.compileError && (
                      <Button
                        size="xs"
                        variant="ghost"
                        icon={Bot}
                        disabled={aiLoading}
                        onClick={() => handleExplainCompilerError(outputState.compileError)}
                      >
                        Explain Error With AI Tutor
                      </Button>
                    )}
                  </div>

                  {outputState.compileError ? (
                    <pre className="p-3.5 rounded-xl bg-rose-950/90 border border-rose-500/40 text-rose-200 font-mono text-xs whitespace-pre-wrap">
                      {outputState.compileError}
                    </pre>
                  ) : (
                    <div className="space-y-2">
                      {(outputState.testResults || []).map((tc) => (
                        <div
                          key={tc.id}
                          className={`p-3 rounded-xl border text-xs ${
                            tc.passed
                              ? 'bg-emerald-500/10 border-emerald-500/30'
                              : 'bg-rose-500/10 border-rose-500/30'
                          }`}
                        >
                          <div className="flex items-center justify-between font-bold">
                            <span className="flex items-center gap-2">
                              {tc.passed ? (
                                <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                              ) : (
                                <XCircle className="w-4 h-4 text-rose-500" />
                              )}
                              {tc.label}
                              {tc.hidden && <Pill tone="slate">Server-Isolated Hidden Case</Pill>}
                            </span>
                            <span className="font-mono text-[11px] opacity-80">
                              {tc.statusDescription}
                            </span>
                          </div>
                          {!tc.hidden && !tc.passed && (
                            <div className="mt-2 grid sm:grid-cols-3 gap-2 font-mono text-[11px]">
                              <div className="p-2 rounded bg-slate-950 text-slate-300">
                                Input: {tc.input || '(empty)'}
                              </div>
                              <div className="p-2 rounded bg-slate-950 text-emerald-300">
                                Expected: {tc.expectedOutput}
                              </div>
                              <div className="p-2 rounded bg-slate-950 text-rose-300">
                                Actual: {tc.actualOutput || '(empty)'}
                              </div>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* AI Compiler Explanation Card */}
              {aiErrorNote && (
                <div className="p-3.5 rounded-xl bg-navy-900 border border-cyan-500/30 text-xs text-slate-200">
                  <p className="font-bold text-quest-cyanLight mb-1">AI Tutor Diagnostic Guidance:</p>
                  <p className="whitespace-pre-wrap">
                    {aiErrorNote.configured ? aiErrorNote.reply : aiErrorNote.message}
                  </p>
                </div>
              )}
            </Card>
          </div>
        </div>
      </div>

      {/* Judge0 Configuration Setup Guide Modal */}
      <Modal
        open={setupModalOpen}
        onClose={() => setSetupModalOpen(false)}
        title="Configure Isolated Judge0 C Code Execution"
        maxWidth="max-w-xl"
      >
        <div className="space-y-4 text-xs sm:text-sm text-slate-600 dark:text-slate-300">
          <p>
            For security, CODEQUEST never compiles C code on the frontend or exposes private API keys in browser bundles. Execution flows through:
            <code className="block mt-1.5 p-2 rounded-lg bg-slate-950 text-quest-cyanLight font-mono text-xs">
              Frontend (Monaco) → Trusted Backend (/api/execute or Cloud Function) → Judge0 Sandbox
            </code>
          </p>

          <div className="space-y-2">
            <h4 className="font-display font-bold text-slate-900 dark:text-white">
              Option A: Judge0 CE on RapidAPI (Fastest Cloud Setup)
            </h4>
            <ol className="list-decimal pl-5 space-y-1">
              <li>Subscribe to the free tier of <strong>Judge0 CE</strong> on RapidAPI.</li>
              <li>Add these server-only variables in Vercel Project Settings (or <code className="font-mono">functions/.env</code>):</li>
            </ol>
            <pre className="p-3 rounded-xl bg-slate-950 text-emerald-300 font-mono text-xs overflow-x-auto">
{`JUDGE0_API_URL=https://judge0-ce.p.rapidapi.com
JUDGE0_API_KEY=your_rapidapi_secret_key
JUDGE0_API_HOST=judge0-ce.p.rapidapi.com`}
            </pre>
          </div>

          <div className="space-y-2">
            <h4 className="font-display font-bold text-slate-900 dark:text-white">
              Option B: Self-Hosted Judge0 Docker Instance
            </h4>
            <pre className="p-3 rounded-xl bg-slate-950 text-cyan-300 font-mono text-xs overflow-x-auto">
{`JUDGE0_API_URL=http://your-judge0-host:2358
JUDGE0_API_KEY=optional_authn_token`}
            </pre>
          </div>

          <div className="flex justify-end pt-2">
            <Button onClick={() => setSetupModalOpen(false)}>Got It</Button>
          </div>
        </div>
      </Modal>
    </AppShell>
  );
}
