import type { RoleId } from '../types/data';
import { NO_ASPECT } from '../types/data';

export type GodTab = 'overview' | 'builds' | 'matchups' | 'abilities';

export function godUrl(godId: string, opts: { aspect?: string; role?: RoleId; tab?: GodTab; mode?: string } = {}) {
  const p = new URLSearchParams();
  if (opts.aspect && opts.aspect !== NO_ASPECT) p.set('aspect', opts.aspect);
  if (opts.role) p.set('role', opts.role);
  if (opts.mode && opts.mode !== 'conquest') p.set('mode', opts.mode);
  // Builds is the default tab, so it needs no parameter.
  if (opts.tab && opts.tab !== 'builds') p.set('tab', opts.tab);
  const q = p.toString();
  return `/gods/${godId}${q ? `?${q}` : ''}`;
}

/** Compact "god:aspect:role" token used by the compare and team pages. */
export const encodeConfig = (c: { godId: string; aspectId: string; roleId: RoleId }) => `${c.godId}:${c.aspectId}:${c.roleId}`;
export function decodeConfig(token: string | null): { godId: string; aspectId: string; roleId: RoleId } | null {
  if (!token) return null;
  const [godId, aspectId, roleId] = token.split(':');
  if (!godId || !aspectId || !roleId) return null;
  return { godId, aspectId, roleId: roleId as RoleId };
}
