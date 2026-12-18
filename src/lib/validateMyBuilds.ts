import type { Dataset } from '../types/data';
import type { MyBuild } from '../types/mybuild';

const ROLES = new Set(['solo', 'jungle', 'mid', 'carry', 'support']);

export function validateMyBuilds(ds: Dataset, list: MyBuild[]): string[] {
  const errors: string[] = [];
  const gods = new Set(ds.gods.map((g) => g.id));
  const items = new Set(ds.items.map((i) => i.id));
  const ids = new Set<string>();
  for (const b of list) {
    const L = `my build ${b.id}`;
    if (ids.has(b.id)) errors.push(`${L}: duplicate id`);
    ids.add(b.id);
    if (!gods.has(b.godId)) errors.push(`${L}: unknown god ${b.godId}`);
    if (!ROLES.has(b.roleId)) errors.push(`${L}: unknown role ${b.roleId}`);
    if (b.aspectId && !ds.aspects.some((a) => a.godId === b.godId && a.id === b.aspectId)) errors.push(`${L}: unknown aspect ${b.aspectId}`);
    for (const it of [b.starter, ...b.relics, ...b.items]) if (!items.has(it)) errors.push(`${L}: unknown item ${it}`);
    if (b.items.length > 6) errors.push(`${L}: more than 6 items`);
  }
  return errors;
}
