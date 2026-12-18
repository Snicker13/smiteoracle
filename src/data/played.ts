import { useEffect, useState } from 'react';
import type { PlayedData } from '../types/played';

/** Played-build stats are about 1 MB, so they load as their own file, only on pages that show them. */
let cache: Promise<PlayedData> | null = null;
let override: PlayedData | null | undefined;

export function loadPlayed(): Promise<PlayedData> {
  if (override !== undefined) return override ? Promise.resolve(override) : Promise.reject(new Error('no played data'));
  cache ??= import('./played-builds.json').then((m) => (m.default ?? m) as unknown as PlayedData);
  return cache;
}

/** Tests can inject data (or null for "unavailable") instead of loading the real file. */
export function setPlayedForTests(d: PlayedData | null | undefined) {
  override = d;
  cache = null;
}

export type PlayedState = { status: 'loading' } | { status: 'ready'; data: PlayedData } | { status: 'error' };

export function usePlayed(): PlayedState {
  const [state, setState] = useState<PlayedState>({ status: 'loading' });
  useEffect(() => {
    let alive = true;
    loadPlayed().then(
      (data) => alive && setState({ status: 'ready', data }),
      () => alive && setState({ status: 'error' }),
    );
    return () => {
      alive = false;
    };
  }, []);
  return state;
}
