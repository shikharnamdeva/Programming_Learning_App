import React from 'react';
import { Trophy, Shield } from 'lucide-react';
import { ProfileAvatar } from '../avatar/ProfileAvatar';
import { Card, Pill } from '../ui/DesignSystem';

const LEAGUE_BADGE_TONES = {
  diamond: 'cyan',
  platinum: 'purple',
  gold: 'amber',
  silver: 'slate',
  bronze: 'amber',
};

const LEAGUE_TIERS_REFERENCE = [
  { name: 'Bronze', range: '0 – 1,099 RP', icon: '🥉' },
  { name: 'Silver', range: '1,100 – 1,299 RP', icon: '🥈' },
  { name: 'Gold', range: '1,300 – 1,499 RP', icon: '🥇' },
  { name: 'Platinum', range: '1,500 – 1,749 RP', icon: '💠' },
  { name: 'Diamond', range: '1,750+ RP', icon: '💎' },
];

/**
 * CODE TANKS — Global Competitive Leaderboard & 5-League Ladder (Section 9)
 */
export function CodeTanksLeaderboard({ entries = [], currentUserUid }) {
  return (
    <div data-testid="code-tanks-leaderboard" className="space-y-5">
      {/* 5 Competitive Leagues Showcase */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
        {LEAGUE_TIERS_REFERENCE.map((tier) => (
          <div
            key={tier.name}
            className="p-3 rounded-2xl bg-slate-900/90 border border-slate-800 text-center space-y-1 text-white"
          >
            <div className="text-xl">{tier.icon}</div>
            <p className="text-xs font-display font-extrabold">{tier.name}</p>
            <p className="text-[10px] font-mono text-slate-400">{tier.range}</p>
          </div>
        ))}
      </div>

      <Card className="bg-slate-950 text-white border-slate-800 p-4 sm:p-6 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-display font-extrabold text-lg flex items-center gap-2">
            <Trophy className="w-5 h-5 text-amber-400" />
            Global Tank Commanders Leaderboard
          </h3>
          <Pill tone="cyan">{entries.length} Ranked Commanders</Pill>
        </div>

        {entries.length === 0 ? (
          <div className="py-10 text-center space-y-2 text-slate-400">
            <Shield className="w-8 h-8 mx-auto text-slate-600" />
            <p className="text-sm font-semibold text-slate-300">No ranked battles recorded yet.</p>
            <p className="text-xs">Enter Quick Match or Ranked Battle to claim the #1 Commander spot!</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-slate-800 text-[11px] font-mono uppercase text-slate-400">
                  <th className="py-2.5 pr-3">Rank</th>
                  <th className="py-2.5 pr-3">Commander</th>
                  <th className="py-2.5 pr-3">League</th>
                  <th className="py-2.5 pr-3 text-right">RP</th>
                  <th className="py-2.5 pr-3 text-right">Wins</th>
                  <th className="py-2.5 pr-3 text-right">Losses</th>
                  <th className="py-2.5 text-right">Win Rate</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {entries.map((row) => {
                  const isSelf = row.uid === currentUserUid;
                  return (
                    <tr
                      key={row.uid}
                      className={isSelf ? 'bg-cyan-500/10 text-white' : 'text-slate-200'}
                    >
                      <td className="py-3 pr-3 font-mono font-extrabold text-cyan-300">
                        #{row.rank}
                      </td>
                      <td className="py-3 pr-3">
                        <div className="flex items-center gap-2.5">
                          <ProfileAvatar profile={row} size="xs" shape="circle" />
                          <span className="font-bold">
                            @{row.username} {isSelf ? '(You)' : ''}
                          </span>
                        </div>
                      </td>
                      <td className="py-3 pr-3">
                        <Pill tone={LEAGUE_BADGE_TONES[row.leagueId] || 'slate'}>
                          {row.leagueIcon} {row.leagueName}
                        </Pill>
                      </td>
                      <td className="py-3 pr-3 text-right font-mono font-bold text-amber-300">
                        {row.rankingPoints} RP
                      </td>
                      <td className="py-3 pr-3 text-right font-mono text-emerald-300">
                        {row.wins}
                      </td>
                      <td className="py-3 pr-3 text-right font-mono text-rose-300">
                        {row.losses}
                      </td>
                      <td className="py-3 text-right font-mono font-semibold">
                        {row.winRate}%
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
