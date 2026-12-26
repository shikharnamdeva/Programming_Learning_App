import React, { useEffect, useMemo, useState } from 'react';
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
  Bug,
  FolderGit2,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { AppShell } from '../components/layout/AppShell';
import { Button, Card, Modal, Pill, Tabs } from '../components/ui/DesignSystem';
import { FloatingXpIndicator, MotionSection } from '../components/ui/MotionPrimitives';
import { EmbeddedCompiler } from '../components/compiler/EmbeddedCompiler';
import { INITIAL_LANGUAGES } from '../data/languages';
import {
  getCodingChallengesForLanguage,
  getCodingChallengeById,
  getDebuggingLabsForLanguage,
} from '../data/curriculum';
import {
  runCodeOnTrustedBackend,
  submitChallengeOnTrustedBackend,
} from '../services/codeExecutionService';
import {
  recordVerifiedCodingChallengePass,
  recordDebuggingLabPass,
} from '../services/backendService';
import { buildTransactionId } from '../services/gameEngine';
import { requestAiTutorHelp } from '../services/aiTutorService';

const EXECUTION_LANGUAGES = INITIAL_LANGUAGES.filter((l) =>
  ['c', 'cpp', 'python', 'javascript', 'java', 'html-css'].includes(l.id)
);

export default function CodingPlaygroundPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { user, snapshot, refreshSnapshot, pushToast, enqueueBadgeCelebrations } = useAuth();
  const { theme } = useTheme();

  const paramChallengeId = searchParams.get('challenge');
  const paramChallenge = paramChallengeId ? getCodingChallengeById(paramChallengeId) : null;
  const initialLang =
    searchParams.get('lang') ||
    paramChallenge?.languageId ||
    (['c', 'cpp', 'python', 'javascript', 'java', 'html-css'].includes(user?.selectedLanguage)
      ? user.selectedLanguage
      : 'c');

  const [labTab, setLabTab] = useState(searchParams.get('tab') || 'challenges'); // 'challenges' | 'projects' | 'debug'
  const [compilerView, setCompilerView] = useState('live'); // 'live' (OneCompiler embed — zero API keys) | 'judge0' (optional backend tests)
  const [selectedLangId, setSelectedLangId] = useState(
    EXECUTION_LANGUAGES.some((l) => l.id === initialLang) ? initialLang : 'c'
  );

  const langChallenges = useMemo(
    () => getCodingChallengesForLanguage(selectedLangId),
    [selectedLangId]
  );
  const filteredChallenges = useMemo(() => {
    if (labTab === 'projects') {
      const projs = langChallenges.filter((c) => c.category === 'project');
      return projs.length > 0 ? projs : langChallenges;
    }
    return langChallenges;
  }, [langChallenges, labTab]);

  const debugLabs = useMemo(
    () => getDebuggingLabsForLanguage(selectedLangId),
    [selectedLangId]
  );

  const [selectedChallengeId, setSelectedChallengeId] = useState(
    paramChallenge?.id || filteredChallenges[0]?.id || 'c_challenge_01'
  );
  const [selectedDebugId, setSelectedDebugId] = useState(
    debugLabs[0]?.id || 'debug_lab_c_01'
  );

  const [code, setCode] = useState('');
  const [stdin, setStdin] = useState('');
  const [running, setRunning] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [outputState, setOutputState] = useState(null);
  const [debugEvalState, setDebugEvalState] = useState(null);
  const [setupModalOpen, setSetupModalOpen] = useState(false);
  const [xpBurst, setXpBurst] = useState({ key: 0, amount: 0 });

  const [aiErrorNote, setAiErrorNote] = useState(null);
  const [aiLoading, setAiLoading] = useState(false);

  const activeLang =
    EXECUTION_LANGUAGES.find((l) => l.id === selectedLangId) || EXECUTION_LANGUAGES[0];

  const activeChallenge =
    filteredChallenges.find((c) => c.id === selectedChallengeId) ||
    filteredChallenges[0] ||
    null;

  const activeDebugLab =
    debugLabs.find((d) => d.id === selectedDebugId) || debugLabs[0] || null;

  useEffect(() => {
    if (filteredChallenges.length > 0 && !filteredChallenges.some((c) => c.id === selectedChallengeId)) {
      setSelectedChallengeId(filteredChallenges[0].id);
    }
  }, [filteredChallenges, selectedChallengeId]);

  useEffect(() => {
    if (debugLabs.length > 0 && !debugLabs.some((d) => d.id === selectedDebugId)) {
      setSelectedDebugId(debugLabs[0].id);
    }
  }, [debugLabs, selectedDebugId]);

  useEffect(() => {
    setOutputState(null);
    setDebugEvalState(null);
    setAiErrorNote(null);

    if (labTab === 'debug' && activeDebugLab) {
      setCode(activeDebugLab.buggyCode);
      setStdin(activeDebugLab.sampleInput || '');
      return;
    }

    if (activeChallenge && activeChallenge.languageId === selectedLangId) {
      setCode(activeChallenge.starterCode);
      setStdin(activeChallenge.sampleInput || '');
    } else {
      setCode(activeLang.defaultStarterCode);
      setStdin('');
    }
  }, [labTab, selectedLangId, activeChallenge, activeDebugLab, activeLang]);

  const claimedTxSet = new Set((snapshot?.transactions || []).map((t) => t.id));
  const isChallengeRewardClaimed =
    activeChallenge &&
    claimedTxSet.has(buildTransactionId(user?.uid, 'coding_challenge', activeChallenge.id));
  const isDebugRewardClaimed =
    activeDebugLab &&
    claimedTxSet.has(buildTransactionId(user?.uid, 'debug_lab', activeDebugLab.id));

  const handleLanguageChange = (newLangId) => {
    setSelectedLangId(newLangId);
    setSearchParams({ lang: newLangId, tab: labTab });
  };

  const handleChallengeChange = (newId) => {
    setSelectedChallengeId(newId);
    setSearchParams({ lang: selectedLangId, tab: labTab, challenge: newId });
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
    if (!activeChallenge) return;
    setSubmitting(true);
    setAiErrorNote(null);
    try {
      const res = await submitChallengeOnTrustedBackend({
        language: selectedLangId,
        sourceCode: code,
        challengeId: activeChallenge.id,
      });
      setOutputState(res);

      if (res.configured && res.allPassed) {
        const localReward = await recordVerifiedCodingChallengePass({
          uid: user.uid,
          challengeId: activeChallenge.id,
          languageId: selectedLangId,
        });
        const xpWon = res.xpAwarded ?? localReward?.xpAwarded ?? 0;
        if (xpWon > 0) {
          setXpBurst({ key: Date.now(), amount: xpWon });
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

  const handleVerifyDebugFix = async () => {
    if (!activeDebugLab) return;
    setSubmitting(true);
    try {
      const hasFixPattern = activeDebugLab.requiredPattern.test(code);
      const stillHasBug = activeDebugLab.forbiddenPattern.test(code);

      if (!hasFixPattern || stillHasBug) {
        setDebugEvalState({
          passed: false,
          message: `Defect still detected. Hint: ${activeDebugLab.referenceHint}`,
        });
        return;
      }

      const reward = await recordDebuggingLabPass({
        uid: user.uid,
        labId: activeDebugLab.id,
        languageId: selectedLangId,
      });
      const xpWon = reward?.xpAwarded ?? 0;
      setDebugEvalState({
        passed: true,
        xpWon,
        message:
          xpWon > 0
            ? `Defect repaired and verified! +${xpWon} XP awarded.`
            : 'Defect repaired and verified! (XP previously claimed)',
      });
      if (xpWon > 0) {
        setXpBurst({ key: Date.now(), amount: xpWon });
        pushToast(`Debugging Lab Cleared! +${xpWon} XP!`, 'xp');
      }
      if (reward?.badgesUnlocked?.length) {
        enqueueBadgeCelebrations(reward.badgesUnlocked);
      }
      await refreshSnapshot(user.uid);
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
      levelTitle: activeChallenge?.title || `${activeLang.name} Playground`,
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
        <MotionSection group={0} className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-1.5">
              <Pill tone="emerald">LIVE ONECOMPILER SANDBOX (NO API REQUIRED)</Pill>
              <Pill tone="purple">6 LANGUAGES SUPPORTED</Pill>
              <FloatingXpIndicator amount={xpBurst.amount} triggerKey={xpBurst.key} />
            </div>
            <h1 className="text-2xl sm:text-3xl font-display font-extrabold text-slate-900 dark:text-white">
              Coding Playground, Projects &amp; Debugging Lab
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {labTab !== 'debug' && (
              <div className="inline-flex rounded-xl border border-slate-300 dark:border-slate-700 overflow-hidden text-xs font-bold">
                <button
                  type="button"
                  onClick={() => setCompilerView('live')}
                  className={`px-3 py-2 ${
                    compilerView === 'live'
                      ? 'bg-quest-purple text-white'
                      : 'bg-white dark:bg-navy-900 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  Live Compiler
                </button>
                <button
                  type="button"
                  onClick={() => setCompilerView('judge0')}
                  className={`px-3 py-2 ${
                    compilerView === 'judge0'
                      ? 'bg-quest-purple text-white'
                      : 'bg-white dark:bg-navy-900 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  Graded Tests
                </button>
              </div>
            )}

            <select
              aria-label="Programming language selector"
              value={selectedLangId}
              onChange={(e) => handleLanguageChange(e.target.value)}
              className="px-3.5 py-2.5 rounded-xl bg-white dark:bg-navy-900 border border-slate-300 dark:border-slate-700 text-sm font-bold text-slate-900 dark:text-white"
            >
              {EXECUTION_LANGUAGES.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.icon} {l.name}
                </option>
              ))}
            </select>

            <Button variant="secondary" size="sm" icon={Wrench} onClick={() => setSetupModalOpen(true)}>
              Execution Setup
            </Button>
          </div>
        </MotionSection>

        {/* Coordinated Mode Tabs: Challenges / Practical Projects / Debugging Lab */}
        <MotionSection group={1} className="flex flex-wrap items-center justify-between gap-3">
          <Tabs
            activeTab={labTab}
            onChange={(t) => {
              setLabTab(t);
              setSearchParams({ lang: selectedLangId, tab: t });
            }}
            tabs={[
              { id: 'challenges', label: 'Coding Challenges', icon: Terminal, badge: langChallenges.length },
              {
                id: 'projects',
                label: 'Practical Projects',
                icon: FolderGit2,
                badge: langChallenges.filter((c) => c.category === 'project').length || langChallenges.length,
              },
              { id: 'debug', label: 'Debugging Lab', icon: Bug, badge: debugLabs.length },
            ]}
          />

          {labTab === 'debug' ? (
            debugLabs.length > 0 && (
              <select
                aria-label="Debugging lab scenario selector"
                value={activeDebugLab?.id || ''}
                onChange={(e) => setSelectedDebugId(e.target.value)}
                className="px-3.5 py-2 rounded-xl bg-white dark:bg-navy-900 border border-slate-300 dark:border-slate-700 text-xs sm:text-sm font-semibold text-slate-900 dark:text-white max-w-md"
              >
                {debugLabs.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.title}
                  </option>
                ))}
              </select>
            )
          ) : (
            filteredChallenges.length > 0 && (
              <select
                aria-label="Coding challenge selector"
                value={activeChallenge?.id || ''}
                onChange={(e) => handleChallengeChange(e.target.value)}
                className="px-3.5 py-2 rounded-xl bg-white dark:bg-navy-900 border border-slate-300 dark:border-slate-700 text-xs sm:text-sm font-semibold text-slate-900 dark:text-white max-w-md"
              >
                {filteredChallenges.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title} ({c.difficulty.toUpperCase()})
                  </option>
                ))}
              </select>
            )
          )}
        </MotionSection>

        {/* Active Prompt Banner */}
        <MotionSection group={2}>
          {labTab === 'debug' && activeDebugLab ? (
            <Card className="p-5 bg-gradient-to-r from-amber-500/10 via-rose-500/5 to-purple-500/10 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <Pill tone="amber">🐞 DEBUGGING LAB</Pill>
                  {isDebugRewardClaimed ? (
                    <Pill tone="slate">✓ +15 XP Claimed</Pill>
                  ) : (
                    <Pill tone="emerald">+15 XP First-Time Fix</Pill>
                  )}
                </div>
                <span className="text-xs font-mono text-slate-500">
                  Expected Output: <strong>{activeDebugLab.expectedOutput}</strong>
                </span>
              </div>
              <h2 className="text-lg font-display font-bold text-slate-900 dark:text-white">
                {activeDebugLab.title}
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
                <strong>Observed Failure: </strong>
                {activeDebugLab.symptom}
              </p>
            </Card>
          ) : (
            activeChallenge && (
              <Card className="p-5 bg-gradient-to-r from-quest-purple/10 via-transparent to-quest-cyan/10 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Pill tone={activeChallenge.category === 'project' ? 'cyan' : 'purple'}>
                      {activeChallenge.category === 'project' ? 'PRACTICAL PROJECT' : 'GRADED CHALLENGE'}
                    </Pill>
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
                      <Pill tone="slate">✓ +20 XP Claimed</Pill>
                    ) : (
                      <Pill tone="emerald">+20 XP First-Time Pass</Pill>
                    )}
                  </div>
                  <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
                    Public + Hidden Server Test Cases
                  </span>
                </div>
                <h2 className="text-lg font-display font-bold text-slate-900 dark:text-white">
                  {activeChallenge.title}
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {activeChallenge.description}
                </p>
              </Card>
            )
          )}
        </MotionSection>

        {/* Embedded Official OneCompiler Live Sandbox for Challenges & Projects (NO custom API / NO keys!) */}
        {labTab !== 'debug' && compilerView === 'live' ? (
          <MotionSection group={3}>
            <EmbeddedCompiler
              languageId={selectedLangId}
              starterCode={
                activeChallenge && activeChallenge.languageId === selectedLangId
                  ? activeChallenge.starterCode
                  : activeLang.defaultStarterCode
              }
              sampleInput={
                activeChallenge && activeChallenge.languageId === selectedLangId
                  ? activeChallenge.sampleInput || ''
                  : ''
              }
              theme={theme}
              onCodeChange={(updated) => setCode(updated)}
            />
          </MotionSection>
        ) : (
        /* Split Editor & Execution I/O Panels (Debugging Lab / Verify Bug Fixes kept 100% EXACTLY unchanged!) */
        <MotionSection group={3} className="grid lg:grid-cols-12 gap-5">
          {/* Monaco Code Editor */}
          <Card className="lg:col-span-7 p-0 overflow-hidden flex flex-col">
            <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 bg-slate-50 dark:bg-navy-900">
              <div className="flex items-center gap-2 text-xs font-mono font-bold text-slate-600 dark:text-slate-300">
                <Terminal className="w-4 h-4 text-quest-cyan" />
                <span>
                  main.
                  {selectedLangId === 'python'
                    ? 'py'
                    : selectedLangId === 'javascript'
                    ? 'js'
                    : selectedLangId === 'java'
                    ? 'java'
                    : selectedLangId}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Button
                  variant="ghost"
                  size="xs"
                  icon={RotateCcw}
                  onClick={() => {
                    if (labTab === 'debug' && activeDebugLab) {
                      setCode(activeDebugLab.buggyCode);
                    } else if (activeChallenge) {
                      setCode(activeChallenge.starterCode);
                    } else {
                      setCode(activeLang.defaultStarterCode);
                    }
                    setOutputState(null);
                    setDebugEvalState(null);
                  }}
                >
                  Reset
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  icon={Play}
                  disabled={running || submitting}
                  onClick={handleRunCode}
                >
                  {running ? 'Running...' : 'Run Code'}
                </Button>
                {labTab === 'debug' ? (
                  <Button
                    variant="emerald"
                    size="sm"
                    icon={Bug}
                    disabled={running || submitting}
                    onClick={handleVerifyDebugFix}
                  >
                    {submitting ? 'Checking...' : 'Verify Bug Fix'}
                  </Button>
                ) : (
                  <Button
                    variant="emerald"
                    size="sm"
                    icon={Send}
                    disabled={running || submitting || !activeChallenge}
                    onClick={handleSubmitChallenge}
                  >
                    {submitting ? 'Evaluating...' : 'Submit Tests'}
                  </Button>
                )}
              </div>
            </div>

            <div className="h-[420px] w-full">
              <Editor
                height="100%"
                language={activeLang.monacoLanguage}
                theme={theme === 'dark' ? 'vs-dark' : 'light'}
                value={code}
                onChange={(val) => setCode(val ?? '')}
                options={{
                  minimap: { enabled: false },
                  fontSize: 14,
                  fontFamily: "'JetBrains Mono', 'Fira Code', Consolas, monospace",
                  scrollBeyondLastLine: false,
                  automaticLayout: true,
                  tabSize: 4,
                  padding: { top: 14 },
                }}
              />
            </div>
          </Card>

          {/* Standard Input & Execution Diagnostics */}
          <div className="lg:col-span-5 space-y-5">
            <Card className="space-y-2.5 p-4 sm:p-5">
              <label
                htmlFor="playground-stdin"
                className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400"
              >
                Standard Input (stdin for Run)
              </label>
              <textarea
                id="playground-stdin"
                rows={3}
                value={stdin}
                onChange={(e) => setStdin(e.target.value)}
                placeholder="Provide custom standard input lines here..."
                className="w-full p-3 rounded-xl bg-slate-50 dark:bg-navy-800 border border-slate-300 dark:border-slate-700 font-mono text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-quest-purple"
              />
            </Card>

            {debugEvalState && (
              <Card
                className={`cq-expand-panel p-4 border-2 ${
                  debugEvalState.passed
                    ? 'border-emerald-500/40 bg-emerald-500/10'
                    : 'border-amber-500/40 bg-amber-500/10'
                }`}
              >
                <div className="flex items-start gap-2.5 text-xs sm:text-sm">
                  {debugEvalState.passed ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />
                  ) : (
                    <AlertTriangle className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
                  )}
                  <p className="font-semibold text-slate-800 dark:text-slate-100">
                    {debugEvalState.message}
                  </p>
                </div>
              </Card>
            )}

            <Card className="space-y-4 p-4 sm:p-5 min-h-[250px]">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Execution Output &amp; Test Verdict
                </h3>
                {outputState?.time && (
                  <Pill tone="slate">
                    {outputState.time}s • {outputState.memory || 0} KB
                  </Pill>
                )}
              </div>

              {!outputState && (
                <div className="py-10 text-center text-xs text-slate-500 dark:text-slate-400 space-y-2">
                  <Terminal className="w-8 h-8 mx-auto opacity-40" />
                  <p>
                    Click <strong>Run Code</strong> to test with custom stdin, or{' '}
                    <strong>{labTab === 'debug' ? 'Verify Bug Fix' : 'Submit Tests'}</strong> to evaluate.
                  </p>
                </div>
              )}

              {outputState && outputState.configured === false && (
                <div className="p-4 rounded-2xl bg-amber-500/10 border-2 border-amber-500/40 space-y-3">
                  <div className="flex items-center gap-2 text-amber-700 dark:text-amber-300 font-display font-bold text-sm">
                    <AlertTriangle className="w-5 h-5 shrink-0" />
                    <span>Isolated Code Execution Not Configured</span>
                  </div>
                  <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                    {outputState.message}
                  </p>
                  <Button size="xs" variant="secondary" icon={Wrench} onClick={() => setSetupModalOpen(true)}>
                    View Judge0 Backend Setup Guide
                  </Button>
                </div>
              )}

              {outputState?.configured && outputState.error && (
                <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-700 dark:text-rose-300 font-mono">
                  {outputState.error}
                </div>
              )}

              {outputState?.configured && outputState.mode === 'run' && !outputState.error && (
                <div className="space-y-3">
                  <Pill tone={outputState.statusId === 3 ? 'emerald' : 'amber'}>
                    Status: {outputState.statusDescription}
                  </Pill>

                  {outputState.compileOutput && (
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-rose-500">Compiler Output</span>
                        <button
                          type="button"
                          onClick={() => handleExplainCompilerError(outputState.compileOutput)}
                          className="inline-flex items-center gap-1 text-xs font-bold text-quest-cyan hover:underline"
                        >
                          <Bot className="w-3.5 h-3.5" /> Explain Error
                        </button>
                      </div>
                      <pre className="p-3 rounded-xl bg-rose-950/80 border border-rose-500/30 text-rose-200 font-mono text-xs overflow-x-auto whitespace-pre-wrap">
                        {outputState.compileOutput}
                      </pre>
                    </div>
                  )}

                  {outputState.stderr && (
                    <div className="space-y-1">
                      <span className="text-xs font-bold text-amber-500">Runtime Stderr</span>
                      <pre className="p-3 rounded-xl bg-amber-950/80 border border-amber-500/30 text-amber-200 font-mono text-xs overflow-x-auto whitespace-pre-wrap">
                        {outputState.stderr}
                      </pre>
                    </div>
                  )}

                  <div className="space-y-1">
                    <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400">Standard Output (stdout)</span>
                    <pre className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-emerald-300 font-mono text-xs overflow-x-auto whitespace-pre-wrap min-h-[56px]">
                      {outputState.stdout || '(empty stdout)'}
                    </pre>
                  </div>
                </div>
              )}

              {outputState?.configured && outputState.mode === 'submit' && !outputState.error && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <Pill tone={outputState.allPassed ? 'emerald' : 'rose'}>
                      {outputState.allPassed
                        ? `ALL ${outputState.totalCount} TEST CASES PASSED`
                        : `${outputState.passedCount}/${outputState.totalCount} TEST CASES PASSED`}
                    </Pill>
                    {outputState.allPassed && <Sparkles className="w-4 h-4 text-emerald-500" />}
                  </div>

                  {outputState.compileError ? (
                    <pre className="p-3 rounded-xl bg-rose-950/80 border border-rose-500/30 text-rose-200 font-mono text-xs overflow-x-auto whitespace-pre-wrap">
                      {outputState.compileError}
                    </pre>
                  ) : (
                    <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                      {(outputState.testResults || []).map((tr) => (
                        <div
                          key={tr.id}
                          className={`p-3 rounded-xl border text-xs space-y-1 ${
                            tr.passed
                              ? 'bg-emerald-500/10 border-emerald-500/30'
                              : 'bg-rose-500/10 border-rose-500/30'
                          }`}
                        >
                          <div className="flex items-center justify-between font-bold">
                            <span className="flex items-center gap-1.5">
                              {tr.passed ? (
                                <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                              ) : (
                                <XCircle className="w-4 h-4 text-rose-500" />
                              )}
                              {tr.label}
                            </span>
                            {tr.hidden && (
                              <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
                                <Lock className="w-3 h-3" /> Hidden Server Test
                              </span>
                            )}
                          </div>
                          {!tr.hidden && !tr.passed && (
                            <p className="font-mono text-[11px] text-slate-600 dark:text-slate-300">
                              Expected: &quot;{tr.expectedOutput}&quot; | Got: &quot;{tr.actualOutput}&quot;
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {aiLoading && <p className="text-xs text-quest-cyan">Requesting AI Tutor diagnostics...</p>}
              {aiErrorNote && (
                <div className="p-3 rounded-xl bg-navy-900 text-slate-200 border border-cyan-500/30 text-xs space-y-1">
                  <strong className="text-quest-cyanLight">AI Tutor Diagnostic: </strong>
                  <p>{aiErrorNote.configured ? aiErrorNote.reply : aiErrorNote.message}</p>
                </div>
              )}
            </Card>
          </div>
        </MotionSection>
        )}
      </div>

      <Modal
        open={setupModalOpen}
        onClose={() => setSetupModalOpen(false)}
        title="Secure Judge0 Code Execution Configuration"
        maxWidth="max-w-xl"
      >
        <div className="space-y-4 text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
          <p>
            CODEQUEST executes C, C++, Python, JavaScript, and Java code exclusively through a{' '}
            <strong>Trusted Backend Proxy</strong> (<code className="font-mono">/api/execute</code> on Vercel or{' '}
            <code className="font-mono">executeCode</code> on Firebase Cloud Functions).
          </p>
          <pre className="p-3.5 rounded-xl bg-slate-950 text-emerald-300 font-mono text-xs overflow-x-auto">
{`# Server-only Environment Variables (Vercel or functions/.env)
JUDGE0_API_URL=https://judge0-ce.p.rapidapi.com
JUDGE0_API_KEY=<your-private-rapidapi-or-selfhosted-judge0-token>
JUDGE0_API_HOST=judge0-ce.p.rapidapi.com`}
          </pre>
        </div>
      </Modal>
    </AppShell>
  );
}
