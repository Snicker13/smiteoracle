import { Link, useSearchParams } from 'react-router-dom';
import { RankToggle } from './RankToggle';
import { useData } from '../data/DataContext';
import { usePlayed } from '../data/played';
import { rankRole } from '../lib/rankedTiers';
import { ROLE_COLOR } from '../lib/roleStyle';
import { godUrl } from '../lib/url';
import type { RoleId } from '../types/data';
import { GodPortrait } from './GodPortrait';
import { RoleIcon } from './RoleIcon';
import { TrendBadge } from './Trend';
import { tierTextClass } from './ui';

const ROLES: { id: RoleId; name: string }[] = [
  { id: 'solo', name: 'Solo' }, { id: 'jungle', name: 'Jungle' }, { id: 'mid', name: 'Mid' }, { id: 'carry', name: 'Carry' }, { id: 'support', name: 'Support' },
];

/** Top of the home page: one card per role. The role button opens that role's tier list; below it, the top 3 picks. */
export function RolePicks() {
  const ds = useData();
  const played = usePlayed();
  const data = played.status === 'ready' ? played.data : null;
  const [params, setParams] = useSearchParams();

  /** Selects the role in "Find a god" below and scrolls down to it. */
  const openRole = (role: RoleId) => {
    const p = new URLSearchParams(params);
    p.set('role', role);
    setParams(p, { replace: true });
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    requestAnimationFrame(() => document.getElementById('home-roster')?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' }));
  };

  return (
    <section aria-labelledby="pick-role">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="pick-role" className="font-display text-3xl font-bold sm:text-4xl">Pick your role</h2>
          <span className="ornament mt-2" aria-hidden="true" />
        </div>
        <RankToggle />
      </div>
      <p className="mt-2 text-mist">Press a role to see all its gods in Find a god below. Under each role: its top 3 picks right now.</p>

      <ul className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {ROLES.map((r) => {
          const top = data ? rankRole(data, r.id).entries.filter((e) => !e.niche).slice(0, 3) : [];
          return (
            <li key={r.id} className="panel flex flex-col overflow-hidden" style={{ ['--role' as string]: ROLE_COLOR[r.id] }}>
              <button
                type="button"
                onClick={() => openRole(r.id)}
                aria-label={`${r.name}: all ${r.name} gods`}
                className="group flex w-full items-center gap-3 border-b-[1.5px] px-4 py-3 text-left transition-colors hover:bg-slate/70"
                style={{ borderColor: 'var(--role)', background: 'linear-gradient(90deg, color-mix(in srgb, var(--role) 20%, transparent), transparent)' }}
              >
                <RoleIcon role={r.id} size={34} />
                <span className="flex-1">
                  <span className="block font-display text-xl font-bold text-parchment">{r.name}</span>
                  <span className="block font-cond text-sm text-mist group-hover:text-gold-soft">All {r.name} gods</span>
                </span>
                <span aria-hidden="true" className="font-cond text-xl text-mist group-hover:text-gold-soft">›</span>
              </button>
              <ol className="flex-1 divide-y divide-rim/60 px-2 py-1" aria-label={`Top 3 ${r.name} picks`}>
                {played.status === 'loading' && [0, 1, 2].map((i) => <li key={i} className="my-2 h-10 animate-pulse rounded bg-slate/60" />)}
                {top.map((e, i) => {
                  const g = ds.god(e.godId);
                  if (!g) return null;
                  return (
                    <li key={e.godId}>
                      <Link to={godUrl(g.id, { role: r.id })} className="flex items-center gap-2.5 rounded px-1.5 py-2 hover:bg-slate/60">
                        <span className="num w-3 text-sm text-fog">{i + 1}</span>
                        <GodPortrait god={g} size={36} />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-semibold text-parchment">{g.name}</span>
                          <span className="num flex items-center gap-1.5 text-sm">
                            <span className={e.winRate >= 0.5 ? 'text-good' : 'text-bad'}>{(e.winRate * 100).toFixed(1)}%</span>
                            <TrendBadge trend={data?.gods[e.godId]?.roles[r.id]?.trend} className="text-xs" />
                          </span>
                        </span>
                        <span className={`font-display text-xl font-bold ${tierTextClass(e.tier)}`}>{e.tier}</span>
                      </Link>
                    </li>
                  );
                })}
                {played.status === 'error' && <li className="px-1.5 py-2 text-sm text-mist">Ranked data could not be loaded.</li>}
              </ol>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
