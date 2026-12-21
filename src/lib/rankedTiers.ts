import type { RoleId, Tier } from '../types/data';
import type { PlayedData } from '../types/played';

export type RankedTier = 'S' | 'A' | 'B' | 'C' | 'D';
export interface RankedEntry {
  godId: string;
  tier: RankedTier;
  score: number; // adjusted win rate, 0..1
  winRate: number;
  games: number;
  share: number; // share of this god's games in the role
  niche: boolean; // under NICHE_SHARE of the god's games: likely a few specialists, capped at B
}

export const MIN_ROLE_GAMES = 50;
export const NICHE_SHARE = 0.1; // a role under 10% of a god's games is a niche pick: at most B // fewer ranked games in a role: not ranked
const PRIOR_GAMES = 100; // how strongly small samples are pulled toward the role average
// Share of ranked gods per tier, top to bottom.
const CUTS: [RankedTier, number][] = [['S', 0.1], ['A', 0.3], ['B', 0.6], ['C', 0.85], ['D', 1]];

/**
 * Ranks gods in one role by ranked win rate. Small samples are pulled toward the role average
 * (an empirical-Bayes style adjustment), then tiers are given by position: top 10% S, next 20% A,
 * next 30% B, next 25% C, the rest D.
 */
export function rankRole(data: PlayedData, role: RoleId): { entries: RankedEntry[]; roleAvg: number; unranked: string[] } {
  const rows = Object.entries(data.gods)
    .map(([godId, g]) => ({ godId, r: g.roles[role] }))
    .filter((x): x is { godId: string; r: NonNullable<typeof x.r> } => Boolean(x.r));
  const ranked = rows.filter((x) => x.r.games >= MIN_ROLE_GAMES);
  const unranked = rows.filter((x) => x.r.games < MIN_ROLE_GAMES).map((x) => x.godId);
  const totalGames = ranked.reduce((a, x) => a + x.r.games, 0);
  const roleAvg = totalGames ? ranked.reduce((a, x) => a + x.r.winRate * x.r.games, 0) / totalGames : 0.5;
  const scored = ranked
    .map((x) => ({ godId: x.godId, winRate: x.r.winRate, games: x.r.games, share: x.r.share, score: (x.r.winRate * x.r.games + roleAvg * PRIOR_GAMES) / (x.r.games + PRIOR_GAMES) }))
    .sort((a, b) => b.score - a.score || b.games - a.games);
  const n = scored.length;
  const entries = scored.map((x, i) => {
    const pos = (i + 1) / n;
    const raw = (CUTS.find(([, cut]) => pos <= cut + 1e-9) ?? CUTS[CUTS.length - 1])[0];
    const niche = x.share < NICHE_SHARE;
    const tier: RankedTier = niche && (raw === 'S' || raw === 'A') ? 'B' : raw;
    return { ...x, tier, niche };
  });
  return { entries, roleAvg, unranked };
}

const tierCache = new WeakMap<PlayedData, Map<RoleId, Map<string, Tier>>>();
/** A god's ranked tier in a role (memoised per data set), or undefined with too few games. */
export function rankedTierOf(data: PlayedData, godId: string, role: RoleId): Tier | undefined {
  let byRole = tierCache.get(data);
  if (!byRole) tierCache.set(data, (byRole = new Map()));
  let tiers = byRole.get(role);
  if (!tiers) byRole.set(role, (tiers = new Map(rankRole(data, role).entries.map((e) => [e.godId, e.tier]))));
  return tiers.get(godId);
}
