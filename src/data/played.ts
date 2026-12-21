import { useEffect, useMemo, useState } from 'react';
import { useRank, type Rank } from '../hooks/useRank';
import type { ItemUsage, PlayedData, PlayedGod } from '../types/played';

/**
 * Ranked stats are split at build time (scripts/split-played.ts): a small index with every god's role
 * stats, and one file per god with its builds. Pages load only what they show.
 */
const base = `${import.meta.env.BASE_URL}data/played/`;
let override: PlayedData | null | undefined;
let indexCache: Promise<PlayedData> | null = null;
const godCache = new Map<string, Promise<PlayedGod | null>>();

async function getJson<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${res.status} for ${url}`);
  return (await res.json()) as T;
}

export function loadPlayedIndex(): Promise<PlayedData> {
  if (override !== undefined) return override ? Promise.resolve(override) : Promise.reject(new Error('no played data'));
  indexCache ??= getJson<PlayedData>(`${base}index.json`);
  return indexCache;
}

export function loadPlayedGod(godId: string): Promise<PlayedGod | null> {
  if (override !== undefined) return override ? Promise.resolve(override.gods[godId] ?? null) : Promise.reject(new Error('no played data'));
  if (!godCache.has(godId)) godCache.set(godId, getJson<PlayedGod>(`${base}${godId}.json`).catch(() => null));
  return godCache.get(godId)!;
}

const usageCache = new Map<Rank, Promise<ItemUsage>>();
/** For item pages: which gods and roles buy each item at one rank (precomputed at build time). */
export function loadItemUsage(rank: Rank = 'master'): Promise<ItemUsage> {
  if (override !== undefined) return Promise.reject(new Error('no item usage in tests'));
  if (!usageCache.has(rank)) {
    const p = getJson<ItemUsage>(`${base}item-usage${rank === 'demigod' ? '-demigod' : ''}.json`).catch(() => (rank === 'master' ? Promise.reject(new Error('no item usage')) : loadItemUsage('master')));
    usageCache.set(rank, p);
  }
  return usageCache.get(rank)!;
}

export type ItemUsageState = { status: 'loading' } | { status: 'ready'; usage: ItemUsage } | { status: 'error' };
export function useItemUsage(): ItemUsageState {
  const rank = useRank();
  const [state, setState] = useState<ItemUsageState>({ status: 'loading' });
  useEffect(() => {
    let alive = true;
    setState({ status: 'loading' });
    loadItemUsage(rank).then((usage) => alive && setState({ status: 'ready', usage }), () => alive && setState({ status: 'error' }));
    return () => { alive = false; };
  }, [rank]);
  return state;
}

/** Tests can inject data (or null for "unavailable") instead of loading files. */
export function setPlayedForTests(d: PlayedData | null | undefined) {
  override = d;
  indexCache = null;
  godCache.clear();
}

export type PlayedState = { status: 'loading' } | { status: 'ready'; data: PlayedData } | { status: 'error' };
export type PlayedGodState = { status: 'loading' } | { status: 'ready'; god: PlayedGod | null; data: PlayedData } | { status: 'error' };

const views = new WeakMap<PlayedData, PlayedData>();
/**
 * The data as seen at one rank. Master+ is the stored default; Demigod swaps in each god's Demigod-only
 * win rates, roles and aspects. Trends stay Master+ only, so they are dropped there; patch impact stays Master+.
 */
export function viewForRank(data: PlayedData, rank: Rank): PlayedData {
  const dg = data.ranks?.demigod;
  if (rank === 'master' || !dg) return data;
  const hit = views.get(data);
  if (hit) return hit;
  const gods: PlayedData['gods'] = {};
  for (const [id, g] of Object.entries(data.gods)) {
    const d = dg.gods[id];
    gods[id] = d
      ? { ...g, games: d.games, winRate: d.winRate, lo: d.lo, hi: d.hi, pickRate: d.pickRate, trend: undefined, roles: d.roles }
      : { ...g, games: 0, winRate: 0, lo: 0, hi: 0, pickRate: 0, trend: undefined, roles: {} };
  }
  const view: PlayedData = { ...data, source: { ...data.source, ...dg.source }, gods, items: dg.items ?? data.items };
  views.set(data, view);
  return view;
}

/** One god's file as seen at one rank (Demigod has no per-god starter builds by role, those keep their own rank picker). */
function godForRank(godId: string, god: PlayedGod | null, data: PlayedData, rank: Rank): PlayedGod | null {
  if (!god || rank === 'master') return god;
  const v = viewForRank(data, rank).gods[godId];
  const dgRoles = (god as PlayedGod & { demigodRoles?: PlayedGod['roles'] }).demigodRoles;
  return v ? { ...god, games: v.games, winRate: v.winRate, lo: v.lo, hi: v.hi, trend: undefined, roles: dgRoles ?? v.roles } : god;
}

/** Index: source info plus every god's per-role win rates (no builds), at the rank chosen on the site. */
export function usePlayed(): PlayedState {
  const rank = useRank();
  const [state, setState] = useState<{ status: 'loading' } | { status: 'ready'; data: PlayedData } | { status: 'error' }>({ status: 'loading' });
  useEffect(() => {
    let alive = true;
    loadPlayedIndex().then((data) => alive && setState({ status: 'ready', data }), () => alive && setState({ status: 'error' }));
    return () => { alive = false; };
  }, []);
  return useMemo(() => (state.status === 'ready' ? { status: 'ready', data: viewForRank(state.data, rank) } : state), [state, rank]);
}

/** One god's full stats (builds, matchups) plus the index for source info, at the chosen rank. */
export function usePlayedGod(godId: string): PlayedGodState {
  const rank = useRank();
  const [state, setState] = useState<PlayedGodState>({ status: 'loading' });
  useEffect(() => {
    let alive = true;
    setState({ status: 'loading' });
    Promise.all([loadPlayedIndex(), loadPlayedGod(godId)]).then(
      ([data, god]) => alive && setState({ status: 'ready', god, data }),
      () => alive && setState({ status: 'error' }),
    );
    return () => { alive = false; };
  }, [godId]);
  return useMemo(() => (state.status === 'ready' ? { status: 'ready', god: godForRank(godId, state.god, state.data, rank), data: viewForRank(state.data, rank) } : state), [state, rank, godId]);
}
