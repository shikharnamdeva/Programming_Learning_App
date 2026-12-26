import React, { useEffect, useRef, useState } from 'react';
import { Sparkles } from 'lucide-react';

/**
 * Centralized CodeQuest Motion Design System Constants (Module 3.1)
 * Synchronized with CSS custom properties in `src/index.css`.
 */
export const MOTION_TOKENS = Object.freeze({
  durationFastMs: 160,
  durationNormalMs: 240,
  durationSlowMs: 340,
  durationAchievementMs: 520,
  easeFluid: 'cubic-bezier(0.22, 1, 0.36, 1)',
  easeStandard: 'cubic-bezier(0.2, 0, 0, 1)',
  easeSpring: 'cubic-bezier(0.34, 1.3, 0.64, 1)',
  tapScale: 0.97,
  // Coordinated parallel group offsets (kept tight at 0..135ms so sibling groups enter together, never sequentially slow)
  parallelGroupDelaysMs: [0, 45, 90, 135],
});

export function isReducedMotionPreferred() {
  if (typeof document !== 'undefined' && document.documentElement?.classList.contains('reduce-motion')) {
    return true;
  }
  if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }
  return false;
}

/**
 * Coordinated parallel motion wrapper using GPU-composited transform & opacity.
 * `group` (0..3) coordinates subtle parallel timing differences across screen zones.
 */
export function MotionSection({
  children,
  group = 0,
  mode = 'up',
  as: Tag = 'div',
  className = '',
  style = undefined,
  ...rest
}) {
  const safeGroup = Math.max(0, Math.min(3, Number(group) || 0));
  const delayMs = MOTION_TOKENS.parallelGroupDelaysMs[safeGroup] || 0;
  const motionCls =
    mode === 'scale'
      ? 'cq-motion-scale'
      : mode === 'achievement'
      ? 'cq-motion-achievement'
      : 'cq-motion-enter';

  return (
    <Tag
      className={`${motionCls} ${className}`}
      style={{ '--cq-delay': `${delayMs}ms`, ...style }}
      {...rest}
    >
      {children}
    </Tag>
  );
}

/**
 * Smooth numeric count-up for XP & score transitions when values change after mount.
 * Renders the exact target value immediately on initial render, in reduced-motion mode,
 * and in headless test environments so assistive tech and tests never read stale numbers.
 */
export function AnimatedNumber({
  value = 0,
  duration = 360,
  prefix = '',
  suffix = '',
  formatter = null,
}) {
  const target = Number(value) || 0;
  const [display, setDisplay] = useState(target);
  const prevRef = useRef(target);

  useEffect(() => {
    const startVal = prevRef.current;
    prevRef.current = target;

    if (
      startVal === target ||
      isReducedMotionPreferred() ||
      typeof window === 'undefined' ||
      typeof window.requestAnimationFrame !== 'function'
    ) {
      setDisplay(target);
      return undefined;
    }

    let frameId = null;
    const startTs = performance.now();

    const step = (now) => {
      const elapsed = now - startTs;
      const progress = Math.min(1, elapsed / Math.max(120, duration));
      // Fluid ease-out curve matching cubic-bezier(0.22, 1, 0.36, 1)
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = Math.round(startVal + (target - startVal) * eased);
      setDisplay(current);
      if (progress < 1) {
        frameId = window.requestAnimationFrame(step);
      }
    };

    frameId = window.requestAnimationFrame(step);
    return () => {
      if (frameId !== null && typeof window.cancelAnimationFrame === 'function') {
        window.cancelAnimationFrame(frameId);
      }
    };
  }, [target, duration]);

  const formatted = typeof formatter === 'function' ? formatter(display) : display;
  return (
    <>
      {prefix}
      {formatted}
      {suffix}
    </>
  );
}

/**
 * Restrained floating `+XP` micro-animation that glides upward and fades out.
 */
export function FloatingXpIndicator({ amount = 0, triggerKey = 0, className = '' }) {
  const [burst, setBurst] = useState(null);

  useEffect(() => {
    if (!amount || amount <= 0 || !triggerKey) return undefined;
    setBurst({ id: triggerKey, amount });
    const timer = setTimeout(() => {
      setBurst((curr) => (curr?.id === triggerKey ? null : curr));
    }, 620);
    return () => clearTimeout(timer);
  }, [amount, triggerKey]);

  if (!burst) return null;

  return (
    <span
      key={burst.id}
      aria-live="polite"
      className={`cq-xp-float inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-mono font-extrabold bg-gradient-to-r from-quest-purple to-quest-cyan text-white shadow-glow-purple ${className}`}
    >
      <Sparkles className="w-3 h-3" />+{burst.amount} XP
    </span>
  );
}
