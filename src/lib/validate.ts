import type { Dataset, RoleId } from '../types/data';
import { NO_ASPECT } from '../types/data';
import { ROLE_ORDER, VIABLE_TIERS } from './format';

export interface ValidationReport { errors: string[]; warnings: string[] }

const ISO = /^\d{4}-\d{2}-\d{2}$/;

/** Structural and referential checks. Run by `npm run validate`, the build, and the test suite. */
export function validateDataset(ds: Dataset): ValidationReport {
  const errors: string[] = [];
  const warnings: string[] = [];
  const err = (m: string) => errors.push(m);
  const warn = (m: string) => warnings.push(m);

  const dupes = (label: string, ids: string[]) => {
    const seen = new Set<string>();
    for (const id of ids) {
      if (seen.has(id)) err(`${label}: duplicate id "${id}"`);
      seen.add(id);
    }
  };
  dupes('gods', ds.gods.map((g) => g.id));
  dupes('items', ds.items.map((i) => i.id));
  dupes('aspects', ds.aspects.map((a) => `${a.godId}/${a.id}`));
  dupes('builds', ds.builds.map((b) => b.id));
  dupes('matchups', ds.matchups.map((m) => m.id));
  dupes('patches', ds.patches.map((p) => p.id));

  const gods = new Map(ds.gods.map((g) => [g.id, g]));
  const items = new Map(ds.items.map((i) => [i.id, i]));
  const patchIds = new Set(ds.patches.map((p) => p.id));
  const aspectIds = (godId: string) => new Set([NO_ASPECT, ...ds.aspects.filter((a) => a.godId === godId).map((a) => a.id)]);
  const roles = new Set<RoleId>(ROLE_ORDER);

  const checkProv = (label: string, p: { patch: string; lastUpdated: string }) => {
    if (!patchIds.has(p.patch)) warn(`${label}: patch "${p.patch}" is not in patches.json`);
    if (!ISO.test(p.lastUpdated)) err(`${label}: lastUpdated "${p.lastUpdated}" is not YYYY-MM-DD`);
  };
  const checkStats = (label: string, s: { winRate: number; pickRate: number; sampleSize: number; sourceUrl: string } | null, type?: string) => {
    if (type === 'statistical' && !s) err(`${label}: statistical recommendation without stats`);
    if (!s) return;
    if (s.winRate < 0 || s.winRate > 1) err(`${label}: winRate out of range`);
    if (s.pickRate < 0 || s.pickRate > 1) err(`${label}: pickRate out of range`);
    if (!(s.sampleSize > 0)) err(`${label}: sampleSize must be positive`);
    if (!s.sourceUrl) err(`${label}: stats need a sourceUrl`);
  };

  if (!patchIds.has(ds.meta.currentPatch)) err(`meta: currentPatch ${ds.meta.currentPatch} missing from patches.json`);
  if (ds.meta.playableGodCount !== ds.gods.length)
    warn(`meta: playableGodCount ${ds.meta.playableGodCount} but gods.json has ${ds.gods.length}`);

  for (const g of ds.gods) {
    checkProv(`god ${g.id}`, g);
    if (!roles.has(g.wikiRole)) err(`god ${g.id}: unknown wikiRole ${g.wikiRole}`);
    if (g.detailLevel === 'full' && !ds.abilities.some((a) => a.godId === g.id)) err(`god ${g.id}: full detail but no abilities`);
    if (!g.image && !g.portrait) warn(`god ${g.id}: no image (run npm run sync-images)`);
  }
  for (const a of ds.abilities) if (!gods.has(a.godId)) err(`abilities: unknown god ${a.godId}`);
  for (const a of ds.aspects) {
    if (!gods.has(a.godId)) err(`aspect ${a.id}: unknown god ${a.godId}`);
    if (a.id === NO_ASPECT) err(`aspect ${a.godId}: id "none" is reserved`);
    checkProv(`aspect ${a.godId}/${a.id}`, a);
  }

  // Viability: references, uniqueness, completeness for full-detail gods.
  const vKeys = new Set<string>();
  for (const v of ds.viability) {
    const label = `viability ${v.godId}/${v.aspectId}/${v.roleId}`;
    if (!gods.has(v.godId)) err(`${label}: unknown god`);
    else if (!aspectIds(v.godId).has(v.aspectId)) err(`${label}: unknown aspect`);
    if (!roles.has(v.roleId)) err(`${label}: unknown role`);
    const key = `${v.godId}|${v.aspectId}|${v.roleId}|${v.gameMode}`;
    if (vKeys.has(key)) err(`${label}: duplicate configuration`);
    vKeys.add(key);
    checkProv(label, v);
    checkStats(label, v.stats, v.recommendationType);
  }
  for (const g of ds.gods.filter((x) => x.detailLevel === 'full')) {
    for (const a of aspectIds(g.id)) {
      const asp = ds.aspects.find((x) => x.godId === g.id && x.id === a);
      if (asp?.availableFrom) continue; // aspects not yet released may lack configurations
      for (const r of ROLE_ORDER)
        if (!vKeys.has(`${g.id}|${a}|${r}|conquest`)) err(`viability missing for ${g.id}/${a}/${r}`);
    }
  }

  // Builds
  for (const b of ds.builds) {
    const label = `build ${b.id}`;
    if (!gods.has(b.godId)) err(`${label}: unknown god`);
    else if (!aspectIds(b.godId).has(b.aspectId)) err(`${label}: unknown aspect ${b.aspectId}`);
    const v = ds.viability.find((x) => x.godId === b.godId && x.aspectId === b.aspectId && x.roleId === b.roleId);
    if (!v) err(`${label}: no viability entry for its configuration`);
    else if (!VIABLE_TIERS.includes(v.tier) && !(v.editorialTier && VIABLE_TIERS.includes(v.editorialTier))) err(`${label}: configuration is rated ${v.tier}; builds are only allowed for S–C`);
    const starter = items.get(b.starter);
    if (!starter) err(`${label}: unknown starter ${b.starter}`);
    else if (starter.category !== 'starter') err(`${label}: ${b.starter} is not a starter`);
    for (const r of b.relics) {
      const it = items.get(r);
      if (!it) err(`${label}: unknown relic ${r}`);
      else if (it.category !== 'relic') err(`${label}: ${r} is not a relic`);
    }
    if (b.core.length > 6) err(`${label}: more than 6 core items`);
    if (new Set(b.core).size !== b.core.length) err(`${label}: duplicate tier 3 items`);
    for (const id of b.core) {
      const it = items.get(id);
      if (!it) err(`${label}: unknown item ${id}`);
      else {
        if (it.tier !== 3) err(`${label}: ${id} is not a tier 3 item`);
        if (it.verification !== 'verified') warn(`${label}: item ${id} has unverified stats`);
      }
    }
    for (const s of b.situational) {
      if (!items.has(s.itemId)) err(`${label}: unknown situational item ${s.itemId}`);
      if (s.replaces && !b.core.includes(s.replaces)) err(`${label}: situational swap replaces ${s.replaces}, which is not in the build`);
    }
    for (const k of Object.keys(b.itemNotes)) if (!items.has(k)) err(`${label}: note for unknown item ${k}`);
    checkProv(label, b);
    checkStats(label, b.stats, b.recommendationType);
  }
  const recKeys = new Map<string, number>();
  for (const b of ds.builds.filter((x) => x.isRecommended)) {
    const k = `${b.godId}|${b.aspectId}|${b.roleId}`;
    recKeys.set(k, (recKeys.get(k) ?? 0) + 1);
  }
  for (const [k, n] of recKeys) if (n > 1) err(`builds: ${n} recommended builds for ${k}`);

  // Matchups
  for (const m of ds.matchups) {
    const label = `matchup ${m.id}`;
    for (const [g, a] of [[m.godId, m.aspectId], [m.opponentGodId, m.opponentAspectId]] as const) {
      if (!gods.has(g)) err(`${label}: unknown god ${g}`);
      else if (a !== '*' && !aspectIds(g).has(a)) err(`${label}: unknown aspect ${a} for ${g}`);
    }
    if (m.godId === m.opponentGodId) err(`${label}: god cannot match up against itself`);
    for (const i of m.counterItems) if (!items.has(i)) err(`${label}: unknown counter item ${i}`);
    checkProv(label, m);
    checkStats(label, m.stats, m.recommendationType);
  }
  for (const s of ds.synergies)
    for (const side of [s.a, s.b]) if (!gods.has(side.godId)) err(`synergy ${s.id}: unknown god ${side.godId}`);

  for (const i of ds.items) {
    if (i.upgradesTo && !items.has(i.upgradesTo)) err(`item ${i.id}: upgradesTo unknown item ${i.upgradesTo}`);
    if (i.verification === 'verified' && i.stats == null) err(`item ${i.id}: marked verified but has no stats`);
    if (!i.image) warn(`item ${i.id}: no image (run npm run sync-images)`);
  }
  for (const p of ds.patches) {
    if (!ISO.test(p.date)) err(`patch ${p.id}: bad date`);
    for (const g of p.newGods) if (!gods.has(g)) warn(`patch ${p.id}: new god ${g} not in roster`);
    for (const list of [p.godChanges?.buffs, p.godChanges?.nerfs, p.godChanges?.other])
      for (const g of list ?? []) if (!gods.has(g)) warn(`patch ${p.id}: god ${g} not in roster`);
  }
  return { errors, warnings };
}
