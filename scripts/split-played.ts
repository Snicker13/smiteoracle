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

const index: PlayedData = { ...full, gods: {} };
for (const [id, g] of Object.entries(full.gods)) {
  writeFileSync(resolve(out, `${id}.json`), JSON.stringify(g));
  index.gods[id] = {
    ...g,
    roles: Object.fromEntries(
      Object.entries(g.roles).map(([r, v]) => [r, { games: v!.games, winRate: v!.winRate, lo: v!.lo, hi: v!.hi, share: v!.share, trend: v!.trend, aspects: v!.aspects, starters: [], relics: [], core: [], matchups: [] }]),
    ),
  };
}
writeFileSync(resolve(out, 'index.json'), JSON.stringify(index));

// Item pages: for each item, the gods and roles that buy it most.
const usage: ItemUsage = {};
for (const [godId, g] of Object.entries(full.gods)) {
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
writeFileSync(resolve(out, 'item-usage.json'), JSON.stringify(usage));
console.log(`Split played data: index + ${Object.keys(full.gods).length} god files.`);
