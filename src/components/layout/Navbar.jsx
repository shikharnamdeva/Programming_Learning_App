import React from 'react';
import { Link } from 'react-router-dom';
import { Sun, Moon, Code2, Sparkles, Flame, Trophy } from 'lucide-react';
import { useTheme } from '../../contexts/ThemeContext';
import { Button, Pill } from '../ui/DesignSystem';

export function PublicNavbar({ user, onOpenAuth }) {
  const { theme, toggleTheme } = useTheme();

  return (
    <header className="sticky top-0 z-40 glass-panel border-b border-slate-200/80 dark:border-slate-800/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        <Link to="/" className="flex items-center gap-2.5 group">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-quest-purple to-quest-cyan flex items-center justify-center text-white shadow-glow-purple">
            <Code2 className="w-5 h-5" />
          </div>
          <div>
            <span className="font-display font-extrabold text-lg tracking-tight text-slate-900 dark:text-white">
              CODE<span className="text-gradient-quest">QUEST</span>
            </span>
          </div>
        </Link>

        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-300">
          <a href="#how-it-works" className="hover:text-quest-purple dark:hover:text-quest-cyanLight transition-colors">
            How It Works
          </a>
          <a href="#courses" className="hover:text-quest-purple dark:hover:text-quest-cyanLight transition-colors">
            Courses
          </a>
          <a href="#badges" className="hover:text-quest-purple dark:hover:text-quest-cyanLight transition-colors">
            Achievements
          </a>
          <a href="#leaderboard-preview" className="hover:text-quest-purple dark:hover:text-quest-cyanLight transition-colors">
            Leaderboard
          </a>
        </nav>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
            className="p-2 rounded-xl border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-navy-800 transition-colors"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
          </button>

          {user ? (
            <div className="flex items-center gap-2.5">
              <Pill tone="amber" className="hidden sm:inline-flex">
                <Flame className="w-3.5 h-3.5" />
                {user.currentStreak || 0}d
              </Pill>
              <Pill tone="purple" className="hidden sm:inline-flex">
                <Trophy className="w-3.5 h-3.5" />
                {user.totalXP || 0} XP
              </Pill>
              <Link to="/dashboard">
                <Button size="sm" icon={Sparkles}>
                  Dashboard
                </Button>
              </Link>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link to="/auth?mode=login">
                <Button variant="ghost" size="sm" onClick={onOpenAuth}>
                  Log In
                </Button>
              </Link>
              <Link to="/auth?mode=register">
                <Button variant="primary" size="sm" icon={Sparkles} onClick={onOpenAuth}>
                  Start Free
                </Button>
              </Link>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
