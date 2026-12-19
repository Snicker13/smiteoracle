/**
 * Lets ranked match data correct SmiteOracle's editorial role ratings, per aspect option.
 * Runs after sync-smitebrain (daily). For each god and role with at least MIN_ROLE games:
 *  - the option played in at least half of the role's games gets the ranked tier from the tier list;
 *  - an option played in under 10% of the role's games is rated D (off-meta);
 *  - anything in between keeps the editorial rating.
 * The original editorial tier and text are kept in editorialTier / editorialExplanation, so they
 * come back if usage changes. Editorial builds for configurations that drop below C are removed.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { rankRole } from '../src/lib/rankedTiers';
import type { Build, God, RoleId, RoleViability, Tier } from '../src/types/data';
import type { PlayedData } from '../src/types/played';

const MIN_ROLE = 100;
const MAIN = 0.5;
const RARE = 0.1;
const dir = resolve(import.meta.dirname, '../src/data');
const read = <T,>(f: string) => JSON.parse(readFileSync(resolve(dir, f), 'utf8')) as T;
const write = (f: string, d: unknown) => writeFileSync(resolve(dir, f), JSON.stringify(d, null, 1) + '\n');

const played = read<PlayedData>('played-builds.json');
const viability = read<RoleViability[]>('role-viability.json');
const builds = read<Build[]>('builds.json');
const gods = new Map(read<God[]>('gods.json').map((g) => [g.id, g]));
const aspects = new Map(read<{ id: string; godId: string; name: string }[]>('aspects.json').map((a) => [`${a.godId}:${a.id}`, a.name]));
const ROLES: RoleId[] = ['solo', 'jungle', 'mid', 'carry', 'support'];
const VIABLE: Tier[] = ['S', 'A', 'B', 'C'];
const pct = (n: number) => (n > 0 && n < 0.01 ? 'under 1%' : n < 1 && n > 0.99 ? 'over 99%' : `${Math.round(n * 100)}%`);
const title = (r: string) => r.charAt(0).toUpperCase() + r.slice(1);
const optName = (godId: string, aspectId: string) => (aspectId === 'none' ? 'No Aspect' : aspects.get(`${godId}:${aspectId}`) ?? aspectId);

const rankedTier = new Map<string, Tier>();
for (const role of ROLES) for (const e of rankRole(played, role).entries) rankedTier.set(`${e.godId}:${role}`, e.tier);

let toRanked = 0, toD = 0, restored = 0;
for (const v of viability) {
  // start from the editorial rating every run
  if (v.editorialTier) { v.tier = v.editorialTier; v.explanation = v.editorialExplanation ?? v.explanation; }
  const orig = { tier: v.tier, explanation: v.explanation };
  const role = played.gods[v.godId]?.roles[v.roleId];
  let changed = false;
  if (role && role.games >= MIN_ROLE && v.tier !== 'insufficient-data') {
    const opts = role.aspects.filter((a) => a.aspectId !== null);
    const mine = opts.find((a) => a.aspectId === v.aspectId);
    const use = mine?.useRate ?? 0;
    const main = [...opts].sort((a, b) => b.useRate - a.useRate)[0];
    const god = gods.get(v.godId)?.name ?? v.godId;
    const rt = rankedTier.get(`${v.godId}:${v.roleId}`);
    if (use >= MAIN && rt && mine) {
      v.tier = rt;
      v.explanation = `Ranked: ${(mine.winRate * 100).toFixed(1)}% win rate over ${mine.games} games with this setup; ${pct(use)} of ${god}'s ${title(v.roleId)} games use it. ${orig.explanation}`;
      v.tierSource = 'ranked';
      changed = true; toRanked++;
    } else if (use < RARE && main && main.aspectId !== v.aspectId) {
      v.tier = 'D';
      v.explanation = `Rarely played: only ${pct(use)} of ranked ${title(v.roleId)} games with ${god} use this setup${mine ? ` (${mine.games} games)` : ''}; players pick ${optName(v.godId, main.aspectId!)} instead. ${orig.explanation}`;
      v.tierSource = 'usage';
      changed = true; toD++;
    }
  }
  if (changed) { v.editorialTier = orig.tier; v.editorialExplanation = orig.explanation; }
  else if (v.editorialTier) { delete v.editorialTier; delete v.editorialExplanation; delete v.tierSource; restored++; }
}

const tierOf = new Map(viability.map((v) => [`${v.godId}:${v.aspectId}:${v.roleId}`, v.tier]));
const kept = builds.filter((b) => VIABLE.includes(tierOf.get(`${b.godId}:${b.aspectId}:${b.roleId}`) as Tier));
write('role-viability.json', viability);
if (kept.length !== builds.length) write('builds.json', kept);
console.log(`Ranked tiers applied: ${toRanked} main setups from ranked data, ${toD} rarely played setups set to D, ${restored} back to editorial. Editorial builds removed: ${builds.length - kept.length}.`);
