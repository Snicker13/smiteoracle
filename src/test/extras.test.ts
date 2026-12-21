import { describe, expect, it } from 'vitest';
import { isStale } from '../components/PlayedPanels';

describe('stale ranked data', () => {
  it('flags data two or more days old', () => {
    expect(isStale(new Date(Date.now() - 3 * 86_400_000).toISOString())).toBe(true);
    expect(isStale(new Date(Date.now() - 3_600_000).toISOString())).toBe(false);
    expect(isStale('not a date')).toBe(false);
  });
});

describe('rank switch', () => {
  it('swaps in Demigod-only role stats and drops Master+ trends', async () => {
    const { viewForRank } = await import('../data/played');
    const { playedFixture } = await import('./playedFixture');
    const data = structuredClone(playedFixture);
    data.gods.achilles.roles.solo!.trend = { recent: { games: 200, winRate: 0.55 }, previous: { games: 200, winRate: 0.5 } };
    data.ranks = { demigod: { source: { rank: 'demigod', rankLabel: 'Demigod only' }, gods: {
      achilles: { games: 120, winRate: 0.6, lo: 0.5, hi: 0.7, pickRate: 0.04, roles: { solo: { games: 110, winRate: 0.61, lo: 0.5, hi: 0.7, share: 0.9, aspects: [], starters: [], relics: [], core: [], matchups: [] } } },
    } } };
    expect(viewForRank(data, 'master')).toBe(data);
    const dg = viewForRank(data, 'demigod');
    expect(dg.source.rankLabel).toBe('Demigod only');
    expect(dg.gods.achilles.roles.solo!.winRate).toBe(0.61);
    expect(dg.gods.achilles.roles.solo!.trend).toBeUndefined();
    expect(Object.keys(dg.gods.thor?.roles ?? {})).toEqual([]);
  });
});
