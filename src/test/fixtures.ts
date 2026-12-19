import { localDataset } from '../data/index';
import type { Dataset } from '../types/data';

/** Real dataset with one god's editorial content removed, so tests can cover the
 *  "insufficient data" path even once every god in the real data is rated. */
export function withUnratedGod(godId: string): Dataset {
  const d: Dataset = JSON.parse(JSON.stringify(localDataset));
  d.viability = d.viability.filter((r) => r.godId !== godId);
  d.builds = d.builds.filter((b) => b.godId !== godId);
  d.matchups = d.matchups.filter((m) => m.godId !== godId && m.opponentGodId !== godId);
  d.synergies = d.synergies.filter((s) => s.a.godId !== godId && s.b.godId !== godId);
  d.gods = d.gods.map((g) => (g.id === godId ? { ...g, detailLevel: 'roster' } : g));
  return d;
}

/** Real dataset with SmiteOracle's original editorial ratings (before ranked data adjusted them),
 *  so logic tests don't change when the daily refresh does. */
export function editorialDataset(): Dataset {
  const d: Dataset = JSON.parse(JSON.stringify(localDataset));
  d.viability = d.viability.map((v) => (v.editorialTier ? { ...v, tier: v.editorialTier, explanation: v.editorialExplanation ?? v.explanation } : v));
  const ok = new Set(['S', 'A', 'B', 'C']);
  const tier = new Map(d.viability.map((v) => [`${v.godId}:${v.aspectId}:${v.roleId}`, v.tier]));
  d.builds = d.builds.filter((b) => ok.has(tier.get(`${b.godId}:${b.aspectId}:${b.roleId}`) ?? ''));
  return d;
}
