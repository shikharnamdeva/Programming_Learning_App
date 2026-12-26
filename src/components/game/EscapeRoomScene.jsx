import React, { useState } from 'react';
import { Volume2, VolumeX, LogOut, Shield, Copy, Check } from 'lucide-react';
import { CODE_ESCAPE_LANGUAGES } from '../../data/codeEscapePublicCatalog';
import { Button, Pill } from '../ui/DesignSystem';
import { GameTimer } from './GameTimer';
import { FinalExitDoor } from './FinalExitDoor';
import { PuzzleConsole } from './PuzzleConsole';
import { KeyCollectionAnimation } from './KeyCollectionAnimation';
import { KeyInventory } from './KeyInventory';
import { MultiplayerHUD } from './MultiplayerHUD';

/**
 * Active Escape Room Game Screen (Section 7 Layout):
 * 1. TOP BAR: Mode, Server-Calibrated Timer, Difficulty, Language, Room Code, Mute Toggle, Leave Action
 * 2. CENTRAL GAME AREA: Final Exit Door + Active Puzzle Console / Key Collection Animation
 * 3. PROGRESS AREA: Persistent 5-Key Inventory + Live Multiplayer Competition HUD
 */
export function EscapeRoomScene({
  sessionView,
  currentUserUid,
  connectionState = 'live',
  muted = false,
  onToggleMute,
  submitting = false,
  openingExit = false,
  feedbackError = '',
  keyCelebration = null,
  onDismissCelebration,
  onSubmitStageAnswer,
  onOpenExit,
  onTimerExpired,
  onLeaveGame,
}) {
  const [copiedCode, setCopiedCode] = useState(false);

  const room = sessionView?.room || {};
  const selfProg = sessionView?.selfProgress || {};
  const puzzles = sessionView?.puzzles || [];
  const players = sessionView?.players || [];
  const isMultiplayer = room.mode === 'multiplayer';

  const currentStage = selfProg.currentStage || 1;
  const activePuzzle =
    puzzles.find((p) => Number(p.stage) === Number(currentStage)) || puzzles[0] || null;
  const langMeta =
    CODE_ESCAPE_LANGUAGES.find((l) => l.id === room.languageId) || CODE_ESCAPE_LANGUAGES[0];

  const handleCopyCode = async () => {
    if (!room.roomCode) return;
    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(room.roomCode);
      }
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      // ignore
    }
  };

  return (
    <div data-testid="escape-room-active-scene" className="space-y-5">
      {/* 1. TOP BAR */}
      <header className="rounded-2xl bg-slate-950/95 border border-slate-800 px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-white shadow-md">
        <div className="flex flex-wrap items-center gap-2">
          <Pill tone={isMultiplayer ? 'purple' : 'cyan'}>
            <Shield className="w-3.5 h-3.5" />
            {isMultiplayer ? 'MULTIPLAYER RACE' : 'SINGLE PLAYER'}
          </Pill>
          <Pill tone="slate">
            {langMeta.icon} {langMeta.name} • {String(room.difficulty || 'medium').toUpperCase()}
          </Pill>
          {isMultiplayer && room.roomCode && (
            <button
              type="button"
              onClick={handleCopyCode}
              className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-slate-900 border border-slate-700 text-xs font-mono font-bold text-cyan-300"
            >
              ROOM: {room.roomCode}
              {copiedCode ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
            </button>
          )}
        </div>

        <div className="flex items-center gap-2.5">
          <GameTimer
            endsAtMs={room.endsAtMs}
            active={room.status === 'active'}
            onExpire={onTimerExpired}
          />

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Unmute game sound effects' : 'Mute game sound effects'}
            aria-pressed={muted}
            title={muted ? 'Unmute sound effects' : 'Mute sound effects'}
            className="p-2 rounded-xl bg-slate-900 border border-slate-700 text-slate-300 hover:text-white focus:outline-none focus:ring-2 focus:ring-quest-cyan"
          >
            {muted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4 text-cyan-300" />}
          </button>

          <Button
            variant="outline"
            size="sm"
            icon={LogOut}
            onClick={onLeaveGame}
            className="border-slate-700 text-slate-200 hover:bg-slate-900"
          >
            Leave
          </Button>
        </div>
      </header>

      {/* 2. CENTRAL GAME AREA + 3. PROGRESS AREA */}
      <div className="grid lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-8 space-y-5">
          <FinalExitDoor
            collectedStages={selfProg.collectedStages}
            keysCollected={selfProg.keysCollected}
            roomStatus={room.status}
            openingExit={openingExit}
            onOpenExit={onOpenExit}
          />

          {keyCelebration ? (
            <KeyCollectionAnimation
              celebration={keyCelebration}
              onContinue={onDismissCelebration}
            />
          ) : (
            <PuzzleConsole
              puzzle={activePuzzle}
              currentStage={currentStage}
              keysCollected={selfProg.keysCollected}
              submitting={submitting}
              openingExit={openingExit}
              feedbackError={feedbackError}
              onSubmitAnswer={(ans) => onSubmitStageAnswer(currentStage, ans)}
              onOpenExit={onOpenExit}
            />
          )}
        </div>

        <div className="lg:col-span-4 space-y-5">
          <KeyInventory
            collectedStages={selfProg.collectedStages}
            currentStage={currentStage}
            roomStatus={room.status}
            newlyCollectedStage={keyCelebration?.stage || null}
          />

          {isMultiplayer ? (
            <MultiplayerHUD
              room={room}
              players={players}
              currentUserUid={currentUserUid}
              connectionState={connectionState}
              copiedCode={copiedCode}
              onCopyRoomCode={handleCopyCode}
            />
          ) : (
            <div className="rounded-2xl bg-slate-900/90 border border-slate-800 p-4 space-y-2.5 text-white">
              <p className="text-[11px] font-mono font-bold uppercase tracking-wider text-slate-400">
                SOLO CHAMBER TELEMETRY
              </p>
              <div className="grid grid-cols-2 gap-2.5 text-center">
                <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800">
                  <p className="text-[10px] font-mono text-slate-400">ACTIVE STAGE</p>
                  <p className="text-base font-display font-extrabold text-cyan-300">
                    {selfProg.keysCollected >= 5 ? 'FINAL EXIT' : `0${currentStage} / 05`}
                  </p>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800">
                  <p className="text-[10px] font-mono text-slate-400">ATTEMPTS</p>
                  <p className="text-base font-display font-extrabold text-white">
                    {selfProg.totalAttempts || 0}
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
