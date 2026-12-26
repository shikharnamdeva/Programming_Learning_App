/**
 * Authoritative Game Mechanics & Platform Constants for CODEQUEST 2.0
 */

export const XP_REWARDS = Object.freeze({
  mcq: 5,
  multiple_select: 10,
  true_false: 5,
  fill_blank: 5,
  predict_output: 10,
  find_error: 10,
  arrange_code: 10,
  debug_code: 10,
  coding_challenge: 20,
  level_completion: 25,
  unit_completion: 100,
});

export const QUESTION_TYPE_LABELS = Object.freeze({
  mcq: 'Multiple Choice',
  multiple_select: 'Multiple Select',
  true_false: 'True or False',
  fill_blank: 'Fill in the Blank',
  predict_output: 'Predict the Output',
  find_error: 'Find the Error',
  arrange_code: 'Arrange Code Blocks',
  debug_code: 'Debugging Challenge',
  coding_challenge: 'Coding Challenge',
});

export const LEVEL_PASS_THRESHOLD = 80; // Minimum 80% accuracy required to pass & unlock next level

export const STREAK_MILESTONES = Object.freeze([
  { days: 3, xp: 20, label: '3-Day Spark' },
  { days: 7, xp: 50, label: '7-Day Flame' },
  { days: 15, xp: 100, label: '15-Day Inferno' },
  { days: 30, xp: 250, label: '30-Day Supernova' },
]);

export const DAILY_MISSIONS_CATALOG = Object.freeze([
  {
    id: 'complete_one_lesson',
    title: 'Daily Scholar',
    description: 'Complete at least 1 level with 80%+ accuracy today',
    target: 1,
    metric: 'lessonsCompleted',
    xpReward: 15,
  },
  {
    id: 'answer_five_correct',
    title: 'Sharp Shooter',
    description: 'Answer 5 interactive questions correctly today',
    target: 5,
    metric: 'correctQuestions',
    xpReward: 15,
  },
  {
    id: 'solve_coding_or_debug',
    title: 'Code Craftsman',
    description: 'Solve 2 code-output, error-hunt, or coding exercises today',
    target: 2,
    metric: 'codeExercisesSolved',
    xpReward: 20,
  },
  {
    id: 'earn_daily_xp_goal',
    title: 'XP Hunter',
    description: 'Reach your daily learning XP target today',
    target: 50,
    metric: 'xpEarnedToday',
    xpReward: 20,
  },
]);

export const AVATAR_PRESETS = Object.freeze([
  { id: 'cyber-fox', emoji: '🦊', bg: 'from-purple-600 to-indigo-600', label: 'Cyber Fox' },
  { id: 'code-falcon', emoji: '🦅', bg: 'from-cyan-500 to-blue-600', label: 'Code Falcon' },
  { id: 'pixel-dragon', emoji: '🐉', bg: 'from-emerald-500 to-teal-600', label: 'Pixel Dragon' },
  { id: 'quantum-owl', emoji: '🦉', bg: 'from-amber-500 to-orange-600', label: 'Quantum Owl' },
  { id: 'neon-tiger', emoji: '🐯', bg: 'from-rose-500 to-pink-600', label: 'Neon Tiger' },
  { id: 'astro-bot', emoji: '🤖', bg: 'from-violet-600 to-cyan-500', label: 'Astro Bot' },
  { id: 'binary-wolf', emoji: '🐺', bg: 'from-slate-600 to-indigo-700', label: 'Binary Wolf' },
  { id: 'phoenix-dev', emoji: '🔥', bg: 'from-orange-500 to-red-600', label: 'Phoenix Dev' },
]);

export const LEAGUE_TIERS = Object.freeze([
  { name: 'Bronze Coder', minXP: 0, color: 'text-amber-600 dark:text-amber-400', border: 'border-amber-500/40' },
  { name: 'Silver Hacker', minXP: 150, color: 'text-slate-500 dark:text-slate-300', border: 'border-slate-400/40' },
  { name: 'Gold Engineer', minXP: 400, color: 'text-yellow-500 dark:text-yellow-300', border: 'border-yellow-400/50' },
  { name: 'Diamond Architect', minXP: 800, color: 'text-cyan-500 dark:text-cyan-300', border: 'border-cyan-400/50' },
  { name: 'Grandmaster Legend', minXP: 1400, color: 'text-purple-500 dark:text-purple-300', border: 'border-purple-400/60' },
]);

export function getLeagueForXP(xp = 0) {
  let current = LEAGUE_TIERS[0];
  for (const tier of LEAGUE_TIERS) {
    if (xp >= tier.minXP) current = tier;
  }
  return current;
}

export const LEADERBOARD_TIE_BREAKING_POLICY =
  'Rankings sort by verified XP descending. Ties are broken deterministically by: (1) earliest timestamp reaching that XP total, (2) higher completed levels count, and (3) user ID ascending.';
