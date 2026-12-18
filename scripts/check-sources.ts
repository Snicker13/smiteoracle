// Checks the official SMITE 2 Wiki patch list for patches newer than the dataset.
// It never edits data files: it writes a review report and exits 0, so a human decides
// what to update. Exit code 2 means "new patch found, review needed" (used by CI to open an issue).
//
// The wiki's robots.txt disallows api.php and ?action=raw, so this fetches the normal page.
import { mkdirSync, writeFileSync } from 'node:fs';
import { localDataset } from '../src/data/index';
import { validateDataset } from '../src/lib/validate';

const PATCH_PAGE = 'https://wiki.smite2.com/w/Patch_notes';
const { meta, builds, matchups, viability, gods } = localDataset;
const lines: string[] = [`# SmiteOracle source check`, ``, `Run: ${new Date().toISOString()}`, `Dataset patch: ${meta.currentPatch}`, ``];
let status = 0;

const num = (id: string) => Number(id.replace(/\D/g, ''));

try {
  const res = await fetch(PATCH_PAGE, { headers: { 'User-Agent': 'SmiteOracle source check (fan project; weekly)' } });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const html = await res.text();
  const found = [...html.matchAll(/SMITE_2_Open_Beta_(\d+)/g)].map((m) => Number(m[1]));
  const latest = found.length ? Math.max(...found) : null;
  if (latest == null) {
    lines.push(`Could not find any Open Beta patch links on ${PATCH_PAGE}. The page layout may have changed.`);
  } else if (latest > num(meta.currentPatch)) {
    status = 2;
    lines.push(`**New patch found: OB${latest}** (dataset is on ${meta.currentPatch}).`, ``);
    lines.push(`Read https://wiki.smite2.com/w/SMITE_2_Open_Beta_${latest} and then:`);
    lines.push(`- add the patch to src/data/patches.json and set meta.currentPatch`);
    lines.push(`- add any new gods to gods.json and aspects to aspects.json`);
    lines.push(`- re-check these ${builds.length} builds, ${matchups.length} matchups and ${viability.length} ratings; bump their "patch" only after review`);
  } else {
    lines.push(`No newer patch than ${meta.currentPatch} on the wiki patch list.`);
  }
} catch (e) {
  lines.push(`Source unavailable (${(e as Error).message}). The site keeps working with bundled data; try again later.`);
}

const v = validateDataset(localDataset);
lines.push(``, `## Validation`, `${v.errors.length} errors, ${v.warnings.length} warnings`, ...v.errors.map((e) => `- error: ${e}`), ...v.warnings.map((w) => `- warning: ${w}`));
const stale = [...builds, ...matchups, ...viability].filter((e) => e.patch !== meta.currentPatch).length;
lines.push(``, `## Coverage`, `- ${gods.filter((g) => g.detailLevel === 'full').length}/${gods.length} gods with full guides`, `- ${stale} entries checked on an older patch`);

mkdirSync('reports', { recursive: true });
writeFileSync('reports/source-check.md', lines.join('\n') + '\n');
console.log(lines.join('\n'));
process.exit(v.errors.length ? 1 : status);
