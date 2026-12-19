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
    if (b.skillOrder) {
      const ok = (xs: string[]) => xs.every((x) => ['1', '2', '3', '4'].includes(x));
      if (!ok(b.skillOrder.firstLevels) || !ok(b.skillOrder.priority)) errors.push(`${L}: skill order may only use 1, 2, 3 and 4`);
      if (b.skillOrder.firstLevels.length !== 3) errors.push(`${L}: skill order needs exactly 3 first levels`);
      if (new Set(b.skillOrder.priority).size !== b.skillOrder.priority.length) errors.push(`${L}: skill order repeats an ability in the max order`);
    }
    if (b.items.length > 6) errors.push(`${L}: more than 6 items`);
  }
  return errors;
}
