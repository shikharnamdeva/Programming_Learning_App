import React, { useEffect } from 'react';
import { X, AlertTriangle, CheckCircle2, Info, Sparkles } from 'lucide-react';

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  className = '',
  disabled = false,
  type = 'button',
  onClick,
  icon: Icon,
  ...rest
}) {
  const variants = {
    primary:
      'bg-gradient-to-r from-quest-purple to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white shadow-glow-purple border border-purple-400/20',
    cyan:
      'bg-gradient-to-r from-quest-cyan to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white shadow-glow-cyan border border-cyan-300/20',
    emerald:
      'bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-white shadow-glow-emerald border border-emerald-300/20',
    secondary:
      'bg-slate-100 hover:bg-slate-200 text-slate-800 dark:bg-navy-800 dark:hover:bg-navy-700 dark:text-slate-100 border border-slate-200 dark:border-slate-700',
    outline:
      'bg-transparent hover:bg-slate-100 dark:hover:bg-navy-800 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700',
    danger:
      'bg-rose-600 hover:bg-rose-500 text-white border border-rose-400/30',
    ghost:
      'bg-transparent hover:bg-slate-100 dark:hover:bg-navy-800/80 text-slate-600 dark:text-slate-300',
  };

  const sizes = {
    xs: 'px-2.5 py-1.5 text-xs rounded-lg gap-1.5',
    sm: 'px-3.5 py-2 text-sm rounded-xl gap-1.5',
    md: 'px-4 py-2.5 text-sm font-semibold rounded-xl gap-2',
    lg: 'px-6 py-3.5 text-base font-bold rounded-2xl gap-2.5',
  };

  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      className={`cq-tap inline-flex items-center justify-center font-medium disabled:opacity-50 disabled:pointer-events-none focus:outline-none focus:ring-2 focus:ring-quest-purple/50 ${variants[variant] || variants.primary} ${sizes[size] || sizes.md} ${className}`}
      {...rest}
    >
      {Icon && <Icon className="w-4 h-4 shrink-0" />}
      {children}
    </button>
  );
}

export function Card({ children, className = '', glow = false, interactive = false, ...rest }) {
  return (
    <div
      className={`glass-card p-5 sm:p-6 ${glow ? 'ring-1 ring-quest-purple/30 shadow-glow-purple' : ''} ${interactive ? 'cq-card-interactive' : ''} ${className}`}
      {...rest}
    >
      {children}
    </div>
  );
}

export function Pill({ children, tone = 'purple', className = '' }) {
  const tones = {
    purple: 'bg-purple-500/10 text-purple-700 dark:text-purple-300 border-purple-500/25',
    cyan: 'bg-cyan-500/10 text-cyan-700 dark:text-cyan-300 border-cyan-500/25',
    emerald: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/25',
    amber: 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/25',
    rose: 'bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/25',
    slate: 'bg-slate-500/10 text-slate-700 dark:text-slate-300 border-slate-500/25',
  };
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 text-xs font-semibold rounded-full border ${tones[tone] || tones.purple} ${className}`}
    >
      {children}
    </span>
  );
}

export function ProgressBar({ value = 0, max = 100, tone = 'purple', size = 'md', showLabel = false, label = '' }) {
  const pct = Math.max(0, Math.min(100, max > 0 ? Math.round((value / max) * 100) : 0));
  const tones = {
    purple: 'from-quest-purple to-quest-cyan',
    emerald: 'from-emerald-500 to-teal-400',
    amber: 'from-amber-500 to-orange-400',
    cyan: 'from-cyan-500 to-blue-500',
  };
  const heights = {
    sm: 'h-2',
    md: 'h-3',
    lg: 'h-4',
  };
  return (
    <div className="w-full">
      {(showLabel || label) && (
        <div className="flex items-center justify-between text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
          <span>{label}</span>
          <span>{pct}%</span>
        </div>
      )}
      <div
        role="progressbar"
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
        className={`w-full bg-slate-200 dark:bg-navy-800 rounded-full overflow-hidden ${heights[size] || heights.md}`}
      >
        <div
          className={`h-full rounded-full bg-gradient-to-r ${tones[tone] || tones.purple}`}
          style={{
            width: `${pct}%`,
            transition: 'width var(--cq-duration-slow) var(--cq-ease-fluid)',
          }}
        />
      </div>
    </div>
  );
}

export function Modal({ open, onClose, title, children, maxWidth = 'max-w-lg' }) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape' && onClose) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={title || 'Dialog'}
    >
      <div className={`cq-motion-scale w-full ${maxWidth} glass-card p-6 relative max-h-[90vh] overflow-y-auto shadow-2xl`}>
        <div className="flex items-center justify-between pb-4 mb-4 border-b border-slate-200 dark:border-slate-800">
          <h3 className="text-lg font-display font-bold text-slate-900 dark:text-white">{title}</h3>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close modal"
              className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-navy-800"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>
        {children}
      </div>
    </div>
  );
}

export function StatCard({ icon: Icon, label, value, subtext, tone = 'purple' }) {
  const toneStyles = {
    purple: 'bg-purple-500/15 text-purple-600 dark:text-purple-400 border-purple-500/20',
    cyan: 'bg-cyan-500/15 text-cyan-600 dark:text-cyan-400 border-cyan-500/20',
    emerald: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/20',
    amber: 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/20',
  };

  return (
    <Card className="flex items-start gap-4 p-4 sm:p-5">
      {Icon && (
        <div className={`p-3 rounded-xl border ${toneStyles[tone] || toneStyles.purple}`}>
          <Icon className="w-5 h-5" />
        </div>
      )}
      <div className="min-w-0 flex-1">
        <p className="text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">{label}</p>
        <p className="text-2xl font-display font-extrabold text-slate-900 dark:text-white mt-0.5 truncate">{value}</p>
        {subtext && <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{subtext}</p>}
      </div>
    </Card>
  );
}

export function Skeleton({ className = 'h-6 w-full' }) {
  return <div className={`animate-pulse rounded-xl bg-slate-200 dark:bg-navy-800 ${className}`} />;
}

export function Tabs({ tabs, activeTab, onChange, className = '' }) {
  return (
    <div className={`inline-flex flex-wrap gap-1.5 p-1.5 rounded-2xl bg-slate-100 dark:bg-navy-900 border border-slate-200 dark:border-slate-800 ${className}`}>
      {tabs.map((tab) => {
        const active = activeTab === tab.id;
        const Icon = tab.icon;
        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => onChange(tab.id)}
            className={`cq-tap inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-sm font-semibold ${
              active
                ? 'bg-gradient-to-r from-quest-purple to-indigo-600 text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            {Icon && <Icon className="w-4 h-4" />}
            <span>{tab.label}</span>
            {tab.badge !== undefined && (
              <span className={`text-xs px-1.5 py-0.5 rounded-full ${active ? 'bg-white/20 text-white' : 'bg-slate-200 dark:bg-navy-800'}`}>
                {tab.badge}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export function ToastContainer({ toasts = [], onDismiss }) {
  if (!toasts.length) return null;
  const icons = {
    success: CheckCircle2,
    warning: AlertTriangle,
    info: Info,
    xp: Sparkles,
  };
  const styles = {
    success: 'border-emerald-500/40 bg-emerald-950/90 text-emerald-100',
    warning: 'border-amber-500/40 bg-amber-950/90 text-amber-100',
    info: 'border-cyan-500/40 bg-navy-900/95 text-slate-100',
    xp: 'border-purple-500/50 bg-gradient-to-r from-purple-950/95 to-indigo-950/95 text-purple-100 shadow-glow-purple',
  };

  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2.5 max-w-sm w-full pointer-events-none px-4 sm:px-0">
      {toasts.map((t) => {
        const Icon = icons[t.type] || Info;
        return (
          <div
            key={t.id}
            className={`cq-motion-enter pointer-events-auto flex items-start gap-3 p-3.5 rounded-2xl border backdrop-blur-md shadow-xl ${styles[t.type] || styles.info}`}
          >
            <Icon className="w-5 h-5 shrink-0 mt-0.5" />
            <div className="flex-1 text-sm font-medium">{t.message}</div>
            <button
              type="button"
              onClick={() => onDismiss(t.id)}
              className="opacity-70 hover:opacity-100"
              aria-label="Dismiss notification"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
