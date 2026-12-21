import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useData } from '../data/DataContext';
import { usePlayed } from '../data/played';
import { thumbUrl } from '../lib/assets';
import { rankRole } from '../lib/rankedTiers';
import { cardArtFile, ROLE_COLOR } from '../lib/roleStyle';
import { godUrl } from '../lib/url';
import type { God, RoleId } from '../types/data';
import { GodPortrait } from './GodPortrait';
import { SmitebrainCredit } from './PlayedPanels';
import { RoleIcon } from './RoleIcon';
import { TrendBadge } from './Trend';
import { tierTextClass } from './ui';

const ROLES: { id: RoleId; name: string }[] = [
  { id: 'solo', name: 'Solo' }, { id: 'jungle', name: 'Jungle' }, { id: 'mid', name: 'Mid' }, { id: 'carry', name: 'Carry' }, { id: 'support', name: 'Support' },
];

function Art({ god }: { god: God }) {
  const [failed, setFailed] = useState(false);
  const src = failed ? null : thumbUrl(cardArtFile(god.name), 400);
  return src
    ? <img src={src} alt="" onError={() => setFailed(true)} className="god-tile-art" />
    : <div className="grid h-full place-items-center bg-slate"><GodPortrait god={god} size={96} /></div>;
}

/** The top-ranked god in each role, from ranked games. The first thing on the home page. */
export function MetaStrip() {
  const ds = useData();
  const played = usePlayed();
  if (played.status === 'error') return null;
  const data = played.status === 'ready' ? played.data : null;

  return (
    <section aria-labelledby="meta-now">
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
        <div>
          <h2 id="meta-now" className="font-display text-3xl font-bold sm:text-4xl">Strongest god in each role</h2>
          <span className="ornament mt-2" aria-hidden="true" />
          <p className="mt-1 text-mist">Ranked Conquest, {data?.source.rankLabel ?? 'Master and above'}, last 30 days. Small samples are weighted down.</p>
        </div>
        <Link to="/tier-lists" className="link font-cond text-[1.05rem]">Full tier lists</Link>
      </div>

      <ol className="mt-5 grid snap-x snap-mandatory auto-cols-[68%] grid-flow-col gap-3 overflow-x-auto pb-2 sm:auto-cols-[40%] lg:grid-flow-row lg:grid-cols-5 lg:overflow-visible">
        {ROLES.map((r) => {
          const ranked = data ? rankRole(data, r.id).entries.filter((e) => !e.niche) : [];
          const top = ranked[0];
          const god = top ? ds.god(top.godId) : undefined;
          const next = ranked.slice(1, 4).map((e) => ds.god(e.godId)).filter((g): g is God => !!g);
          return (
            <li key={r.id} className="god-tile snap-start" style={{ ['--role' as string]: ROLE_COLOR[r.id] }}>
              <div className="god-tile-frame">
                {god ? <Art god={god} /> : <div className="h-full animate-pulse bg-slate" />}
                <div className="god-tile-shade" aria-hidden="true" />
                {god && <Link to={godUrl(god.id, { role: r.id, tab: 'builds' })} aria-label={`${god.name}, best ${r.name}`} className="absolute inset-0 z-[5]" />}
                <div className="absolute inset-x-0 top-0 flex items-center gap-2 border-[1.5px] px-3 py-1.5 shadow-[0_2px_10px_rgb(0_0_0/0.5)] backdrop-blur-sm" style={{ borderColor: 'var(--role)', background: 'linear-gradient(90deg, color-mix(in srgb, var(--role) 22%, rgb(6 19 29 / 0.88)), rgb(6 19 29 / 0.8))' }}>
                  <RoleIcon role={r.id} size={20} />
                  <span className="font-cond text-[1.1rem] font-semibold text-parchment">{r.name}</span>
                </div>
                {god && top && (
                  <div className="absolute inset-x-0 bottom-0 px-3 pb-3">
                    <p className="flex items-baseline gap-2">
                      <span className={`font-display text-3xl font-bold leading-none ${tierTextClass(top.tier)}`}>{top.tier}</span>
                      <span className="num text-2xl leading-none text-parchment">{(top.winRate * 100).toFixed(1)}%</span>
                    </p>
                    <h3 className="mt-1.5 font-display text-xl font-bold leading-tight">{god.name}</h3>
                    <p className="num flex items-center gap-2 text-sm text-mist">{top.games.toLocaleString('en-US')} games <TrendBadge trend={data?.gods[top.godId]?.roles[r.id]?.trend} /></p>
                    {next.length > 0 && (
                      <div className="relative z-10 mt-2 flex items-center gap-1.5">
                        <span className="font-cond text-xs text-fog">Next</span>
                        {next.map((g) => (
                          <Link key={g.id} to={godUrl(g.id, { role: r.id, tab: 'builds' })} title={g.name} aria-label={`${g.name}, ${r.name}`} className="rounded-full ring-1 ring-rim hover:ring-gold">
                            <GodPortrait god={g} size={26} />
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </li>
          );
        })}
      </ol>
      {data && <div className="mt-2"><SmitebrainCredit source={data.source} /></div>}
    </section>
  );
}
