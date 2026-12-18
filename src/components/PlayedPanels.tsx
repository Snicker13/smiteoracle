import { useData } from '../data/DataContext';
import { usePlayed } from '../data/played';
import { titleCase } from '../lib/format';
import type { RoleId } from '../types/data';
import type { PlayedItem, PlayedMatchup, PlayedRate, PlayedRole, PlayedSource } from '../types/played';
import { GodPortrait } from './GodPortrait';
import { ItemIcon } from './ItemIcon';
import { Chip } from './ui';

export const LOW_SAMPLE = 100;
const pct = (n: number, digits = 0) => `${(n * 100).toFixed(digits)}%`;
const fmtDate = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
const rangeTitle = (r: PlayedRate) => `${pct(r.winRate, 1)} win rate over ${r.games.toLocaleString()} games (likely range ${pct(r.lo, 1)}–${pct(r.hi, 1)})`;

export function windowLabel(s: PlayedSource) {
  const patches = s.patches.map((p) => p.toUpperCase());
  return `ranked Conquest, ${s.rankLabel}, last 30 days (${patches.length > 1 ? `${patches[0]}–${patches[patches.length - 1]}` : patches[0]})`;
}

export function SmitebrainCredit({ source }: { source: PlayedSource }) {
  return (
    <p className="text-xs text-fog">
      Stats by{' '}
      <a className="link" href={source.url} target="_blank" rel="noreferrer">smitebrain</a>
      , {windowLabel(source)}. Updated {fmtDate(source.computedAt)}.
    </p>
  );
}

function SampleChip({ r }: { r: PlayedRate }) {
  return r.games < LOW_SAMPLE ? <Chip tone="warn" title="Fewer than 100 games: treat the numbers as a rough hint">Small sample</Chip> : null;
}

function ItemCell({ it }: { it: PlayedItem }) {
  const ds = useData();
  const item = it.itemId ? ds.item(it.itemId) : undefined;
  const note = `${pct(it.useRate)} · ${pct(it.winRate)} WR`;
  return (
    <li className="flex flex-col items-center gap-1" title={`${it.name}: built in ${pct(it.useRate)} of games. ${rangeTitle(it)}`}>
      {item ? <ItemIcon item={item} size={44} showName /> : <span className="flex h-11 w-24 items-center justify-center rounded border border-rim px-1 text-center text-xs text-mist">{it.name}</span>}
      <span className="num text-xs text-mist">{note}</span>
    </li>
  );
}

function ItemRow({ title, items }: { title: string; items: PlayedItem[] }) {
  if (!items.length) return null;
  return (
    <div>
      <h4 className="label">{title}</h4>
      <ul className="mt-2 flex flex-wrap gap-4">{items.map((it) => <ItemCell key={it.name} it={it} />)}</ul>
    </div>
  );
}

function useRole(godId: string, roleId: RoleId) {
  const played = usePlayed();
  const god = played.status === 'ready' ? played.data.gods[godId] : undefined;
  const role = god?.roles[roleId];
  return { played, god, role, source: played.status === 'ready' ? played.data.source : undefined };
}

/** One line for the overview: how the god actually does in this role at high rank. */
export function PlayedSummary({ godId, roleId }: { godId: string; roleId: RoleId }) {
  const ds = useData();
  const { played, role, source } = useRole(godId, roleId);
  if (played.status === 'loading') return <p className="label text-fog">Loading ranked stats…</p>;
  if (!source) return <p className="label">Win rate, pick rate, sample size: <span className="text-fog">could not load ranked stats</span></p>;
  const name = ds.god(godId)?.name ?? godId;
  return (
    <div className="space-y-1">
      {role ? (
        <p className="num text-sm text-parchment" title={rangeTitle(role)}>
          <span className="label">Ranked: </span>
          {pct(role.winRate, 1)} win rate as {titleCase(roleId)} over {role.games.toLocaleString()} games; {pct(role.share)} of {name}&apos;s games are in this role.{' '}
          <SampleChip r={role} />
        </p>
      ) : (
        <p className="text-sm text-mist">
          <span className="label">Ranked: </span>Fewer than 15 games as {titleCase(roleId)} at this rank in the last 30 days. Players rarely pick {name} here.
        </p>
      )}
      <SmitebrainCredit source={source} />
    </div>
  );
}

function aspectLine(r: PlayedRole) {
  return r.aspects.filter((a) => a.useRate >= 0.01).map((a) => `${a.name} ${pct(a.useRate)}`).join(', ');
}

/** The items high-rank players really build in this role, by popularity. */
export function PlayedBuild({ godId, roleId }: { godId: string; roleId: RoleId }) {
  const ds = useData();
  const { played, role, source } = useRole(godId, roleId);
  const name = ds.god(godId)?.name ?? godId;
  if (played.status === 'loading') return <section className="panel p-5 text-fog">Loading what ranked players build…</section>;
  if (!source) return null;
  if (!role)
    return (
      <section className="panel p-5" aria-label="Played build">
        <h3 className="font-display text-xl">What ranked players build</h3>
        <p className="mt-2 text-mist">Too few {titleCase(roleId)} games with {name} at {source.rankLabel.toLowerCase()} in the last 30 days to show a played build.</p>
        <div className="mt-3"><SmitebrainCredit source={source} /></div>
      </section>
    );
  return (
    <section className="panel space-y-5 p-5" aria-label="Played build">
      <div className="flex flex-wrap items-center gap-3">
        <h3 className="font-display text-xl">What ranked players build</h3>
        <Chip tone="good">Match data</Chip>
        <SampleChip r={role} />
      </div>
      <p className="num text-sm text-mist" title={rangeTitle(role)}>
        {role.games.toLocaleString()} {titleCase(roleId)} games, {pct(role.winRate, 1)} win rate. All aspects together: {aspectLine(role) || 'No Aspect'}.
      </p>
      <ItemRow title="Starter" items={role.starters.slice(0, 3)} />
      <ItemRow title="Relics" items={role.relics.slice(0, 4)} />
      <ItemRow title="Most-built items, most popular first" items={role.core.slice(0, 10)} />
      <p className="text-xs text-fog">Percentages: share of games that built the item, then the win rate in those games. Popularity is not purchase order.</p>
      <SmitebrainCredit source={source} />
    </section>
  );
}

function MatchupList({ title, list, tone }: { title: string; list: PlayedMatchup[]; tone: string }) {
  const ds = useData();
  if (!list.length) return null;
  return (
    <div>
      <h4 className={`font-display text-lg ${tone}`}>{title}</h4>
      <ul className="mt-2 space-y-2">
        {list.map((m) => {
          const opp = ds.god(m.opponentGodId);
          if (!opp) return null;
          return (
            <li key={`${m.opponentGodId}-${m.opponentRole}`} className="flex items-center gap-3" title={rangeTitle(m)}>
              <GodPortrait god={opp} size={32} />
              <span className="min-w-0 flex-1">{opp.name}{m.opponentRole && <span className="text-fog"> ({titleCase(m.opponentRole)})</span>}</span>
              <span className="num text-sm text-mist">{pct(m.winRate, 1)} · {m.games} games</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** Real ranked results against the gods this one meets most often. */
export function PlayedMatchups({ godId, roleId }: { godId: string; roleId: RoleId }) {
  const { role, source } = useRole(godId, roleId);
  if (!source || !role || !role.matchups.length) return null;
  const sorted = [...role.matchups].sort((a, b) => b.delta - a.delta);
  return (
    <section className="panel space-y-4 p-5" aria-label="Ranked matchups">
      <div className="flex flex-wrap items-center gap-3">
        <h3 className="font-display text-xl">Ranked results against common opponents</h3>
        <Chip tone="good">Match data</Chip>
      </div>
      <div className="grid gap-6 sm:grid-cols-2">
        <MatchupList title="Does better than usual against" list={sorted.filter((m) => m.delta > 0)} tone="text-good" />
        <MatchupList title="Does worse than usual against" list={sorted.filter((m) => m.delta <= 0).reverse()} tone="text-bad" />
      </div>
      <p className="text-xs text-fog">Only the opponents met most often are listed, so samples are small. Compare with the role win rate, not 50%.</p>
      <SmitebrainCredit source={source} />
    </section>
  );
}
