import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Code2,
  Mail,
  Lock,
  Eye,
  EyeOff,
  User as UserIcon,
  Sparkles,
  ArrowLeft,
  AlertCircle,
  CheckCircle2,
  Info,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { AVATAR_PRESETS } from '../lib/constants';
import { getFirebaseSetupStatus } from '../lib/firebase';
import { Button, Card, Pill } from '../components/ui/DesignSystem';

export default function AuthPage() {
  const [searchParams] = useSearchParams();
  const initialMode = searchParams.get('mode') === 'register' ? 'register' : 'login';
  const redirectPath = searchParams.get('redirect') || '/dashboard';

  const [mode, setMode] = useState(initialMode); // 'login' | 'register' | 'reset'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [username, setUsername] = useState('');
  const [avatarId, setAvatarId] = useState(AVATAR_PRESETS[0].id);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const { user, login, register, googleLogin, resetPassword } = useAuth();
  const navigate = useNavigate();
  const fbStatus = getFirebaseSetupStatus();

  useEffect(() => {
    const paramMode = searchParams.get('mode');
    if (paramMode === 'register' || paramMode === 'login' || paramMode === 'reset') {
      setMode(paramMode);
      setError('');
      setNotice('');
    }
  }, [searchParams]);

  useEffect(() => {
    if (user) {
      navigate(redirectPath, { replace: true });
    }
  }, [user, navigate, redirectPath]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setNotice('');
    setSubmitting(true);
    try {
      if (mode === 'register') {
        await register({ email, password, username, avatarId });
        navigate(redirectPath, { replace: true });
      } else if (mode === 'login') {
        await login({ email, password });
        navigate(redirectPath, { replace: true });
      } else if (mode === 'reset') {
        const res = await resetPassword(email);
        setNotice(res.message);
      }
    } catch (err) {
      setError(err?.message || 'Authentication failed. Please check your details.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleLogin = async () => {
    setError('');
    setNotice('');
    setSubmitting(true);
    try {
      await googleLogin();
      navigate(redirectPath, { replace: true });
    } catch (err) {
      setError(err?.message || 'Google authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col justify-center py-10 px-4 sm:px-6 lg:px-8 bg-slate-50 dark:bg-navy-950 relative overflow-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 w-[750px] h-[360px] bg-gradient-to-r from-quest-purple/20 to-quest-cyan/20 blur-3xl rounded-full"
      />

      <div className="max-w-md w-full mx-auto space-y-6 relative">
        <div className="flex items-center justify-between">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 dark:text-slate-400 hover:text-quest-purple"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Home
          </Link>
          <Pill tone={fbStatus.configured ? 'emerald' : 'cyan'}>
            {fbStatus.providerBadge || (fbStatus.configured ? 'Firebase Auth' : 'Local Sandbox Auth')}
          </Pill>
        </div>

        <div className="text-center space-y-2">
          <Link to="/" className="inline-flex items-center gap-2.5">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-quest-purple to-quest-cyan flex items-center justify-center text-white shadow-glow-purple">
              <Code2 className="w-6 h-6" />
            </div>
          </Link>
          <h1 className="text-2xl sm:text-3xl font-display font-extrabold text-slate-900 dark:text-white">
            {mode === 'register'
              ? 'Create Your Coder Profile'
              : mode === 'reset'
              ? 'Reset Your Password'
              : 'Welcome Back, Quester'}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            {mode === 'register'
              ? 'Pick a unique handle and avatar to track your XP, streaks, and leaderboard rank.'
              : mode === 'reset'
              ? 'Enter your registered email address to request a reset.'
              : 'Sign in to continue your C Programming streak.'}
          </p>
        </div>

        <Card glow className="p-6 sm:p-7 space-y-5">
          {/* Mode Switch Tabs */}
          {mode !== 'reset' && (
            <div className="grid grid-cols-2 p-1 rounded-xl bg-slate-100 dark:bg-navy-800 border border-slate-200 dark:border-slate-700">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError('');
                  setNotice('');
                }}
                className={`py-2 text-sm font-bold rounded-lg transition-all ${
                  mode === 'login'
                    ? 'bg-white dark:bg-navy-900 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                Log In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setError('');
                  setNotice('');
                }}
                className={`py-2 text-sm font-bold rounded-lg transition-all ${
                  mode === 'register'
                    ? 'bg-white dark:bg-navy-900 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                Register
              </button>
            </div>
          )}

          {error && (
            <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-600 dark:text-rose-300 text-sm flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {notice && (
            <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300 text-sm flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{notice}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <>
                <div>
                  <label htmlFor="cq-username" className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5">
                    Public Username
                  </label>
                  <div className="relative">
                    <UserIcon className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="cq-username"
                      type="text"
                      required
                      minLength={3}
                      maxLength={22}
                      placeholder="e.g. mayank_codes"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-navy-800 border border-slate-300 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-quest-purple"
                    />
                  </div>
                </div>

                <div>
                  <span className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-2">
                    Choose Your Avatar
                  </span>
                  <div className="grid grid-cols-4 gap-2">
                    {AVATAR_PRESETS.map((av) => {
                      const selected = avatarId === av.id;
                      return (
                        <button
                          key={av.id}
                          type="button"
                          onClick={() => setAvatarId(av.id)}
                          className={`p-2 rounded-xl border flex flex-col items-center gap-1 transition-all ${
                            selected
                              ? 'border-quest-purple bg-quest-purple/15 ring-2 ring-quest-purple/40'
                              : 'border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-navy-800'
                          }`}
                        >
                          <span className="text-2xl">{av.emoji}</span>
                          <span className="text-[10px] font-medium text-slate-600 dark:text-slate-300 truncate w-full text-center">
                            {av.label.split(' ')[1]}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </>
            )}

            <div>
              <label htmlFor="cq-email" className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5">
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="cq-email"
                  type="email"
                  required
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-navy-800 border border-slate-300 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-quest-purple"
                />
              </div>
            </div>

            {mode !== 'reset' && (
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label htmlFor="cq-password" className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                    Password
                  </label>
                  {mode === 'login' && (
                    <button
                      type="button"
                      onClick={() => {
                        setMode('reset');
                        setError('');
                        setNotice('');
                      }}
                      className="text-xs font-semibold text-quest-purple dark:text-quest-cyanLight hover:underline"
                    >
                      Forgot password?
                    </button>
                  )}
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="cq-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={fbStatus.neonConfigured ? 8 : 6}
                    placeholder={fbStatus.neonConfigured ? 'Minimum 8 characters' : 'Minimum 6 characters'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full pl-10 pr-11 py-2.5 rounded-xl bg-slate-50 dark:bg-navy-800 border border-slate-300 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-quest-purple"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    aria-pressed={showPassword}
                    title={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 focus:outline-none focus:ring-2 focus:ring-quest-purple/60 transition-colors"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            )}

            <Button type="submit" disabled={submitting} className="w-full" size="lg" icon={Sparkles}>
              {submitting
                ? 'Processing...'
                : mode === 'register'
                ? 'Create Account & Start Level 1'
                : mode === 'reset'
                ? 'Send Password Reset'
                : 'Log In to CODEQUEST'}
            </Button>
          </form>

          {mode === 'reset' ? (
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError('');
                setNotice('');
              }}
              className="w-full text-center text-sm font-semibold text-quest-purple dark:text-quest-cyanLight hover:underline"
            >
              Return to Log In
            </button>
          ) : (
            <>
              <div className="relative flex items-center py-1">
                <div className="flex-grow border-t border-slate-200 dark:border-slate-800" />
                <span className="shrink-0 mx-3 text-xs text-slate-400 uppercase">or</span>
                <div className="flex-grow border-t border-slate-200 dark:border-slate-800" />
              </div>

              <Button
                type="button"
                variant="secondary"
                disabled={submitting}
                onClick={handleGoogleLogin}
                className="w-full"
              >
                Continue with Google {fbStatus.configured ? '' : '(Requires Cloud Auth .env)'}
              </Button>
            </>
          )}

          {!fbStatus.configured && (
            <div className="p-3 rounded-xl bg-cyan-500/10 border border-cyan-500/20 text-xs text-slate-600 dark:text-slate-300 flex items-start gap-2">
              <Info className="w-4 h-4 text-quest-cyan shrink-0 mt-0.5" />
              <div>
                <strong>Local Persistent Sandbox Active:</strong> Accounts registered here persist locally across refreshes and logouts. Add Firebase keys to <code className="font-mono">.env</code> anytime to switch to Firebase Cloud Auth &amp; Firestore.
              </div>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
