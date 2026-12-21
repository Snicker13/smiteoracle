import { useSyncExternalStore } from 'react';

/** Which players the ranked stats cover: Master and above (4400+ SR, includes Demigod) or Demigod only (5000+ SR). */
export type Rank = 'master' | 'demigod';
export const RANK_LABEL: Record<Rank, string> = { master: 'Master+', demigod: 'Demigod' };
export const RANK_HINT: Record<Rank, string> = { master: '4400+ SR', demigod: '5000+ SR' };

const KEY = 'smiteoracle:rank';
const EVENT = 'smiteoracle:rank';

function read(): Rank {
  try { return localStorage.getItem(KEY) === 'demigod' ? 'demigod' : 'master'; } catch { return 'master'; }
}

export function setRank(r: Rank) {
  try { localStorage.setItem(KEY, r); } catch { /* private mode: keep it for this page only */ }
  current = r;
  window.dispatchEvent(new Event(EVENT));
}

let current: Rank | null = null;
function subscribe(cb: () => void) {
  const on = () => { current = read(); cb(); };
  window.addEventListener(EVENT, on);
  window.addEventListener('storage', on);
  return () => { window.removeEventListener(EVENT, on); window.removeEventListener('storage', on); };
}
const snapshot = () => (current ??= read());

/** The rank chosen anywhere on the site; remembered in this browser. */
export function useRank(): Rank {
  return useSyncExternalStore(subscribe, snapshot, () => 'master');
}
