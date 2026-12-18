import { useState } from 'react';
import { useData } from '../data/DataContext';
import { usePlayed } from '../data/played';
import { titleCase } from '../lib/format';
import type { RoleId } from '../types/data';
import type { PlayedItem, PlayedMatchup, PlayedRate, PlayedRef, PlayedRole, PlayedSlot, PlayedSource, PlayedStarterBuild } from '../types/played';
import { GodPortrait } from './GodPortrait';
import { ItemIcon } from './ItemIcon';
import { Chip } from './ui';

export const LOW_SAMPLE = 100;
export const MIN_WIN_RATE = 0.5; // builds below this are hidden unless the viewer switches the filter off
const winning = <T extends { winRate: number }>(list: T[] | undefined) => (list ?? []).filter((x) => x.winRate >= MIN_WIN_RATE);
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

function RefIcon({ r, size = 44, showName = true }: { r: PlayedRef; size?: number; showName?: boolean }) {
  const ds = useData();
  const item = r.itemId ? ds.item(r.itemId) : undefined;
  return item ? <ItemIcon item={item} size={size} showName={showName} /> : <span className="flex h-11 min-w-20 items-center justify-center rounded border border-rim px-1 text-center text-xs text-mist">{r.name}</span>;
}

function SlotRow({ slots }: { slots: PlayedSlot[] }) {
  return (
    <ol className="mt-2 flex flex-wrap gap-x-5 gap-y-4">
      {slots.map((slot) => {
        const [main, ...alts] = slot.picks;
        return (
          <li key={slot.position} className="flex w-28 flex-col items-center gap-1 text-center">
            <span className="num text-xs text-gold-soft">Item {slot.position}</span>
            <RefIcon r={main} />
            <span className="num text-xs text-mist" title={`${main.count} of ${slot.of} builds had ${main.name} in slot ${slot.position}`}>{main.count} of {slot.of}</span>
            {alts.length > 0 && <span className="text-[0.7rem] leading-tight text-fog">or {alts.map((a) => `${a.name} (${a.count})`).join(', ')}</span>}
          </li>
        );
      })}
    </ol>
  );
}

function StarterBuildView({ sb, tier, onlyWinning }: { sb: PlayedStarterBuild; tier: Tier; onlyWinning: boolean }) {
  const paths = onlyWinning ? winning(sb.paths) : sb.paths ?? [];
  const [pi, setPi] = useState(0);
  const path = paths.length > 1 || (paths.length === 1 && onlyWinning && (sb.paths?.length ?? 0) > 1) ? paths[Math.min(pi, paths.length - 1)] : undefined;
  return (
    <div className="space-y-4">
      <p className="num text-sm text-mist">
        {sb.builds} recent {tier === 'top' ? 'Demigod' : 'Master and above'} builds started with {sb.starter.name}, {pct(sb.winRate)} won.{' '}
        {sb.builds < 15 && <Chip tone="warn" title="Fewer than 15 builds: a rough hint only">Few builds</Chip>}
      </p>
      {paths.length > 1 && (
        <div>
          <h4 className="label" id="path-pick">Build paths</h4>
          <div role="radiogroup" aria-labelledby="path-pick" className="mt-2 flex flex-wrap gap-2">
            {paths.map((p, i) => {
              const on = p === path;
              return (
                <button key={p.first.name} type="button" role="radio" aria-checked={on} onClick={() => setPi(i)}
                  className={`flex items-center gap-2 rounded border px-3 py-1.5 text-left text-sm transition-colors ${on ? 'border-ichor bg-ichor/10 text-parchment' : 'border-rim text-mist hover:border-rim-strong hover:text-parchment'}`}>
                  <span className="font-cond text-[1rem]">{p.first.name} first</span>
                  <span className="num text-xs text-fog">{p.builds} games · {pct(p.winRate)} won</span>
                </button>
              );
            })}
          </div>
        </div>
      )}
      <div>
        <h4 className="label">{path ? `Build order: ${path.first.name} first (${path.builds} games)` : 'Build order'}</h4>
        <SlotRow slots={path ? path.slots : sb.slots} />
      </div>
      {sb.relics.length > 0 && (
        <div>
          <h4 className="label">Relics with this starter</h4>
          <ul className="mt-2 flex flex-wrap gap-4">
            {sb.relics.map((r) => (
              <li key={r.name} className="flex flex-col items-center gap-1">
                <RefIcon r={r} />
                <span className="num text-xs text-mist">{r.count} of {sb.builds}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

type Tier = 'top' | 'all';

/** Pick a rank and a starter and see the build that players who started with it went on to make. */
function StarterPicker({ role }: { role: PlayedRole }) {
  const [onlyWinning, setOnlyWinning] = useState(true);
  const f = (l: PlayedStarterBuild[] | undefined) => (onlyWinning ? winning(l) : l ?? []);
  const top = f(role.starterBuildsTop);
  const all = f(role.starterBuilds);
  const [tierChoice, setTier] = useState<Tier | null>(null);
  const [sel, setSel] = useState(0);
  if (!role.starterBuilds?.length && !role.starterBuildsTop?.length) return null;
  const tier: Tier = tierChoice ?? (top.length ? 'top' : 'all');
  const list = tier === 'top' ? top : all;
  const cur = list.length ? list[Math.min(sel, list.length - 1)] : undefined;
  const pill = (on: boolean) => `flex items-center gap-2 rounded border px-3 py-2 text-left transition-colors ${on ? 'border-gold bg-gold/10 text-gold-soft' : 'border-rim text-mist hover:border-rim-strong hover:text-parchment'}`;
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h4 className="label" id="rank-pick">Players</h4>
          <div role="radiogroup" aria-labelledby="rank-pick" className="mt-2 flex flex-wrap gap-2">
            {([['top', 'Demigod only', 'top rank, 5000+ SR', top.length > 0], ['all', 'Master and above', '4400+ SR', all.length > 0]] as const).map(([id, label, hint, ok]) => (
              <button key={id} type="button" role="radio" aria-checked={tier === id} disabled={!ok} onClick={() => { setTier(id); setSel(0); }} className={`${pill(tier === id)} disabled:cursor-not-allowed disabled:opacity-40`}>
                <span className="font-cond text-[1.05rem]">{label}</span>
                <span className="text-xs text-fog">{ok ? hint : onlyWinning ? 'none at 50%+' : 'no builds'}</span>
              </button>
            ))}
          </div>
        </div>
        <label className="flex cursor-pointer items-center gap-2 text-sm text-mist">
          <input type="checkbox" checked={onlyWinning} onChange={(e) => { setOnlyWinning(e.target.checked); setTier(null); setSel(0); }} className="h-4 w-4 accent-[var(--color-gold)]" />
          Only builds with 50%+ win rate
        </label>
      </div>
      {list.length ? (
        <>
          <div>
            <h4 className="label" id="starter-pick">Choose your starter</h4>
            <div role="radiogroup" aria-labelledby="starter-pick" className="mt-2 flex flex-wrap gap-2">
              {list.map((sb, i) => {
                const on = sb === cur;
                return (
                  <button key={sb.starter.name} type="button" role="radio" aria-checked={on} onClick={() => setSel(i)} className={pill(on)}>
                    <span className="font-cond text-[1.05rem]">{sb.starter.name}</span>
                    <span className="num text-xs text-fog">{sb.builds} builds · {pct(sb.winRate)} won</span>
                  </button>
                );
              })}
            </div>
          </div>
          {cur && <StarterBuildView key={`${tier}-${cur.starter.name}-${onlyWinning}`} sb={cur} tier={tier} onlyWinning={onlyWinning} />}
        </>
      ) : (
        <p className="text-mist">No starter reached a 50% win rate in these games. Untick “Only builds with 50%+ win rate” to see all builds.</p>
      )}
    </div>
  );
}

/** Small summary for the overview sidebar: the most common top-rank build. */
export function TopPlayedBuild({ godId, roleId, onOpen }: { godId: string; roleId: RoleId; onOpen: () => void }) {
  const { played, role } = useRole(godId, roleId);
  if (played.status !== 'ready' || !role) return null;
  const topWin = winning(role.starterBuildsTop);
  const allWin = winning(role.starterBuilds);
  const isTop = topWin.length > 0;
  const sb = isTop ? topWin[0] : allWin[0];
  if (!sb) return <p className="text-mist">No ranked build reached a 50% win rate. <button type="button" onClick={onOpen} className="link font-cond">See all builds</button></p>;
  const best = sb.paths?.filter((p) => p.winRate >= MIN_WIN_RATE)[0];
  return (
    <div>
      <p className="label">Most played {isTop ? 'Demigod' : 'Master+'} build with 50%+ win rate ({best ? `${best.builds} games, ${pct(best.winRate)} won` : `${sb.builds} games, ${pct(sb.winRate)} won`})</p>
      <div className="mt-3 flex flex-wrap gap-2">
        {[sb.starter, ...(best ? best.slots : sb.slots).map((x) => x.picks[0])].map((r) => <RefIcon key={r.name} r={r} size={40} showName={false} />)}
      </div>
      <button type="button" onClick={onOpen} className="link mt-3 font-cond">Other starters and full build</button>
    </div>
  );
}

/** True when real player builds exist for this god and role (used to fold away editorial builds). */
export function useHasPlayedBuilds(godId: string, roleId: RoleId) {
  const { role } = useRole(godId, roleId);
  return Boolean(role?.starterBuilds?.length || role?.starterBuildsTop?.length);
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
      <StarterPicker key={`${godId}-${roleId}`} role={role} />
      {role.starterBuilds?.length ? (
        <p className="text-xs text-fog">
          Each item slot shows the most common item there among builds with that starter, skipping items already listed. Slot order is the order items sit in the inventory, which normally follows the buying order.
        </p>
      ) : null}
      <details className="group">
        <summary className="cursor-pointer font-cond text-mist hover:text-parchment">All {titleCase(roleId)} games: most-built items</summary>
        <div className="mt-4 space-y-5">
          <ItemRow title="Starter" items={role.starters.slice(0, 3)} />
          <ItemRow title="Relics" items={role.relics.slice(0, 4)} />
          <ItemRow title="Most-built items, most popular first" items={role.core.slice(0, 10)} />
          <p className="text-xs text-fog">Percentages: share of games that built the item, then the win rate in those games. Popularity is not purchase order.</p>
        </div>
      </details>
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
