import type {
  AbilitySet, Aspect, Build, Dataset, God, Item, Matchup, PatchNote, RoleId, RoleViability, Synergy,
} from '../types/data';

/**
 * Everything the UI needs, behind one interface. The default implementation reads the
 * bundled JSON. A future provider (for example a permitted public API) can implement the
 * same interface and be swapped in via <DataProvider provider={...}> without UI changes.
 */
export interface DataSource {
  readonly dataset: Dataset;
  god(id: string): God | undefined;
  abilities(godId: string): AbilitySet | undefined;
  aspects(godId: string): Aspect[];
  aspect(godId: string, aspectId: string): Aspect | undefined;
  item(id: string): Item | undefined;
  viability(godId: string, aspectId: string, roleId: RoleId): RoleViability | undefined;
  viabilityFor(godId: string): RoleViability[];
  builds(godId: string, aspectId: string, roleId: RoleId): Build[];
  matchups(godId: string): Matchup[];
  synergies(): Synergy[];
  patch(id: string): PatchNote | undefined;
}

export function createDataSource(dataset: Dataset): DataSource {
  const gods = new Map(dataset.gods.map((g) => [g.id, g]));
  const items = new Map(dataset.items.map((i) => [i.id, i]));
  const abilities = new Map(dataset.abilities.map((a) => [a.godId, a]));
  const patches = new Map(dataset.patches.map((p) => [p.id, p]));
  const aspectsByGod = group(dataset.aspects, (a) => a.godId);
  const viaByGod = group(dataset.viability, (v) => v.godId);
  const buildsByKey = group(dataset.builds, (b) => `${b.godId}|${b.aspectId}|${b.roleId}`);
  const matchupsByGod = group(dataset.matchups, (m) => m.godId);
  const viaKey = new Map(dataset.viability.map((v) => [`${v.godId}|${v.aspectId}|${v.roleId}`, v]));

  return {
    dataset,
    god: (id) => gods.get(id),
    abilities: (id) => abilities.get(id),
    aspects: (id) => (aspectsByGod.get(id) ?? []).filter((a) => a.status !== 'unreleased'),
    aspect: (godId, aspectId) => (aspectsByGod.get(godId) ?? []).find((a) => a.id === aspectId),
    item: (id) => items.get(id),
    viability: (g, a, r) => viaKey.get(`${g}|${a}|${r}`),
    viabilityFor: (g) => viaByGod.get(g) ?? [],
    builds: (g, a, r) =>
      [...(buildsByKey.get(`${g}|${a}|${r}`) ?? [])].sort((x, y) => Number(y.isRecommended) - Number(x.isRecommended)),
    matchups: (g) => matchupsByGod.get(g) ?? [],
    synergies: () => dataset.synergies,
    patch: (id) => patches.get(id),
  };
}

function group<T>(list: T[], key: (t: T) => string): Map<string, T[]> {
  const m = new Map<string, T[]>();
  for (const x of list) {
    const k = key(x);
    const arr = m.get(k);
    if (arr) arr.push(x);
    else m.set(k, [x]);
  }
  return m;
}
