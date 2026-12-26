import React, { useState } from 'react';
import {
  User,
  Palette,
  Bell,
  ShieldCheck,
  Save,
  LogOut,
  KeyRound,
  Server,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { AppShell } from '../components/layout/AppShell';
import { Button, Card, Pill } from '../components/ui/DesignSystem';
import { AVATAR_PRESETS } from '../lib/constants';
import { getFirebaseSetupStatus } from '../lib/firebase';

export default function SettingsPage() {
  const { user, updateProfile, resetPassword, logout, pushToast } = useAuth();
  const { theme, setTheme, reducedMotion, toggleReducedMotion } = useTheme();
  const fbStatus = getFirebaseSetupStatus();

  const [username, setUsername] = useState(user?.username || '');
  const [avatarId, setAvatarId] = useState(user?.avatarId || AVATAR_PRESETS[0].id);
  const [dailyGoalXP, setDailyGoalXP] = useState(user?.dailyGoalXP || 50);
  const [notifications, setNotifications] = useState(
    user?.notifications || {
      streakReminders: true,
      weeklyDigest: true,
      friendActivity: true,
    }
  );
  const [saving, setSaving] = useState(false);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateProfile({
        username,
        avatarId,
        dailyGoalXP: Number(dailyGoalXP),
        notifications,
      });
    } catch (err) {
      pushToast(err?.message || 'Failed to update settings.', 'warning');
    } finally {
      setSaving(false);
    }
  };

  const handlePasswordReset = async () => {
    if (!user?.email) return;
    try {
      const res = await resetPassword(user.email);
      pushToast(res.message, 'info');
    } catch (err) {
      pushToast(err?.message || 'Could not initiate password reset.', 'warning');
    }
  };

  return (
    <AppShell>
      <div className="max-w-3xl mx-auto space-y-6">
        <div>
          <Pill tone="purple" className="mb-2">PREFERENCES</Pill>
          <h1 className="text-2xl sm:text-3xl font-display font-extrabold text-slate-900 dark:text-white">
            Account &amp; Application Settings
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Customize your coder profile, daily XP target, theme, accessibility, and notifications.
          </p>
        </div>

        {/* Profile & Learning Goal Settings */}
        <form onSubmit={handleSaveProfile} className="space-y-6">
          <Card className="space-y-5">
            <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
              <User className="w-5 h-5 text-quest-purple" />
              <h2 className="font-display font-bold text-lg">Public Profile &amp; Daily Goal</h2>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="settings-username" className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                  Public Username
                </label>
                <input
                  id="settings-username"
                  type="text"
                  required
                  minLength={3}
                  maxLength={22}
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-navy-800 border border-slate-300 dark:border-slate-700 text-sm"
                />
              </div>

              <div>
                <label htmlFor="settings-goal" className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                  Daily XP Target
                </label>
                <select
                  id="settings-goal"
                  value={dailyGoalXP}
                  onChange={(e) => setDailyGoalXP(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-navy-800 border border-slate-300 dark:border-slate-700 text-sm"
                >
                  <option value={25}>Casual — 25 XP / day</option>
                  <option value={50}>Regular — 50 XP / day</option>
                  <option value={100}>Serious — 100 XP / day</option>
                  <option value={150}>Hardcore — 150 XP / day</option>
                </select>
              </div>
            </div>

            <div>
              <span className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                Profile Avatar
              </span>
              <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
                {AVATAR_PRESETS.map((av) => {
                  const selected = avatarId === av.id;
                  return (
                    <button
                      key={av.id}
                      type="button"
                      onClick={() => setAvatarId(av.id)}
                      className={`p-2.5 rounded-xl border flex flex-col items-center gap-1 transition-all ${
                        selected
                          ? 'border-quest-purple bg-quest-purple/15 ring-2 ring-quest-purple/40'
                          : 'border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-navy-800'
                      }`}
                    >
                      <span className="text-2xl">{av.emoji}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Notification Preferences */}
            <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
              <div className="flex items-center gap-2">
                <Bell className="w-4 h-4 text-quest-cyan" />
                <h3 className="font-display font-bold text-sm">Notification Preferences</h3>
              </div>

              {[
                { key: 'streakReminders', label: 'Daily streak protection reminders (Asia/Kolkata)' },
                { key: 'weeklyDigest', label: 'Weekly Monday leaderboard rank summary' },
                { key: 'friendActivity', label: 'Friend request & ranking overtake alerts' },
              ].map((item) => (
                <label key={item.key} className="flex items-center justify-between text-sm cursor-pointer">
                  <span className="text-slate-700 dark:text-slate-300">{item.label}</span>
                  <input
                    type="checkbox"
                    checked={Boolean(notifications[item.key])}
                    onChange={(e) =>
                      setNotifications((prev) => ({ ...prev, [item.key]: e.target.checked }))
                    }
                    className="w-4 h-4 accent-purple-600 rounded"
                  />
                </label>
              ))}
            </div>

            <div className="flex justify-end">
              <Button type="submit" disabled={saving} icon={Save}>
                {saving ? 'Saving...' : 'Save Profile & Preferences'}
              </Button>
            </div>
          </Card>
        </form>

        {/* Theme & Accessibility */}
        <Card className="space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
            <Palette className="w-5 h-5 text-quest-cyan" />
            <h2 className="font-display font-bold text-lg">Theme &amp; Accessibility</h2>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-sm font-bold text-slate-900 dark:text-white">Color Mode</p>
              <p className="text-xs text-slate-500">Choose between Deep Navy Gaming Dark Mode or crisp Light Mode.</p>
            </div>
            <div className="flex gap-2">
              <Button
                variant={theme === 'dark' ? 'primary' : 'secondary'}
                size="sm"
                onClick={() => setTheme('dark')}
              >
                Dark Mode
              </Button>
              <Button
                variant={theme === 'light' ? 'primary' : 'secondary'}
                size="sm"
                onClick={() => setTheme('light')}
              >
                Light Mode
              </Button>
            </div>
          </div>

          <div className="flex items-center justify-between pt-3 border-t border-slate-200 dark:border-slate-800">
            <div>
              <p className="text-sm font-bold text-slate-900 dark:text-white">Reduced Motion Accessibility</p>
              <p className="text-xs text-slate-500">Minimize animations and floating effects across lessons and badge modals.</p>
            </div>
            <Button
              variant={reducedMotion ? 'emerald' : 'secondary'}
              size="sm"
              onClick={toggleReducedMotion}
            >
              {reducedMotion ? 'Enabled' : 'Disabled'}
            </Button>
          </div>
        </Card>

        {/* Integration Status & Account Security */}
        <Card className="space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
            <Server className="w-5 h-5 text-emerald-500" />
            <h2 className="font-display font-bold text-lg">Account Security &amp; Service Architecture</h2>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-navy-800/70 border border-slate-200 dark:border-slate-800 text-xs space-y-1.5">
            <p>
              <strong>Registered Email (Private):</strong> {user?.email}
            </p>
            <p>
              <strong>Persistence Adapter:</strong> {fbStatus.modeLabel}
            </p>
            <p className="text-slate-500">
              Your private email and notification settings are isolated from <code className="font-mono">publicProfiles</code> leaderboard documents.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <Button variant="secondary" size="sm" icon={KeyRound} onClick={handlePasswordReset}>
              Send Password Reset
            </Button>
            <Button variant="danger" size="sm" icon={LogOut} onClick={logout}>
              Sign Out
            </Button>
          </div>
        </Card>

        {user?.isAdmin && (
          <Card className="p-4 border-emerald-500/40 bg-emerald-500/5 flex items-center justify-between text-xs">
            <span className="flex items-center gap-2 font-bold text-emerald-600 dark:text-emerald-300">
              <ShieldCheck className="w-4 h-4" /> Server-Verified Administrator Role Active
            </span>
            <Pill tone="emerald">RBAC ADMIN</Pill>
          </Card>
        )}
      </div>
    </AppShell>
  );
}
