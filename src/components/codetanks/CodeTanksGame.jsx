import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Loader2, Radio } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { Button, Card, Skeleton } from '../ui/DesignSystem';
import {
  isTanksAudioMuted,
  setTanksAudioMuted,
  tankSoundEffects,
} from '../../services/codeTanksAudio';
import {
  fetchCodeTanksBootstrap,
  pollOrEnqueueMatchmaking,
  leaveMatchmakingQueue,
  launchPracticeBattle,
  createPrivateBattleRoom,
  joinPrivateBattleRoom,
  runBattleCodeSample,
  submitBattleSolution,
  forfeitBattleMatch,
  requestBattleRematch,
  subscribeToBattleMatch,
} from '../../services/codeTanksService';
import { CodeTanksMainMenu } from './CodeTanksMainMenu';
import { CodeTanksBattleArena } from './CodeTanksBattleArena';

/**
 * Self-Contained Top-Level CODE TANKS – Battle of Brains Experience
 */
export function CodeTanksGame({ onActiveMatchStateChange }) {
  const { user, pushToast } = useAuth();

  const [loading, setLoading] = useState(true);
  const [commanderProfile, setCommanderProfile] = useState(null);
  const [leaderboard, setLeaderboard] = useState([]);
  const [sandboxInfo, setSandboxInfo] = useState(null);

  const [difficulty, setDifficulty] = useState('easy');
  const [preferredLanguage, setPreferredLanguage] = useState('javascript');
  const [muted, setMuted] = useState(() => isTanksAudioMuted());

  const [searchingQueueMode, setSearchingQueueMode] = useState(null); // null | 'quick_match' | 'ranked'
  const [matchView, setMatchView] = useState(null);
  const [connectionStatus, setConnectionStatus] = useState('connected');

  const [busy, setBusy] = useState(false);
  const [runningCode, setRunningCode] = useState(false);
  const [submittingCode, setSubmittingCode] = useState(false);
  const [menuError, setMenuError] = useState('');
  const [arenaError, setArenaError] = useState('');
  const [runOutput, setRunOutput] = useState(null);
  const [submissionReport, setSubmissionReport] = useState(null);

  const prevStatusRef = useRef(null);

  // Notify parent GamingPage whether an active battle/queue is underway so the top switcher stays clutter-free
  useEffect(() => {
    if (typeof onActiveMatchStateChange === 'function') {
      onActiveMatchStateChange(Boolean(matchView || searchingQueueMode));
    }
  }, [matchView, searchingQueueMode, onActiveMatchStateChange]);

  const loadBootstrap = useCallback(async () => {
    if (!user?.uid) return;
    setLoading(true);
    try {
      const data = await fetchCodeTanksBootstrap(user);
      setCommanderProfile(data.commanderProfile);
      setLeaderboard(data.leaderboard || []);
      setSandboxInfo(data.sandbox || null);
      if (data.activeMatchView) {
        setMatchView(data.activeMatchView);
      }
    } catch (err) {
      setMenuError(err?.message || 'Could not connect to Code Tanks arena service.');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    loadBootstrap();
  }, [loadBootstrap]);

  // Real-time matchmaking polling loop when searching for an opponent
  useEffect(() => {
    if (!searchingQueueMode || !user?.uid) return undefined;
    let cancelled = false;

    const poll = async () => {
      try {
        const res = await pollOrEnqueueMatchmaking({
          user,
          mode: searchingQueueMode,
          difficulty,
        });
        if (cancelled) return;
        if (res.status === 'matched' && res.view) {
          setSearchingQueueMode(null);
          setRunOutput(null);
          setSubmissionReport(null);
          setMatchView(res.view);
          tankSoundEffects.opponentFound();
          pushToast('OPPONENT FOUND — Entering Code Tanks Arena!', 'success');
        }
      } catch (err) {
        if (!cancelled) {
          setSearchingQueueMode(null);
          setMenuError(err?.message || 'Matchmaking interrupted.');
        }
      }
    };

    poll();
    const interval = setInterval(poll, 1400);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [searchingQueueMode, user, difficulty, pushToast]);

  // Live SSE + Heartbeat Subscription during active/waiting/completed match (including rematch transitions!)
  useEffect(() => {
    const matchId = matchView?.match?.matchId;
    if (!user?.uid || !matchId) return undefined;

    const unsub = subscribeToBattleMatch({
      user,
      matchId,
      onConnectionStatus: (st) => {
        setConnectionStatus((prev) => {
          if (prev === 'reconnecting' && st === 'connected') {
            pushToast('Reconnected to Battle Arena!', 'info');
          }
          return st;
        });
      },
      onUpdate: (incoming) => {
        // If both players accepted Rematch, automatically hop into the new rematch arena!
        if (
          incoming?.match?.rematchMatchId &&
          incoming.match.rematchMatchId !== matchId
        ) {
          setRunOutput(null);
          setSubmissionReport(null);
          requestBattleRematch({ user, matchId }).then((nextView) => {
            setMatchView(nextView);
          });
          return;
        }

        const prevStatus = prevStatusRef.current;
        const nextStatus = incoming?.match?.status;
        if (prevStatus === 'waiting' && nextStatus === 'countdown') {
          tankSoundEffects.opponentFound();
          pushToast('Challenger joined! Battle starts in 3... 2... 1...', 'success');
        }
        if (prevStatus && prevStatus !== 'completed' && nextStatus === 'completed') {
          if (incoming.match.winnerUid === user.uid) {
            tankSoundEffects.victory();
          } else {
            tankSoundEffects.defeat();
          }
        }
        prevStatusRef.current = nextStatus;

        if (incoming?.commanderProfile) {
          setCommanderProfile(incoming.commanderProfile);
        }
        setMatchView(incoming);
      },
    });

    return unsub;
  }, [user, matchView?.match?.matchId, pushToast]);

  // Clear previous test report whenever round advances to a new challenge
  useEffect(() => {
    setRunOutput(null);
    setSubmissionReport(null);
    setArenaError('');
  }, [matchView?.challenge?.id]);

  const handleToggleMute = () => {
    setMuted(setTanksAudioMuted(!muted));
  };

  const handleCancelQueue = async () => {
    setSearchingQueueMode(null);
    if (user?.uid) {
      await leaveMatchmakingQueue(user).catch(() => {});
    }
  };

  const handleStartPractice = async () => {
    setBusy(true);
    setMenuError('');
    try {
      const view = await launchPracticeBattle({ user, difficulty });
      prevStatusRef.current = view.match.status;
      setMatchView(view);
    } catch (err) {
      setMenuError(err?.message || 'Could not launch Practice Mode.');
    } finally {
      setBusy(false);
    }
  };

  const handleCreatePrivate = async () => {
    setBusy(true);
    setMenuError('');
    try {
      const view = await createPrivateBattleRoom({ user, difficulty });
      prevStatusRef.current = view.match.status;
      setMatchView(view);
    } catch (err) {
      setMenuError(err?.message || 'Could not create private battle room.');
    } finally {
      setBusy(false);
    }
  };

  const handleJoinPrivate = async (roomCode) => {
    setBusy(true);
    setMenuError('');
    try {
      const view = await joinPrivateBattleRoom({ user, roomCode });
      prevStatusRef.current = view.match.status;
      tankSoundEffects.opponentFound();
      setMatchView(view);
    } catch (err) {
      setMenuError(err?.message || 'Could not join private room.');
    } finally {
      setBusy(false);
    }
  };

  const handleRunCode = async ({ language, sourceCode, stdin }) => {
    if (!matchView?.match?.matchId) return;
    setRunningCode(true);
    setArenaError('');
    try {
      const out = await runBattleCodeSample({
        user,
        matchId: matchView.match.matchId,
        language,
        sourceCode,
        stdin,
      });
      setRunOutput(out);
    } catch (err) {
      setArenaError(err?.message || 'Code execution failed.');
    } finally {
      setRunningCode(false);
    }
  };

  const handleSubmitSolution = async ({ challengeId, language, sourceCode }) => {
    if (!matchView?.match?.matchId) return;
    setSubmittingCode(true);
    setArenaError('');
    setRunOutput(null);
    try {
      const out = await submitBattleSolution({
        user,
        matchId: matchView.match.matchId,
        challengeId,
        language,
        sourceCode,
      });
      setSubmissionReport(out);
      if (out.view) {
        setMatchView(out.view);
        if (out.view.commanderProfile) setCommanderProfile(out.view.commanderProfile);
      }
      if (!out.attackFired) {
        tankSoundEffects.wrongSolution();
      }
    } catch (err) {
      tankSoundEffects.wrongSolution();
      setArenaError(err?.message || 'Submission evaluation failed.');
    } finally {
      setSubmittingCode(false);
    }
  };

  const handleForfeit = async () => {
    if (!matchView?.match?.matchId) return;
    try {
      const res = await forfeitBattleMatch({ user, matchId: matchView.match.matchId });
      if (res?.forfeited) {
        setMatchView(null);
        loadBootstrap();
      } else if (res?.match) {
        setMatchView(res);
      }
    } catch {
      setMatchView(null);
    }
  };

  const handleRematch = async () => {
    if (!matchView?.match?.matchId) return;
    try {
      const nextView = await requestBattleRematch({
        user,
        matchId: matchView.match.matchId,
      });
      setRunOutput(null);
      setSubmissionReport(null);
      setMatchView(nextView);
    } catch (err) {
      setArenaError(err?.message || 'Rematch request failed.');
    }
  };

  const handleReturnToLobby = () => {
    setMatchView(null);
    setRunOutput(null);
    setSubmissionReport(null);
    setArenaError('');
    loadBootstrap();
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-44 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  // Live Matchmaking Radar Screen
  if (searchingQueueMode) {
    return (
      <Card
        data-testid="ct-matchmaking-screen"
        className="max-w-lg mx-auto bg-slate-950 text-white border-cyan-500/40 p-8 text-center space-y-5"
      >
        <div className="relative w-20 h-20 mx-auto rounded-full border-2 border-cyan-400/60 flex items-center justify-center">
          <div className="absolute inset-0 rounded-full border border-cyan-300/40 animate-ping" />
          <Radio className="w-8 h-8 text-cyan-300 animate-pulse" />
        </div>
        <div className="space-y-1">
          <p className="text-xs font-mono font-bold uppercase tracking-widest text-cyan-300">
            {searchingQueueMode === 'ranked' ? 'RANKED ELO MATCHMAKING' : 'QUICK MATCH QUEUE'}
          </p>
          <h2 className="text-2xl font-display font-extrabold">Scanning for Rival Commander...</h2>
          <p className="text-xs text-slate-400">
            Waiting for another online player to enter the queue. Open a second account/browser tab and click {searchingQueueMode === 'ranked' ? 'Play Online (Ranked)' : 'Quick Match'} to pair live!
          </p>
        </div>
        <div className="flex items-center justify-center gap-2 text-xs font-mono text-slate-400">
          <Loader2 className="w-4 h-4 animate-spin text-cyan-300" />
          <span>Synchronizing with Matchmaking Server...</span>
        </div>
        <Button variant="outline" size="sm" onClick={handleCancelQueue}>
          Cancel Matchmaking
        </Button>
      </Card>
    );
  }

  if (matchView) {
    return (
      <CodeTanksBattleArena
        matchView={matchView}
        currentUserUid={user?.uid}
        preferredLanguage={preferredLanguage}
        connectionStatus={connectionStatus}
        muted={muted}
        onToggleMute={handleToggleMute}
        runningCode={runningCode}
        submittingCode={submittingCode}
        runOutput={runOutput}
        submissionReport={submissionReport}
        actionError={arenaError}
        onRunCode={handleRunCode}
        onSubmitSolution={handleSubmitSolution}
        onForfeit={handleForfeit}
        onRequestRematch={handleRematch}
        onReturnToLobby={handleReturnToLobby}
      />
    );
  }

  return (
    <CodeTanksMainMenu
      user={user}
      commanderProfile={commanderProfile}
      leaderboard={leaderboard}
      sandboxInfo={sandboxInfo}
      difficulty={difficulty}
      onChangeDifficulty={setDifficulty}
      preferredLanguage={preferredLanguage}
      onChangePreferredLanguage={setPreferredLanguage}
      muted={muted}
      onToggleMute={handleToggleMute}
      busy={busy}
      error={menuError}
      onPlayRanked={() => {
        setMenuError('');
        setSearchingQueueMode('ranked');
      }}
      onQuickMatch={() => {
        setMenuError('');
        setSearchingQueueMode('quick_match');
      }}
      onCreatePrivateRoom={handleCreatePrivate}
      onJoinPrivateRoom={handleJoinPrivate}
      onStartPractice={handleStartPractice}
    />
  );
}
