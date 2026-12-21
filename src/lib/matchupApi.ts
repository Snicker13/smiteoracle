import { useEffect, useState } from 'react';
import { useRank, type Rank } from '../hooks/useRank';
import type { RoleId } from '../types/data';
import { SMITEBRAIN_API } from './counterApi';

/** Live best/worst matchups for one god in one role, from the public smitebrain API. */
export interface LiveMatchup {
  opponentGodId: string;
  opponentRole: RoleId | null;
  games: number;
  winRate: number;
  delta: number; // vs the god's usual win rate in this role
}
export interface LiveMatchups {
  baseline: { games: number; winRate: number };
  best: LiveMatchup[];
  worst: LiveMatchup[];
}

type Row = { opponent: string; opponentRole?: RoleId | null; games: number; winRate: number; delta: number };
type Resp = { data: { baseline: { games: number; winRate: number }; matchups: Row[] }; meta: { names: Record<string, string> } };

const cache = new Map<string, Promise<LiveMatchups>>();
/** For tests. */
export const clearLiveMatchupCache = () => cache.clear();

async function one(godName: string, role: RoleId, order: 'best' | 'worst', idByName: (n: string) => string | undefined, rank: Rank) {
  // Demigod has fewer games, so it accepts smaller samples per matchup.
  const q = new URLSearchParams({ rank, role, window: '30d', order, limit: '8', minGames: rank === 'demigod' ? '10' : '20' });
  const res = await fetch(`${SMITEBRAIN_API}/stats/gods/${encodeURIComponent(godName)}/matchups?${q}`, { headers: { Accept: 'application/json' } });
  if (!res.ok) throw new Error(`smitebrain answered ${res.status}`);
  const body = (await res.json()) as Resp;
  const rows = body.data.matchups
    .map((m) => ({ opponentGodId: idByName(body.meta.names[m.opponent] ?? '') ?? '', opponentRole: m.opponentRole ?? null, games: m.games, winRate: m.winRate, delta: m.delta }))
    .filter((m) => m.opponentGodId);
  return { baseline: body.data.baseline, rows };
}

export function fetchLiveMatchups(godName: string, role: RoleId, idByName: (n: string) => string | undefined, rank: Rank = 'master'): Promise<LiveMatchups> {
  const key = `${godName}|${role}|${rank}`;
  if (!cache.has(key)) {
    const p = Promise.all([one(godName, role, 'best', idByName, rank), one(godName, role, 'worst', idByName, rank)]).then(([b, w]) => ({
      baseline: b.baseline,
      best: b.rows.filter((m) => m.delta > 0),
      worst: w.rows.filter((m) => m.delta < 0),
    }));
    p.catch(() => cache.delete(key));
    cache.set(key, p);
  }
  return cache.get(key)!;
}

export type LiveMatchupState = { status: 'loading' } | { status: 'ready'; data: LiveMatchups } | { status: 'error' };

export function useLiveMatchups(godName: string | undefined, role: RoleId, idByName: (n: string) => string | undefined): LiveMatchupState {
  const rank = useRank();
  const [state, setState] = useState<LiveMatchupState>({ status: 'loading' });
  useEffect(() => {
    if (!godName) return;
    let alive = true;
    setState({ status: 'loading' });
    fetchLiveMatchups(godName, role, idByName, rank).then((data) => alive && setState({ status: 'ready', data }), () => alive && setState({ status: 'error' }));
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [godName, role, rank]);
  return state;
}

/** How god A (in role A) did against god B in ranked games; null if they never met often enough to report. */
export async function fetchHeadToHead(aName: string, aRole: RoleId, bName: string, rank: Rank = 'master'): Promise<{ games: number; winRate: number; delta: number; baseline: number } | null> {
  const q = new URLSearchParams({ rank, role: aRole, window: '30d', opponent: bName, limit: '1', minGames: '0', order: 'most-played' });
  const res = await fetch(`${SMITEBRAIN_API}/stats/gods/${encodeURIComponent(aName)}/matchups?${q}`, { headers: { Accept: 'application/json' } });
  if (!res.ok) throw new Error(`smitebrain answered ${res.status}`);
  const body = (await res.json()) as Resp;
  const bId = Object.entries(body.meta.names).find(([, n]) => n.toLowerCase() === bName.toLowerCase())?.[0];
  const row = body.data.matchups.find((m) => m.opponent === bId);
  return row ? { games: row.games, winRate: row.winRate, delta: row.delta, baseline: body.data.baseline.winRate } : null;
}
