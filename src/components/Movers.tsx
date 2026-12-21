import { Link } from 'react-router-dom';
import { useRank } from '../hooks/useRank';
import { useData } from '../data/DataContext';
import { usePlayed } from '../data/played';
import { ROLE_COLOR } from '../lib/roleStyle';
import { godUrl } from '../lib/url';
import type { RoleId } from '../types/data';
import type { PlayedTrend } from '../types/played';
import { GodPortrait } from './GodPortrait';
import { RoleIcon } from './RoleIcon';
import { TrendBadge, trendDelta } from './Trend';

const ROLES: { id: RoleId; name: string }[] = [
  { id: 'solo', name: 'Solo' }, { id: 'jungle', name: 'Jungle' }, { id: 'mid', name: 'Mid' }, { id: 'carry', name: 'Carry' }, { id: 'support', name: 'Support' },
];

interface Row { godId: string; d: number; trend: PlayedTrend; winRate: number; games: number }

function List({ title, rows, role, tone }: { title: string; rows: Row[]; role: RoleId; tone: string }) {
  const ds = useData();
  return (
    <div>
      <h4 className={`px-1.5 font-cond text-[0.95rem] font-semibold ${tone}`}>{title}</h4>
      {rows.length ? (
        <ol>
          {rows.map((x) => {
            const g = ds.god(x.godId);
            if (!g) return null;
            return (
              <li key={x.godId}>
                <Link to={godUrl(g.id, { role })} className="flex items-center gap-2.5 rounded px-1.5 py-1.5 hover:bg-slate/60" title={`${g.name}: ${(x.winRate * 100).toFixed(1)}% win rate over ${x.games.toLocaleString('en-US')} games in the last 30 days`}>
                  <GodPortrait god={g} size={32} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold text-parchment">{g.name}</span>
                    <span className="num block text-sm">
                      <span className={x.winRate >= 0.5 ? 'text-good' : 'text-bad'}>{(x.winRate * 100).toFixed(1)}%</span>
                      <span className="text-fog"> win rate</span>
                    </span>
                  </span>
                  <TrendBadge trend={x.trend} className="text-[0.95rem]" />
                </Link>
              </li>
            );
          })}
        </ol>
      ) : <p className="px-1.5 py-2 text-sm text-fog">No god with enough games.</p>}
    </div>
  );
}

/** Per role: the 3 gods whose win rate rose most and the 3 that fell most this week, with their current win rate. */
export function Movers() {
  const played = usePlayed();
  const rank = useRank();
  if (played.status !== 'ready') return null;
  const data = played.data;
  if (rank === 'demigod') {
    return (
      <section aria-labelledby="movers">
        <h2 id="movers" className="font-display text-3xl font-bold">Biggest movers this week</h2>
        <span className="ornament mt-2" aria-hidden="true" />
        <p className="mt-3 text-mist">Weekly changes are only worked out for Master+: Demigod alone has too few games per week for the numbers to mean much. Switch to Master+ to see them.</p>
      </section>
    );
  }

  return (
    <section aria-labelledby="movers">
      <h2 id="movers" className="font-display text-3xl font-bold">Biggest movers this week</h2>
      <span className="ornament mt-2" aria-hidden="true" />
      <p className="mt-2 text-mist">
        The arrow is the change in win rate: last 7 days against the 7 days before, in points. The percentage is the god&apos;s win rate in that role over the last 30 days, so a god can fall and still be strong. Only gods with 100+ games in both weeks.
      </p>
      <ul className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {ROLES.map((r) => {
          const rows: Row[] = Object.entries(data.gods).flatMap(([godId, g]) => {
            const rr = g.roles[r.id];
            const d = trendDelta(rr?.trend);
            return rr && rr.trend && d != null ? [{ godId, d, trend: rr.trend, winRate: rr.winRate, games: rr.games }] : [];
          });
          const up = rows.filter((x) => x.d >= 0.5).sort((a, b) => b.d - a.d).slice(0, 3);
          const down = rows.filter((x) => x.d <= -0.5).sort((a, b) => a.d - b.d).slice(0, 3);
          return (
            <li key={r.id} className="panel overflow-hidden" style={{ ['--role' as string]: ROLE_COLOR[r.id] }}>
              <h3 className="flex items-center gap-2.5 border-b-[1.5px] px-4 py-2.5" style={{ borderColor: 'var(--role)', background: 'linear-gradient(90deg, color-mix(in srgb, var(--role) 20%, transparent), transparent)' }}>
                <RoleIcon role={r.id} size={26} />
                <span className="font-display text-lg font-bold text-parchment">{r.name}</span>
              </h3>
              <div className="space-y-2 px-2 py-2">
                <List title="Rising" rows={up} role={r.id} tone="text-good" />
                <List title="Falling" rows={down} role={r.id} tone="text-bad" />
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
