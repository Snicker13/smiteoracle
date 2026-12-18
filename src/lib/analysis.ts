import type { DataSource } from '../data/provider';
import type { Profile, RoleId } from '../types/data';
import { NO_ASPECT } from '../types/data';
import { MATCHUP_LABEL, MATCHUP_SCORE, TIER_RANK, isViable } from './format';

export interface PickRef { godId: string; aspectId?: string | null; roleId?: RoleId | null }

export interface Recommendation {
  godId: string;
  aspectId: string;
  roleId: RoleId;
  score: number;
  reasons: string[];
  missing: string[]; // enemies without matchup data
}

const HARD_CC = new Set(['stun', 'root', 'knockback', 'disarm', 'cc', 'knockup']);

/** Hard CC count from the verified kit (not adjusted for aspects that change CC). */
export function hardCcCount(ds: DataSource, godId: string): number | null {
  const set = ds.abilities(godId);
  if (!set) return null;
  return set.abilities.filter((a) => a.cc?.some((c) => HARD_CC.has(c))).length;
}

export function profileOf(ds: DataSource, godId: string, aspectId: string, roleId: RoleId): Profile | null {
  return ds.viability(godId, aspectId, roleId)?.profile ?? null;
}

/**
 * Editorial counter-pick scoring. Inputs are only the bundled tiers, matchups and profiles.
 * Every point added produces a reason string so the UI can explain the result.
 */
export function recommendPicks(
  ds: DataSource,
  input: { role: RoleId; enemies: PickRef[]; allies: PickRef[]; includeAspects: boolean },
): Recommendation[] {
  const taken = new Set([...input.enemies, ...input.allies].map((p) => p.godId));
  const allies = input.allies.filter((a) => ds.god(a.godId));
  const allyPhysical = allies.filter((a) => ds.god(a.godId)!.damageType === 'physical').length;
  const allyMagical = allies.length - allyPhysical;
  const allyProfiles = allies
    .map((a) => (a.roleId ? profileOf(ds, a.godId, a.aspectId ?? NO_ASPECT, a.roleId) : null))
    .filter((p): p is Profile => !!p);
  const allyCc = allyProfiles.reduce((s, p) => s + p.crowdControl, 0);
  const allyFront = allyProfiles.some((p) => p.survivability >= 4);
  const enemyMobile = input.enemies.filter((e) => {
    const p = e.roleId ? profileOf(ds, e.godId, e.aspectId ?? NO_ASPECT, e.roleId) : null;
    return p && p.mobility >= 4;
  });

  const out: Recommendation[] = [];
  for (const v of ds.dataset.viability) {
    if (v.roleId !== input.role || !isViable(v.tier) || taken.has(v.godId)) continue;
    if (!input.includeAspects && v.aspectId !== NO_ASPECT) continue;
    const god = ds.god(v.godId)!;
    const reasons: string[] = [`Rated ${v.tier} in ${input.role} (editorial).`];
    const missing: string[] = [];
    let score = TIER_RANK[v.tier] * 2;

    for (const e of input.enemies) {
      const enemyName = ds.god(e.godId)?.name ?? e.godId;
      const hits = ds.matchups(v.godId).filter(
        (m) =>
          m.roleId === v.roleId &&
          (m.aspectId === v.aspectId || m.aspectId === '*') &&
          m.opponentGodId === e.godId &&
          (!e.aspectId || m.opponentAspectId === '*' || m.opponentAspectId === e.aspectId) &&
          (!e.roleId || m.opponentRoleId === e.roleId),
      );
      if (!hits.length) {
        missing.push(enemyName);
        continue;
      }
      const m = hits[0];
      score += MATCHUP_SCORE[m.rating] * 2;
      reasons.push(`${MATCHUP_LABEL[m.rating]} vs ${enemyName}: ${m.explanation}`);
    }
    const p = v.profile;
    if (allies.length >= 2) {
      if (allyPhysical >= allyMagical + 2 && god.damageType === 'magical') { score += 2; reasons.push('Adds magical damage to a mostly physical team.'); }
      if (allyMagical >= allyPhysical + 2 && god.damageType === 'physical') { score += 2; reasons.push('Adds physical damage to a mostly magical team.'); }
    }
    if (p) {
      if (allyProfiles.length && allyCc / allyProfiles.length < 3 && p.crowdControl >= 4) { score += 1; reasons.push('Brings crowd control your team lacks.'); }
      if (allyProfiles.length && !allyFront && p.survivability >= 4) { score += 1; reasons.push('Gives the team a front line.'); }
      if (enemyMobile.length && p.survivability >= 4) { score += 1; reasons.push('Durable against mobile enemy divers.'); }
    }
    out.push({ godId: v.godId, aspectId: v.aspectId, roleId: v.roleId, score, reasons, missing });
  }
  return out.sort((a, b) => b.score - a.score);
}

export interface TeamSlot { roleId: RoleId; godId: string | null; aspectId: string }

export interface TeamAnalysis {
  filled: number;
  physical: number;
  magical: number;
  averages: Profile | null;
  profiled: number;
  strengths: string[];
  weaknesses: string[];
  unassessed: string[]; // picks with no viability entry for their role
}

export function analyzeTeam(ds: DataSource, slots: TeamSlot[]): TeamAnalysis {
  const picked = slots.filter((s) => s.godId && ds.god(s.godId));
  const physical = picked.filter((s) => ds.god(s.godId!)!.damageType === 'physical').length;
  const profiles: Profile[] = [];
  const unassessed: string[] = [];
  for (const s of picked) {
    const v = ds.viability(s.godId!, s.aspectId, s.roleId);
    if (!v || v.tier === 'insufficient-data') unassessed.push(`${ds.god(s.godId!)!.name} (${s.roleId})`);
    if (v?.profile) profiles.push(v.profile);
  }
  const keys: (keyof Profile)[] = ['damage', 'survivability', 'mobility', 'crowdControl', 'early', 'late', 'teamfight'];
  const averages = profiles.length
    ? (Object.fromEntries(keys.map((k) => [k, Math.round((profiles.reduce((s, p) => s + p[k], 0) / profiles.length) * 10) / 10])) as unknown as Profile)
    : null;
  const strengths: string[] = [];
  const weaknesses: string[] = [];
  const magical = picked.length - physical;
  if (picked.length >= 3) {
    if (physical && magical) strengths.push('Mixed physical and magical damage makes Protections harder to stack.');
    else weaknesses.push(`All picks deal ${physical ? 'physical' : 'magical'} damage; enemies can stack one Protection type.`);
  }
  if (averages && profiles.length >= 3) {
    if (averages.crowdControl >= 3.5) strengths.push('Plenty of crowd control to start and finish fights.');
    if (averages.crowdControl < 2.5) weaknesses.push('Little crowd control: hard to lock down targets.');
    if (Math.max(...profiles.map((p) => p.survivability)) < 4) weaknesses.push('No durable front line.');
    if (averages.late >= 4) strengths.push('Scales well into the late game.');
    if (averages.early >= 3.5) strengths.push('Strong early pressure.');
    if (averages.early < 3) weaknesses.push('Weak early game; expect to play for scaling.');
    if (averages.teamfight >= 4) strengths.push('Strong team fighting.');
    if (averages.mobility < 2.5) weaknesses.push('Low mobility: vulnerable to kiting and hard to rotate.');
  }
  const viableCount = picked.filter((s) => isViable(ds.viability(s.godId!, s.aspectId, s.roleId)?.tier ?? 'insufficient-data')).length;
  if (picked.length && viableCount < picked.length) weaknesses.push('Some picks are off-meta or unassessed in their role.');
  return { filled: picked.length, physical, magical, averages, profiled: profiles.length, strengths, weaknesses, unassessed };
}
