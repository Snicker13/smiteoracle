// Validates every JSON data file. Exits non-zero on errors so builds fail fast.
import { localDataset } from '../src/data/index';
import { validateDataset } from '../src/lib/validate';
import { validatePlayed } from '../src/lib/validatePlayed';
import { validateMyBuilds } from '../src/lib/validateMyBuilds';
import { localMyBuilds } from '../src/data/index';
import played from '../src/data/played-builds.json';
import type { PlayedData } from '../src/types/played';

const base = validateDataset(localDataset);
const pv = validatePlayed(localDataset, played as unknown as PlayedData);
const errors = [...base.errors, ...pv.errors, ...validateMyBuilds(localDataset, localMyBuilds)];
const warnings = [...base.warnings, ...pv.warnings];
const pGods = Object.values((played as unknown as PlayedData).gods);
console.log(`My builds: ${localMyBuilds.length}.`);
console.log(`Played builds: ${pGods.length} gods, ${pGods.reduce((n, g) => n + Object.keys(g.roles).length, 0)} god-role combinations from smitebrain.`);
for (const w of warnings) console.warn(`warning: ${w}`);
for (const e of errors) console.error(`error:   ${e}`);
const d = localDataset;
console.log(
  `\nChecked ${d.gods.length} gods, ${d.aspects.length} aspects, ${d.items.length} items, ${d.viability.length} role ratings, ` +
    `${d.builds.length} builds, ${d.matchups.length} matchups. ${errors.length} errors, ${warnings.length} warnings.`,
);
if (errors.length) process.exit(1);
