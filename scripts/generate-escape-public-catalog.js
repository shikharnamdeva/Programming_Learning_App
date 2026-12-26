import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  SERVER_PUZZLE_SECRETS,
  ESCAPE_OFFLINE_SALT_PREFIX,
  normalizeEscapeAnswer,
  computeSaltedAnswerDigest,
  toPublicPuzzle,
} from '../server/codeEscapePuzzleSecrets.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_FILE = path.resolve(__dirname, '..', 'src', 'data', 'codeEscapePublicCatalog.js');

const publicEntries = SERVER_PUZZLE_SECRETS.map((p) => {
  const pub = toPublicPuzzle(p);
  const offlineAnswerDigests = Array.from(
    new Set(
      p.acceptedAnswers.map((ans) =>
        computeSaltedAnswerDigest(p.id, normalizeEscapeAnswer(ans, p.normalizationMode))
      )
    )
  );
  return {
    ...pub,
    offlineAnswerDigests,
  };
});

const fileContent = `/**
 * CODE ESCAPE — Public Game Metadata & Answer-Free Puzzle Prompts
 *
 * GENERATED FROM \`server/codeEscapePuzzleSecrets.js\`.
 * SECURITY INVARIANT:
 * - Contains ZERO plaintext puzzle answers (\`acceptedAnswers\`, \`correctAnswer\`, \`solution\`).
 * - Cloud & dev server modes validate submissions strictly on the backend.
 * - Offline Local Sandbox practice validates via salted SHA-256 digests only.
 */

export const ESCAPE_OFFLINE_SALT_PREFIX = ${JSON.stringify(ESCAPE_OFFLINE_SALT_PREFIX)};

export const CODE_ESCAPE_KEYS = Object.freeze([
  {
    stage: 1,
    id: 'cyber_key',
    codeLabel: 'KEY 01',
    name: 'CYBER KEY',
    subtitle: 'Electric cyan metallic key with glowing circuit traces',
    theme: 'cyan',
    accentHex: '#06B6D4',
    gradient: 'from-cyan-400 via-sky-500 to-blue-600',
    borderCls: 'border-cyan-400/60',
    glowCls: 'shadow-[0_0_24px_-4px_rgba(6,182,212,0.55)]',
    bgSoftCls: 'bg-cyan-500/15 text-cyan-300',
  },
  {
    stage: 2,
    id: 'quantum_key',
    codeLabel: 'KEY 02',
    name: 'QUANTUM KEY',
    subtitle: 'Purple holographic key with suspended quantum particles',
    theme: 'purple',
    accentHex: '#A855F7',
    gradient: 'from-purple-500 via-fuchsia-500 to-indigo-600',
    borderCls: 'border-purple-400/60',
    glowCls: 'shadow-[0_0_24px_-4px_rgba(168,85,247,0.55)]',
    bgSoftCls: 'bg-purple-500/15 text-purple-300',
  },
  {
    stage: 3,
    id: 'firewall_key',
    codeLabel: 'KEY 03',
    name: 'FIREWALL KEY',
    subtitle: 'Amber plasma key forged with digital flame conduits',
    theme: 'amber',
    accentHex: '#F59E0B',
    gradient: 'from-amber-400 via-orange-500 to-red-500',
    borderCls: 'border-amber-400/60',
    glowCls: 'shadow-[0_0_24px_-4px_rgba(245,158,11,0.55)]',
    bgSoftCls: 'bg-amber-500/15 text-amber-300',
  },
  {
    stage: 4,
    id: 'neural_key',
    codeLabel: 'KEY 04',
    name: 'NEURAL KEY',
    subtitle: 'Crystalline cobalt key pulsing with neural pathways',
    theme: 'blue',
    accentHex: '#3B82F6',
    gradient: 'from-blue-400 via-indigo-500 to-cyan-500',
    borderCls: 'border-blue-400/60',
    glowCls: 'shadow-[0_0_24px_-4px_rgba(59,130,246,0.55)]',
    bgSoftCls: 'bg-blue-500/15 text-blue-300',
  },
  {
    stage: 5,
    id: 'master_key',
    codeLabel: 'KEY 05',
    name: 'MASTER KEY',
    subtitle: 'Rare golden holographic override key for the final vault door',
    theme: 'gold',
    accentHex: '#FACC15',
    gradient: 'from-yellow-300 via-amber-400 to-orange-500',
    borderCls: 'border-yellow-300/70',
    glowCls: 'shadow-[0_0_28px_-2px_rgba(250,204,21,0.65)]',
    bgSoftCls: 'bg-yellow-400/15 text-yellow-200',
  },
]);

export const CODE_ESCAPE_DIFFICULTIES = Object.freeze([
  {
    id: 'easy',
    label: 'Easy',
    badgeTone: 'emerald',
    baseScore: 500,
    description: 'Foundational syntax, loop boundaries, and core operator puzzles.',
  },
  {
    id: 'medium',
    label: 'Medium',
    badgeTone: 'cyan',
    baseScore: 850,
    description: 'Pointers, closures, data structures, bitmasks, and runtime dispatch.',
  },
  {
    id: 'hard',
    label: 'Hard',
    badgeTone: 'purple',
    baseScore: 1250,
    description: 'Systems edge cases, concurrency/async order, heaps, and algorithmic vaults.',
  },
]);

export const CODE_ESCAPE_TIMERS = Object.freeze([
  { minutes: 5, label: '5 Minutes', subtitle: 'Blitz Escape' },
  { minutes: 10, label: '10 Minutes', subtitle: 'Standard Protocol' },
  { minutes: 15, label: '15 Minutes', subtitle: 'Deep Analysis' },
]);

export const CODE_ESCAPE_LANGUAGES = Object.freeze([
  { id: 'c', name: 'C', icon: '⚡' },
  { id: 'python', name: 'Python', icon: '🐍' },
  { id: 'javascript', name: 'JavaScript', icon: '🟨' },
  { id: 'cpp', name: 'C++', icon: '🔷' },
  { id: 'java', name: 'Java', icon: '☕' },
]);

export const PUBLIC_ESCAPE_PUZZLES = Object.freeze(${JSON.stringify(publicEntries, null, 2)});
`;

fs.writeFileSync(OUT_FILE, fileContent, 'utf8');
console.log(`[CODE ESCAPE] Generated ${publicEntries.length} answer-free public puzzles -> ${OUT_FILE}`);
