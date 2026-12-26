import React from 'react';

/**
 * Five Visually Distinct Collectible Futuristic Cyber Keys (Signature Feature A):
 * 1. CYBER KEY    — Electric cyan metallic circuit key
 * 2. QUANTUM KEY  — Purple holographic orbital particle key
 * 3. FIREWALL KEY — Amber/orange digital flame plasma key
 * 4. NEURAL KEY   — Blue crystalline neural-synapse key
 * 5. MASTER KEY   — Golden holographic crown override key
 */
export function KeyArtwork({ stage = 1, size = 'md', illuminated = true, className = '' }) {
  const dims = {
    sm: 'w-7 h-7',
    md: 'w-10 h-10',
    lg: 'w-16 h-16',
    xl: 'w-24 h-24',
  }[size] || 'w-10 h-10';

  const opacityCls = illuminated ? 'opacity-100' : 'opacity-35 grayscale';
  const s = Number(stage) || 1;

  if (s === 1) {
    // KEY 01 — CYBER KEY (Electric Cyan Metallic Circuit)
    return (
      <svg viewBox="0 0 64 64" fill="none" aria-hidden="true" className={`${dims} ${opacityCls} ${className}`}>
        <circle cx="20" cy="32" r="13" stroke="#06B6D4" strokeWidth="3.5" fill="#083344" />
        <circle cx="20" cy="32" r="6" stroke="#22D3EE" strokeWidth="2" />
        <path d="M33 32H57M47 32V42M53 32V39M41 32V37" stroke="#22D3EE" strokeWidth="3.5" strokeLinecap="round" />
        <circle cx="14" cy="22" r="2" fill="#67E8F9" />
        <circle cx="26" cy="42" r="2" fill="#67E8F9" />
      </svg>
    );
  }

  if (s === 2) {
    // KEY 02 — QUANTUM KEY (Purple Holographic Orbital Particles)
    return (
      <svg viewBox="0 0 64 64" fill="none" aria-hidden="true" className={`${dims} ${opacityCls} ${className}`}>
        <ellipse cx="20" cy="32" rx="14" ry="9" transform="rotate(-30 20 32)" stroke="#A855F7" strokeWidth="2.5" />
        <ellipse cx="20" cy="32" rx="14" ry="9" transform="rotate(30 20 32)" stroke="#D946EF" strokeWidth="2.5" />
        <circle cx="20" cy="32" r="4.5" fill="#E879F9" />
        <path d="M33 32H57M48 32V43M54 32V38" stroke="#C084FC" strokeWidth="3.5" strokeLinecap="round" />
        <circle cx="38" cy="24" r="2" fill="#F0ABFC" />
        <circle cx="51" cy="25" r="1.8" fill="#E879F9" />
      </svg>
    );
  }

  if (s === 3) {
    // KEY 03 — FIREWALL KEY (Amber/Orange Digital Flame Energy)
    return (
      <svg viewBox="0 0 64 64" fill="none" aria-hidden="true" className={`${dims} ${opacityCls} ${className}`}>
        <polygon points="20,17 33,32 20,47 7,32" stroke="#F59E0B" strokeWidth="3.2" fill="#451A03" />
        <polygon points="20,24 27,32 20,40 13,32" fill="#FBBF24" />
        <path d="M33 32H57M44 32V41M50 32V44M56 32V39" stroke="#FB923C" strokeWidth="3.5" strokeLinecap="round" />
        <path d="M18 13L22 9L24 14" stroke="#FDE68A" strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }

  if (s === 4) {
    // KEY 04 — NEURAL KEY (Blue Crystalline Neural Connections)
    return (
      <svg viewBox="0 0 64 64" fill="none" aria-hidden="true" className={`${dims} ${opacityCls} ${className}`}>
        <polygon points="20,16 32,24 32,40 20,48 8,40 8,24" stroke="#3B82F6" strokeWidth="3" fill="#172554" />
        <line x1="13" y1="26" x2="27" y2="38" stroke="#60A5FA" strokeWidth="2" />
        <line x1="27" y1="26" x2="13" y2="38" stroke="#60A5FA" strokeWidth="2" />
        <circle cx="20" cy="32" r="3.5" fill="#93C5FD" />
        <path d="M32 32H57M46 32V42M52 32V38M57 32V43" stroke="#60A5FA" strokeWidth="3.5" strokeLinecap="round" />
      </svg>
    );
  }

  // KEY 05 — MASTER KEY (Rare Golden Holographic Crown Key)
  return (
    <svg viewBox="0 0 64 64" fill="none" aria-hidden="true" className={`${dims} ${opacityCls} ${className}`}>
      <circle cx="20" cy="32" r="14" stroke="#FACC15" strokeWidth="3.5" fill="#422006" />
      <polygon points="20,21 23,29 31,29 25,34 27,42 20,37 13,42 15,34 9,29 17,29" fill="#FDE047" />
      <path d="M34 32H58M45 32V43M51 32V39M57 32V45" stroke="#FACC15" strokeWidth="3.8" strokeLinecap="round" />
    </svg>
  );
}
