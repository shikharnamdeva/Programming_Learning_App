import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Play,
  RotateCcw,
  Terminal,
  Loader2,
  AlertTriangle,
  ExternalLink,
  Copy,
  Check,
} from 'lucide-react';
import { Button, Pill } from '../ui/DesignSystem';

/**
 * Official OneCompiler Embed Integration (NO custom compiler API, NO API keys, NO backend required).
 * Verified HTTP 200 with zero X-Frame-Options / CSP frame-ancestors blocking for:
 *   c, cpp, python, java, javascript, html
 * Uses OneCompiler's officially documented `postMessage` API:
 *   - `?listenToEvents=true&codeChangeEvent=true`
 *   - `populateCode` (pushes starter code & language file)
 *   - `triggerRun` (runs code inside OneCompiler's real isolated sandbox)
 *   - `message` listener strictly validated against `event.origin === 'https://onecompiler.com'`
 */

export const ONECOMPILER_LANGUAGE_CONFIG = Object.freeze({
  c: { ocLang: 'c', fileName: 'main.c', label: 'C' },
  cpp: { ocLang: 'cpp', fileName: 'main.cpp', label: 'C++' },
  python: { ocLang: 'python', fileName: 'main.py', label: 'Python' },
  java: { ocLang: 'java', fileName: 'Main.java', label: 'Java' },
  javascript: { ocLang: 'javascript', fileName: 'index.js', label: 'JavaScript' },
  'html-css': { ocLang: 'html', fileName: 'index.html', label: 'HTML & CSS' },
});

export function buildOneCompilerEmbedUrl(languageId = 'c', theme = 'dark') {
  const cfg = ONECOMPILER_LANGUAGE_CONFIG[languageId] || ONECOMPILER_LANGUAGE_CONFIG.c;
  const params = new URLSearchParams({
    theme: theme === 'light' ? 'light' : 'dark',
    hideNew: 'true',
    hideTitle: 'true',
    listenToEvents: 'true',
    codeChangeEvent: 'true',
  });
  return `https://onecompiler.com/embed/${cfg.ocLang}?${params.toString()}`;
}

export function EmbeddedCompiler({
  languageId = 'c',
  starterCode = '',
  sampleInput = '',
  theme = 'dark',
  onCodeChange = null,
}) {
  const iframeRef = useRef(null);
  const [loaded, setLoaded] = useState(false);
  const [timedOut, setTimedOut] = useState(false);
  const [copiedInput, setCopiedInput] = useState(false);
  const [latestCode, setLatestCode] = useState(starterCode);

  const langCfg =
    ONECOMPILER_LANGUAGE_CONFIG[languageId] || ONECOMPILER_LANGUAGE_CONFIG.c;
  const embedUrl = useMemo(
    () => buildOneCompilerEmbedUrl(languageId, theme),
    [languageId, theme]
  );

  // Reset loading state cleanly whenever language or theme changes the iframe URL
  useEffect(() => {
    setLoaded(false);
    setTimedOut(false);
    setLatestCode(starterCode);
  }, [embedUrl, starterCode]);

  // Show a helpful unavailable fallback if the third-party embed doesn't respond within 15s
  useEffect(() => {
    if (loaded) return undefined;
    const timer = setTimeout(() => setTimedOut(true), 15000);
    return () => clearTimeout(timer);
  }, [loaded, embedUrl]);

  const populateStarterCode = useCallback(
    (codeToSend) => {
      const win = iframeRef.current?.contentWindow;
      if (!win) return;
      win.postMessage(
        {
          eventType: 'populateCode',
          language: langCfg.ocLang,
          files: [
            {
              name: langCfg.fileName,
              content: codeToSend ?? '',
            },
          ],
        },
        'https://onecompiler.com'
      );
    },
    [langCfg.ocLang, langCfg.fileName]
  );

  const handleIframeLoad = () => {
    setLoaded(true);
    setTimedOut(false);
    if (starterCode) {
      // Short delay lets OneCompiler initialize its internal postMessage listener
      setTimeout(() => populateStarterCode(starterCode), 250);
    }
  };

  // Re-populate starter code when switching challenges inside the SAME language
  useEffect(() => {
    if (!loaded || !starterCode) return;
    populateStarterCode(starterCode);
  }, [loaded, starterCode, populateStarterCode]);

  // Strictly validate origin on incoming OneCompiler codeChangeEvent messages
  useEffect(() => {
    const onMessage = (event) => {
      if (event.origin !== 'https://onecompiler.com') return;
      const data = event.data;
      if (data && Array.isArray(data.files) && data.files[0]?.content !== undefined) {
        const updated = String(data.files[0].content);
        setLatestCode(updated);
        if (typeof onCodeChange === 'function') {
          onCodeChange(updated);
        }
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [onCodeChange]);

  const handleRunInCompiler = () => {
    const win = iframeRef.current?.contentWindow;
    if (!win) return;
    win.postMessage({ eventType: 'triggerRun' }, 'https://onecompiler.com');
  };

  const handleCopySampleInput = async () => {
    if (!sampleInput) return;
    try {
      await navigator.clipboard.writeText(sampleInput);
      setCopiedInput(true);
      setTimeout(() => setCopiedInput(false), 1800);
    } catch {
      // Clipboard optional
    }
  };

  return (
    <div className="rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-white dark:bg-navy-900 shadow-sm">
      {/* Unified CodeQuest Compiler Toolbar */}
      <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 bg-slate-50 dark:bg-navy-900">
        <div className="flex flex-wrap items-center gap-2 text-xs font-mono font-bold text-slate-700 dark:text-slate-200">
          <Terminal className="w-4 h-4 text-quest-cyan" />
          <span>{langCfg.fileName}</span>
          <Pill tone="emerald">Live Online Compiler • OneCompiler</Pill>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {sampleInput && (
            <Button
              variant="outline"
              size="xs"
              icon={copiedInput ? Check : Copy}
              onClick={handleCopySampleInput}
              title="Copy sample stdin to paste into the compiler STDIN box"
            >
              {copiedInput ? 'Input Copied' : 'Copy Sample Input'}
            </Button>
          )}
          <Button
            variant="ghost"
            size="xs"
            icon={RotateCcw}
            disabled={!loaded}
            onClick={() => populateStarterCode(starterCode)}
          >
            Reset Code
          </Button>
          <Button
            variant="emerald"
            size="sm"
            icon={Play}
            disabled={!loaded}
            onClick={handleRunInCompiler}
          >
            Run Code
          </Button>
          <a
            href={`https://onecompiler.com/${langCfg.ocLang}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-quest-purple px-1.5"
            title="Open compiler in new tab"
          >
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>

      {/* Loading / Unavailable Notice */}
      {!loaded && !timedOut && (
        <div className="px-4 py-3 bg-indigo-500/10 border-b border-indigo-500/20 flex items-center gap-2 text-xs font-medium text-indigo-700 dark:text-indigo-300">
          <Loader2 className="w-4 h-4 animate-spin shrink-0" />
          <span>Loading live {langCfg.label} compiler sandbox (no API key required)...</span>
        </div>
      )}

      {timedOut && !loaded && (
        <div className="p-4 bg-amber-500/10 border-b border-amber-500/30 flex flex-wrap items-center justify-between gap-3 text-xs text-amber-800 dark:text-amber-200">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>
              The embedded OneCompiler sandbox is taking longer than expected (check your network or ad-blocker).
            </span>
          </div>
          <a
            href={`https://onecompiler.com/${langCfg.ocLang}`}
            target="_blank"
            rel="noopener noreferrer"
          >
            <Button size="xs" variant="secondary" icon={ExternalLink}>
              Open {langCfg.label} Compiler Directly
            </Button>
          </a>
        </div>
      )}

      {/* Official OneCompiler Interactive Iframe (Code + STDIN + STDOUT + Compile Errors) */}
      <div className="relative w-full h-[520px] sm:h-[580px] bg-slate-950">
        <iframe
          key={embedUrl}
          ref={iframeRef}
          src={embedUrl}
          title={`CODEQUEST Live ${langCfg.label} Online Compiler`}
          onLoad={handleIframeLoad}
          allow="clipboard-read; clipboard-write"
          className="w-full h-full border-0"
        />
      </div>

      {/* Compact Usage Guidance */}
      <div className="px-4 py-2.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-navy-900/80 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
        <span>
          Real execution runs directly inside OneCompiler&apos;s sandbox — enter custom input in the embedded{' '}
          <strong>STDIN</strong> tab and view stdout / compile errors in <strong>OUTPUT</strong>.
        </span>
        <span className="font-mono">{latestCode ? `${latestCode.split('\n').length} lines` : ''}</span>
      </div>
    </div>
  );
}
