import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AppShell } from '../components/layout/AppShell';
import { Skeleton } from '../components/ui/DesignSystem';
import { useAuth } from '../contexts/AuthContext';
import { GameModeSelector } from '../components/game/GameModeSelector';
import { MultiplayerLobby } from '../components/game/MultiplayerLobby';
import { EscapeRoomScene } from '../components/game/EscapeRoomScene';
import { VictoryScreen } from '../components/game/VictoryScreen';
import { TimeoutScreen } from '../components/game/TimeoutScreen';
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

  return (
    <AppShell>
      {bootstrapping ? (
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
    </AppShell>
  );
}
