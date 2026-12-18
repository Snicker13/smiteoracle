import type { DataSource } from '../data/provider';
import type { Build } from '../types/data';

export interface BuildTotals {
  totalCost: number | null; // null when any item cost is unknown
  stats: Record<string, { value: number; unit: string }>;
  statsComplete: boolean; // false when an item has no collected stats
}

/**
 * Sums gold cost (starter + completed items) and the raw stats printed on each item.
 * Deliberately excludes passives, adaptive bonuses, evolutions, stacks, god base stats
 * and stat caps, because those cannot be added up accurately.
 */
export function buildTotals(ds: DataSource, build: Build): BuildTotals {
  const ids = [build.starter, ...build.core];
  let total: number | null = 0;
  let complete = true;
  const stats: BuildTotals['stats'] = {};
  for (const id of ids) {
    const item = ds.item(id);
    if (!item || item.cost == null) total = null;
    else if (total != null) total += item.cost;
    if (!item?.stats) {
      complete = false;
      continue;
    }
    for (const s of item.stats) {
      // Percentage and flat values of the same stat (e.g. Penetration) are kept apart.
      const key = s.unit === '%' && s.stat === 'penetration' ? 'penetration%' : s.stat;
      const cur = stats[key] ?? { value: 0, unit: s.unit ?? '' };
      cur.value = Math.round((cur.value + s.value) * 100) / 100;
      stats[key] = cur;
    }
  }
  return { totalCost: total, stats, statsComplete: complete };
}

export function buildAsText(ds: DataSource, build: Build, url?: string): string {
  const name = (id: string) => ds.item(id)?.name ?? id;
  const god = ds.god(build.godId)?.name ?? build.godId;
  const aspect = build.aspectId === 'none' ? 'No Aspect' : ds.aspect(build.godId, build.aspectId)?.name ?? build.aspectId;
  const lines = [
    `${god} – ${aspect} – ${build.roleId} – ${build.name} (${build.patch}, editorial draft)`,
    `Starter: ${name(build.starter)}`,
    `Items: ${build.core.map(name).join(' > ')}`,
    `Relics: ${build.relics.map(name).join(', ')}`,
    `Ability priority: ${build.abilityOrder.priority.join(' > ')}`,
  ];
  if (url) lines.push(url);
  return lines.join('\n');
}
