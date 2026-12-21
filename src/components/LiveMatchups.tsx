import { useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useData } from '../data/DataContext';
import { titleCase } from '../lib/format';
import { useLiveMatchups, type LiveMatchup } from '../lib/matchupApi';
import { godUrl } from '../lib/url';
import type { RoleId } from '../types/data';
import { GodPortrait } from './GodPortrait';
import { Chip } from './ui';

const pct = (n: number) => `${(n * 100).toFixed(1)}%`;

function useMatchups(godId: string, roleId: RoleId) {
  const ds = useData();
  const byName = useMemo(() => new Map(ds.dataset.gods.map((g) => [g.name.toLowerCase(), g.id])), [ds]);
  const idByName = useCallback((n: string) => byName.get(n.toLowerCase()), [byName]);
  return useLiveMatchups(ds.god(godId)?.name, roleId, idByName);
}

function Row({ m, roleId }: { m: LiveMatchup; roleId: RoleId }) {
  const ds = useData();
  const g = ds.god(m.opponentGodId);
  if (!g) return null;
  return (
    <li className="flex items-center gap-3">
      <GodPortrait god={g} size={32} />
      <Link to={godUrl(g.id, { role: m.opponentRole ?? undefined })} className="min-w-0 flex-1 hover:text-gold-soft">
        {g.name}{m.opponentRole && <span className="text-fog"> ({titleCase(m.opponentRole)})</span>}
      </Link>
      <span className="num text-sm text-mist" title={`${pct(m.winRate)} win rate as ${roleId} against ${g.name}, ${m.games} games`}>{pct(m.winRate)}</span>
      <span className={`num w-14 text-right text-sm ${m.delta >= 0 ? 'text-good' : 'text-bad'}`}>{m.delta >= 0 ? '+' : ''}{(m.delta * 100).toFixed(1)}</span>
      <span className="num w-10 text-right text-xs text-fog">{m.games}</span>
    </li>
  );
}

/** Overview box: the three opponents this god does worst against in this role. */
export function WatchOutFor({ godId, roleId }: { godId: string; roleId: RoleId }) {
  const st = useMatchups(godId, roleId);
  if (st.status === 'loading') return <p className="mt-2 text-fog">Loading ranked matchups…</p>;
  if (st.status === 'error') return <p className="mt-2 text-mist">Ranked matchups could not be loaded.</p>;
  const worst = st.data.worst.slice(0, 3);
  return worst.length ? (
    <ul className="mt-2 space-y-2">{worst.map((m) => <Row key={m.opponentGodId} m={m} roleId={roleId} />)}</ul>
  ) : (
    <p className="mt-2 text-mist">No opponent clearly beats this god in ranked {roleId} games.</p>
  );
}

/** Matchups tab: best and worst opponents in this role, with win rate, change vs usual and games. */
export function LiveMatchupPanel({ godId, roleId }: { godId: string; roleId: RoleId }) {
  const st = useMatchups(godId, roleId);
  return (
    <section className="panel space-y-4 p-5" aria-label="Ranked matchups">
      <div className="flex flex-wrap items-center gap-3">
        <h3 className="font-display text-xl">Ranked matchups</h3>
        <Chip tone="good">Match data</Chip>
      </div>
      {st.status === 'loading' && <p className="text-fog">Loading ranked matchups…</p>}
      {st.status === 'error' && <p className="text-mist">Ranked matchups could not be loaded right now.</p>}
      {st.status === 'ready' && (
        <>
          <p className="num text-sm text-mist">Usual win rate as {titleCase(roleId)}: {pct(st.data.baseline.winRate)} over {st.data.baseline.games.toLocaleString('en-US')} games. Columns: win rate against that god, change vs usual, games.</p>
          <div className="grid gap-6 md:grid-cols-2">
            <div>
              <h4 className="font-display text-lg text-good">Strong against</h4>
              {st.data.best.length ? <ul className="mt-2 space-y-2">{st.data.best.map((m) => <Row key={m.opponentGodId} m={m} roleId={roleId} />)}</ul> : <p className="mt-2 text-fog">No clear favourable matchup.</p>}
            </div>
            <div>
              <h4 className="font-display text-lg text-bad">Weak against</h4>
              {st.data.worst.length ? <ul className="mt-2 space-y-2">{st.data.worst.map((m) => <Row key={m.opponentGodId} m={m} roleId={roleId} />)}</ul> : <p className="mt-2 text-fog">No clear unfavourable matchup.</p>}
            </div>
          </div>
          <p className="text-xs text-fog">
            Ranked Conquest, Master and above, last 30 days, at least 20 games per pair; sorted so that small samples rank lower. Stats by <a className="link" href="https://smitebrain.com" target="_blank" rel="noreferrer">smitebrain</a>, loaded live.
          </p>
        </>
      )}
    </section>
  );
}

/** One line under the god's name: the three opponents this god beats most in this role. */
export function StrongAgainst({ godId, roleId }: { godId: string; roleId: RoleId }) {
  const ds = useData();
  const st = useMatchups(godId, roleId);
  if (st.status !== 'ready') return null;
  const best = st.data.best.slice(0, 3);
  if (!best.length) return null;
  return (
    <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[0.95rem]" aria-label="Strong against">
      <span className="font-cond text-good">Strong against</span>
      {best.map((m) => {
        const g = ds.god(m.opponentGodId);
        if (!g) return null;
        return (
          <Link
            key={m.opponentGodId}
            to={godUrl(g.id, { role: m.opponentRole ?? undefined })}
            className="inline-flex items-center gap-1.5 rounded-full border border-rim bg-abyss/60 py-0.5 pl-0.5 pr-2.5 hover:border-gold"
            title={`${pct(m.winRate)} win rate against ${g.name}${m.opponentRole ? ` (${titleCase(m.opponentRole)})` : ''} over ${m.games} games, ${(m.delta * 100).toFixed(1)} points above usual`}
          >
            <GodPortrait god={g} size={24} />
            <span className="text-parchment">{g.name}</span>
            <span className="num text-sm text-good">{pct(m.winRate)}</span>
          </Link>
        );
      })}
    </p>
  );
}
