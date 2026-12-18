// Validates every JSON data file. Exits non-zero on errors so builds fail fast.
import { localDataset } from '../src/data/index';
import { validateDataset } from '../src/lib/validate';

const { errors, warnings } = validateDataset(localDataset);
for (const w of warnings) console.warn(`warning: ${w}`);
for (const e of errors) console.error(`error:   ${e}`);
const d = localDataset;
console.log(
  `\nChecked ${d.gods.length} gods, ${d.aspects.length} aspects, ${d.items.length} items, ${d.viability.length} role ratings, ` +
    `${d.builds.length} builds, ${d.matchups.length} matchups. ${errors.length} errors, ${warnings.length} warnings.`,
);
if (errors.length) process.exit(1);
