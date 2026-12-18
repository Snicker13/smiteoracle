import { useCallback, useEffect, useState } from 'react';
import { FAVORITES_KEY, RECENT_KEY, readList, writeList } from '../lib/storage';

const EVENT = 'smiteforge:storage';

function useStoredList(key: string) {
  const [list, setList] = useState<string[]>(() => readList(key));
  useEffect(() => {
    const sync = () => setList(readList(key));
    window.addEventListener(EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, [key]);
  const update = useCallback(
    (fn: (l: string[]) => string[]) => {
      const next = fn(readList(key));
      writeList(key, next);
      setList(next);
      window.dispatchEvent(new Event(EVENT));
    },
    [key],
  );
  return [list, update] as const;
}

export function useFavorites() {
  const [favorites, update] = useStoredList(FAVORITES_KEY);
  const toggle = useCallback(
    (id: string) => update((l) => (l.includes(id) ? l.filter((x) => x !== id) : [id, ...l])),
    [update],
  );
  return { favorites, toggle, isFavorite: (id: string) => favorites.includes(id) };
}

export function useRecent() {
  const [recent, update] = useStoredList(RECENT_KEY);
  const push = useCallback((id: string) => update((l) => [id, ...l.filter((x) => x !== id)].slice(0, 8)), [update]);
  return { recent, push };
}
