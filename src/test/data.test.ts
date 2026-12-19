import { describe, expect, it } from 'vitest';
import { localDataset } from '../data/index';
import { createDataSource } from '../data/provider';
import { validateDataset } from '../lib/validate';
import { buildTotals } from '../lib/buildMath';
import { aspectOnlyRoles, defaultRole, resolveConfig, roleAfterAspectChange, roleCells } from '../lib/config';
import { filterRoster, DEFAULT_FILTERS } from '../lib/roster';
import { recommendPicks, analyzeTeam } from '../lib/analysis';
import { matchupsFor, sectionMatchups } from '../lib/matchups';
import { isOutdated } from '../lib/outdated';
import type { Dataset } from '../types/data';
import { editorialDataset, withUnratedGod } from './fixtures';

const ds = createDataSource(editorialDataset());
const clone = (): Dataset => JSON.parse(JSON.stringify(localDataset));

describe('dataset integrity', () => {
  it('passes validation with no errors', () => {
    const r = validateDataset(localDataset);
    expect(r.errors).toEqual([]);
  });
  it('matches the wiki playable count and patch metadata', () => {
    expect(localDataset.gods).toHaveLength(98);
    expect(localDataset.patches.map((p) => p.id)).toContain(localDataset.meta.currentPatch);
  });
  it('has an image file name for every god and item', () => {
    expect(localDataset.gods.filter((g) => !g.image)).toEqual([]);
    expect(localDataset.items.filter((i) => !i.image)).toEqual([]);
  });
  it('contains no win rate, pick rate or sample size anywhere', () => {
    for (const list of [localDataset.viability, localDataset.builds, localDataset.matchups]) for (const e of list) expect(e.stats).toBeNull();
    expect(localDataset.viability.every((v) => v.recommendationType === 'editorial')).toBe(true);
  });
  it('detects broken item references, duplicate configurations and builds for unviable setups', () => {
    const bad = clone();
    bad.builds[0].core[0] = 'not-an-item';
    bad.viability.push({ ...bad.viability[0] });
    bad.builds.push({ ...bad.builds[0], id: 'ra-jungle', roleId: 'jungle', core: [...localDataset.builds[0].core] });
    bad.matchups[0].counterItems = ['ghost-item'];
    const r = validateDataset(bad);
    expect(r.errors.some((e) => e.includes('unknown item not-an-item'))).toBe(true);
    expect(r.errors.some((e) => e.includes('duplicate configuration'))).toBe(true);
    expect(r.errors.some((e) => e.includes('builds are only allowed for S–C'))).toBe(true);
    expect(r.errors.some((e) => e.includes('ghost-item'))).toBe(true);
  });
  it('rejects statistical claims without a citable dataset', () => {
    const bad = clone();
    bad.viability[0].recommendationType = 'statistical';
    expect(validateDataset(bad).errors.some((e) => e.includes('statistical recommendation without stats'))).toBe(true);
  });
  it('requires every role for every aspect of a full-detail god', () => {
    const bad = clone();
    bad.viability = bad.viability.filter((v) => !(v.godId === 'thor' && v.aspectId === 'thunderstruck' && v.roleId === 'mid'));
    expect(validateDataset(bad).errors).toContain('viability missing for thor/thunderstruck/mid');
  });
});

describe('god × aspect × role configuration', () => {
  it('rates all five roles independently per aspect', () => {
    const base = roleCells(ds, 'ra', 'none').map((c) => c.tier);
    const aspect = roleCells(ds, 'ra', 'thermotherapy').map((c) => c.tier);
    expect(base).toHaveLength(5);
    expect(base).not.toEqual(aspect);
  });
  it('defaults to the highest-rated role', () => {
    expect(defaultRole(ds, 'ra', 'none')).toBe('mid');
    expect(defaultRole(ds, 'ra', 'thermotherapy')).toBe('support');
    expect(defaultRole(ds, 'agni', 'none')).toBe('mid'); // unrated: falls back to wiki role
  });
  it('keeps the role on aspect change when viable, otherwise explains the switch', () => {
    expect(roleAfterAspectChange(ds, 'thor', 'thunderstruck', 'jungle')).toEqual({ roleId: 'jungle', notice: null });
    const r = roleAfterAspectChange(ds, 'ra', 'thermotherapy', 'mid');
    expect(r.roleId).toBe('support');
    expect(r.notice).toMatch(/Mid is rated "Off-meta" with Aspect of Thermotherapy/);
  });
  it('falls back to No Aspect for unknown aspects in URLs', () => {
    const r = resolveConfig(ds, 'ra', { aspect: 'made-up', role: 'mid' });
    expect(r.aspectId).toBe('none');
    expect(r.aspectNotice).toMatch(/not a known aspect/);
  });
  it('uses different builds per role and per aspect', () => {
    const a = ds.builds('thor', 'none', 'jungle').map((b) => b.id);
    const b = ds.builds('thor', 'none', 'solo').map((b) => b.id);
    const c = ds.builds('thor', 'thunderstruck', 'solo').map((b) => b.id);
    expect(a).not.toEqual(b);
    expect(b).not.toEqual(c);
    expect(ds.builds('ra', 'none', 'jungle')).toEqual([]);
  });
  it('uses different matchups per role and aspect', () => {
    const jungle = matchupsFor(ds, 'thor', 'none', 'jungle').map((m) => m.id);
    const solo = matchupsFor(ds, 'thor', 'none', 'solo').map((m) => m.id);
    expect(jungle.length).toBeGreaterThan(0);
    expect(jungle).not.toEqual(solo);
    const wind = sectionMatchups(matchupsFor(ds, 'neith', 'wind', 'carry')).counters.map((m) => m.opponentGodId);
    const base = sectionMatchups(matchupsFor(ds, 'neith', 'none', 'carry')).counters.map((m) => m.opponentGodId);
    expect(wind).toContain('bellona');
    expect(base).not.toContain('bellona');
  });
  it('finds roles that only an aspect unlocks', () => {
    const loki = aspectOnlyRoles(ds, 'loki');
    expect(loki).toEqual(expect.arrayContaining([expect.objectContaining({ roleId: 'support', aspectId: 'agony' })]));
  });
});

describe('roster filters', () => {
  it('includes aspect-dependent viable gods in role filters only when enabled', () => {
    const withAspects = filterRoster(ds, { ...DEFAULT_FILTERS, role: 'support' }).map((r) => r.god.id);
    const without = filterRoster(ds, { ...DEFAULT_FILTERS, role: 'support', includeAspects: false }).map((r) => r.god.id);
    expect(withAspects).toContain('loki');
    expect(without).not.toContain('loki');
    const lokiRow = filterRoster(ds, { ...DEFAULT_FILTERS, role: 'support' }).find((r) => r.god.id === 'loki')!;
    expect(lokiRow.match?.aspectId).toBe('agony');
  });
  it('hides off-meta picks unless asked', () => {
    expect(filterRoster(ds, { ...DEFAULT_FILTERS, role: 'solo' }).some((r) => r.god.id === 'ra')).toBe(false);
    expect(filterRoster(ds, { ...DEFAULT_FILTERS, role: 'solo', includeOffMeta: true }).some((r) => r.god.id === 'ra')).toBe(true);
  });
  it('searches and sorts', () => {
    expect(filterRoster(ds, { ...DEFAULT_FILTERS, q: 'norse' }).every((r) => r.god.pantheon === 'Norse')).toBe(true);
    const za = filterRoster(ds, { ...DEFAULT_FILTERS, sort: 'za' });
    expect(za[0].god.name >= za[za.length - 1].god.name).toBe(true);
  });
});

describe('build math', () => {
  it('sums starter and item costs and raw stats', () => {
    const b = ds.builds('neith', 'none', 'carry')[0];
    const t = buildTotals(ds, b);
    const expected = [b.starter, ...b.core].reduce((s, id) => s + (ds.item(id)!.cost ?? 0), 0);
    expect(t.totalCost).toBe(expected);
    expect(t.stats.attackSpeed.value).toBe(100); // 10 + 20 + 25 + 45
    expect(t.statsComplete).toBe(true);
  });
  it('keeps flat and percentage penetration separate', () => {
    const b = ds.builds('loki', 'none', 'jungle')[0];
    const t = buildTotals(ds, b);
    expect(t.stats['penetration%'].unit).toBe('%');
    expect(t.stats.penetration.unit).toBe('');
  });
});

describe('counter picks and team analysis', () => {
  it('explains every score and discloses missing matchup data', () => {
    const recs = recommendPicks(createDataSource(withUnratedGod('agni')), { role: 'jungle', enemies: [{ godId: 'ra', roleId: 'mid' }, { godId: 'agni' }], allies: [], includeAspects: true });
    const loki = recs.find((r) => r.godId === 'loki' && r.aspectId === 'none')!;
    expect(loki.reasons.some((r) => r.startsWith('Highly favorable vs Ra'))).toBe(true);
    expect(loki.missing).toContain('Agni');
  });
  it('does not suggest gods already picked', () => {
    const recs = recommendPicks(ds, { role: 'jungle', enemies: [{ godId: 'thor' }], allies: [], includeAspects: true });
    expect(recs.some((r) => r.godId === 'thor')).toBe(false);
  });
  it('analyses role coverage and damage mix', () => {
    const a = analyzeTeam(createDataSource(withUnratedGod('agni')), [
      { roleId: 'solo', godId: 'bellona', aspectId: 'none' },
      { roleId: 'jungle', godId: 'thor', aspectId: 'none' },
      { roleId: 'mid', godId: 'ra', aspectId: 'none' },
      { roleId: 'carry', godId: 'neith', aspectId: 'none' },
      { roleId: 'support', godId: 'agni', aspectId: 'none' },
    ]);
    expect(a.filled).toBe(5);
    expect(a.magical).toBe(2);
    expect(a.unassessed).toEqual(['Agni (support)']);
  });
});

describe('patch freshness', () => {
  it('flags entries checked on an older patch', () => {
    expect(isOutdated({ patch: 'OB49' }, localDataset.meta)).toBe(true);
    expect(isOutdated({ patch: 'OB50' }, localDataset.meta)).toBe(false);
  });
});

describe('played builds snapshot', () => {
  it('matches the dataset and carries the smitebrain attribution', async () => {
    const { validatePlayed } = await import('../lib/validatePlayed');
    const played = (await import('../data/played-builds.json')).default as unknown as import('../types/played').PlayedData;
    expect(validatePlayed(localDataset, played).errors).toEqual([]);
    expect(played.source.name).toBe('smitebrain');
    const broken = JSON.parse(JSON.stringify(played));
    const firstRole = Object.values(broken.gods[Object.keys(broken.gods)[0]].roles)[0] as { core: { itemId?: string }[] };
    firstRole.core[0].itemId = 'not-an-item';
    expect(validatePlayed(localDataset, broken).errors.some((e) => e.includes('not-an-item'))).toBe(true);
  });
});

describe("Sama's builds", () => {
  const sample = [
    { id: 'achilles-solo-1', godId: 'achilles', roleId: 'solo' as const, starter: 'warriors-axe', relics: ['blink-rune'], items: ['runeforged-hammer'], addedAt: '2026-12-18' },
    { id: 'achilles-solo-prowess', godId: 'achilles', roleId: 'solo' as const, aspectId: 'prowess', starter: 'warriors-axe', relics: [], items: [], addedAt: '2026-12-18' },
  ];
  it('validates ids against the dataset', async () => {
    const { validateMyBuilds } = await import('../lib/validateMyBuilds');
    expect(validateMyBuilds(localDataset, sample)).toEqual([]);
    expect(validateMyBuilds(localDataset, [{ ...sample[0], items: ['no-such-item'] }])[0]).toMatch(/unknown item/);
  });
  it('matches god, role and aspect (no aspect = any aspect)', async () => {
    const { myBuildsFor } = await import('../components/MyBuilds');
    expect(myBuildsFor('achilles', 'none', 'solo', sample).map((b) => b.id)).toEqual(['achilles-solo-1']);
    expect(myBuildsFor('achilles', 'prowess', 'solo', sample)).toHaveLength(2);
    expect(myBuildsFor('achilles', 'none', 'jungle', sample)).toHaveLength(0);
  });
});

describe('ranked tier list', () => {
  const god = (games: number, winRate: number) => ({ games, winRate, lo: 0, hi: 1, pickRate: 0.1, roles: { jungle: { games, winRate, lo: 0, hi: 1, share: 1, aspects: [], starters: [], relics: [], core: [], matchups: [] } } });
  const make = (rows: [string, number, number][]) => ({
    source: { name: 'smitebrain', url: 'https://smitebrain.com' } as never,
    gods: Object.fromEntries(rows.map(([id, g, w]) => [id, god(g, w)])),
  });
  it('gives every role an S tier and ranks by sample-adjusted win rate', async () => {
    const { rankRole } = await import('../lib/rankedTiers');
    const rows: [string, number, number][] = Array.from({ length: 20 }, (_, i) => [`g${i}`, 500, 0.45 + i * 0.006]);
    const { entries } = rankRole(make(rows), 'jungle');
    expect(entries.filter((e) => e.tier === 'S').map((e) => e.godId)).toEqual(['g19', 'g18']);
    expect(entries.at(-1)!.tier).toBe('D');
  });
  it('caps niche picks (under 10% of a god\'s games) at B', async () => {
    const { rankRole } = await import('../lib/rankedTiers');
    const data = make([['niche', 300, 0.7], ...Array.from({ length: 19 }, (_, i) => [`g${i}`, 500, 0.45 + i * 0.004] as [string, number, number])]);
    (data.gods.niche.roles.jungle as { share: number }).share = 0.07;
    const top = rankRole(data, 'jungle').entries.find((e) => e.godId === 'niche')!;
    expect(top.niche).toBe(true);
    expect(top.tier).toBe('B');
  });
  it('does not let a tiny lucky sample beat a big strong one', async () => {
    const { rankRole } = await import('../lib/rankedTiers');
    const rows: [string, number, number][] = [['big', 1800, 0.56], ['lucky', 60, 0.62], ['tiny', 20, 0.9], ...Array.from({ length: 10 }, (_, i) => [`g${i}`, 800, 0.5] as [string, number, number])];
    const { entries, unranked } = rankRole(make(rows), 'jungle');
    expect(entries[0].godId).toBe('big');
    expect(unranked).toEqual(['tiny']);
  });
});

describe('starting purchase', () => {
  it('gives a jungler the first part plus potions, and a magical god a Mana Potion', async () => {
    const { startPurchase } = await import('../components/PlayedPanels');
    expect(startPurchase({ starterCost: 600, magical: true, roleId: 'jungle', partId: 'gem', partCost: 450 })).toEqual({ items: ['gem', 'health-potion', 'health-potion', 'mana-potion'], usePart: true });
    expect(startPurchase({ starterCost: 650, magical: false, roleId: 'carry', partId: 'bow', partCost: 300 }).items).toEqual(['bow', 'health-potion', 'health-potion', 'multi-potion']);
    expect(startPurchase({ starterCost: 600, magical: false, roleId: 'support', partId: 'shield', partCost: 300 }).items).toEqual(['health-chalice', 'multi-potion', 'multi-potion']);
    // part too expensive to leave room for potions: Chalice instead
    expect(startPurchase({ starterCost: 650, magical: false, roleId: 'mid', partId: 'sabre', partCost: 550 }).usePart).toBe(false);
  });
});

describe('default aspect for a role', () => {
  it('opens the setup that fits the role best when the link has no aspect', async () => {
    const { resolveConfig } = await import('../lib/config');
    const d = editorialDataset();
    d.viability = d.viability.map((v) =>
      v.godId === 'nox' && v.roleId === 'support' ? { ...v, tier: v.aspectId === 'none' ? 'D' : 'S', tierSource: v.aspectId === 'none' ? 'usage' : 'ranked' } : v,
    );
    const nds = createDataSource(d);
    expect(resolveConfig(nds, 'nox', { role: 'support' }).aspectId).toBe('silent-night');
    expect(resolveConfig(nds, 'nox', { role: 'mid' }).aspectId).toBe('none'); // mid stays No Aspect
    expect(resolveConfig(nds, 'nox', { role: 'support', aspect: 'none' }).aspectId).toBe('none'); // explicit choice wins
  });
});
