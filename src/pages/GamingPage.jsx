import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { KeyRound, Swords } from 'lucide-react';
import { AppShell } from '../components/layout/AppShell';
import { Skeleton } from '../components/ui/DesignSystem';
import { useAuth } from '../contexts/AuthContext';
import { GameModeSelector } from '../components/game/GameModeSelector';
import { MultiplayerLobby } from '../components/game/MultiplayerLobby';
import { EscapeRoomScene } from '../components/game/EscapeRoomScene';
import { VictoryScreen } from '../components/game/VictoryScreen';
import { TimeoutScreen } from '../components/game/TimeoutScreen';
const CodeTanksGame = React.lazy(() =>
  import('../components/codetanks/CodeTanksGame').then((m) => ({ default: m.CodeTanksGame }))
);
import {
  escapeSoundEffects,
  isEscapeAudioMuted,
  setEscapeAudioMuted,
} from '../services/codeEscapeAudio';
import {
  fetchCodeEscapeHubBootstrap,
  startSinglePlayerGame,
  createMultiplayerEscapeLobby,
  joinMultiplayerEscapeLobby,
  updateMultiplayerEscapeLobby,
  launchMultiplayerEscapeMatch,
  submitStageCodeAttempt,
  triggerOpenFinalExit,
  refreshEscapeRoomView,
  subscribeToLiveEscapeRoom,
  leaveEscapeSessionLocally,
} from '../services/codeEscapeService';

export default function GamingPage() {
  const { user, pushToast } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const [activeGame, setActiveGame] = useState(() =>
    searchParams.get('game') === 'code-tanks' ? 'code-tanks' : 'code-escape'
  );
  const [tanksMatchActive, setTanksMatchActive] = useState(false);

  const handleSelectGame = (gameId) => {
    setActiveGame(gameId);
    const nextParams = new URLSearchParams(searchParams);
    if (gameId === 'code-tanks') {
      nextParams.set('game', 'code-tanks');
    } else {
      nextParams.delete('game');
    }
    setSearchParams(nextParams, { replace: true });
  };

  const [bootstrapping, setBootstrapping] = useState(true);
  const [multiplayerAvailable, setMultiplayerAvailable] = useState(true);
  const [offlineNotice, setOfflineNotice] = useState('');
  const [personalStats, setPersonalStats] = useState(null);
  const [restorableRoom, setRestorableRoom] = useState(null);

  const [sessionView, setSessionView] = useState(null);
  const [connectionState, setConnectionState] = useState('live');
  const [muted, setMuted] = useState(() => isEscapeAudioMuted());

  const [busy, setBusy] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [openingExit, setOpeningExit] = useState(false);
  const [hubError, setHubError] = useState('');
  const [puzzleError, setPuzzleError] = useState('');
  const [keyCelebration, setKeyCelebration] = useState(null);

  const seenFeedIdsRef = useRef(new Set());

  const loadHub = useCallback(async () => {
    if (!user?.uid) return;
    setBootstrapping(true);
    try {
      const boot = await fetchCodeEscapeHubBootstrap(user);
      setMultiplayerAvailable(boot.multiplayerAvailable);
      setOfflineNotice(boot.offlineReason || '');
      setPersonalStats(boot.stats);
      setRestorableRoom(boot.restorableRoom || null);
    } finally {
      setBootstrapping(false);
    }
  }, [user]);

  useEffect(() => {
    loadHub();
  }, [loadHub]);

  // Subscribe to real-time updates whenever inside an active or waiting room
  useEffect(() => {
    const roomId = sessionView?.room?.roomId;
    const status = sessionView?.room?.status;
    if (!user?.uid || !roomId || (status !== 'waiting' && status !== 'active')) {
      return undefined;
    }

    const unsub = subscribeToLiveEscapeRoom({
      user,
      roomId,
      isOfflineSandbox: Boolean(sessionView?.isOfflineSandbox),
      onConnectionChange: (st) => setConnectionState(st),
      onUpdate: (incomingView) => {
        setSessionView((prev) => {
          // Announce new rival key discoveries via toast in multiplayer
          const events = incomingView?.room?.feedEvents || [];
          events.forEach((evt) => {
            if (!evt?.id || seenFeedIdsRef.current.has(evt.id)) return;
            seenFeedIdsRef.current.add(evt.id);
            if (
              incomingView.room.mode === 'multiplayer' &&
              evt.actorUid &&
              evt.actorUid !== user.uid &&
              (evt.type === 'key_collected' || evt.type === 'exit_available')
            ) {
              pushToast(evt.message, evt.type === 'exit_available' ? 'warning' : 'info', 3500);
            }
          });

          if (prev?.room?.status === 'active' && incomingView?.room?.status === 'escaped') {
            escapeSoundEffects.victory();
          }
          if (incomingView?.personalStats) {
            setPersonalStats(incomingView.personalStats);
          }
          return incomingView;
        });
      },
    });

    return unsub;
  }, [user, sessionView?.room?.roomId, sessionView?.room?.status, sessionView?.isOfflineSandbox, pushToast]);

  const handleToggleMute = () => {
    const next = setEscapeAudioMuted(!muted);
    setMuted(next);
  };

  const activateSession = (view) => {
    seenFeedIdsRef.current = new Set((view?.room?.feedEvents || []).map((e) => e.id));
    setPuzzleError('');
    setHubError('');
    setKeyCelebration(null);
    setRestorableRoom(null);
    setSessionView(view);
    if (view?.personalStats) setPersonalStats(view.personalStats);
  };

  const handleStartSingle = async (cfg) => {
    setBusy(true);
    setHubError('');
    try {
      const view = await startSinglePlayerGame({ user, ...cfg });
      escapeSoundEffects.stageUnlocked();
      activateSession(view);
    } catch (err) {
      setHubError(err?.message || 'Could not start Single-Player escape.');
    } finally {
      setBusy(false);
    }
  };

  const handleCreateMultiplayer = async (cfg) => {
    setBusy(true);
    setHubError('');
    try {
      const view = await createMultiplayerEscapeLobby({ user, ...cfg });
      activateSession(view);
    } catch (err) {
      setHubError(err?.message || 'Could not create multiplayer room.');
    } finally {
      setBusy(false);
    }
  };

  const handleJoinMultiplayer = async (roomCode) => {
    setBusy(true);
    setHubError('');
    try {
      const view = await joinMultiplayerEscapeLobby({ user, roomCode });
      activateSession(view);
    } catch (err) {
      setHubError(err?.message || 'Could not join multiplayer room.');
    } finally {
      setBusy(false);
    }
  };

  const handleUpdateLobby = async (patch) => {
    if (!sessionView?.room?.roomId) return;
    setBusy(true);
    setHubError('');
    try {
      const view = await updateMultiplayerEscapeLobby({
        user,
        roomId: sessionView.room.roomId,
        ...patch,
      });
      setSessionView(view);
    } catch (err) {
      setHubError(err?.message || 'Failed to update lobby settings.');
    } finally {
      setBusy(false);
    }
  };

  const handleLaunchMultiplayer = async () => {
    if (!sessionView?.room?.roomId) return;
    setBusy(true);
    setHubError('');
    try {
      const view = await launchMultiplayerEscapeMatch({
        user,
        roomId: sessionView.room.roomId,
      });
      escapeSoundEffects.stageUnlocked();
      setSessionView(view);
    } catch (err) {
      setHubError(err?.message || 'Could not start multiplayer match.');
    } finally {
      setBusy(false);
    }
  };

  const handleSubmitAnswer = async (stage, answer) => {
    if (!sessionView) return;
    setSubmitting(true);
    setPuzzleError('');
    try {
      const outcome = await submitStageCodeAttempt({
        user,
        sessionView,
        stage,
        answer,
      });
      if (outcome?.view) {
        setSessionView(outcome.view);
        if (outcome.view.personalStats) setPersonalStats(outcome.view.personalStats);
      }

      if (!outcome.correct) {
        escapeSoundEffects.wrongCode();
        setPuzzleError(
          outcome.message || outcome.error || 'Incorrect code — stage remains locked.'
        );
        return;
      }

      // Signature Feature A + C sound & visual choreography
      escapeSoundEffects.correctCode();
      escapeSoundEffects.keyCollected();
      if (outcome.finalExitAvailable) {
        escapeSoundEffects.finalDoorUnlock();
      }

      setKeyCelebration({
        stage: outcome.keyAwarded || stage,
        keysCollected: outcome.view?.selfProgress?.keysCollected || stage,
        explanation: outcome.explanation || '',
        finalExitAvailable: Boolean(outcome.finalExitAvailable),
      });
    } catch (err) {
      escapeSoundEffects.wrongCode();
      setPuzzleError(err?.message || 'Submission rejected.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleOpenExit = async () => {
    if (!sessionView) return;
    setOpeningExit(true);
    setPuzzleError('');
    try {
      const outcome = await triggerOpenFinalExit({ user, sessionView });
      if (outcome?.view) {
        setSessionView(outcome.view);
        if (outcome.view.personalStats) setPersonalStats(outcome.view.personalStats);
      }
      if (outcome?.escaped) {
        setKeyCelebration(null);
        escapeSoundEffects.victory();
      } else if (outcome?.error) {
        setPuzzleError(outcome.error);
      }
    } catch (err) {
      setPuzzleError(err?.message || 'Final Exit remains locked.');
    } finally {
      setOpeningExit(false);
    }
  };

  const handleTimerExpired = useCallback(async () => {
    if (!sessionView || !user?.uid) return;
    try {
      const refreshed = await refreshEscapeRoomView({ user, sessionView });
      if (refreshed) {
        setKeyCelebration(null);
        setSessionView(refreshed);
        if (refreshed.personalStats) setPersonalStats(refreshed.personalStats);
      }
    } catch {
      // ignore transient error; next poll will resolve
    }
  }, [user, sessionView]);

  const handleReturnToHub = () => {
    if (user?.uid) {
      leaveEscapeSessionLocally(user.uid);
    }
    setSessionView(null);
    setKeyCelebration(null);
    setPuzzleError('');
    setHubError('');
    loadHub();
  };

  const handlePlayAgain = () => {
    if (!sessionView?.room) {
      handleReturnToHub();
      return;
    }
    const { mode, languageId, difficulty, durationMinutes } = sessionView.room;
    if (mode === 'single') {
      handleStartSingle({ languageId, difficulty, durationMinutes });
    } else {
      handleReturnToHub();
    }
  };

  const roomStatus = sessionView?.room?.status;
  const showGameSwitcher = !sessionView && !tanksMatchActive;

  return (
    <AppShell>
      <div className="space-y-5">
        {/* Clean, Uncluttered 1-Click Game Switcher (Auto-hidden during active gameplay) */}
        {showGameSwitcher && (
          <div
            data-testid="gaming-arcade-switcher"
            role="tablist"
            aria-label="Select CodeQuest Game"
            className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-2 rounded-2xl bg-slate-950/95 border border-slate-800 shadow-lg"
          >
            <div className="px-3 py-1">
              <p className="text-[11px] font-mono font-bold uppercase tracking-widest text-cyan-400">
                CODEQUEST GAMING ARCADE
              </p>
              <p className="text-xs text-slate-400">
                Switch effortlessly between solo/race escape puzzles and 1v1 coding tank combat
              </p>
            </div>

            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-slate-900 border border-slate-800 shrink-0">
              <button
                type="button"
                role="tab"
                aria-selected={activeGame === 'code-escape'}
                data-testid="switch-to-code-escape"
                onClick={() => handleSelectGame('code-escape')}
                className={`flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-xs sm:text-sm font-display font-bold transition-all ${
                  activeGame === 'code-escape'
                    ? 'bg-gradient-to-r from-violet-600 to-cyan-500 text-white shadow-md shadow-cyan-500/20'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800/70'
                }`}
              >
                <KeyRound className="w-4 h-4 shrink-0" />
                <span>CODE ESCAPE</span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={activeGame === 'code-tanks'}
                data-testid="switch-to-code-tanks"
                onClick={() => handleSelectGame('code-tanks')}
                className={`flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-xs sm:text-sm font-display font-bold transition-all ${
                  activeGame === 'code-tanks'
                    ? 'bg-gradient-to-r from-cyan-500 via-blue-600 to-rose-500 text-white shadow-md shadow-cyan-500/25'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800/70'
                }`}
              >
                <Swords className="w-4 h-4 shrink-0" />
                <span>CODE TANKS</span>
              </button>
            </div>
          </div>
        )}

        {activeGame === 'code-tanks' ? (
          <React.Suspense
            fallback={
              <div className="space-y-4">
                <Skeleton className="h-44 w-full" />
                <Skeleton className="h-64 w-full" />
              </div>
            }
          >
            <CodeTanksGame onActiveMatchStateChange={setTanksMatchActive} />
          </React.Suspense>
        ) : bootstrapping ? (
          <div className="space-y-4">
            <Skeleton className="h-44 w-full" />
            <Skeleton className="h-64 w-full" />
          </div>
        ) : !sessionView ? (
          <GameModeSelector
            defaultLanguageId={user?.selectedLanguage || 'c'}
            stats={personalStats}
            multiplayerAvailable={multiplayerAvailable}
            offlineNotice={offlineNotice}
            restorableRoom={restorableRoom}
            muted={muted}
            onToggleMute={handleToggleMute}
            onResumeRoom={() => restorableRoom && activateSession(restorableRoom)}
            onStartSinglePlayer={handleStartSingle}
            onCreateMultiplayerRoom={handleCreateMultiplayer}
            onJoinMultiplayerRoom={handleJoinMultiplayer}
            busy={busy}
            error={hubError}
          />
        ) : roomStatus === 'waiting' ? (
          <MultiplayerLobby
            sessionView={sessionView}
            currentUserUid={user?.uid}
            connectionState={connectionState}
            onUpdateConfig={handleUpdateLobby}
            onStartMatch={handleLaunchMultiplayer}
            onLeaveLobby={handleReturnToHub}
            busy={busy}
            error={hubError}
          />
        ) : roomStatus === 'escaped' ? (
          <VictoryScreen
            sessionView={sessionView}
            currentUserUid={user?.uid}
            onPlayAgain={handlePlayAgain}
            onReturnToHub={handleReturnToHub}
          />
        ) : roomStatus === 'expired' ? (
          <TimeoutScreen
            sessionView={sessionView}
            currentUserUid={user?.uid}
            onPlayAgain={handlePlayAgain}
            onReturnToHub={handleReturnToHub}
          />
        ) : (
          <EscapeRoomScene
            sessionView={sessionView}
            currentUserUid={user?.uid}
            connectionState={connectionState}
            muted={muted}
            onToggleMute={handleToggleMute}
            submitting={submitting}
            openingExit={openingExit}
            feedbackError={puzzleError}
            keyCelebration={keyCelebration}
            onDismissCelebration={() => setKeyCelebration(null)}
            onSubmitStageAnswer={handleSubmitAnswer}
            onOpenExit={handleOpenExit}
            onTimerExpired={handleTimerExpired}
            onLeaveGame={handleReturnToHub}
          />
        )}
      </div>
    </AppShell>
  );
}
