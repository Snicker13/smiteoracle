import { Search } from 'lucide-react';
import { useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useData } from '../data/DataContext';
import { useFavorites } from '../hooks/useStoredList';
import { DEFAULT_FILTERS, filterRoster, type RosterFilters, type WinRateOf } from '../lib/roster';
import { usePlayed } from '../data/played';
import { rankRole } from '../lib/rankedTiers';
import { ROLE_ORDER } from '../lib/format';
import type { RoleId } from '../types/data';
import { GodCard } from './GodCard';
import { RoleIcon } from './RoleIcon';

function readFilters(p: URLSearchParams): RosterFilters {
  const role = p.get('role');
  return {
    q: p.get('q') ?? '',
    role: ROLE_ORDER.includes(role as RoleId) ? (role as RoleId) : 'all',
    damage: (['physical', 'magical'].includes(p.get('damage') ?? '') ? p.get('damage') : 'all') as RosterFilters['damage'],
    range: (['melee', 'ranged'].includes(p.get('range') ?? '') ? p.get('range') : 'all') as RosterFilters['range'],
    includeAspects: p.get('aspects') !== '0',
    includeOffMeta: p.get('offmeta') === '1',
    sort: (['az', 'za', 'newest'].includes(p.get('sort') ?? '') ? p.get('sort') : 'winrate') as RosterFilters['sort'],
    favoritesOnly: p.get('fav') === '1',
  };
}

const segBtn = (active: boolean) =>
  `inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-cond text-[0.95rem] transition-colors ${
    active ? 'border-gold-dim bg-gold/10 text-gold-soft' : 'border-rim text-mist hover:text-parchment'
  }`;

export function RosterBrowser({ autoFocus = false, headingId }: { autoFocus?: boolean; headingId?: string }) {
  const ds = useData();
  const [params, setParams] = useSearchParams();
  const { favorites } = useFavorites();
  const f = readFilters(params);
  const played = usePlayed();
  // Sort key: the tier list's adjusted win rate (small samples pulled toward the role average), so a
  // god with a few lucky games does not jump to the top. Cards still show the real win rate.
  const winRateOf = useMemo<WinRateOf | undefined>(() => {
    if (played.status !== 'ready') return undefined;
    const score = new Map<string, number>();
    for (const r of ROLE_ORDER) for (const e of rankRole(played.data, r).entries) score.set(`${e.godId}:${r}`, e.niche ? e.score - 1 : e.score); // niche picks after regular ones
    return (godId, role) => {
      const g = played.data.gods[godId];
      if (!g) return undefined;
      // With all roles, use the god's most-played role: the one shown on its card.
      const r = role === 'all' ? (Object.entries(g.roles).sort((a, b) => b[1]!.games - a[1]!.games)[0]?.[0] as RoleId | undefined) : role;
      return r ? score.get(`${godId}:${r}`) : undefined;
    };
  }, [played]);
  const rows = useMemo(() => filterRoster(ds, f, favorites, winRateOf), [ds, params, favorites, winRateOf]);

  const set = (patch: Partial<RosterFilters>) => {
    const next = { ...f, ...patch };
    const p = new URLSearchParams();
    if (next.q) p.set('q', next.q);
    if (next.role !== 'all') p.set('role', next.role);
    if (next.damage !== 'all') p.set('damage', next.damage);
    if (next.range !== 'all') p.set('range', next.range);
    if (!next.includeAspects) p.set('aspects', '0');
    if (next.includeOffMeta) p.set('offmeta', '1');
    if (next.sort !== DEFAULT_FILTERS.sort) p.set('sort', next.sort);
    if (next.favoritesOnly) p.set('fav', '1');
    setParams(p, { replace: true });
  };

  return (
    <section aria-labelledby={headingId}>
      <div className="panel space-y-4 p-4">
        <label className="relative block">
          <span className="sr-only">Search gods</span>
          <Search size={20} aria-hidden="true" className="absolute left-3 top-1/2 -translate-y-1/2 text-fog" />
          <input
            type="search"
            autoFocus={autoFocus}
            value={f.q}
            onChange={(e) => set({ q: e.target.value })}
            placeholder="Search by god, title or pantheon"
            className="w-full rounded-md border border-rim bg-abyss/70 py-3 pl-11 pr-4 text-lg text-parchment placeholder:text-fog focus:border-gold-dim focus:outline-none"
          />
        </label>
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter by role">
          <button type="button" className={segBtn(f.role === 'all')} aria-pressed={f.role === 'all'} onClick={() => set({ role: 'all' })}>
            All roles
          </button>
          {ds.dataset.roles.map((r) => (
            <button key={r.id} type="button" className={segBtn(f.role === r.id)} aria-pressed={f.role === r.id} onClick={() => set({ role: r.id })}>
              <RoleIcon role={r.id} size={15} /> {r.name}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-3 text-sm">
          <label className="flex items-center gap-2">
            <span className="label">Damage</span>
            <select value={f.damage} onChange={(e) => set({ damage: e.target.value as RosterFilters['damage'] })} className="rounded border border-rim bg-deep px-2 py-1 text-parchment">
              <option value="all">Any</option>
              <option value="physical">Physical</option>
              <option value="magical">Magical</option>
            </select>
          </label>
          <label className="flex items-center gap-2">
            <span className="label">Range</span>
            <select value={f.range} onChange={(e) => set({ range: e.target.value as RosterFilters['range'] })} className="rounded border border-rim bg-deep px-2 py-1 text-parchment">
              <option value="all">Any</option>
              <option value="melee">Melee</option>
              <option value="ranged">Ranged</option>
            </select>
          </label>
          <label className="flex items-center gap-2">
            <span className="label">Sort</span>
            <select value={f.sort} onChange={(e) => set({ sort: e.target.value as RosterFilters['sort'] })} className="rounded border border-rim bg-deep px-2 py-1 text-parchment">
              <option value="winrate">Highest win rate</option>
              <option value="az">A to Z</option>
              <option value="za">Z to A</option>
              <option value="newest">Newest release</option>
            </select>
          </label>
          <label className="flex items-center gap-2 text-mist">
            <input type="checkbox" checked={f.includeAspects} onChange={(e) => set({ includeAspects: e.target.checked })} className="accent-[#d4af6a]" />
            Count aspect-only roles
          </label>
          <label className="flex items-center gap-2 text-mist">
            <input type="checkbox" checked={f.includeOffMeta} onChange={(e) => set({ includeOffMeta: e.target.checked })} className="accent-[#d4af6a]" />
            Include off-meta (D)
          </label>
          <label className="flex items-center gap-2 text-mist">
            <input type="checkbox" checked={f.favoritesOnly} onChange={(e) => set({ favoritesOnly: e.target.checked })} className="accent-[#d4af6a]" />
            Favorites only
          </label>
        </div>
        <p className="text-[0.85rem] text-fog">
          Damage type is the god's basic-attack type on the wiki. In SMITE 2 any god can buy Strength or Intelligence items, so a strict scaling filter would be misleading.
        </p>
      </div>
      <p className="label mt-5" aria-live="polite">
        {rows.length} of {ds.dataset.gods.length} gods
        {f.role !== 'all' && '. Role matches use the wiki role plus editorial ratings.'}
      </p>
      {rows.length ? (
        <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
          {rows.map(({ god, match }) => (
            <li key={god.id}><GodCard god={god} match={match} role={f.role} /></li>
          ))}
        </ul>
      ) : (
        <p className="mt-6 text-mist">No gods match these filters. Clear the search or switch to All roles.</p>
      )}
    </section>
  );
}
