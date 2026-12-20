import type { DataSource } from '../data/provider';
import type { God, RoleId, Tier } from '../types/data';
import { NO_ASPECT } from '../types/data';
import { TIER_RANK, isViable } from './format';

export interface RosterFilters {
  q: string;
  role: RoleId | 'all';
  damage: 'all' | 'physical' | 'magical';
  range: 'all' | 'melee' | 'ranged';
  includeAspects: boolean;
  includeOffMeta: boolean;
  sort: 'winrate' | 'az' | 'za' | 'newest';
  favoritesOnly: boolean;
}

export const DEFAULT_FILTERS: RosterFilters = {
  q: '', role: 'all', damage: 'all', range: 'all', includeAspects: true, includeOffMeta: false, sort: 'winrate', favoritesOnly: false,
};

export interface RoleMatch {
  /** Why the god appears under the role filter. */
  via: 'wiki' | 'rating';
  tier: Tier | null;
  /** Set when the god is only viable in this role with a particular aspect. */
  aspectId: string | null;
}

/**
 * A god matches a role when the wiki lists that role, or when an editorial rating places it
 * there. Aspect-only configurations count when includeAspects is on; D-tier only with includeOffMeta.
 */
export function roleMatch(ds: DataSource, god: God, role: RoleId, f: Pick<RosterFilters, 'includeAspects' | 'includeOffMeta'>): RoleMatch | null {
  const accept = (t: Tier) => isViable(t) || (f.includeOffMeta && t === 'D');
  const base = ds.viability(god.id, NO_ASPECT, role);
  if (base && accept(base.tier)) return { via: 'rating', tier: base.tier, aspectId: null };
  if (f.includeAspects) {
    let best: { tier: Tier; aspectId: string } | null = null;
    for (const a of ds.aspects(god.id)) {
      const v = ds.viability(god.id, a.id, role);
      if (v && accept(v.tier) && (!best || TIER_RANK[v.tier] > TIER_RANK[best.tier])) best = { tier: v.tier, aspectId: a.id };
    }
    if (best) return { via: 'rating', tier: best.tier, aspectId: best.aspectId };
  }
  if (god.wikiRole === role) return { via: 'wiki', tier: base?.tier ?? null, aspectId: null };
  return null;
}

/** Ranked win rate of a god (in a role, or overall when role is 'all'); undefined when unknown. */
export type WinRateOf = (godId: string, role: RoleId | 'all') => number | undefined;

export function filterRoster(ds: DataSource, f: RosterFilters, favorites: string[] = [], winRateOf?: WinRateOf) {
  const q = f.q.trim().toLowerCase();
  const rows = ds.dataset.gods
    .filter((g) => !q || g.name.toLowerCase().includes(q) || g.pantheon.toLowerCase().includes(q) || (g.title ?? '').toLowerCase().includes(q))
    .filter((g) => f.damage === 'all' || g.damageType === f.damage)
    .filter((g) => f.range === 'all' || g.attackRange === f.range)
    .filter((g) => !f.favoritesOnly || favorites.includes(g.id))
    .map((g) => ({ god: g, match: f.role === 'all' ? null : roleMatch(ds, g, f.role, f) }))
    .filter((r) => f.role === 'all' || r.match);
  rows.sort((a, b) => {
    if (f.sort === 'winrate' && winRateOf) {
      // Highest ranked win rate first; gods without enough ranked games go last, A to Z.
      const wa = winRateOf(a.god.id, f.role) ?? -1;
      const wb = winRateOf(b.god.id, f.role) ?? -1;
      if (wa !== wb) return wb - wa;
      return a.god.name.localeCompare(b.god.name);
    }
    if (f.sort === 'newest') return (b.god.releaseDate ?? '').localeCompare(a.god.releaseDate ?? '');
    const c = a.god.name.localeCompare(b.god.name);
    return f.sort === 'za' ? -c : c;
  });
  return rows;
}
