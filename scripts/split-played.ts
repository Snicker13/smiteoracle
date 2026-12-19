/**
 * Splits src/data/played-builds.json for the browser: a small index (per-god role stats, item stats)
 * and one file per god with its builds. Phones then load ~15 KB per god page instead of ~1.2 MB.
 * Output goes to public/data/played/ (generated, not committed). Runs before every build and dev server.
 */
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { PlayedData } from '../src/types/played';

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
      Object.entries(g.roles).map(([r, v]) => [r, { games: v!.games, winRate: v!.winRate, lo: v!.lo, hi: v!.hi, share: v!.share, aspects: v!.aspects, starters: [], relics: [], core: [], matchups: [] }]),
    ),
  };
}
writeFileSync(resolve(out, 'index.json'), JSON.stringify(index));
console.log(`Split played data: index + ${Object.keys(full.gods).length} god files.`);
