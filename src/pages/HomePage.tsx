import { Link } from 'react-router-dom';
import { GodPortrait } from '../components/GodPortrait';
import { MetaStrip } from '../components/MetaStrip';
import { Movers } from '../components/Movers';
import { RandomGod } from '../components/RandomGod';
import { RosterBrowser } from '../components/RosterBrowser';
import { useData } from '../data/DataContext';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import { useFavorites, useRecent } from '../hooks/useStoredList';
import { godUrl } from '../lib/url';

function GodStrip({ title, ids, empty }: { title: string; ids: string[]; empty: string }) {
  const ds = useData();
  const gods = ids.map((id) => ds.god(id)).filter((g) => !!g);
  return (
    <section aria-labelledby={`strip-${title}`} className="min-w-0">
      <h2 id={`strip-${title}`} className="font-display text-xl font-bold">{title}</h2>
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
  useDocumentMeta('', 'Role viability per aspect, role-specific builds and counters for SMITE 2. Unofficial, free, no account.');
  const { favorites } = useFavorites();
  const { recent } = useRecent();

  return (
    <div className="space-y-14">
      <h1 className="sr-only">SmiteOracle: SMITE 2 roles, builds and counters</h1>
      <MetaStrip />
      <RandomGod />
      <Movers />
      {favorites.length || recent.length ? (
        <div className="grid gap-8 md:grid-cols-2">
          <GodStrip title="Favorites" ids={favorites} empty="Star a god to pin it here. Favorites stay in this browser." />
          <GodStrip title="Recently viewed" ids={recent} empty="Gods you open will appear here." />
        </div>
      ) : null}

      <section aria-labelledby="home-roster">
        <h2 id="home-roster" className="font-display text-2xl font-bold">Find a god</h2>
        <span className="ornament mb-2 mt-2" aria-hidden="true" />
        {!favorites.length && <p className="mb-4 text-fog">Tap the star on a god to pin it at the top of this page.</p>}
        <RosterBrowser headingId="home-roster" />
      </section>
    </div>
  );
}
