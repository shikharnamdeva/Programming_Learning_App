import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Crosshair,
  Zap,
  Swords,
  Lock,
  LogIn,
  Target,
  Trophy,
  User,
  Settings,
  Volume2,
  VolumeX,
  Shield,
  ArrowLeft,
  Info,
} from 'lucide-react';
import { ProfileAvatar } from '../avatar/ProfileAvatar';
import { Button, Card, Pill } from '../ui/DesignSystem';
import { CodeTanksLeaderboard } from './CodeTanksLeaderboard';

/**
 * CODE TANKS – Battle of Brains
 * Main Menu, Mode Launcher, Leaderboard, Player Profile & Battle Settings (Sections 3, 8, 9)
 */
export function CodeTanksMainMenu({
  user,
  commanderProfile,
  leaderboard = [],
  sandboxInfo,
  difficulty = 'easy',
  onChangeDifficulty,
  preferredLanguage = 'javascript',
  onChangePreferredLanguage,
  muted = false,
  onToggleMute,
  busy = false,
  error = '',
  onPlayRanked,
  onQuickMatch,
  onCreatePrivateRoom,
  onJoinPrivateRoom,
  onStartPractice,
}) {
  const [subView, setSubView] = useState('menu'); // 'menu' | 'leaderboard' | 'profile' | 'settings'
  const [joinCode, setJoinCode] = useState('');

  const prof = commanderProfile || {
    username: user?.username || 'commander',
    wins: 0,
    losses: 0,
    draws: 0,
    rankingPoints: 1000,
    league: { name: 'Bronze', icon: '🥉' },
    problemsSolved: 0,
    shotsFired: 0,
    damageDealt: 0,
  };
  const totalMatches = (prof.wins || 0) + (prof.losses || 0) + (prof.draws || 0);
  const winRate = totalMatches > 0 ? Math.round(((prof.wins || 0) / totalMatches) * 100) : 0;

  const handleJoinSubmit = (e) => {
    e.preventDefault();
    if (!joinCode.trim() || busy) return;
    onJoinPrivateRoom(joinCode.trim().toUpperCase());
  };

  return (
    <div data-testid="code-tanks-main-menu" className="space-y-6">
      {/* Cyberpunk Hero Header & CODE TANKS Logo */}
      <Card className="relative overflow-hidden bg-gradient-to-br from-[#040712] via-[#09122A] to-[#140B29] text-white border-cyan-500/35 p-6 sm:p-8 shadow-2xl">
        {/* Animated Futuristic Cyber Background Elements */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-16 -top-16 w-72 h-72 rounded-full bg-cyan-500/15 blur-3xl animate-pulse-slow"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-16 -bottom-16 w-72 h-72 rounded-full bg-rose-500/15 blur-3xl animate-pulse-slow"
        />

        <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <Pill tone="cyan">
                <Crosshair className="w-3.5 h-3.5" /> 1v1 REAL-TIME CODING ESPORTS
              </Pill>
              <span className="text-xs font-mono font-extrabold tracking-widest text-orange-400">
                100 HP • 25 DMG PER SOLVE • SERVER AUTHORITATIVE
              </span>
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-display font-extrabold tracking-tight">
              <span className="text-cyan-300">CODE</span>{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-300 via-white to-rose-400">
                TANKS
              </span>
              <span className="block sm:inline text-base sm:text-xl font-mono font-bold text-rose-400 sm:ml-3">
                — Battle of Brains
              </span>
            </h1>

            <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
              Two commanders. One shared algorithm target. Pass every hidden test case first to fire a 25-HP plasma round across the arena and destroy the rival tank.
            </p>
          </div>

          {/* Commander League Card + Top Nav Sub-Buttons */}
          <div className="flex flex-col sm:items-end gap-3 shrink-0">
            <div className="flex items-center gap-3 px-4 py-2.5 rounded-2xl bg-slate-900/90 border border-slate-700/80">
              <ProfileAvatar profile={user} size="sm" shape="circle" ring />
              <div>
                <p className="text-xs font-bold text-white">@{prof.username}</p>
                <p className="text-[11px] font-mono text-amber-300 font-bold">
                  {prof.league?.icon || '🥉'} {prof.league?.name || 'Bronze'} • {prof.rankingPoints ?? 1000} RP
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              <Button
                size="xs"
                variant={subView === 'leaderboard' ? 'cyan' : 'secondary'}
                icon={Trophy}
                onClick={() => setSubView(subView === 'leaderboard' ? 'menu' : 'leaderboard')}
              >
                Leaderboard
              </Button>
              <Button
                size="xs"
                variant={subView === 'profile' ? 'cyan' : 'secondary'}
                icon={User}
                onClick={() => setSubView(subView === 'profile' ? 'menu' : 'profile')}
              >
                Player Profile
              </Button>
              <Button
                size="xs"
                variant={subView === 'settings' ? 'cyan' : 'secondary'}
                icon={Settings}
                onClick={() => setSubView(subView === 'settings' ? 'menu' : 'settings')}
              >
                Settings
              </Button>
              <button
                type="button"
                onClick={onToggleMute}
                aria-label={muted ? 'Unmute tank sound effects' : 'Mute tank sound effects'}
                className="px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-slate-200 hover:border-cyan-400"
              >
                {muted ? <VolumeX className="w-3.5 h-3.5 text-rose-400" /> : <Volume2 className="w-3.5 h-3.5 text-cyan-300" />}
              </button>
            </div>
          </div>
        </div>
      </Card>

      {error && (
        <div
          role="alert"
          className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/40 text-sm text-rose-600 dark:text-rose-300"
        >
          {error}
        </div>
      )}

      {/* Sub-Views: Leaderboard | Player Profile | Settings */}
      {subView !== 'menu' ? (
        <div className="space-y-4">
          <Button size="sm" variant="ghost" icon={ArrowLeft} onClick={() => setSubView('menu')}>
            Back to Code Tanks Main Menu
          </Button>

          {subView === 'leaderboard' && (
            <CodeTanksLeaderboard entries={leaderboard} currentUserUid={user?.uid} />
          )}

          {subView === 'profile' && (
            <Card className="bg-slate-950 text-white border-slate-800 p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
                <div className="flex items-center gap-4">
                  <ProfileAvatar profile={user} size="lg" shape="circle" ring />
                  <div>
                    <h2 className="text-xl font-display font-extrabold">@{prof.username}</h2>
                    <p className="text-xs font-mono text-amber-300">
                      {prof.league?.icon || '🥉'} {prof.league?.name || 'Bronze'} League • {prof.rankingPoints ?? 1000} Ranking Points
                    </p>
                  </div>
                </div>
                <Link to="/profile">
                  <Button size="sm" variant="secondary">Open Full CodeQuest Profile</Button>
                </Link>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
                <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800">
                  <p className="text-[11px] font-mono text-slate-400">WINS / LOSSES</p>
                  <p className="text-xl font-display font-extrabold text-emerald-300 mt-1">
                    {prof.wins || 0}W – {prof.losses || 0}L
                  </p>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800">
                  <p className="text-[11px] font-mono text-slate-400">WIN RATE</p>
                  <p className="text-xl font-display font-extrabold text-cyan-300 mt-1">{winRate}%</p>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800">
                  <p className="text-[11px] font-mono text-slate-400">PROBLEMS SOLVED</p>
                  <p className="text-xl font-display font-extrabold text-white mt-1">
                    {prof.problemsSolved || 0}
                  </p>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800">
                  <p className="text-[11px] font-mono text-slate-400">DAMAGE DEALT</p>
                  <p className="text-xl font-display font-extrabold text-orange-400 mt-1">
                    {prof.damageDealt || 0} HP
                  </p>
                </div>
              </div>
            </Card>
          )}

          {subView === 'settings' && (
            <Card className="bg-slate-950 text-white border-slate-800 p-6 space-y-5">
              <h2 className="text-lg font-display font-extrabold">Code Tanks Battle Settings</h2>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-mono uppercase text-slate-400 mb-1.5">
                    Default Challenge Difficulty
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {['easy', 'medium', 'hard'].map((d) => (
                      <button
                        key={d}
                        type="button"
                        onClick={() => onChangeDifficulty(d)}
                        className={`py-2 rounded-xl border text-xs font-bold capitalize ${
                          difficulty === d
                            ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200'
                            : 'bg-slate-900 border-slate-800 text-slate-400'
                        }`}
                      >
                        {d}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-mono uppercase text-slate-400 mb-1.5">
                    Default Editor Language
                  </label>
                  <select
                    value={preferredLanguage}
                    onChange={(e) => onChangePreferredLanguage(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white"
                  >
                    <option value="javascript">JavaScript (Node)</option>
                    <option value="python">Python 3</option>
                    <option value="c">C (GCC)</option>
                    <option value="cpp">C++17</option>
                    <option value="java">Java</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-slate-800">
                <div>
                  <p className="text-sm font-bold">Combat Sound Effects</p>
                  <p className="text-xs text-slate-400">Cannon fire, plasma impact, countdown, and victory audio</p>
                </div>
                <Button size="sm" variant={muted ? 'secondary' : 'cyan'} onClick={onToggleMute}>
                  {muted ? 'Muted' : 'Sound Enabled'}
                </Button>
              </div>

              {sandboxInfo?.setupHint && (
                <div className="p-3.5 rounded-xl bg-cyan-500/10 border border-cyan-500/30 text-xs text-cyan-200 flex items-start gap-2">
                  <Info className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{sandboxInfo.setupHint}</span>
                </div>
              )}
            </Card>
          )}
        </div>
      ) : (
        /* Primary Battle Mode Grid: Play Online (Ranked), Quick Match, Private Room, Practice */
        <div className="grid md:grid-cols-2 gap-5">
          {/* 1. Play Online (Ranked Battle) */}
          <Card interactive className="bg-slate-950 text-white border-cyan-500/40 flex flex-col justify-between space-y-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="p-2.5 rounded-xl bg-cyan-500/15 border border-cyan-400/30 text-cyan-300">
                  <Swords className="w-5 h-5" />
                </span>
                <Pill tone="amber">RANKED ELO • +RP</Pill>
              </div>
              <h2 className="text-xl font-display font-extrabold">Play Online (Ranked Battle)</h2>
              <p className="text-xs sm:text-sm text-slate-400">
                Compete in real-time 1v1 ranked matchmaking to climb from Bronze to Diamond League.
              </p>
            </div>
            <Button
              size="lg"
              variant="cyan"
              icon={Swords}
              disabled={busy}
              data-testid="ct-play-online-ranked-btn"
              onClick={onPlayRanked}
              className="w-full"
            >
              PLAY ONLINE (RANKED)
            </Button>
          </Card>

          {/* 2. Quick Match */}
          <Card interactive className="bg-slate-950 text-white border-indigo-500/40 flex flex-col justify-between space-y-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="p-2.5 rounded-xl bg-indigo-500/15 border border-indigo-400/30 text-indigo-300">
                  <Zap className="w-5 h-5" />
                </span>
                <Pill tone="purple">INSTANT 1v1 QUEUE</Pill>
              </div>
              <h2 className="text-xl font-display font-extrabold">Quick Match</h2>
              <p className="text-xs sm:text-sm text-slate-400">
                Automatically pair with an online rival at your selected difficulty ({difficulty.toUpperCase()}).
              </p>
            </div>
            <Button
              size="lg"
              variant="primary"
              icon={Zap}
              disabled={busy}
              data-testid="ct-quick-match-btn"
              onClick={onQuickMatch}
              className="w-full"
            >
              QUICK MATCH
            </Button>
          </Card>

          {/* 3. Create / Join Private Room */}
          <Card interactive className="bg-slate-950 text-white border-rose-500/35 flex flex-col justify-between space-y-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="p-2.5 rounded-xl bg-rose-500/15 border border-rose-400/30 text-rose-300">
                  <Lock className="w-5 h-5" />
                </span>
                <Pill tone="rose">1v1 FRIEND DUEL</Pill>
              </div>
              <h2 className="text-xl font-display font-extrabold">Private Battle Room</h2>
              <p className="text-xs sm:text-sm text-slate-400">
                Create a private 1v1 room code or enter a friend’s code to clash head-to-head.
              </p>
            </div>

            <div className="space-y-2.5">
              <Button
                size="md"
                variant="secondary"
                icon={Shield}
                disabled={busy}
                data-testid="ct-create-private-room-btn"
                onClick={onCreatePrivateRoom}
                className="w-full bg-slate-900 text-white border-slate-700 hover:bg-slate-800"
              >
                Create Private Room
              </Button>
              <form onSubmit={handleJoinSubmit} className="flex gap-2">
                <input
                  type="text"
                  maxLength={8}
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                  placeholder="ENTER ROOM CODE"
                  aria-label="Private Battle Room Code"
                  data-testid="ct-join-room-input"
                  className="flex-1 px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs font-mono font-bold uppercase tracking-widest text-white"
                />
                <Button
                  type="submit"
                  variant="cyan"
                  size="sm"
                  icon={LogIn}
                  disabled={busy || joinCode.trim().length < 4}
                  data-testid="ct-join-room-btn"
                >
                  Join Room
                </Button>
              </form>
            </div>
          </Card>

          {/* 4. Practice Mode */}
          <Card interactive className="bg-slate-950 text-white border-emerald-500/35 flex flex-col justify-between space-y-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="p-2.5 rounded-xl bg-emerald-500/15 border border-emerald-400/30 text-emerald-300">
                  <Target className="w-5 h-5" />
                </span>
                <Pill tone="emerald">SOLO TARGET RANGE</Pill>
              </div>
              <h2 className="text-xl font-display font-extrabold">Practice Mode</h2>
              <p className="text-xs sm:text-sm text-slate-400">
                Sharpen your algorithm speed and test live 25-HP cannon barrages against Armored Drone Mk-IV.
              </p>
            </div>
            <Button
              size="lg"
              variant="emerald"
              icon={Target}
              disabled={busy}
              data-testid="ct-practice-mode-btn"
              onClick={onStartPractice}
              className="w-full"
            >
              PRACTICE MODE
            </Button>
          </Card>
        </div>
      )}
    </div>
  );
}
