import React, { useCallback, useEffect, useState } from 'react';
import {
  Trophy,
  Crown,
  Users,
  Calendar,
  TrendingUp,
  TrendingDown,
  Minus,
  UserPlus,
  Check,
  X,
  Info,
  ChevronLeft,
  ChevronRight,
  Flame,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { AppShell } from '../components/layout/AppShell';
import { Button, Card, Pill, Tabs } from '../components/ui/DesignSystem';
import { ProfileAvatar } from '../components/avatar/ProfileAvatar';
import { LEADERBOARD_TIE_BREAKING_POLICY } from '../lib/constants';
import {
  fetchLeaderboard,
  sendFriendRequestByUsername,
  respondToFriendRequest,
} from '../services/backendService';

export default function LeaderboardPage() {
  const { user, snapshot, refreshSnapshot, pushToast } = useAuth();
  const [boardType, setBoardType] = useState('global'); // 'global' | 'weekly' | 'friends'
  const [friendsScope, setFriendsScope] = useState('global'); // 'global' | 'weekly'
  const [page, setPage] = useState(1);
  const [board, setBoard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [friendUsername, setFriendUsername] = useState('');
  const [addingFriend, setAddingFriend] = useState(false);

  const loadBoard = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchLeaderboard({
        boardType,
        friendsScope,
        currentUid: user?.uid,
        page,
        pageSize: 10,
      });
      setBoard(data);
    } catch (err) {
      pushToast(err?.message || 'Failed to load leaderboard.', 'warning');
    } finally {
      setLoading(false);
    }
  }, [boardType, friendsScope, user?.uid, page, pushToast]);

  useEffect(() => {
    loadBoard();
  }, [loadBoard, user?.totalXP, user?.avatarType, user?.avatarId, user?.avatarPhotoVersion]);

  const handleAddFriend = async (e) => {
    e.preventDefault();
    if (!friendUsername.trim()) return;
    setAddingFriend(true);
    try {
      const rec = await sendFriendRequestByUsername({
        uid: user.uid,
        targetUsername: friendUsername,
      });
      pushToast(
        rec.status === 'accepted'
          ? `Connected with @${rec.recipientUsername}!`
          : `Friend request sent to @${rec.recipientUsername}.`,
        'success'
      );
      setFriendUsername('');
      await refreshSnapshot(user.uid);
      await loadBoard();
    } catch (err) {
      pushToast(err?.message || 'Could not send friend request.', 'warning');
    } finally {
      setAddingFriend(false);
    }
  };

  const handleRespondFriend = async (friendshipId, accept) => {
    try {
      await respondToFriendRequest({ uid: user.uid, friendshipId, accept });
      pushToast(accept ? 'Friend request accepted!' : 'Friendship updated.', 'info');
      await refreshSnapshot(user.uid);
      await loadBoard();
    } catch (err) {
      pushToast(err?.message || 'Action failed.', 'warning');
    }
  };

  const incomingRequests = (snapshot?.friendships || []).filter(
    (f) => f.status === 'pending' && f.recipientUid === user?.uid
  );

  const podium = board?.podium || [];
  const currentUserEntry = board?.currentUserEntry;
  const userInCurrentPage = (board?.items || []).some((i) => i.uid === user?.uid);

  return (
    <AppShell>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <Pill tone="purple" className="mb-2">COMPETITIVE RANKINGS</Pill>
            <h1 className="text-2xl sm:text-3xl font-display font-extrabold text-slate-900 dark:text-white">
              CODEQUEST Leaderboards
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
              100% server-verified XP transactions • Weekly window anchored to <strong>Asia/Kolkata (Mon–Sun)</strong>.
            </p>
          </div>

          <Tabs
            activeTab={boardType}
            onChange={(id) => {
              setBoardType(id);
              setPage(1);
            }}
            tabs={[
              { id: 'global', label: 'Global Lifetime', icon: Trophy },
              { id: 'weekly', label: 'Weekly (IST)', icon: Calendar },
              { id: 'friends', label: 'Friends', icon: Users, badge: incomingRequests.length || undefined },
            ]}
          />
        </div>

        {/* Period Banner for Weekly or Friends */}
        {board?.weekWindow && (
          <div className="p-3.5 rounded-2xl bg-cyan-500/10 border border-cyan-500/25 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm text-slate-700 dark:text-slate-200">
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-quest-cyan shrink-0" />
              <span>
                <strong>Active Weekly Sprint ({board.weekWindow.timezone}):</strong>{' '}
                Monday {board.weekWindow.mondayDateKey} 00:00 IST — Sunday {board.weekWindow.sundayDateKey} 23:59 IST
              </span>
            </div>
            <Pill tone="cyan">Weekly Verified XP Only</Pill>
          </div>
        )}

        {/* Friends Controls when on Friends Tab */}
        {boardType === 'friends' && (
          <Card className="p-5 space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <form onSubmit={handleAddFriend} className="flex flex-1 max-w-md gap-2">
                <input
                  type="text"
                  value={friendUsername}
                  onChange={(e) => setFriendUsername(e.target.value)}
                  placeholder="Add friend by username (e.g. aarav_systems)"
                  className="flex-1 px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-navy-800 border border-slate-300 dark:border-slate-700 text-sm"
                />
                <Button type="submit" size="sm" disabled={addingFriend} icon={UserPlus}>
                  Add Friend
                </Button>
              </form>

              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-slate-500">Rank Friends By:</span>
                <button
                  type="button"
                  onClick={() => setFriendsScope('global')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold ${
                    friendsScope === 'global'
                      ? 'bg-quest-purple text-white'
                      : 'bg-slate-100 dark:bg-navy-800 text-slate-500'
                  }`}
                >
                  Lifetime XP
                </button>
                <button
                  type="button"
                  onClick={() => setFriendsScope('weekly')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold ${
                    friendsScope === 'weekly'
                      ? 'bg-quest-cyan text-white'
                      : 'bg-slate-100 dark:bg-navy-800 text-slate-500'
                  }`}
                >
                  Weekly IST XP
                </button>
              </div>
            </div>

            {incomingRequests.length > 0 && (
              <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
                <p className="text-xs font-bold uppercase tracking-wider text-amber-500">
                  Incoming Friend Requests ({incomingRequests.length})
                </p>
                {incomingRequests.map((req) => (
                  <div
                    key={req.id}
                    className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 dark:bg-navy-800"
                  >
                    <span className="text-sm font-bold">@{req.requesterUsername}</span>
                    <div className="flex items-center gap-2">
                      <Button size="xs" variant="emerald" icon={Check} onClick={() => handleRespondFriend(req.id, true)}>
                        Accept
                      </Button>
                      <Button size="xs" variant="ghost" icon={X} onClick={() => handleRespondFriend(req.id, false)}>
                        Decline
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        )}

        {/* Top-Three Podium */}
        {podium.length > 0 && (
          <div className="grid sm:grid-cols-3 gap-4 items-end pt-2">
            {/* #2 Silver */}
            {podium[1] ? (
              <PodiumCard entry={podium[1]} place={2} />
            ) : (
              <div className="hidden sm:block" />
            )}

            {/* #1 Gold Center */}
            {podium[0] && <PodiumCard entry={podium[0]} place={1} highlight />}

            {/* #3 Bronze */}
            {podium[2] ? (
              <PodiumCard entry={podium[2]} place={3} />
            ) : (
              <div className="hidden sm:block" />
            )}
          </div>
        )}

        {/* Ranked Leaderboard Table */}
        <Card className="p-0 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-navy-950/60 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  <th className="py-3.5 px-4">Rank</th>
                  <th className="py-3.5 px-4">Trend</th>
                  <th className="py-3.5 px-4">Coder</th>
                  <th className="py-3.5 px-4 hidden sm:table-cell">Levels</th>
                  <th className="py-3.5 px-4 hidden sm:table-cell">Streak</th>
                  <th className="py-3.5 px-4 text-right">
                    {board?.weekWindow ? 'Weekly XP' : 'Verified XP'}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800/70 text-sm">
                {loading ? (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-slate-500">
                      Computing verified rankings...
                    </td>
                  </tr>
                ) : (board?.items || []).length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-slate-500">
                      No ranked coders in this view yet.
                    </td>
                  </tr>
                ) : (
                  board.items.map((row) => (
                    <tr
                      key={row.uid}
                      className={`transition-colors ${
                        row.isCurrentUser
                          ? 'bg-quest-purple/15 dark:bg-quest-purple/20 font-semibold'
                          : 'hover:bg-slate-50 dark:hover:bg-navy-800/50'
                      }`}
                    >
                      <td className="py-3.5 px-4 font-display font-extrabold text-slate-900 dark:text-white">
                        #{row.rank}
                      </td>
                      <td className="py-3.5 px-4">
                        <MovementBadge movement={row.movement} />
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <ProfileAvatar
                            profile={row.isCurrentUser ? user : row}
                            size="sm"
                            shape="circle"
                            ring={row.isCurrentUser}
                          />
                          <div>
                            <p className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
                              @{row.username}
                              {row.isCurrentUser && <Pill tone="purple">YOU</Pill>}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 hidden sm:table-cell text-slate-600 dark:text-slate-300">
                        {row.completedLevelsCount}
                      </td>
                      <td className="py-3.5 px-4 hidden sm:table-cell">
                        <span className="inline-flex items-center gap-1 text-amber-500 font-semibold">
                          <Flame className="w-3.5 h-3.5" /> {row.currentStreak}d
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono font-bold text-quest-purple dark:text-quest-cyanLight">
                        {row.xp} XP
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination Footer */}
          {board && board.totalPages > 1 && (
            <div className="p-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs">
              <span className="text-slate-500">
                Page {board.page} of {board.totalPages} ({board.totalEntries} coders)
              </span>
              <div className="flex items-center gap-2">
                <Button
                  size="xs"
                  variant="secondary"
                  disabled={board.page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  icon={ChevronLeft}
                >
                  Prev
                </Button>
                <Button
                  size="xs"
                  variant="secondary"
                  disabled={board.page >= board.totalPages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next <ChevronRight className="w-3.5 h-3.5" />
                </Button>
              </div>
            </div>
          )}
        </Card>

        {/* Sticky Current User Position Card (Always visible even when outside current page!) */}
        {currentUserEntry && !userInCurrentPage && (
          <Card glow className="p-4 border-quest-purple/50 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Pill tone="purple">YOUR CURRENT STANDING</Pill>
              <span className="font-display font-extrabold text-lg">
                #{currentUserEntry.rank}
              </span>
              <ProfileAvatar
                profile={currentUserEntry.isCurrentUser ? user : currentUserEntry}
                size="sm"
                shape="circle"
                ring
              />
              <span className="font-bold">@{currentUserEntry.username}</span>
            </div>
            <span className="font-mono font-extrabold text-quest-purple dark:text-quest-cyanLight">
              {currentUserEntry.xp} XP
            </span>
          </Card>
        )}

        {/* Deterministic Tie-Breaking Policy Disclosure */}
        <div className="p-4 rounded-2xl bg-slate-100 dark:bg-navy-900/70 border border-slate-200 dark:border-slate-800 flex items-start gap-3 text-xs text-slate-600 dark:text-slate-400">
          <Info className="w-4 h-4 text-quest-cyan shrink-0 mt-0.5" />
          <div>
            <strong className="text-slate-800 dark:text-slate-200">Deterministic Tie-Breaking Policy: </strong>
            {LEADERBOARD_TIE_BREAKING_POLICY}
          </div>
        </div>
      </div>
    </AppShell>
  );
}

function PodiumCard({ entry, place, highlight = false }) {
  const styles = {
    1: 'border-amber-400/60 bg-gradient-to-b from-amber-500/15 to-transparent sm:pb-8',
    2: 'border-slate-400/40 bg-gradient-to-b from-slate-400/10 to-transparent',
    3: 'border-orange-500/40 bg-gradient-to-b from-orange-500/10 to-transparent',
  };
  const medals = { 1: '🥇 #1 Champion', 2: '🥈 #2 Runner-Up', 3: '🥉 #3 Contender' };

  return (
    <Card
      glow={highlight}
      className={`text-center space-y-2.5 border-2 ${styles[place]} ${
        entry.isCurrentUser ? 'ring-2 ring-quest-purple' : ''
      }`}
    >
      <div className="flex justify-center">
        {place === 1 ? (
          <Crown className="w-7 h-7 text-amber-400" />
        ) : (
          <span className="text-xs font-bold uppercase tracking-wider text-slate-500">{medals[place]}</span>
        )}
      </div>
      <div className="flex justify-center">
        <ProfileAvatar
          profile={entry}
          size="lg"
          shape="circle"
          ring={highlight || entry.isCurrentUser}
        />
      </div>
      <div>
        <p className="font-display font-extrabold text-base text-slate-900 dark:text-white truncate">
          @{entry.username}
        </p>
        <p className="font-mono font-bold text-sm text-quest-purple dark:text-quest-cyanLight">
          {entry.xp} XP
        </p>
      </div>
      <div className="text-xs text-slate-500 dark:text-slate-400">
        {entry.completedLevelsCount} Levels • 🔥 {entry.currentStreak}d
      </div>
    </Card>
  );
}

function MovementBadge({ movement = 0 }) {
  if (movement > 0) {
    return (
      <span className="inline-flex items-center gap-0.5 text-xs font-bold text-emerald-500">
        <TrendingUp className="w-3.5 h-3.5" /> +{movement}
      </span>
    );
  }
  if (movement < 0) {
    return (
      <span className="inline-flex items-center gap-0.5 text-xs font-bold text-rose-500">
        <TrendingDown className="w-3.5 h-3.5" /> {movement}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center text-xs text-slate-400">
      <Minus className="w-3.5 h-3.5" />
    </span>
  );
}
