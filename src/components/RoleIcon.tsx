import { Crosshair, Flame, HeartPulse, Shield, Trees, type LucideProps } from 'lucide-react';
import type { RoleId } from '../types/data';

const ICONS = { solo: Shield, jungle: Trees, mid: Flame, carry: Crosshair, support: HeartPulse } as const;

export function RoleIcon({ role, ...props }: { role: RoleId } & LucideProps) {
  const I = ICONS[role];
  return <I aria-hidden="true" strokeWidth={1.75} {...props} />;
}
