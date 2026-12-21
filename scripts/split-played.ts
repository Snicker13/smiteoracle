/**
 * Splits src/data/played-builds.json for the browser: a small index (per-god role stats, item stats)
 * and one file per god with its builds. Phones then load ~15 KB per god page instead of ~1.2 MB.
 * Output goes to public/data/played/ (generated, not committed). Runs before every build and dev server.
 */
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { ItemUsage, PlayedData } from '../src/types/played';
import type { RoleId } from '../src/types/data';

const root = resolve(import.meta.dirname, '..');
const full = JSON.parse(readFileSync(resolve(root, 'src/data/played-builds.json'), 'utf8')) as PlayedData;
const out = resolve(root, 'public/data/played');
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });

type Roles = PlayedData['gods'][string]['roles'];
/** Role stats without builds, for the index. */
const lean = (roles: Roles): Roles => Object.fromEntries(
  Object.entries(roles).map(([r, v]) => [r, { games: v!.games, winRate: v!.winRate, lo: v!.lo, hi: v!.hi, share: v!.share, trend: v!.trend, aspects: v!.aspects, starters: [], relics: [], core: [], matchups: [] }]),
);

const dg = full.ranks?.demigod;
const index: PlayedData = { ...full, gods: {}, ranks: dg ? { demigod: { ...dg, gods: {} } } : undefined };
for (const [id, g] of Object.entries(full.gods)) {
  // The god file also carries Demigod-only role stats (with core items) for the rank switch.
  writeFileSync(resolve(out, `${id}.json`), JSON.stringify(dg?.gods[id] ? { ...g, demigodRoles: dg.gods[id].roles } : g));
  index.gods[id] = { ...g, roles: lean(g.roles) };
  if (dg?.gods[id]) index.ranks!.demigod!.gods[id] = { ...dg.gods[id], roles: lean(dg.gods[id].roles) };
}
writeFileSync(resolve(out, 'index.json'), JSON.stringify(index));

// Item pages: for each item, the gods and roles that buy it most (one file per rank).
function itemUsage(gods: Record<string, { roles: Roles }>): ItemUsage {
  const usage: ItemUsage = {};
  for (const [godId, g] of Object.entries(gods)) {
    for (const [role, r] of Object.entries(g.roles)) {
      for (const [kind, list] of [['core', r!.core], ['starter', r!.starters], ['relic', r!.relics]] as const) {
        for (const it of list) {
          if (!it.itemId || it.games < 20) continue;
          (usage[it.itemId] ??= []).push({ godId, role: role as RoleId, kind, games: it.games, winRate: it.winRate, useRate: it.useRate });
        }
      }
    }
  }
  for (const rows of Object.values(usage)) rows.sort((a, b) => b.games - a.games);
  return usage;
}
writeFileSync(resolve(out, 'item-usage.json'), JSON.stringify(itemUsage(full.gods)));
if (dg) writeFileSync(resolve(out, 'item-usage-demigod.json'), JSON.stringify(itemUsage(dg.gods)));
console.log(`Split played data: index + ${Object.keys(full.gods).length} god files.`);
