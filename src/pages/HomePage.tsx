import { Link } from 'react-router-dom';
import { GodPortrait } from '../components/GodPortrait';
import { RoleIcon } from '../components/RoleIcon';
import { RosterBrowser } from '../components/RosterBrowser';
import { TierBadge } from '../components/ui';
import { useData } from '../data/DataContext';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import { useFavorites, useRecent } from '../hooks/useStoredList';
import { aspectOnlyRoles } from '../lib/config';
import { godUrl } from '../lib/url';
import { titleCase } from '../lib/format';

function GodStrip({ title, ids, empty }: { title: string; ids: string[]; empty: string }) {
  const ds = useData();
  const gods = ids.map((id) => ds.god(id)).filter((g) => !!g);
  return (
    <section aria-labelledby={`strip-${title}`} className="min-w-0">
      <h2 id={`strip-${title}`} className="font-display text-xl">{title}</h2>
      {gods.length ? (
        <ul className="mt-3 flex gap-3 overflow-x-auto pb-2">
          {gods.map((g) => (
            <li key={g.id}>
              <Link to={godUrl(g.id)} className="flex w-20 flex-col items-center gap-1 rounded p-1 text-center hover:bg-slate">
                <GodPortrait god={g} size={52} />
                <span className="font-cond text-sm leading-tight text-mist">{g.name}</span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-2 text-[0.95rem] text-fog">{empty}</p>
      )}
    </section>
  );
}

export function HomePage() {
  const ds = useData();
  const { dataset } = ds;
  useDocumentMeta('', 'Role viability per aspect, role-specific builds and counters for SMITE 2. Unofficial, free, no account.');
  const { favorites } = useFavorites();
  const { recent } = useRecent();
  const unlocks = dataset.gods.flatMap((g) => aspectOnlyRoles(ds, g.id).map((u) => ({ god: g, ...u })));
  const recentBuilds = [...dataset.builds].sort((a, b) => b.lastUpdated.localeCompare(a.lastUpdated)).filter((b) => b.isRecommended).slice(0, 6);

  return (
    <div className="space-y-14">
      <section className="grid items-end gap-8 lg:grid-cols-[1.4fr_1fr]">
        <div>
          <h1 className="font-display text-5xl leading-[1.05] text-parchment sm:text-6xl lg:text-7xl">
            One god,<br />five roles,<br />every aspect.
          </h1>
          <p className="mt-5 max-w-xl text-lg leading-relaxed text-mist">
            Pick a god and see how it fares in Solo, Jungle, Mid, Carry and Support, with and without its aspects. Each setup gets its own build, ability order and counters.
          </p>
        </div>
        <dl className="grid grid-cols-3 gap-px overflow-hidden rounded-md border border-rim bg-rim text-center">
          {[
            [dataset.gods.length, 'playable gods'],
            [dataset.viability.length, 'role ratings'],
            [dataset.builds.length, 'builds'],
          ].map(([n, l]) => (
            <div key={l} className="bg-deep px-2 py-4">
              <dt className="label">{l}</dt>
              <dd className="num text-3xl text-gold-soft">{n}</dd>
            </div>
          ))}
          <div className="col-span-3 bg-deep px-4 py-3 text-left text-sm text-mist">
            Checked for <Link className="link" to="/patch-notes">{dataset.meta.currentPatch}, {dataset.meta.currentPatchName}</Link> ({dataset.meta.currentPatchDate}).
            Ratings are editorial drafts; no win rates are shown until a permitted statistics source exists.
          </div>
        </dl>
      </section>

      <div className="grid gap-8 md:grid-cols-2">
        <GodStrip title="Favorites" ids={favorites} empty="Star a god to pin it here. Favorites stay in this browser." />
        <GodStrip title="Recently viewed" ids={recent} empty="Gods you open will appear here." />
      </div>

      {unlocks.length > 0 && (
        <section aria-labelledby="unlocks">
          <h2 id="unlocks" className="font-display text-2xl">Roles unlocked by an aspect</h2>
          <p className="mt-1 max-w-2xl text-mist">These gods are not viable in the role without their aspect, but become a real option with it.</p>
          <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {unlocks.map((u) => (
              <li key={`${u.god.id}-${u.aspectId}-${u.roleId}`}>
                <Link to={godUrl(u.god.id, { aspect: u.aspectId, role: u.roleId })} className="panel flex items-center gap-3 p-3 hover:border-rim-strong">
                  <GodPortrait god={u.god} size={44} />
                  <span className="min-w-0 flex-1">
                    <span className="block font-display text-lg leading-tight">{u.god.name}</span>
                    <span className="block truncate font-cond text-ichor">{ds.aspect(u.god.id, u.aspectId)?.name}</span>
                  </span>
                  <span className="flex items-center gap-1.5 text-mist"><RoleIcon role={u.roleId} size={16} />{titleCase(u.roleId)}</span>
                  <TierBadge tier={u.tier} size="sm" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section aria-labelledby="recent-builds">
        <div className="flex items-baseline justify-between gap-4">
          <h2 id="recent-builds" className="font-display text-2xl">Recently updated builds</h2>
          <Link to="/builds" className="link font-cond">All builds</Link>
        </div>
        <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {recentBuilds.map((b) => {
            const g = ds.god(b.godId)!;
            const asp = b.aspectId === 'none' ? 'No Aspect' : ds.aspect(b.godId, b.aspectId)?.name;
            return (
              <li key={b.id}>
                <Link to={godUrl(b.godId, { aspect: b.aspectId, role: b.roleId, tab: 'builds' })} className="panel flex items-center gap-3 p-3 hover:border-rim-strong">
                  <GodPortrait god={g} size={44} />
                  <span className="min-w-0 flex-1">
                    <span className="block font-display text-lg leading-tight">{g.name}</span>
                    <span className="block truncate font-cond text-mist">{asp}, {titleCase(b.roleId)}: {b.name}</span>
                  </span>
                  <span className="font-cond text-sm text-fog">{b.lastUpdated}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      <section aria-labelledby="home-roster">
        <h2 id="home-roster" className="mb-4 font-display text-2xl">Find a god</h2>
        <RosterBrowser headingId="home-roster" />
      </section>
    </div>
  );
}
