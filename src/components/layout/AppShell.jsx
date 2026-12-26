import React, { useState } from 'react';
import { Link, NavLink, Navigate, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Map,
  Gamepad2,
  Terminal,
  Award,
  Trophy,
  Crown,
  User,
  Settings,
  ShieldAlert,
  Sun,
  Moon,
  Flame,
  Sparkles,
  LogOut,
  Menu,
  X,
  Code2,
  Database,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';
import { getFirebaseSetupStatus } from '../../lib/firebase';
import { Pill, Skeleton, Modal, Button } from '../ui/DesignSystem';
import { ProfileAvatar } from '../avatar/ProfileAvatar';

export function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-navy-950 p-6">
        <div className="max-w-md w-full space-y-4">
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-40 w-full" />
          <Skeleton className="h-24 w-full" />
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to={`/auth?mode=login&redirect=${encodeURIComponent(location.pathname)}`} replace />;
  }

  return children;
}

export function AdminRoute({ children }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-navy-950 p-6">
        <Skeleton className="h-40 max-w-md w-full" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/auth?mode=login" replace />;
  }

  if (!user.isAdmin) {
    return (
      <AppShell>
        <div className="max-w-xl mx-auto mt-12 glass-card p-8 text-center space-y-4">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-rose-500/15 text-rose-500 flex items-center justify-center">
            <ShieldAlert className="w-7 h-7" />
          </div>
          <h1 className="text-2xl font-display font-extrabold text-slate-900 dark:text-white">
            Administrator Access Required
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            Admin capabilities are protected by role-based access control (Firebase Custom Claims <code className="font-mono text-xs bg-slate-200 dark:bg-navy-800 px-1.5 py-0.5 rounded">admin: true</code> or the documented Sandbox Root Administrator account). Editable frontend variables cannot unlock this route.
          </p>
          <Link to="/dashboard">
            <Button variant="primary" className="mt-2">Return to Learner Dashboard</Button>
          </Link>
        </div>
      </AppShell>
    );
  }

  return children;
}

export function BadgeCelebrationModal() {
  const { activeBadgeCelebration, shiftBadgeCelebration } = useAuth();
  if (!activeBadgeCelebration) return null;

  return (
    <Modal
      open={Boolean(activeBadgeCelebration)}
      onClose={shiftBadgeCelebration}
      title="Achievement Unlocked!"
      maxWidth="max-w-md"
    >
      <div className="text-center space-y-5 py-2">
        <div className="cq-motion-achievement w-24 h-24 mx-auto rounded-3xl bg-gradient-to-br from-quest-purple via-indigo-500 to-quest-cyan p-0.5 shadow-glow-purple">
          <div className="w-full h-full rounded-[22px] bg-white dark:bg-navy-900 flex items-center justify-center text-5xl">
            {activeBadgeCelebration.icon}
          </div>
        </div>
        <div>
          <Pill tone="amber" className="mb-2">NEW BADGE EARNED</Pill>
          <h4 className="text-2xl font-display font-extrabold text-slate-900 dark:text-white">
            {activeBadgeCelebration.name}
          </h4>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1.5">
            {activeBadgeCelebration.description}
          </p>
        </div>
        <div className="p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/25 text-emerald-700 dark:text-emerald-300 font-bold text-sm">
          +{activeBadgeCelebration.bonusXpAwarded ?? activeBadgeCelebration.bonusXP} Bonus XP Added to Your Verified Ledger!
        </div>
        <Button onClick={shiftBadgeCelebration} className="w-full" size="lg" icon={Sparkles}>
          Awesome, Keep Questing!
        </Button>
      </div>
    </Modal>
  );
}

export function AppShell({ children }) {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [mobileOpen, setMobileOpen] = useState(false);
  const fbStatus = getFirebaseSetupStatus();

  const navItems = [
    { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/learn', label: 'Learning Path', icon: Map },
    { to: '/gaming', label: 'Gaming', icon: Gamepad2 },
    { to: '/tournaments', label: 'Weekly Tournaments', icon: Trophy },
    { to: '/playground', label: 'Coding Playground', icon: Terminal },
    { to: '/achievements', label: 'Achievements', icon: Award },
    { to: '/leaderboard', label: 'Leaderboard', icon: Crown },
    { to: '/profile', label: 'Profile', icon: User },
    { to: '/settings', label: 'Settings', icon: Settings },
  ];

  if (user?.isAdmin) {
    navItems.push({ to: '/admin', label: 'Admin Console', icon: ShieldAlert });
  }

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-navy-950">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 glass-panel border-r border-slate-200/80 dark:border-slate-800/80 z-30">
        <div className="h-16 px-6 flex items-center justify-between border-b border-slate-200/80 dark:border-slate-800/80">
          <Link to="/dashboard" className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-quest-purple to-quest-cyan flex items-center justify-center text-white shadow-glow-purple">
              <Code2 className="w-5 h-5" />
            </div>
            <span className="font-display font-extrabold text-lg text-slate-900 dark:text-white">
              CODE<span className="text-gradient-quest">QUEST</span>
            </span>
          </Link>
        </div>

        <nav className="flex-1 px-3 py-5 space-y-1.5 overflow-y-auto">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `cq-tap flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold ${
                  isActive
                    ? 'bg-gradient-to-r from-quest-purple to-indigo-600 text-white shadow-glow-purple'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-navy-800 hover:text-slate-900 dark:hover:text-white'
                }`
              }
            >
              <item.icon className="w-4 h-4 shrink-0" />
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="p-4 border-t border-slate-200/80 dark:border-slate-800/80 space-y-3">
          <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400 px-1">
            <Database className="w-3.5 h-3.5 text-quest-cyan shrink-0" />
            <span className="truncate" title={fbStatus.modeLabel}>
              {fbStatus.neonConfigured
                ? 'Neon Postgres + Auth'
                : fbStatus.configured
                ? 'Firebase Cloud'
                : 'Local Sandbox Mode'}
            </span>
          </div>

          {user && (
            <div className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-100 dark:bg-navy-800/80">
              <div className="flex items-center gap-2.5 min-w-0">
                <ProfileAvatar profile={user} size="sm" shape="circle" ring eager />
                <div className="min-w-0">
                  <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                    @{user.username}
                  </p>
                  <p className="text-[11px] text-quest-purple dark:text-quest-cyanLight font-mono font-semibold">
                    {user.totalXP || 0} XP
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={logout}
                title="Sign out"
                aria-label="Sign out"
                className="p-1.5 rounded-lg text-slate-500 hover:text-rose-500 hover:bg-slate-200 dark:hover:bg-navy-700"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-20 h-16 glass-panel border-b border-slate-200/80 dark:border-slate-800/80 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 rounded-xl border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300"
            >
              <Menu className="w-5 h-5" />
            </button>
            <Link to="/dashboard" className="lg:hidden font-display font-extrabold text-base text-slate-900 dark:text-white">
              CODE<span className="text-gradient-quest">QUEST</span>
            </Link>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3">
            <Pill tone="amber" title="Daily Qualifying Learning Streak (Asia/Kolkata)">
              <Flame className="w-3.5 h-3.5" />
              <span>{user?.currentStreak || 0} Day Streak</span>
            </Pill>

            <Pill tone="purple" title="Server-Verified Total XP">
              <Sparkles className="w-3.5 h-3.5" />
              <span className="font-mono">{user?.totalXP || 0} XP</span>
            </Pill>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
              className="p-2 rounded-xl border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-navy-800"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </header>

        {/* Mobile Slide-Over Menu */}
        {mobileOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm" onClick={() => setMobileOpen(false)} />
            <div className="relative w-72 max-w-[85vw] bg-white dark:bg-navy-900 h-full p-5 flex flex-col justify-between z-10 border-r border-slate-200 dark:border-slate-800">
              <div className="space-y-5">
                <div className="flex items-center justify-between">
                  <span className="font-display font-extrabold text-lg text-slate-900 dark:text-white">
                    CODE<span className="text-gradient-quest">QUEST</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setMobileOpen(false)}
                    aria-label="Close navigation menu"
                    className="p-1.5 rounded-lg text-slate-500"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <nav className="space-y-1.5">
                  {navItems.map((item) => (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      onClick={() => setMobileOpen(false)}
                      className={({ isActive }) =>
                        `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold ${
                          isActive
                            ? 'bg-gradient-to-r from-quest-purple to-indigo-600 text-white'
                            : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-navy-800'
                        }`
                      }
                    >
                      <item.icon className="w-4 h-4" />
                      <span>{item.label}</span>
                    </NavLink>
                  ))}
                </nav>
              </div>

              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  logout();
                }}
                className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-sm font-semibold text-rose-500 hover:bg-rose-500/10"
              >
                <LogOut className="w-4 h-4" />
                Sign Out
              </button>
            </div>
          </div>
        )}

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
