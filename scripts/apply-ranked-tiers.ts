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

const MIN_ROLE = 100; // role games needed to call a setup rarely played, or to judge a minor setup
const MIN_MAIN = 50; // role games needed to give the main setup its ranked tier (same as the tier list)
const MAIN = 0.5;
const RARE = 0.1;
const MINOR_GAMES = 50; // a minor setup (10-50% of games) needs this many games to be judged on its own results
const UNPLAYED_ROLE = 30; // fewer games than this in a role, while the god has GOD_POPULAR overall: role is rarely played
const GOD_POPULAR = 500;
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
const roleAvg = new Map<RoleId, number>();
const niche = new Map<string, number>();
for (const role of ROLES) {
  const r = rankRole(played, role);
  roleAvg.set(role, r.roleAvg);
  for (const e of r.entries) { rankedTier.set(`${e.godId}:${role}`, e.tier); if (e.niche) niche.set(`${e.godId}:${role}`, e.share); }
}

let toRanked = 0, toD = 0, restored = 0, minor = 0, unplayed = 0;
for (const v of viability) {
  // start from the editorial rating every run
  if (v.editorialTier) { v.tier = v.editorialTier; v.explanation = v.editorialExplanation ?? v.explanation; }
  const orig = { tier: v.tier, explanation: v.explanation };
  const role = played.gods[v.godId]?.roles[v.roleId];
  let changed = false;
  const godData = played.gods[v.godId];
  const god = gods.get(v.godId)?.name ?? v.godId;
  if (v.tier !== 'insufficient-data' && role && role.games >= MIN_MAIN) {
    const opts = role.aspects.filter((a) => a.aspectId !== null);
    const mine = opts.find((a) => a.aspectId === v.aspectId);
    const use = mine?.useRate ?? 0;
    const main = [...opts].sort((a, b) => b.useRate - a.useRate)[0];
    const rt = rankedTier.get(`${v.godId}:${v.roleId}`);
    if (use >= MAIN && rt && mine) {
      v.tier = rt;
      const ns = niche.get(`${v.godId}:${v.roleId}`);
      v.explanation = `Ranked: ${(mine.winRate * 100).toFixed(1)}% win rate over ${mine.games} games with this setup; ${pct(use)} of ${god}'s ${title(v.roleId)} games use it.${ns !== undefined ? ` Niche pick: only ${pct(ns)} of ${god}'s games are ${title(v.roleId)}, likely a few specialists, so it is capped at B.` : ''} ${orig.explanation}`;
      v.tierSource = 'ranked';
      changed = true; toRanked++;
    } else if (role.games >= MIN_ROLE && use < RARE && main && main.aspectId !== v.aspectId) {
      v.tier = 'D';
      v.explanation = `Rarely played: only ${pct(use)} of ranked ${title(v.roleId)} games with ${god} use this setup${mine ? ` (${mine.games} games)` : ''}; players pick ${optName(v.godId, main.aspectId!)} instead. ${orig.explanation}`;
      v.tierSource = 'usage';
      changed = true; toD++;
    } else if (role.games >= MIN_ROLE && mine && use >= RARE && mine.games >= MINOR_GAMES && (v.tier === 'D' || v.tier === 'not-recommended')) {
      const ok = mine.winRate >= (roleAvg.get(v.roleId) ?? 0.5) - 0.03;
      v.tier = ok ? 'C' : 'D';
      v.explanation = `Played in ${pct(use)} of ${god}'s ranked ${title(v.roleId)} games (${mine.games} games, ${(mine.winRate * 100).toFixed(1)}% won)${ok ? ', so it is a real option' : ', with a below-average win rate'}. ${orig.explanation}`;
      v.tierSource = ok ? 'ranked' : 'usage';
      changed = true; minor++;
    }
  }
  if (!changed && godData && godData.games >= GOD_POPULAR && (role?.games ?? 0) < UNPLAYED_ROLE && VIABLE.includes(v.tier)) {
    v.tier = 'D';
    v.explanation = `Rarely played in this role: only ${role?.games ?? 0} of ${god}'s ${godData.games.toLocaleString('en-US')} ranked games in the last 30 days were ${title(v.roleId)}. ${orig.explanation}`;
    v.tierSource = 'usage';
    changed = true; unplayed++;
  }
  if (changed) { v.editorialTier = orig.tier; v.editorialExplanation = orig.explanation; }
  else if (v.editorialTier) { delete v.editorialTier; delete v.editorialExplanation; delete v.tierSource; restored++; }
}

// Editorial builds are kept even when a setup drops below C: the site hides them while it is, and
// they come back if usage changes (validation accepts a build when the editorial tier is S-C).
const tierOf = new Map(viability.map((v) => [`${v.godId}:${v.aspectId}:${v.roleId}`, v.tier]));
const hidden = builds.filter((b) => !VIABLE.includes(tierOf.get(`${b.godId}:${b.aspectId}:${b.roleId}`) as Tier)).length;
write('role-viability.json', viability);
console.log(`Ranked tiers applied: ${toRanked} main setups from ranked data, ${toD} rarely played setups set to D, ${minor} minor setups judged by their results, ${unplayed} rarely played roles set to D, ${restored} back to editorial. Editorial builds hidden: ${hidden}.`);
