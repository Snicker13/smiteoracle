import { Link } from 'react-router-dom';
import { useData } from '../data/DataContext';
import { usePlayed } from '../data/played';
import { titleCase } from '../lib/format';
import { godUrl } from '../lib/url';
import type { RoleId } from '../types/data';
import { GodPortrait } from './GodPortrait';
import { RoleIcon } from './RoleIcon';
import { TrendBadge, trendDelta } from './Trend';

/** Gods whose win rate in a role changed most this week (both weeks with enough games). */
export function Movers() {
  const ds = useData();
  const played = usePlayed();
  if (played.status !== 'ready') return null;
  const rows = Object.entries(played.data.gods).flatMap(([godId, g]) =>
    Object.entries(g.roles).map(([role, r]) => ({ godId, role: role as RoleId, trend: r!.trend, d: trendDelta(r!.trend) })),
  ).filter((x): x is typeof x & { d: number } => x.d != null);
  if (rows.length < 6) return null;
  const up = [...rows].sort((a, b) => b.d - a.d).slice(0, 5);
  const down = [...rows].sort((a, b) => a.d - b.d).slice(0, 5);

  const List = ({ title, items }: { title: string; items: typeof rows }) => (
    <div className="min-w-0">
      <h3 className="mb-2 font-cond text-[1.05rem] font-semibold text-parchment">{title}</h3>
      <ol className="space-y-1">
        {items.map((x) => {
          const g = ds.god(x.godId);
          if (!g) return null;
          return (
            <li key={`${x.godId}-${x.role}`}>
              <Link to={godUrl(g.id, { role: x.role, tab: 'builds' })} className="flex items-center gap-2.5 rounded px-1.5 py-1 hover:bg-slate/60">
                <GodPortrait god={g} size={32} />
                <span className="min-w-0 flex-1 truncate font-semibold text-parchment">{g.name}</span>
                <span className="flex items-center gap-1 font-cond text-sm text-mist"><RoleIcon role={x.role} size={15} />{titleCase(x.role)}</span>
                <span className="num w-16 text-right text-[0.95rem]"><TrendBadge trend={x.trend} /></span>
              </Link>
            </li>
          );
        })}
      </ol>
    </div>
  );

  return (
    <section aria-labelledby="movers" className="panel p-4 sm:p-5">
      <h2 id="movers" className="font-display text-2xl font-bold">Biggest movers this week</h2>
      <span className="ornament mt-2" aria-hidden="true" />
      <p className="mt-2 text-sm text-mist">Win rate of the last 7 days against the 7 days before, in points. Only gods with 100+ games in both weeks.</p>
      <div className="mt-4 grid gap-6 md:grid-cols-2">
        <List title="Rising" items={up} />
        <List title="Falling" items={down} />
      </div>
    </section>
  );
}
