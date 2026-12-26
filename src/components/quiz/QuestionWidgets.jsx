import React, { useEffect, useState } from 'react';
import { ArrowUp, ArrowDown, RotateCcw, CheckCircle2, XCircle, CheckSquare, Square } from 'lucide-react';

/**
 * Deterministic shuffle seeded by question.id so arrange_code blocks start scrambled
 * (never accidentally starting in the exact solved order).
 */
function scrambleBlocks(blocks = [], correctOrder = []) {
  if (blocks.length <= 1) return blocks;
  const copy = [...blocks];
  copy.reverse();
  if (
    copy.every((b, idx) => String(b.id) === String(correctOrder[idx])) &&
    copy.length >= 2
  ) {
    const tmp = copy[0];
    copy[0] = copy[1];
    copy[1] = tmp;
  }
  return copy;
}

export function QuestionRenderer({
  question,
  value,
  onChange,
  disabled = false,
  submittedResult = null,
}) {
  const [arrangedItems, setArrangedItems] = useState([]);

  useEffect(() => {
    if (question?.type === 'arrange_code') {
      const initial = scrambleBlocks(question.blocks || [], question.correctOrder || []);
      setArrangedItems(initial);
      onChange(initial.map((b) => b.id));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [question?.id]);

  if (!question) return null;

  const moveBlock = (index, direction) => {
    if (disabled) return;
    const target = index + direction;
    if (target < 0 || target >= arrangedItems.length) return;
    const next = [...arrangedItems];
    const [removed] = next.splice(index, 1);
    next.splice(target, 0, removed);
    setArrangedItems(next);
    onChange(next.map((b) => b.id));
  };

  const resetArrange = () => {
    if (disabled) return;
    const reset = scrambleBlocks(question.blocks || [], question.correctOrder || []);
    setArrangedItems(reset);
    onChange(reset.map((b) => b.id));
  };

  const toggleMultiOption = (idx) => {
    if (disabled) return;
    const current = Array.isArray(value) ? value : [];
    const exists = current.includes(idx);
    const next = exists ? current.filter((i) => i !== idx) : [...current, idx].sort((a, b) => a - b);
    onChange(next);
  };

  return (
    <div className="space-y-4">
      {question.codeSnippet && (
        <pre className="p-4 rounded-2xl bg-slate-950 text-slate-100 font-mono text-xs sm:text-sm overflow-x-auto border border-slate-800 leading-relaxed">
          <code>{question.codeSnippet}</code>
        </pre>
      )}

      {/* 1. Multiple Choice / Predict Output / Find Error */}
      {['mcq', 'predict_output', 'find_error'].includes(question.type) && (
        <div className="grid gap-2.5">
          {(question.options || []).map((opt, idx) => {
            const isSelected = value === idx;
            const isCorrectOption =
              submittedResult !== null && idx === Number(question.correctIndex);
            const isWrongSelected =
              submittedResult !== null && isSelected && !submittedResult.isCorrect;

            let borderStyle =
              'border-slate-200 dark:border-slate-800 hover:border-quest-purple/60 bg-slate-50/70 dark:bg-navy-800/70';
            if (isCorrectOption) {
              borderStyle = 'border-emerald-500 bg-emerald-500/10 text-emerald-800 dark:text-emerald-200 cq-feedback-correct';
            } else if (isWrongSelected) {
              borderStyle = 'border-rose-500 bg-rose-500/10 text-rose-800 dark:text-rose-200 cq-feedback-wrong';
            } else if (isSelected) {
              borderStyle = 'border-quest-purple bg-quest-purple/15 ring-2 ring-quest-purple/30';
            }

            return (
              <button
                key={`${question.id}_opt_${idx}`}
                type="button"
                disabled={disabled}
                onClick={() => onChange(idx)}
                className={`cq-tap w-full text-left p-3.5 sm:p-4 rounded-xl border-2 flex items-center justify-between gap-3 ${borderStyle}`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-7 h-7 rounded-lg bg-slate-200/80 dark:bg-navy-900 font-mono text-xs font-bold flex items-center justify-center shrink-0">
                    {String.fromCharCode(65 + idx)}
                  </span>
                  <span className="text-sm font-medium break-words font-sans">{opt}</span>
                </div>
                {isCorrectOption && <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />}
                {isWrongSelected && <XCircle className="w-5 h-5 text-rose-500 shrink-0" />}
              </button>
            );
          })}
        </div>
      )}

      {/* 1b. Multiple-Select Question (Select ALL correct options) */}
      {question.type === 'multiple_select' && (
        <div className="space-y-2.5">
          <p className="text-xs font-semibold text-quest-purple dark:text-quest-cyanLight">
            Select all options that apply:
          </p>
          <div className="grid gap-2.5">
            {(question.options || []).map((opt, idx) => {
              const selectedArr = Array.isArray(value) ? value : [];
              const isSelected = selectedArr.includes(idx);
              const expectedSet = new Set((question.correctIndices || []).map(Number));
              const shouldBeSelected = submittedResult !== null && expectedSet.has(idx);
              const isWrongSelected =
                submittedResult !== null && isSelected && !expectedSet.has(idx);

              let borderStyle =
                'border-slate-200 dark:border-slate-800 hover:border-quest-purple/60 bg-slate-50/70 dark:bg-navy-800/70';
              if (shouldBeSelected) {
                borderStyle = 'border-emerald-500 bg-emerald-500/10 text-emerald-800 dark:text-emerald-200';
              } else if (isWrongSelected) {
                borderStyle = 'border-rose-500 bg-rose-500/10 text-rose-800 dark:text-rose-200 cq-feedback-wrong';
              } else if (isSelected) {
                borderStyle = 'border-quest-purple bg-quest-purple/15 ring-2 ring-quest-purple/30';
              }

              return (
                <button
                  key={`${question.id}_ms_${idx}`}
                  type="button"
                  role="checkbox"
                  aria-checked={isSelected}
                  disabled={disabled}
                  onClick={() => toggleMultiOption(idx)}
                  className={`cq-tap w-full text-left p-3.5 sm:p-4 rounded-xl border-2 flex items-center justify-between gap-3 ${borderStyle}`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {isSelected ? (
                      <CheckSquare className="w-5 h-5 text-quest-purple dark:text-quest-cyanLight shrink-0" />
                    ) : (
                      <Square className="w-5 h-5 text-slate-400 shrink-0" />
                    )}
                    <span className="w-6 h-6 rounded-md bg-slate-200/80 dark:bg-navy-900 font-mono text-xs font-bold flex items-center justify-center shrink-0">
                      {String.fromCharCode(65 + idx)}
                    </span>
                    <span className="text-sm font-medium break-words font-sans">{opt}</span>
                  </div>
                  {shouldBeSelected && <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />}
                  {isWrongSelected && <XCircle className="w-5 h-5 text-rose-500 shrink-0" />}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* 2. True / False */}
      {question.type === 'true_false' && (
        <div className="grid sm:grid-cols-2 gap-3">
          {[
            { label: 'True', boolVal: true },
            { label: 'False', boolVal: false },
          ].map((item) => {
            const isSelected = value === item.boolVal;
            const isCorrectChoice =
              submittedResult !== null && item.boolVal === Boolean(question.correctBoolean);
            const isWrongChoice =
              submittedResult !== null && isSelected && !submittedResult.isCorrect;

            let style = 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-navy-800/70';
            if (isCorrectChoice) style = 'border-emerald-500 bg-emerald-500/10 cq-feedback-correct';
            else if (isWrongChoice) style = 'border-rose-500 bg-rose-500/10 cq-feedback-wrong';
            else if (isSelected) style = 'border-quest-purple bg-quest-purple/15 ring-2 ring-quest-purple/30';

            return (
              <button
                key={item.label}
                type="button"
                disabled={disabled}
                onClick={() => onChange(item.boolVal)}
                className={`cq-tap p-4 rounded-xl border-2 font-display font-bold text-base flex items-center justify-between ${style}`}
              >
                <span>{item.label}</span>
                {isCorrectChoice && <CheckCircle2 className="w-5 h-5 text-emerald-500" />}
                {isWrongChoice && <XCircle className="w-5 h-5 text-rose-500" />}
              </button>
            );
          })}
        </div>
      )}

      {/* 3. Fill in the Blank */}
      {question.type === 'fill_blank' && (
        <div className="space-y-2">
          <label htmlFor={`input_${question.id}`} className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Type the exact token / keyword / expression:
          </label>
          <input
            id={`input_${question.id}`}
            type="text"
            disabled={disabled}
            value={typeof value === 'string' ? value : ''}
            onChange={(e) => onChange(e.target.value)}
            placeholder="Type your answer..."
            autoComplete="off"
            spellCheck="false"
            className="w-full px-4 py-3 rounded-xl bg-slate-50 dark:bg-navy-800 border-2 border-slate-300 dark:border-slate-700 font-mono text-sm text-slate-900 dark:text-white focus:outline-none focus:border-quest-purple"
          />
          {submittedResult && !submittedResult.isCorrect && (
            <p className="text-xs font-mono text-emerald-600 dark:text-emerald-400">
              Expected answer: <strong>{question.acceptedAnswers?.[0]}</strong>
            </p>
          )}
        </div>
      )}

      {/* 4. Arrange Code Blocks */}
      {question.type === 'arrange_code' && (
        <div className="space-y-2.5">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Reorder blocks from top (first) to bottom (last):</span>
            {!disabled && (
              <button
                type="button"
                onClick={resetArrange}
                className="inline-flex items-center gap-1 hover:text-quest-purple font-semibold"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Reset Order
              </button>
            )}
          </div>
          <div className="space-y-2">
            {arrangedItems.map((block, index) => (
              <div
                key={block.id}
                className="flex items-center justify-between gap-3 p-3 rounded-xl bg-slate-900 border border-slate-800 text-slate-100"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-6 h-6 rounded-md bg-navy-700 text-xs font-mono font-bold flex items-center justify-center text-quest-cyanLight shrink-0">
                    {index + 1}
                  </span>
                  <pre className="font-mono text-xs sm:text-sm whitespace-pre-wrap break-all">
                    {block.code}
                  </pre>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    disabled={disabled || index === 0}
                    onClick={() => moveBlock(index, -1)}
                    aria-label="Move block up"
                    className="cq-tap p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-30 text-slate-200"
                  >
                    <ArrowUp className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    disabled={disabled || index === arrangedItems.length - 1}
                    onClick={() => moveBlock(index, 1)}
                    aria-label="Move block down"
                    className="cq-tap p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-30 text-slate-200"
                  >
                    <ArrowDown className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 5. Debugging Challenge (Fix the code line) */}
      {question.type === 'debug_code' && (
        <div className="space-y-2">
          <label htmlFor={`debug_${question.id}`} className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Write the corrected statement:
          </label>
          <input
            id={`debug_${question.id}`}
            type="text"
            disabled={disabled}
            value={typeof value === 'string' ? value : ''}
            onChange={(e) => onChange(e.target.value)}
            placeholder="Write the fixed statement..."
            autoComplete="off"
            spellCheck="false"
            className="w-full px-4 py-3 rounded-xl bg-slate-950 border-2 border-slate-700 font-mono text-sm text-emerald-300 focus:outline-none focus:border-quest-cyan"
          />
          {submittedResult && !submittedResult.isCorrect && (
            <p className="text-xs font-mono text-emerald-600 dark:text-emerald-400">
              Reference fix: <strong>{question.acceptedFixes?.[0]}</strong>
            </p>
          )}
        </div>
      )}
    </div>
  );
}
