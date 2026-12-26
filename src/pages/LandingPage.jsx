import React from 'react';
import { Link } from 'react-router-dom';
import {
  Sparkles,
  Trophy,
  Flame,
  Terminal,
  ShieldCheck,
  Award,
  ArrowRight,
  CheckCircle2,
  Lock,
  Zap,
  Target,
  Code2,
  Crown,
} from 'lucide-react';
import { PublicNavbar } from '../components/layout/Navbar';
import { Button, Card, Pill, ProgressBar } from '../components/ui/DesignSystem';
import { INITIAL_LANGUAGES } from '../data/languages';
import { INITIAL_BADGES } from '../data/badges';
import { getFirebaseSetupStatus } from '../lib/firebase';

const PREVIEW_LEADERBOARD = [
  { rank: 1, username: 'aarav_systems', avatar: '🐉', xp: 1240, streak: 19, badge: 'Code Explorer' },
  { rank: 2, username: 'ananya_codes', avatar: '🦅', xp: 1125, streak: 15, badge: 'Boss Slayer' },
  { rank: 3, username: 'rohan_kernel', avatar: '🦊', xp: 980, streak: 12, badge: 'Flawless Compiler' },
  { rank: 4, username: 'priya_dev', avatar: '🦉', xp: 845, streak: 9, badge: 'Syntax Striker' },
  { rank: 5, username: 'kabir_c99', avatar: '🤖', xp: 790, streak: 7, badge: 'Week Warrior' },
];

export default function LandingPage({ user = null }) {
  const fbStatus = getFirebaseSetupStatus();

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-navy-950">
      <PublicNavbar user={user} />

      {/* Hero Section */}
      <section className="relative overflow-hidden pt-12 pb-20 sm:pt-20 sm:pb-28">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-40 left-1/2 -translate-x-1/2 w-[900px] h-[450px] bg-gradient-to-r from-quest-purple/25 via-indigo-500/15 to-quest-cyan/25 blur-3xl rounded-full"
        />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative">
          <div className="grid lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-7 space-y-6">
              <div className="flex flex-wrap items-center gap-2.5">
                <Pill tone="purple">
                  <Sparkles className="w-3.5 h-3.5" />
                  CODEQUEST 2.0 • GAMIFIED CODING ARENA
                </Pill>
                <Pill tone={fbStatus.configured ? 'emerald' : 'cyan'}>
                  {fbStatus.configured ? 'Firebase Cloud Connected' : 'Instant Local Sandbox Ready'}
                </Pill>
              </div>

              <h1 className="font-display font-extrabold text-4xl sm:text-5xl lg:text-6xl tracking-tight text-slate-900 dark:text-white leading-[1.1]">
                Learn to Code.{' '}
                <span className="block text-gradient-quest">Play to Win. Level Up.</span>
              </h1>

              <p className="text-lg sm:text-xl text-slate-600 dark:text-slate-300 max-w-2xl leading-relaxed">
                Transform programming education into an addictive quest. Master C Programming across 10 sequential levels, solve interactive code challenges, earn verified XP, unlock exclusive badges, and climb global &amp; weekly leaderboards.
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-2">
                <Link to={user ? '/dashboard' : '/auth?mode=register'}>
                  <Button size="lg" icon={Sparkles}>
                    {user ? 'Continue Your Quest' : 'Start Learning Free'}
                    <ArrowRight className="w-5 h-5" />
                  </Button>
                </Link>
                <Link to={user ? '/learn' : '/auth?mode=login'}>
                  <Button variant="secondary" size="lg">
                    {user ? 'Open Learning Map' : 'I Have an Account'}
                  </Button>
                </Link>
              </div>

              <div className="grid grid-cols-3 gap-4 pt-6 max-w-lg border-t border-slate-200 dark:border-slate-800/80">
                <div>
                  <p className="text-2xl font-display font-extrabold text-slate-900 dark:text-white">10 Levels</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Unit 1 C Fundamentals</p>
                </div>
                <div>
                  <p className="text-2xl font-display font-extrabold text-quest-cyan">110+ Quests</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">8 Interactive Exercise Types</p>
                </div>
                <div>
                  <p className="text-2xl font-display font-extrabold text-quest-purpleLight">100% Verified</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Idempotent XP &amp; Ranks</p>
                </div>
              </div>
            </div>

            {/* Interactive Game Preview Card */}
            <div className="lg:col-span-5">
              <Card glow className="p-6 space-y-5 relative overflow-hidden">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <span className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center text-white font-mono font-bold">
                      C
                    </span>
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-quest-cyan">Unit 1 • Level 6</p>
                      <h2 className="font-display font-bold text-slate-900 dark:text-white">Operators &amp; Expressions</h2>
                    </div>
                  </div>
                  <Pill tone="emerald">+10 XP</Pill>
                </div>

                <ProgressBar value={70} max={100} showLabel label="Quest Progress (80% needed to unlock Level 7)" />

                <div className="rounded-xl bg-slate-900 text-slate-100 p-4 font-mono text-xs sm:text-sm border border-slate-800 space-y-1">
                  <div className="text-slate-400">// Predict the exact output:</div>
                  <div>
                    <span className="text-purple-400">int</span> a = <span className="text-amber-300">7</span>, b ={' '}
                    <span className="text-amber-300">2</span>;
                  </div>
                  <div>
                    <span className="text-cyan-300">printf</span>(
                    <span className="text-emerald-300">&quot;%d %.1f&quot;</span>, a / b, (<span className="text-purple-400">float</span>)a / b);
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5 text-sm">
                  <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 font-mono">
                    A. 3.5 3.5
                  </div>
                  <div className="p-3 rounded-xl border-2 border-emerald-500 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 font-mono font-semibold flex items-center justify-between">
                    <span>B. 3 3.5</span>
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-slate-200 dark:border-slate-800 text-xs">
                  <span className="inline-flex items-center gap-1.5 text-amber-500 font-semibold">
                    <Flame className="w-4 h-4" /> 7-Day Streak Active (+50 XP)
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-purple-500 dark:text-purple-300 font-semibold">
                    <Award className="w-4 h-4" /> Next Badge: Code Explorer
                  </span>
                </div>
              </Card>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="py-16 sm:py-20 border-t border-slate-200/80 dark:border-slate-800/80 bg-white/60 dark:bg-navy-900/40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <Pill tone="cyan" className="mb-3">CORE LEARNING LOOP</Pill>
            <h2 className="text-3xl sm:text-4xl font-display font-extrabold text-slate-900 dark:text-white">
              Engineered for Mastery &amp; Daily Momentum
            </h2>
            <p className="text-slate-600 dark:text-slate-400 mt-3">
              Every concept builds sequentially. No skipping ahead without proving mastery.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              {
                step: '01',
                icon: Code2,
                title: 'Learn Bite-Sized Concepts',
                desc: 'Clear explanations, annotated C syntax examples, and real-world system analogies before every challenge.',
              },
              {
                step: '02',
                icon: Target,
                title: 'Pass With 80%+ Accuracy',
                desc: 'Solve 10+ exercises per level: output prediction, bug hunting, block ordering, and fill-in-the-blanks.',
              },
              {
                step: '03',
                icon: Zap,
                title: 'Earn Idempotent XP',
                desc: 'Server-authoritative XP transactions award first-time mastery (+5 to +20 XP) plus level & unit completion bonuses.',
              },
              {
                step: '04',
                icon: Trophy,
                title: 'Unlock Badges & Rank Up',
                desc: 'Complete all 10 levels to claim the Code Explorer badge and compete on Global, Weekly (IST), and Friends leaderboards.',
              },
            ].map((item) => (
              <Card key={item.step} className="space-y-3 relative">
                <div className="flex items-center justify-between">
                  <div className="p-2.5 rounded-xl bg-quest-purple/15 text-quest-purple dark:text-quest-purpleLight">
                    <item.icon className="w-5 h-5" />
                  </div>
                  <span className="font-mono text-xs font-bold text-slate-400">STEP {item.step}</span>
                </div>
                <h3 className="font-display font-bold text-lg text-slate-900 dark:text-white">{item.title}</h3>
                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">{item.desc}</p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Programming Languages Preview */}
      <section id="courses" className="py-16 sm:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <Pill tone="purple" className="mb-3">MODULAR CURRICULUM</Pill>
              <h2 className="text-3xl sm:text-4xl font-display font-extrabold text-slate-900 dark:text-white">
                Choose Your Programming Path
              </h2>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-400 max-w-md">
              Launch right into our complete 10-level C Programming Fundamentals unit, built on a multi-language architecture ready for C++, Python, JavaScript, Java, and Web.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {INITIAL_LANGUAGES.map((lang) => {
              const isLive = lang.status === 'available';
              return (
                <Card
                  key={lang.id}
                  glow={isLive}
                  className={`flex flex-col justify-between gap-5 ${!isLive ? 'opacity-85' : ''}`}
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <div className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${lang.accent} flex items-center justify-center text-2xl shadow-md`}>
                        {lang.icon}
                      </div>
                      {isLive ? (
                        <Pill tone="emerald">LIVE • 10 LEVELS</Pill>
                      ) : (
                        <Pill tone="slate">
                          <Lock className="w-3 h-3" /> ROADMAP
                        </Pill>
                      )}
                    </div>
                    <h3 className="font-display font-bold text-xl text-slate-900 dark:text-white">{lang.name}</h3>
                    <p className="text-sm text-slate-600 dark:text-slate-400">{lang.tagline}</p>
                  </div>

                  <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                    <span>{lang.levelsCount} Levels • {lang.exercisesCount} Quests</span>
                    {isLive ? (
                      <Link to={user ? '/learn' : '/auth?mode=register'} className="text-quest-purple dark:text-quest-cyanLight font-bold inline-flex items-center gap-1 hover:underline">
                        Play Now <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    ) : (
                      <span>Modular Track</span>
                    )}
                  </div>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      {/* Gamification & Playground Highlights */}
      <section className="py-16 sm:py-20 bg-white/60 dark:bg-navy-900/40 border-y border-slate-200/80 dark:border-slate-800/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid lg:grid-cols-3 gap-6">
          <Card className="space-y-3">
            <div className="w-11 h-11 rounded-xl bg-cyan-500/15 text-cyan-500 flex items-center justify-center">
              <Terminal className="w-6 h-6" />
            </div>
            <h3 className="font-display font-bold text-xl text-slate-900 dark:text-white">Monaco C Coding Playground</h3>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              Write real C programs in VS Code&apos;s Monaco Editor, run custom stdin inputs, inspect compiler diagnostics, and validate against hidden test cases through an isolated Judge0 execution proxy.
            </p>
          </Card>

          <Card className="space-y-3">
            <div className="w-11 h-11 rounded-xl bg-amber-500/15 text-amber-500 flex items-center justify-center">
              <Flame className="w-6 h-6" />
            </div>
            <h3 className="font-display font-bold text-xl text-slate-900 dark:text-white">Daily Streaks &amp; Missions</h3>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              Consistent Asia/Kolkata daily streak tracking that rewards genuine lesson mastery — unlock +20 XP at 3 days, +50 XP at 7 days, +100 XP at 15 days, and +250 XP at 30 days.
            </p>
          </Card>

          <Card className="space-y-3">
            <div className="w-11 h-11 rounded-xl bg-emerald-500/15 text-emerald-500 flex items-center justify-center">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <h3 className="font-display font-bold text-xl text-slate-900 dark:text-white">Anti-Cheat XP Architecture</h3>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              Deterministic transaction IDs, atomic reward ledgers, strict Firestore Security Rules, and replay protection guarantee every leaderboard point is genuinely earned.
            </p>
          </Card>
        </div>
      </section>

      {/* Badges & Leaderboard Preview */}
      <section id="badges" className="py-16 sm:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid lg:grid-cols-12 gap-10 items-start">
          {/* Achievement Showcase */}
          <div className="lg:col-span-7 space-y-6">
            <div>
              <Pill tone="amber" className="mb-3">ACHIEVEMENT ENGINE</Pill>
              <h2 className="text-3xl font-display font-extrabold text-slate-900 dark:text-white">
                Earn Exclusive Milestones &amp; Bonus XP
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-400 mt-2">
                Complete Level 1 for First Steps, conquer all 10 levels for Code Explorer, and scale up to Programming Legend.
              </p>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              {INITIAL_BADGES.slice(0, 6).map((badge) => (
                <Card key={badge.id} className="p-4 flex items-start gap-3.5">
                  <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-quest-purple/20 to-quest-cyan/20 border border-quest-purple/30 flex items-center justify-center text-2xl shrink-0">
                    {badge.icon}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 className="font-display font-bold text-sm text-slate-900 dark:text-white truncate">
                        {badge.name}
                      </h3>
                      <Pill tone="emerald">+{badge.bonusXP} XP</Pill>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 line-clamp-2">{badge.description}</p>
                  </div>
                </Card>
              ))}
            </div>
          </div>

          {/* Leaderboard Preview */}
          <div id="leaderboard-preview" className="lg:col-span-5 space-y-6">
            <div>
              <Pill tone="purple" className="mb-3">COMPETITIVE ARENA</Pill>
              <h2 className="text-3xl font-display font-extrabold text-slate-900 dark:text-white">
                Live Leaderboard Ranks
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-400 mt-2">
                Compete across Global Lifetime XP, Weekly Monday–Sunday (IST) Sprints, and Friends Leagues.
              </p>
            </div>

            <Card className="p-5 space-y-3">
              {PREVIEW_LEADERBOARD.map((row) => (
                <div
                  key={row.username}
                  className={`flex items-center justify-between p-3 rounded-xl border ${
                    row.rank === 1
                      ? 'bg-amber-500/10 border-amber-500/30'
                      : 'bg-slate-50 dark:bg-navy-800/60 border-slate-200/80 dark:border-slate-800'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span className="w-7 text-center font-display font-extrabold text-sm text-slate-700 dark:text-slate-200">
                      {row.rank === 1 ? <Crown className="w-5 h-5 text-amber-400 mx-auto" /> : `#${row.rank}`}
                    </span>
                    <span className="w-9 h-9 rounded-xl bg-navy-700 flex items-center justify-center text-lg">
                      {row.avatar}
                    </span>
                    <div>
                      <p className="text-sm font-bold text-slate-900 dark:text-white">{row.username}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">{row.badge} • 🔥 {row.streak}d</p>
                    </div>
                  </div>
                  <span className="font-mono font-bold text-sm text-quest-purple dark:text-quest-cyanLight">
                    {row.xp} XP
                  </span>
                </div>
              ))}

              <div className="pt-2">
                <Link to={user ? '/leaderboard' : '/auth?mode=register'}>
                  <Button variant="outline" className="w-full">
                    Join the Leaderboard
                  </Button>
                </Link>
              </div>
            </Card>
          </div>
        </div>
      </section>

      {/* Bottom CTA & Footer */}
      <footer className="mt-auto border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-navy-900/80 py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-quest-purple to-quest-cyan flex items-center justify-center text-white">
              <Code2 className="w-4 h-4" />
            </div>
            <div>
              <p className="font-display font-bold text-slate-900 dark:text-white">CODEQUEST 2.0</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">Learn to Code. Play to Win. Level Up.</p>
            </div>
          </div>
          <div className="flex items-center gap-6 text-sm text-slate-500 dark:text-slate-400">
            <Link to="/auth?mode=login" className="hover:text-quest-purple">Log In</Link>
            <Link to="/auth?mode=register" className="hover:text-quest-purple">Create Account</Link>
            <span>Asia/Kolkata Weekly League</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
