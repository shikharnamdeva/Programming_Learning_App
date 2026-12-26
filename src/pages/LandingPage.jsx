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
  Zap,
  Target,
  Code2,
  Crown,
  Layers,
} from 'lucide-react';
import { PublicNavbar } from '../components/layout/Navbar';
import { Button, Card, Pill, ProgressBar } from '../components/ui/DesignSystem';
import { getAllLanguages, getCompleteBadgeCatalog } from '../data/curriculum';
import { getFirebaseSetupStatus } from '../lib/firebase';

const PREVIEW_LEADERBOARD = [
  { rank: 1, username: 'aarav_systems', avatar: '🐉', xp: 1840, streak: 19, badge: 'Logic Master (20 Levels)' },
  { rank: 2, username: 'ananya_codes', avatar: '🦅', xp: 1525, streak: 15, badge: 'Pointer Precisionist' },
  { rank: 3, username: 'rohan_kernel', avatar: '🦊', xp: 1180, streak: 12, badge: 'Code Explorer (10 Levels)' },
  { rank: 4, username: 'priya_dev', avatar: '🦉', xp: 845, streak: 9, badge: 'Syntax Striker' },
  { rank: 5, username: 'kabir_c99', avatar: '🤖', xp: 790, streak: 7, badge: 'Week Warrior' },
];

export default function LandingPage({ user = null }) {
  const fbStatus = getFirebaseSetupStatus();
  const languages = getAllLanguages();
  const cTrack = languages.find((l) => l.id === 'c') || languages[0];
  const totalPublishedQuests = languages.reduce((acc, l) => acc + (l.exercisesCount || 0), 0);
  const showcaseBadges = getCompleteBadgeCatalog().slice(0, 6);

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
                  CODEQUEST 2.0 • BEGINNER TO ADVANCED MASTERY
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
                Go all the way from your first compiler setup to pointers, dynamic heap memory, data structures, algorithms, and systems capstones. Earn verified XP, unlock milestone badges every 10 levels, and climb live leaderboards.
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
                  <p className="text-2xl font-display font-extrabold text-slate-900 dark:text-white">
                    {cTrack.unitsCount} Units / {cTrack.levelsCount} Lvls
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Complete C Beginner→Advanced</p>
                </div>
                <div>
                  <p className="text-2xl font-display font-extrabold text-quest-cyan">
                    {totalPublishedQuests}+ Quests
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Multi-Language Verified Bank</p>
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
                      <p className="text-xs font-semibold uppercase tracking-wider text-quest-cyan">
                        Unit 5 • Intermediate • Level 19
                      </p>
                      <h2 className="font-display font-bold text-slate-900 dark:text-white">
                        Pointer Arithmetic &amp; Arrays
                      </h2>
                    </div>
                  </div>
                  <Pill tone="emerald">+10 XP</Pill>
                </div>

                <ProgressBar value={75} max={100} showLabel label="Quest Progress (80% needed to unlock Level 20)" />

                <div className="rounded-xl bg-slate-900 text-slate-100 p-4 font-mono text-xs sm:text-sm border border-slate-800 space-y-1">
                  <div className="text-slate-400">// Predict the exact output:</div>
                  <div>
                    <span className="text-purple-400">int</span> arr[] = &#123;<span className="text-amber-300">15, 25, 35, 45</span>&#125;;
                  </div>
                  <div>
                    <span className="text-purple-400">int</span> *p = arr + <span className="text-amber-300">1</span>;
                  </div>
                  <div>
                    <span className="text-cyan-300">printf</span>(<span className="text-emerald-300">&quot;%d&quot;</span>, *(p + <span className="text-amber-300">2</span>));
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5 text-sm">
                  <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 font-mono">
                    A. 35
                  </div>
                  <div className="p-3 rounded-xl border-2 border-emerald-500 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 font-mono font-semibold flex items-center justify-between">
                    <span>B. 45</span>
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-slate-200 dark:border-slate-800 text-xs">
                  <span className="inline-flex items-center gap-1.5 text-amber-500 font-semibold">
                    <Flame className="w-4 h-4" /> 7-Day Streak Active (+50 XP)
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-purple-500 dark:text-purple-300 font-semibold">
                    <Award className="w-4 h-4" /> Milestone: Logic Master (L20)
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
            <Pill tone="cyan" className="mb-3">COMPLETE MASTERY ARCHITECTURE</Pill>
            <h2 className="text-3xl sm:text-4xl font-display font-extrabold text-slate-900 dark:text-white">
              From First Line of Code to Systems Engineering
            </h2>
            <p className="text-slate-600 dark:text-slate-400 mt-3">
              Structured Beginner, Intermediate, and Advanced units with zero arbitrary 10-level caps.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              {
                step: '01',
                icon: Layers,
                title: 'Multi-Unit Progression',
                desc: 'Advance through Beginner foundations, Intermediate memory & pointers, and Advanced data structures, algorithms, and projects.',
              },
              {
                step: '02',
                icon: Target,
                title: 'Pass With 80%+ Accuracy',
                desc: 'Every level packs 10+ verified interactive exercises across 7 distinct formats plus practical coding labs.',
              },
              {
                step: '03',
                icon: Zap,
                title: 'Every-10-Levels & Unit Badges',
                desc: 'Claim unit completion bonuses (+100 XP), milestone badges at Levels 10, 20, 30...100+, and full-language mastery awards.',
              },
              {
                step: '04',
                icon: Trophy,
                title: 'Compete on Live Leagues',
                desc: 'Climb server-verified Global Lifetime, Weekly Monday–Sunday (Asia/Kolkata), and Friends leaderboards.',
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
              <Pill tone="purple" className="mb-3">LANGUAGE-SPECIFIC SYLLABI</Pill>
              <h2 className="text-3xl sm:text-4xl font-display font-extrabold text-slate-900 dark:text-white">
                Choose Your Programming Path
              </h2>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-400 max-w-md">
              Dive into the complete {cTrack.unitsCount}-Unit, {cTrack.levelsCount}-Level C Programming track, or start published Unit 1 foundations in C++, Python, JavaScript, Java, and HTML &amp; CSS.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {languages.map((lang) => (
              <Card
                key={lang.id}
                glow={lang.isCompleteCurriculumPublished}
                className="flex flex-col justify-between gap-5"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${lang.accent} flex items-center justify-center text-2xl shadow-md shrink-0`}>
                      {lang.icon}
                    </div>
                    {lang.isCompleteCurriculumPublished ? (
                      <Pill tone="emerald">COMPLETE TRACK • {lang.levelsCount} LVLS</Pill>
                    ) : (
                      <Pill tone="cyan">UNIT 1 LIVE • {lang.totalSyllabusUnitsCount} UNITS SYLLABUS</Pill>
                    )}
                  </div>
                  <h3 className="font-display font-bold text-xl text-slate-900 dark:text-white">{lang.name}</h3>
                  <p className="text-sm text-slate-600 dark:text-slate-400">{lang.tagline}</p>
                </div>

                <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                  <span>
                    {lang.unitsCount} Published Unit{lang.unitsCount === 1 ? '' : 's'} • {lang.exercisesCount} Quests
                  </span>
                  <Link
                    to={user ? `/learn?lang=${lang.id}` : '/auth?mode=register'}
                    className="text-quest-purple dark:text-quest-cyanLight font-bold inline-flex items-center gap-1 hover:underline"
                  >
                    Explore <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </Card>
            ))}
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
            <h3 className="font-display font-bold text-xl text-slate-900 dark:text-white">22 C Coding Lab Quests</h3>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              Practice loops, recursion, in-place pointer reversal, heap allocation, bitwise flags, stack bracket parsing, `qsort` + binary search, and a dynamic key-value store in Monaco Editor.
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
          <div className="lg:col-span-7 space-y-6">
            <div>
              <Pill tone="amber" className="mb-3">ACHIEVEMENT ENGINE</Pill>
              <h2 className="text-3xl font-display font-extrabold text-slate-900 dark:text-white">
                Unit, Every-10-Levels &amp; Grandmaster Badges
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-400 mt-2">
                Unlock dedicated unit badges, milestone rewards at Levels 10, 20, 30...100+, advanced systems titles, and Complete Language Grandmaster honors.
              </p>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              {showcaseBadges.map((badge) => (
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
