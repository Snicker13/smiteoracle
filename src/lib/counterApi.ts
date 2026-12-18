import { useEffect, useState } from 'react';
import type { RoleId } from '../types/data';

/** Live counter picks from the public smitebrain API (browser calls are allowed; answers are cached 5 minutes). */
export const SMITEBRAIN_API = 'https://api.smitebrain.com/v1';
export type CounterRank = 'master' | 'obsidian';

export interface CounterCandidate {
  godId: string;
  overall: { games: number; winRate: number };
  against: { games: number; winRate: number; lo: number; hi: number; delta: number };
  perEnemy: { godId: string; games: number; winRate: number }[];
}
export interface CounterResult {
  rank: CounterRank;
  candidates: CounterCandidate[];
  windowStart: string;
  windowEnd: string;
}

type Rate = { games: number; winRate: number; winRateLowerBound: number; winRateUpperBound: number; delta?: number };
type Resp = {
  data: (Rate & { god: string; against: Rate; matchups: (Rate & { opponent: string })[] })[];
  meta: { names: Record<string, string>; scope: { window: { startsAt: string; endsAt: string } } };
};

export async function fetchCounters(
  role: RoleId,
  enemyNames: string[],
  rank: CounterRank,
  idByName: (name: string) => string | undefined,
  signal?: AbortSignal,
): Promise<CounterResult> {
  const q = new URLSearchParams({ rank, role, window: '30d', minGames: '10', limit: '20', order: 'best' });
  for (const n of enemyNames) q.append('opponent', n);
  const res = await fetch(`${SMITEBRAIN_API}/stats/matchups?${q}`, { signal, headers: { Accept: 'application/json' } });
  if (!res.ok) throw new Error(`smitebrain answered ${res.status}`);
  const body = (await res.json()) as Resp;
  const names = body.meta.names;
  const id = (sb: string) => idByName(names[sb] ?? '') ?? '';
  return {
    rank,
    windowStart: body.meta.scope.window.startsAt,
    windowEnd: body.meta.scope.window.endsAt,
    candidates: body.data
      .map((c) => ({
        godId: id(c.god),
        overall: { games: c.games, winRate: c.winRate },
        against: { games: c.against.games, winRate: c.against.winRate, lo: c.against.winRateLowerBound, hi: c.against.winRateUpperBound, delta: c.against.delta ?? 0 },
        perEnemy: c.matchups.map((m) => ({ godId: id(m.opponent), games: m.games, winRate: m.winRate })),
      }))
      .filter((c) => c.godId),
  };
}

export type CounterState = { status: 'idle' } | { status: 'loading' } | { status: 'ready'; result: CounterResult } | { status: 'error'; message: string };

/** Fetches counters when role or enemies change (debounced). Falls back to Obsidian+ when Master+ has too few. */
export function useCounterPicks(role: RoleId, enemyNames: string[], idByName: (n: string) => string | undefined): CounterState {
  const [state, setState] = useState<CounterState>({ status: 'idle' });
  const key = `${role}|${enemyNames.join(',')}`;
  useEffect(() => {
    if (!enemyNames.length) {
      setState({ status: 'idle' });
      return;
    }
    const ctrl = new AbortController();
    setState({ status: 'loading' });
    const t = setTimeout(async () => {
      try {
        let r = await fetchCounters(role, enemyNames, 'master', idByName, ctrl.signal);
        if (r.candidates.length < 3) r = await fetchCounters(role, enemyNames, 'obsidian', idByName, ctrl.signal);
        setState({ status: 'ready', result: r });
      } catch (e) {
        if (!ctrl.signal.aborted) setState({ status: 'error', message: e instanceof Error ? e.message : 'request failed' });
      }
    }, 350);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return state;
}
