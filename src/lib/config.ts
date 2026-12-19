import type { DataSource } from '../data/provider';
import type { RoleId, RoleViability, Tier } from '../types/data';
import { NO_ASPECT } from '../types/data';
import { ROLE_ORDER, TIER_LABEL, TIER_RANK, isViable } from './format';

export interface AspectOption { id: string; name: string; summary?: string }

/** "No Aspect" first, then every aspect we have data for. */
export function aspectOptions(ds: DataSource, godId: string): AspectOption[] {
  return [
    { id: NO_ASPECT, name: 'No Aspect' },
    ...ds.aspects(godId).map((a) => ({ id: a.id, name: a.name, summary: a.summary })),
  ];
}

export interface RoleCell {
  roleId: RoleId;
  tier: Tier;
  entry: RoleViability | null; // null = no assessment exists
}

/** Viability for all five Conquest roles. Missing entries become 'insufficient-data', never a guess. */
export function roleCells(ds: DataSource, godId: string, aspectId: string): RoleCell[] {
  return ROLE_ORDER.map((roleId) => {
    const entry = ds.viability(godId, aspectId, roleId) ?? null;
    return { roleId, tier: entry?.tier ?? 'insufficient-data', entry };
  });
}

/** Highest-rated viable role; ties go to the wiki-listed role, then role order. Falls back to the wiki role. */
export function defaultRole(ds: DataSource, godId: string, aspectId: string): RoleId {
  const god = ds.god(godId);
  const cells = roleCells(ds, godId, aspectId).filter((c) => isViable(c.tier));
  if (!cells.length) return god?.wikiRole ?? 'mid';
  cells.sort((a, b) => {
    const d = TIER_RANK[b.tier] - TIER_RANK[a.tier];
    if (d) return d;
    if (a.roleId === god?.wikiRole) return -1;
    if (b.roleId === god?.wikiRole) return 1;
    return ROLE_ORDER.indexOf(a.roleId) - ROLE_ORDER.indexOf(b.roleId);
  });
  return cells[0].roleId;
}

export interface Resolved {
  aspectId: string;
  roleId: RoleId;
  /** Set when the requested role was replaced; explains why. */
  roleNotice: string | null;
  /** Set when the requested aspect did not exist for this god. */
  aspectNotice: string | null;
}

/**
 * Turns (possibly invalid) URL parameters into a valid configuration.
 * - Unknown aspect → No Aspect.
 * - No role → best role.
 * - Explicit role is always honoured when valid, even if it is not viable (the UI shows a warning).
 */
export function resolveConfig(
  ds: DataSource,
  godId: string,
  requested: { aspect?: string | null; role?: string | null },
): Resolved {
  const opts = aspectOptions(ds, godId);
  let aspectNotice: string | null = null;
  let aspectId: string = NO_ASPECT;
  if (requested.aspect) {
    if (opts.some((o) => o.id === requested.aspect)) aspectId = requested.aspect;
    else if (ds.aspect(godId, requested.aspect)?.status === 'unreleased') aspectNotice = `${ds.aspect(godId, requested.aspect)!.name} is not in the game yet, so No Aspect is shown.`;
    else aspectNotice = `"${requested.aspect}" is not a known aspect for this god, so No Aspect is shown.`;
  }
  const validRole = ROLE_ORDER.includes(requested.role as RoleId) ? (requested.role as RoleId) : null;
  // No aspect in the link but a role: open the setup that fits the role best (e.g. Nox Support -> Silent Night).
  if (!requested.aspect && validRole && opts.length > 1) {
    const score = (id: string) => {
      const v = ds.viability(godId, id, validRole);
      return v ? (TIER_RANK[v.tier] ?? -1) * 2 + (v.tierSource === 'ranked' ? 1 : 0) : -99;
    };
    aspectId = [...opts].sort((a, b) => score(b.id) - score(a.id))[0].id;
    if (score(aspectId) <= score(NO_ASPECT)) aspectId = NO_ASPECT;
  }
  const roleId = validRole ?? defaultRole(ds, godId, aspectId);
  return { aspectId, roleId, roleNotice: null, aspectNotice };
}

/**
 * Role to use after the user switches aspect. Keeps the current role if it is viable with the
 * new aspect; otherwise moves to the best role and returns a human-readable reason.
 */
export function roleAfterAspectChange(
  ds: DataSource,
  godId: string,
  newAspectId: string,
  currentRole: RoleId,
): { roleId: RoleId; notice: string | null } {
  const tier = ds.viability(godId, newAspectId, currentRole)?.tier ?? 'insufficient-data';
  if (isViable(tier)) return { roleId: currentRole, notice: null };
  const next = defaultRole(ds, godId, newAspectId);
  if (next === currentRole) return { roleId: currentRole, notice: null };
  const aspectName = newAspectId === NO_ASPECT ? 'No Aspect' : ds.aspect(godId, newAspectId)?.name ?? newAspectId;
  const nextTier = ds.viability(godId, newAspectId, next)?.tier ?? 'insufficient-data';
  const role = ds.dataset.roles.find((r) => r.id === currentRole)?.name ?? currentRole;
  const nextName = ds.dataset.roles.find((r) => r.id === next)?.name ?? next;
  return {
    roleId: next,
    notice: `${role} is rated "${TIER_LABEL[tier]}" with ${aspectName}, so ${nextName} (${TIER_LABEL[nextTier]}) is shown instead.`,
  };
}

/** Gods that are viable in a role only with a specific aspect (not with No Aspect). */
export function aspectOnlyRoles(ds: DataSource, godId: string): Array<{ roleId: RoleId; aspectId: string; tier: Tier }> {
  const out: Array<{ roleId: RoleId; aspectId: string; tier: Tier }> = [];
  for (const roleId of ROLE_ORDER) {
    const base = ds.viability(godId, NO_ASPECT, roleId)?.tier ?? 'insufficient-data';
    if (isViable(base)) continue;
    for (const a of ds.aspects(godId)) {
      const t = ds.viability(godId, a.id, roleId)?.tier;
      if (t && isViable(t)) out.push({ roleId, aspectId: a.id, tier: t });
    }
  }
  return out;
}

/** Best viable tier for a role across all configurations of a god (null if none). */
export function bestTierInRole(ds: DataSource, godId: string, roleId: RoleId, includeAspects: boolean) {
  const list = ds.viabilityFor(godId).filter((v) => v.roleId === roleId && (includeAspects || v.aspectId === NO_ASPECT));
  let best: RoleViability | null = null;
  for (const v of list) if (!best || TIER_RANK[v.tier] > TIER_RANK[best.tier]) best = v;
  return best && isViable(best.tier) ? best : null;
}
