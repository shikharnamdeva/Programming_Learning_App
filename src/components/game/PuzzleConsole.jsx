import React, { useEffect, useState } from 'react';
import {
  Terminal,
  Send,
  HelpCircle,
  AlertCircle,
  CheckCircle2,
  DoorOpen,
  Loader2,
} from 'lucide-react';
import { getKeyMetadataForStage } from '../../services/codeEscapeEngine';
import { Button, Pill } from '../ui/DesignSystem';
import { KeyArtwork } from './KeyArtwork';

/**
 * Interactive Cyber-Terminal Puzzle Console (Stages 01..05)
 */
export function PuzzleConsole({
  puzzle,
  currentStage = 1,
  keysCollected = 0,
  submitting = false,
  feedbackError = '',
  onSubmitAnswer,
  onOpenExit,
  openingExit = false,
}) {
  const [answerInput, setAnswerInput] = useState('');
  const [showHint, setShowHint] = useState(false);

  // Clear input & hint whenever advancing to a new puzzle stage
  useEffect(() => {
    setAnswerInput('');
    setShowHint(false);
  }, [puzzle?.id, currentStage]);

  if (keysCollected >= 5) {
    return (
      <div
        data-testid="all-keys-collected-console"
        className="rounded-2xl bg-slate-900/95 border-2 border-emerald-400/60 p-6 sm:p-8 text-center space-y-4 text-white shadow-[0_0_32px_-6px_rgba(16,185,129,0.45)]"
      >
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 text-xs font-mono font-extrabold">
          <CheckCircle2 className="w-4 h-4" /> ALL 5 SECURITY KEYS ACQUIRED
        </div>
        <h3 className="text-2xl font-display font-extrabold text-white">
          Final Exit Keyholes Active!
        </h3>
        <p className="text-sm text-slate-300 max-w-md mx-auto">
          Every security puzzle is solved. Trigger <strong>OPEN EXIT</strong> now before the timer expires!
        </p>
        <div className="pt-1">
          <Button
            size="lg"
            variant="emerald"
            icon={openingExit ? Loader2 : DoorOpen}
            disabled={openingExit}
            onClick={onOpenExit}
          >
            {openingExit ? 'OPENING EXIT...' : 'OPEN EXIT'}
          </Button>
        </div>
      </div>
    );
  }

  if (!puzzle || puzzle.locked) {
    return (
      <div className="rounded-2xl bg-slate-900/90 border border-slate-800 p-6 text-center text-slate-400 text-sm">
        Synchronizing Stage 0{currentStage} puzzle terminal...
      </div>
    );
  }

  const keyMeta = getKeyMetadataForStage(puzzle.stage || currentStage);

  const handleFormSubmit = (e) => {
    e.preventDefault();
    if (!answerInput.trim() || submitting) return;
    onSubmitAnswer(answerInput);
  };

  return (
    <section
      aria-label={`Stage 0${puzzle.stage} Puzzle Console`}
      data-testid="escape-puzzle-console"
      className="rounded-2xl bg-slate-950/95 border border-slate-700/90 overflow-hidden shadow-xl text-white"
    >
      {/* Terminal Top Header */}
      <div className="px-4 sm:px-6 py-3.5 bg-slate-900/95 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <Terminal className="w-4 h-4 text-quest-cyanLight shrink-0" />
          <span className="font-mono text-xs font-extrabold text-cyan-300">
            STAGE 0{puzzle.stage} / 05
          </span>
          <Pill tone="purple">{puzzle.archetypeLabel || 'Code Security Puzzle'}</Pill>
        </div>

        <div className="flex items-center gap-2 px-2.5 py-1 rounded-xl bg-slate-950 border border-slate-800">
          <KeyArtwork stage={keyMeta.stage} size="sm" illuminated />
          <span className="text-[11px] font-mono font-bold text-slate-200">
            TARGET: {keyMeta.codeLabel} — {keyMeta.name}
          </span>
        </div>
      </div>

      {/* Puzzle Body */}
      <div className="p-4 sm:p-6 space-y-4">
        <div className="space-y-1">
          <h3 className="text-lg sm:text-xl font-display font-extrabold text-white">
            {puzzle.title}
          </h3>
          {puzzle.storyHook && (
            <p className="text-xs text-cyan-300/90 font-medium">{puzzle.storyHook}</p>
          )}
          <p className="text-sm text-slate-200 pt-1">{puzzle.prompt}</p>
        </div>

        {/* Code Terminal Block */}
        <div className="rounded-xl bg-[#070B16] border border-slate-800 p-4 overflow-x-auto">
          <pre className="text-xs sm:text-sm font-mono text-cyan-100 leading-relaxed whitespace-pre">
            <code>{puzzle.codeSnippet}</code>
          </pre>
        </div>

        {/* Error Feedback on Wrong Submission */}
        {feedbackError && (
          <div
            role="alert"
            data-testid="puzzle-error-banner"
            className="cq-feedback-wrong p-3.5 rounded-xl bg-rose-500/15 border border-rose-500/40 text-xs sm:text-sm text-rose-200 flex items-start gap-2.5"
          >
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
            <span>{feedbackError}</span>
          </div>
        )}

        {/* Code Input Form */}
        <form onSubmit={handleFormSubmit} className="space-y-3">
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="escape-code-input"
                className="text-[11px] font-mono font-bold uppercase tracking-wider text-slate-400"
              >
                {puzzle.inputFormatHint || 'Enter exact unlock code / expression'}
              </label>

              {puzzle.hint && (
                <button
                  type="button"
                  onClick={() => setShowHint((h) => !h)}
                  className="text-xs font-semibold text-quest-cyanLight hover:underline inline-flex items-center gap-1"
                >
                  <HelpCircle className="w-3.5 h-3.5" />
                  {showHint ? 'Hide Signal Hint' : 'Signal Hint'}
                </button>
              )}
            </div>

            {showHint && puzzle.hint && (
              <div className="mb-2.5 p-3 rounded-xl bg-cyan-500/10 border border-cyan-400/30 text-xs text-cyan-200">
                <strong>HINT:</strong> {puzzle.hint}
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-2.5">
              <input
                id="escape-code-input"
                data-testid="escape-code-input"
                type="text"
                autoComplete="off"
                spellCheck={false}
                disabled={submitting}
                value={answerInput}
                onChange={(e) => setAnswerInput(e.target.value)}
                placeholder="Type your exact code or output..."
                className="flex-1 px-4 py-3 rounded-xl bg-slate-900 border border-slate-700 text-sm font-mono text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-quest-cyan"
              />
              <Button
                type="submit"
                variant="cyan"
                size="md"
                disabled={submitting || !answerInput.trim()}
                icon={submitting ? Loader2 : Send}
                data-testid="submit-escape-code-btn"
                className="sm:px-6"
              >
                {submitting ? 'VERIFYING...' : 'UNLOCK KEY'}
              </Button>
            </div>
          </div>
        </form>
      </div>
    </section>
  );
}
