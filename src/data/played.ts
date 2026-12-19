import { useEffect, useState } from 'react';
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

let usageCache: Promise<ItemUsage> | null = null;
/** For item pages: which gods and roles buy each item (precomputed at build time). */
export function loadItemUsage(): Promise<ItemUsage> {
  if (override !== undefined) return Promise.reject(new Error('no item usage in tests'));
  usageCache ??= getJson<ItemUsage>(`${base}item-usage.json`);
  return usageCache;
}

export type ItemUsageState = { status: 'loading' } | { status: 'ready'; usage: ItemUsage } | { status: 'error' };
export function useItemUsage(): ItemUsageState {
  const [state, setState] = useState<ItemUsageState>({ status: 'loading' });
  useEffect(() => {
    let alive = true;
    loadItemUsage().then((usage) => alive && setState({ status: 'ready', usage }), () => alive && setState({ status: 'error' }));
    return () => { alive = false; };
  }, []);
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

/** Index: source info plus every god's per-role win rates (no builds). */
export function usePlayed(): PlayedState {
  const [state, setState] = useState<PlayedState>({ status: 'loading' });
  useEffect(() => {
    let alive = true;
    loadPlayedIndex().then((data) => alive && setState({ status: 'ready', data }), () => alive && setState({ status: 'error' }));
    return () => { alive = false; };
  }, []);
  return state;
}

/** One god's full stats (builds, matchups) plus the index for source info. */
export function usePlayedGod(godId: string): PlayedGodState {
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
  return state;
}
