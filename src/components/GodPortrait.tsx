import { useState } from 'react';
import type { God } from '../types/data';
import { imageUrl } from '../lib/assets';

// Official icons load from the SMITE 2 Wiki (see lib/assets.ts). If an image is turned off
// or fails to load, a generated medallion in the pantheon's colour is shown instead.
const PANTHEON_HUE: Record<string, number> = {
  Arthurian: 210, Babylonian: 32, Celtic: 140, Chinese: 0, Egyptian: 44, Greek: 222, Hindu: 22, Japanese: 340,
  Korean: 300, Maya: 160, Norse: 196, Polynesian: 12, Roman: 270, 'Tales of Arabia': 260, Voodoo: 290, Yoruba: 180,
};

export function initials(name: string) {
  const parts = name.replace(/^The /, '').split(/\s+/);
  return (parts.length > 1 ? parts[0][0] + parts[1][0] : name.slice(0, 2)).toUpperCase();
}

export function GodPortrait({ god, size = 56, className = '' }: { god: God; size?: number; className?: string }) {
  const src = god.portrait || imageUrl(god.image);
  const [failed, setFailed] = useState(false);

  if (src && !failed) {
    return (
      <img
        src={src}
        alt={god.name}
        width={size}
        height={size}
        loading="lazy"
        decoding="async"
        onError={() => setFailed(true)}
        style={{ width: size, height: size }}
        className={`shrink-0 self-start rounded-full bg-deep object-cover ring-1 ring-gold-dim ring-offset-2 ring-offset-abyss ${className}`}
      />
    );
  }
  const h = PANTHEON_HUE[god.pantheon] ?? 230;
  const id = `g-${god.id}`;
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" role="img" aria-label={`${god.name} emblem`} className={`shrink-0 ${className}`}>
      <defs>
        <radialGradient id={id} cx="35%" cy="30%" r="80%">
          <stop offset="0%" stopColor={`hsl(${h} 45% 34%)`} />
          <stop offset="100%" stopColor={`hsl(${h} 50% 9%)`} />
        </radialGradient>
      </defs>
      <circle cx="32" cy="32" r="31" fill={`url(#${id})`} stroke="#8c7438" strokeWidth="1.2" />
      <circle cx="32" cy="32" r="26.5" fill="none" stroke={`hsl(${h} 60% 70% / 0.35)`} strokeWidth="0.8" strokeDasharray="1.5 3" />
      <text x="32" y="33" textAnchor="middle" dominantBaseline="central" fontFamily="Marcellus, serif" fontSize="21" fill="#f0d28a">
        {initials(god.name)}
      </text>
    </svg>
  );
}
