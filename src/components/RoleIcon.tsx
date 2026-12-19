import { Crosshair, Flame, HeartPulse, Shield, Trees, type LucideProps } from 'lucide-react';
import { useEffect, useState } from 'react';
import { thumbUrl } from '../lib/assets';
import { ROLE_COLOR } from '../lib/roleStyle';
import type { RoleId } from '../types/data';

const FALLBACK = { solo: Shield, jungle: Trees, mid: Flame, carry: Crosshair, support: HeartPulse } as const;
const FILE: Record<RoleId, string> = {
  solo: 'S2_Role_Solo_Large.png',
  jungle: 'S2_Role_Jungle_Large.png',
  mid: 'S2_Role_Mid_Large.png',
  carry: 'S2_Role_Carry_Large.png',
  support: 'S2_Role_Support_Large.png',
};

/**
 * The role emblem from the game (loaded from the SMITE 2 Wiki), painted in the role's color through a CSS mask.
 * Pass `color` to paint it differently; falls back to a simple line icon if the emblem cannot load.
 */
export function RoleIcon({ role, size = 24, className = '', style, color, ...props }: { role: RoleId } & LucideProps) {
  const px = typeof size === 'number' ? size : parseInt(String(size), 10) || 24;
  const src = thumbUrl(FILE[role], px > 32 ? 128 : 64);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!src) return;
    const img = new Image();
    img.onerror = () => setFailed(true);
    img.src = src;
  }, [src]);
  const paint = color ?? ROLE_COLOR[role];
  if (src && !failed) {
    const mask = `url("${src}") center / contain no-repeat`;
    return (
      <span
        aria-hidden="true"
        className={`inline-block shrink-0 ${className}`}
        style={{ width: px, height: px, background: paint, mask, WebkitMask: mask, ...(style as object) }}
      />
    );
  }
  const I = FALLBACK[role];
  return <I aria-hidden="true" strokeWidth={1.75} size={size} color={paint} className={className} style={style} {...props} />;
}
