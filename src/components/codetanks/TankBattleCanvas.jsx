import React, { useEffect, useRef, useState } from 'react';
import { getTanksCalibratedNowMs } from '../../services/codeTanksService';
import { tankSoundEffects } from '../../services/codeTanksAudio';

/**
 * Futuristic Military Cyber-Tank SVG Sprite
 * - Slot 1 (Left, facing Right): Neon Cyan & Electric Blue (#06B6D4 / #3B82F6)
 * - Slot 2 (Right, facing Left): Neon Red & Orange (#F43F5E / #F97316)
 */
function CyberTankSprite({ slot = 1, hp = 100, isFiring = false, isHit = false }) {
  const isLeft = slot === 1;
  const destroyed = hp <= 0;
  const primary = isLeft ? '#06B6D4' : '#F43F5E';
  const secondary = isLeft ? '#3B82F6' : '#F97316';
  const glow = isLeft
    ? 'drop-shadow(0 0 14px rgba(6,182,212,0.65))'
    : 'drop-shadow(0 0 14px rgba(244,63,94,0.65))';

  return (
    <div
      data-testid={`arena-tank-slot-${slot}`}
      data-tank-hp={hp}
      className={`relative transition-transform duration-200 select-none ${
        destroyed ? 'opacity-55 grayscale' : ''
      } ${
        isFiring
          ? isLeft
            ? '-translate-x-2.5'
            : 'translate-x-2.5'
          : ''
      } ${isHit ? 'cq-feedback-wrong brightness-150' : ''}`}
      style={{ filter: destroyed ? 'none' : glow }}
    >
      <svg
        viewBox="0 0 220 120"
        className={`w-36 sm:w-48 md:w-56 h-auto ${isLeft ? '' : 'scale-x-[-1]'}`}
        aria-label={`Player ${slot} Futuristic Tank`}
      >
        {/* Hover Thruster Underglow */}
        {!destroyed && (
          <ellipse cx="95" cy="108" rx="72" ry="6" fill={primary} opacity="0.35" />
        )}

        {/* Armored Track Pods */}
        <rect
          x="22"
          y="78"
          width="146"
          height="26"
          rx="12"
          fill="#0B1224"
          stroke={primary}
          strokeWidth="2.5"
        />
        {[42, 68, 94, 120, 146].map((cx) => (
          <circle
            key={cx}
            cx={cx}
            cy="91"
            r="7.5"
            fill="#111C38"
            stroke={secondary}
            strokeWidth="2"
          />
        ))}

        {/* Angular Sloped Cyber Hull */}
        <polygon
          points="16,78 40,52 152,52 176,78"
          fill="#0F172A"
          stroke={primary}
          strokeWidth="2.5"
        />
        <line x1="46" y1="65" x2="146" y2="65" stroke={secondary} strokeWidth="2.5" />

        {/* Turret Dome & Reactive Core */}
        <polygon
          points="56,52 72,26 128,26 140,52"
          fill="#131E3A"
          stroke={primary}
          strokeWidth="2.5"
        />
        <circle cx="98" cy="39" r="7" fill={primary} />

        {/* Railgun Plasma Barrel */}
        <rect
          x="136"
          y="33"
          width="68"
          height="10"
          rx="3"
          fill="#0F172A"
          stroke={secondary}
          strokeWidth="2.2"
        />
        <rect x="196" y="30" width="12" height="16" rx="2" fill={primary} />

        {/* Muzzle Flash on Firing */}
        {isFiring && !destroyed && (
          <g>
            <circle cx="212" cy="38" r="11" fill="#FEF08A" opacity="0.9" />
            <circle cx="212" cy="38" r="18" fill={primary} opacity="0.45" />
          </g>
        )}

        {/* Destroyed Wreckage X-Spark */}
        {destroyed && (
          <g stroke="#EF4444" strokeWidth="4" strokeLinecap="round">
            <line x1="78" y1="24" x2="118" y2="64" />
            <line x1="118" y1="24" x2="78" y2="64" />
          </g>
        )}
      </svg>
    </div>
  );
}

/**
 * Center Section: Animated 1v1 Futuristic Tank Battle Arena
 *
 * Handles:
 * - 3 -> 2 -> 1 -> BATTLE! authoritative server countdown overlay
 * - Tank firing recoil + muzzle flash
 * - High-velocity plasma projectile flight across the arena
 * - Particle explosion ring + `-25 HP` floating impact callout
 */
export function TankBattleCanvas({ match, tanks }) {
  const [firingSlot, setFiringSlot] = useState(null);
  const [projectile, setProjectile] = useState(null); // { fromSlot: 1 | 2, key: string }
  const [explosion, setExplosion] = useState(null); // { targetSlot: 1 | 2, damage: number, key: string }
  const [countdownLabel, setCountdownLabel] = useState(null);

  const lastPlayedAttackIdRef = useRef(null);
  const lastBeepSecRef = useRef(null);

  // 3..2..1 Countdown synchronization
  useEffect(() => {
    if (match?.status !== 'countdown' || !match?.battleStartsAtMs) {
      setCountdownLabel(null);
      return undefined;
    }

    const updateTick = () => {
      const remMs = match.battleStartsAtMs - getTanksCalibratedNowMs();
      if (remMs <= 0) {
        setCountdownLabel('BATTLE!');
        if (lastBeepSecRef.current !== 0) {
          lastBeepSecRef.current = 0;
          tankSoundEffects.countdownBeep(true);
        }
        setTimeout(() => setCountdownLabel(null), 650);
        return;
      }
      const sec = Math.min(3, Math.max(1, Math.ceil(remMs / 1000)));
      setCountdownLabel(String(sec));
      if (lastBeepSecRef.current !== sec) {
        lastBeepSecRef.current = sec;
        tankSoundEffects.countdownBeep(false);
      }
    };

    updateTick();
    const timer = setInterval(updateTick, 120);
    return () => clearInterval(timer);
  }, [match?.status, match?.battleStartsAtMs]);

  // Trigger projectile flight & explosion whenever `match.lastAttack` updates
  useEffect(() => {
    const atk = match?.lastAttack;
    if (!atk?.attackId) return undefined;
    if (lastPlayedAttackIdRef.current === atk.attackId) return undefined;
    lastPlayedAttackIdRef.current = atk.attackId;

    // 1. Fire cannon & launch projectile
    setFiringSlot(atk.attackerSlot);
    setProjectile({ fromSlot: atk.attackerSlot, key: atk.attackId });
    tankSoundEffects.cannonFire();

    const recoilTimer = setTimeout(() => setFiringSlot(null), 260);

    // 2. Projectile impacts opponent tank after 480ms flight
    const impactTimer = setTimeout(() => {
      setProjectile(null);
      setExplosion({
        targetSlot: atk.defenderSlot,
        damage: atk.damage || 25,
        destroyed: Boolean(atk.destroyed),
        key: atk.attackId,
      });
      tankSoundEffects.projectileExplosion();
    }, 480);

    const clearExplosionTimer = setTimeout(() => {
      setExplosion(null);
    }, 1250);

    return () => {
      clearTimeout(recoilTimer);
      clearTimeout(impactTimer);
      clearTimeout(clearExplosionTimer);
    };
  }, [match?.lastAttack]);

  const tank1 = tanks?.[1] || { username: 'Player 1', hp: 100 };
  const tank2 = tanks?.[2] || { username: 'Awaiting Opponent', hp: 100 };

  return (
    <section
      aria-label="1v1 Tank Battle Arena"
      data-testid="code-tanks-battle-canvas"
      className="relative overflow-hidden rounded-2xl border border-slate-800 bg-gradient-to-b from-[#040712] via-[#091229] to-[#050914] px-4 sm:px-8 py-6 min-h-[210px] sm:min-h-[240px] flex flex-col justify-end shadow-2xl"
    >
      {/* Inline Keyframes for Smooth Projectile Flight across the Arena */}
      <style>{`
        @keyframes ctShotLeftToRight {
          0% { left: 20%; opacity: 1; transform: translateY(-50%) scale(0.9); }
          100% { left: 78%; opacity: 1; transform: translateY(-50%) scale(1.15); }
        }
        @keyframes ctShotRightToLeft {
          0% { left: 78%; opacity: 1; transform: translateY(-50%) scale(0.9); }
          100% { left: 20%; opacity: 1; transform: translateY(-50%) scale(1.15); }
        }
      `}</style>

      {/* Cyberpunk Perspective Grid & Horizon Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-30"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(6,182,212,0.14) 1px, transparent 1px), linear-gradient(to bottom, rgba(124,58,237,0.14) 1px, transparent 1px)',
          backgroundSize: '36px 36px',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-cyan-500/15 via-indigo-500/5 to-transparent border-t border-cyan-400/25"
      />

      {/* Round & Live Feed Ribbon */}
      <div className="relative z-10 mb-auto flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono">
        <span className="px-2.5 py-0.5 rounded-full bg-slate-900/90 border border-cyan-500/35 text-cyan-300 font-bold">
          SECTOR ARENA • ROUND 0{match?.currentRound || 1}
        </span>
        {match?.combatLog?.[0] && (
          <span
            data-testid="arena-latest-combat-log"
            className="px-3 py-0.5 rounded-full bg-slate-950/90 border border-slate-800 text-slate-200 truncate max-w-full sm:max-w-xl"
          >
            {match.combatLog[0].message}
          </span>
        )}
      </div>

      {/* 3 -> 2 -> 1 -> BATTLE! Countdown Overlay */}
      {countdownLabel && (
        <div
          data-testid="arena-countdown-overlay"
          className="absolute inset-0 z-30 bg-slate-950/70 backdrop-blur-[2px] flex flex-col items-center justify-center text-center"
        >
          <p className="text-xs font-mono font-bold uppercase tracking-widest text-cyan-300">
            OPPONENT LOCKED • SYNCHRONIZING PROBLEM
          </p>
          <div className="cq-motion-achievement text-5xl sm:text-7xl font-display font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-cyan-300 via-white to-orange-400 mt-1">
            {countdownLabel}
          </div>
        </div>
      )}

      {/* Traveling Plasma Projectile */}
      {projectile && (
        <div
          key={projectile.key}
          data-testid="tank-active-projectile"
          style={{
            top: '57%',
            animation: `${
              projectile.fromSlot === 1 ? 'ctShotLeftToRight' : 'ctShotRightToLeft'
            } 480ms cubic-bezier(0.2, 0.8, 0.4, 1) forwards`,
          }}
          className="pointer-events-none absolute z-20 flex items-center"
        >
          <div
            className={`w-10 h-3.5 rounded-full ${
              projectile.fromSlot === 1
                ? 'bg-gradient-to-r from-blue-500 via-cyan-300 to-white shadow-[0_0_22px_4px_rgba(34,211,238,0.9)]'
                : 'bg-gradient-to-l from-orange-500 via-rose-400 to-yellow-200 shadow-[0_0_22px_4px_rgba(244,63,94,0.9)]'
            }`}
          />
        </div>
      )}

      {/* Two Futuristic Tanks Facing Each Other */}
      <div className="relative z-10 flex items-end justify-between gap-4 pt-6 pb-1">
        {/* Player 1 Tank (Left — Neon Cyan / Electric Blue) */}
        <div className="relative flex flex-col items-center">
          {explosion?.targetSlot === 1 && (
            <div
              data-testid="tank-explosion-effect"
              className="pointer-events-none absolute -top-6 inset-x-0 flex flex-col items-center z-20"
            >
              <span className="cq-xp-float px-2.5 py-0.5 rounded-full bg-rose-600 text-white font-mono text-xs font-extrabold shadow-lg">
                -{explosion.damage} HP!
              </span>
              <div className="w-24 h-24 rounded-full bg-gradient-to-br from-yellow-300 via-orange-500 to-rose-600 opacity-75 blur-md animate-ping" />
            </div>
          )}
          <CyberTankSprite
            slot={1}
            hp={tank1.hp}
            isFiring={firingSlot === 1}
            isHit={explosion?.targetSlot === 1}
          />
        </div>

        {/* Center Arena Divider */}
        <div className="hidden sm:flex flex-col items-center pb-8 opacity-60">
          <span className="text-[10px] font-mono tracking-widest text-slate-400">1v1</span>
          <span className="text-sm font-display font-extrabold text-slate-300">VS</span>
        </div>

        {/* Player 2 Tank (Right — Neon Red / Orange) */}
        <div className="relative flex flex-col items-center">
          {explosion?.targetSlot === 2 && (
            <div
              data-testid="tank-explosion-effect"
              className="pointer-events-none absolute -top-6 inset-x-0 flex flex-col items-center z-20"
            >
              <span className="cq-xp-float px-2.5 py-0.5 rounded-full bg-cyan-500 text-slate-950 font-mono text-xs font-extrabold shadow-lg">
                -{explosion.damage} HP!
              </span>
              <div className="w-24 h-24 rounded-full bg-gradient-to-br from-cyan-200 via-sky-400 to-blue-600 opacity-75 blur-md animate-ping" />
            </div>
          )}
          <CyberTankSprite
            slot={2}
            hp={tank2.hp}
            isFiring={firingSlot === 2}
            isHit={explosion?.targetSlot === 2}
          />
        </div>
      </div>
    </section>
  );
}
