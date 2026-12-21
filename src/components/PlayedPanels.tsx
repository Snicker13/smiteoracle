import { setRank, useRank } from '../hooks/useRank';
import { useState, createContext, useContext } from 'react';
import { imageUrl } from '../lib/assets';
import { useData } from '../data/DataContext';
import { usePlayedGod } from '../data/played';
import { titleCase } from '../lib/format';
import { adviceFor, evidenceFor, slotHint } from '../lib/itemAdvice';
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

const DAY = 86_400_000;
const daysOld = (iso: string) => Math.floor((Date.now() - new Date(iso).getTime()) / DAY);
/** Ranked data older than 2 days means the daily refresh stopped. */
export const isStale = (iso: string) => !Number.isNaN(new Date(iso).getTime()) && daysOld(iso) >= 2;

export function SmitebrainCredit({ source }: { source: PlayedSource }) {
  return (
    <p className="text-xs text-fog">
      Stats by{' '}
      <a className="link" href={source.url} target="_blank" rel="noreferrer">smitebrain</a>
      , {windowLabel(source)}. Updated {fmtDate(source.computedAt)}.
      {isStale(source.computedAt) && <span className="ml-1 text-gold-soft">The daily refresh has not run for {daysOld(source.computedAt)} days, so these numbers may be out of date.</span>}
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
  const st = usePlayedGod(godId);
  const played = st.status === 'ready' ? ({ status: 'ready', data: st.data } as const) : st.status === 'error' ? ({ status: 'error' } as const) : ({ status: 'loading' } as const);
  const god = st.status === 'ready' ? st.god ?? undefined : undefined;
  const role = god?.roles[roleId];
  return { played, god, role, source: st.status === 'ready' ? st.data.source : undefined };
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

/** One card per item slot: 2-3 options and when to take each. */
function SlotOptions({ slots, groupMag }: { slots: PlayedSlot[]; groupMag?: number | null }) {
  return (
    <ol className="grid gap-3 md:grid-cols-2">
      {slots.map((slot) => {
        const options = slot.picks.filter((p, i) => i === 0 || p.count >= 2).slice(0, 3);
        const hint = options.length > 1 ? slotHint(options) : null;
        return (
          <li key={slot.position} className="rounded border border-rim p-3" aria-label={`Item ${slot.position}`}>
            <div className="flex items-baseline justify-between gap-2">
              <h5 className="font-cond text-lg text-gold-soft">Item {slot.position}</h5>
              <span className="num text-xs text-fog">{slot.of} builds</span>
            </div>
            {hint && <p className="mt-1 text-sm text-parchment">{hint}</p>}
            <ul className="mt-2 space-y-3">
              {options.map((p, i) => {
                const ev = evidenceFor(p, groupMag);
                return (
                  <li key={p.name} className="flex gap-3">
                    <RefIcon r={p} size={40} showName={false} />
                    <div className="min-w-0">
                      <p className="font-cond text-[1.05rem] leading-tight">
                        {p.name} <span className="num text-xs text-fog">{i === 0 ? 'most picked, ' : ''}{p.count} of {slot.of}</span>
                      </p>
                      <p className="text-sm text-mist">{adviceFor(p)}</p>
                      {ev && <p className="text-xs text-fog">{ev}</p>}
                    </div>
                  </li>
                );
              })}
            </ul>
          </li>
        );
      })}
    </ol>
  );
}

/** Conquest starting gold, from the official SMITE 2 update notes (Closed Alpha 1: raised from 750 to 1250). */
export const STARTING_GOLD = 1250;

/** Exactly what to buy at the start for this god, role and starter: one list, real prices. */
export function startPurchase(opts: { starterCost: number; magical: boolean; roleId: RoleId; partId?: string; partCost?: number }) {
  const left = STARTING_GOLD - opts.starterCost;
  const usePart = Boolean(opts.partId) && !(opts.roleId === 'solo' || opts.roleId === 'support') && (opts.partCost ?? 9999) + 150 <= left;
  const items = usePart
    ? [opts.partId!, 'health-potion', 'health-potion', opts.magical ? 'mana-potion' : 'multi-potion']
    : ['health-chalice', opts.magical ? 'mana-potion' : 'multi-potion', 'multi-potion'];
  return { items, usePart };
}

/** What to buy at the start: starter, free relic and curio, then one exact purchase. */
function StartLoadout({ sb, godId, roleId }: { sb: PlayedStarterBuild; godId: string; roleId: RoleId }) {
  const ds = useData();
  const god = ds.god(godId);
  const starter = sb.starter.itemId ? ds.item(sb.starter.itemId) : undefined;
  const starterCost = starter?.cost ?? 600;
  const magical = god?.damageType === 'magical';
  const first = sb.slots[0]?.picks[0];
  const part = first?.parts?.map((p) => (p.itemId ? ds.item(p.itemId) : undefined)).find((it) => it && (it.cost ?? 9999) + 150 <= STARTING_GOLD - starterCost);
  const { items, usePart } = startPurchase({ starterCost, magical, roleId, partId: part?.id, partCost: part?.cost ?? undefined });
  const bought = items.map((id) => ds.item(id)).filter((x): x is NonNullable<typeof x> => Boolean(x));
  const total = starterCost + bought.reduce((a, i) => a + (i.cost ?? 0), 0);
  const counts = new Map<string, number>();
  for (const i of bought) counts.set(i.id, (counts.get(i.id) ?? 0) + 1);
  const why = usePart
    ? `${part!.name} is the first part of ${first!.name}, so your first item comes sooner. Two Health Potions and ${magical ? 'a Mana Potion' : 'a Multi Potion'} cover the first lane trades.`
    : `${titleCase(roleId)} lanes are long and full of poke: the Chalice heals like 3 Health Potions and refills every time you go back to base. ${magical ? 'Mana and Multi Potion' : 'Two Multi Potions'} on top.`;
  return (
    <section className="rounded border border-rim p-4" aria-label="Start of the game">
      <h4 className="font-cond text-lg text-gold-soft">Buy at start</h4>
      <ul className="mt-3 flex flex-wrap items-end gap-3" aria-label="Starting purchase">
        <li className="flex flex-col items-center gap-0.5"><RefIcon r={sb.starter} size={40} showName={false} /><span className="num text-xs text-mist">{sb.starter.name}</span></li>
        {sb.relics[0] && <li className="flex flex-col items-center gap-0.5"><RefIcon r={sb.relics[0]} size={40} showName={false} /><span className="num text-xs text-mist">{sb.relics[0].name}</span></li>}
        {sb.curios?.[0] && <li className="flex flex-col items-center gap-0.5"><RefIcon r={sb.curios[0]} size={40} showName={false} /><span className="num text-xs text-mist">{sb.curios[0].name}</span></li>}
        {[...counts.entries()].map(([id, n]) => {
          const it = ds.item(id)!;
          return (
            <li key={id} className="flex flex-col items-center gap-0.5">
              <ItemIcon item={it} size={40} />
              <span className="num text-xs text-mist">{n > 1 ? `${n}× ` : ''}{it.name}</span>
            </li>
          );
        })}
      </ul>
      <p className="num mt-2 text-sm text-parchment">Total {total} of {STARTING_GOLD} gold{STARTING_GOLD - total > 0 ? ` (${STARTING_GOLD - total} left toward your next part)` : ''}.</p>
      <p className="mt-1 text-sm text-mist">{why}</p>
      {(sb.relics.length > 1 || (sb.curios?.length ?? 0) > 1) && (
        <p className="mt-2 text-xs text-fog">
          Relic: {sb.relics[0]?.name} in {sb.relics[0]?.count} of {sb.builds} games{sb.relics[1] ? `, else ${sb.relics[1].name}` : ''}. Curio: {sb.curios?.[0]?.name ?? 'none recorded'}{sb.curios?.[0] ? ` in ${sb.curios[0].count} of ${sb.builds}` : ''}. Relics and curios are free.
        </p>
      )}
      <p className="mt-2 text-xs text-fog">Starter, relic and curio come from players&apos; games. The part and potions are SmiteOracle&apos;s pick for this god and role, priced with the {STARTING_GOLD} starting gold from the official update notes.</p>
    </section>
  );
}

/** Ability leveling from SmiteOracle's editorial build for this setup (match data has no skill order). */
export function SkillOrder({ godId, aspectId, roleId }: { godId: string; aspectId: string; roleId: RoleId }) {
  const ds = useData();
  const own = ds.builds(godId, aspectId, roleId)[0];
  const fallback = own ? undefined : ds.dataset.builds.find((b) => b.godId === godId && b.aspectId === aspectId) ?? ds.dataset.builds.find((b) => b.godId === godId);
  const b = own ?? fallback;
  const abil = ds.abilities(godId)?.abilities ?? [];
  const name = (slot: string) => abil.find((a) => a.slot === slot)?.name ?? `Ability ${slot}`;
  return (
    <section className="rounded border border-rim p-4" aria-label="Skill order">
      <h4 className="font-cond text-lg text-gold-soft">Skill order</h4>
      {b ? (
        <>
          <p className="mt-2 text-parchment">
            <span className="label">Levels 1–3: </span>
            <span className="num">{b.abilityOrder.firstLevels.map((s) => `${s} ${name(s)}`).join(' › ')}</span>
          </p>
          <p className="label mt-3">Then max in this order</p>
          <ol className="mt-1 space-y-1">
            {b.abilityOrder.priority.map((s, i) => (
              <li key={s} className="flex items-center gap-2 text-[0.95rem]">
                <span className="num w-5 text-fog">{i + 1}.</span>
                <span className="num rounded border border-rim px-1.5 text-gold-soft">{s}</span>
                <span className="text-mist">{name(s)}{s === '4' ? ' (whenever available)' : ''}</span>
              </li>
            ))}
          </ol>
          {b.abilityOrder.note && <p className="mt-2 text-sm text-fog">{b.abilityOrder.note}</p>}
          <p className="mt-3 text-xs text-fog">
            SmiteOracle&apos;s own recommendation from the kit; match data has no skill order.{fallback && ` Taken from the ${titleCase(fallback.roleId)} build, as this role has none of its own.`}
          </p>
        </>
      ) : (
        <p className="mt-2 text-mist">No skill order written for this god yet.</p>
      )}
    </section>
  );
}

/** Set by the Builds tab: turns a ranked build into a draft of the visitor's own build. */
export const CopyBuildContext = createContext<((draft: { starter: string | null; items: string[]; relic: string | null }) => void) | null>(null);

function StarterBuildView({ sb, tier, godId, aspectId, roleId }: { sb: PlayedStarterBuild; tier: Tier; godId: string; aspectId: string; roleId: RoleId }) {
  const copy = useContext(CopyBuildContext);
  const copyThis = () => {
    const items: string[] = [];
    for (const s of sb.slots) {
      const id = s.picks.find((p) => p.itemId && !items.includes(p.itemId))?.itemId;
      if (id) items.push(id);
      if (items.length === 5) break;
    }
    copy?.({ starter: sb.starter.itemId ?? null, items, relic: sb.relics[0]?.itemId ?? null });
  };
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <p className="num text-sm text-mist">
          {sb.builds} recent {tier === 'top' ? 'Demigod' : 'Master and above'} builds started with {sb.starter.name}, {pct(sb.winRate)} won.{' '}
          {sb.builds < 15 && <Chip tone="warn" title="Fewer than 15 builds: a rough hint only">Few builds</Chip>}
        </p>
        {copy && (
          <button type="button" onClick={copyThis} className="ml-auto rounded-[3px] border border-gold-dim px-3 py-1 font-cond text-gold-soft hover:border-gold hover:bg-gold/10">
            Copy to my builds
          </button>
        )}
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        <StartLoadout sb={sb} godId={godId} roleId={roleId} />
        <SkillOrder godId={godId} aspectId={aspectId} roleId={roleId} />
      </div>
      <div>
        <h4 className="label mb-2">Recommended items, slot by slot</h4>
        <SlotOptions slots={sb.slots} groupMag={sb.magEnemies} />
      </div>
    </div>
  );
}

type Tier = 'top' | 'all';

/** Small picture inside a button (no nested button, so not ItemIcon). */
function StarterIcon({ r }: { r: PlayedRef }) {
  const ds = useData();
  const it = r.itemId ? ds.item(r.itemId) : undefined;
  const src = it?.image ? imageUrl(it.image) : null;
  return src ? <img src={src} alt="" width={28} height={28} className="h-7 w-7 rounded" loading="lazy" /> : null;
}

/** Pick a rank and a starter and see the build that players who started with it went on to make. */
function StarterPicker({ role, godId, aspectId, roleId }: { role: PlayedRole; godId: string; aspectId: string; roleId: RoleId }) {
  const [onlyWinning, setOnlyWinning] = useState(true);
  const f = (l: PlayedStarterBuild[] | undefined) => (onlyWinning ? winning(l) : l ?? []);
  const top = f(role.starterBuildsTop);
  const all = f(role.starterBuilds);
  // Follows the rank chosen anywhere on the site; falls back to the other rank when this one has no builds.
  const rank = useRank();
  const [sel, setSel] = useState(0);
  if (!role.starterBuilds?.length && !role.starterBuildsTop?.length) return null;
  const wanted: Tier = rank === 'demigod' ? 'top' : 'all';
  const tier: Tier = (wanted === 'top' ? top : all).length ? wanted : wanted === 'top' ? 'all' : 'top';
  const list = tier === 'top' ? top : all;
  const cur = list.length ? list[Math.min(sel, list.length - 1)] : undefined;
  const pill = (on: boolean) => `flex items-center gap-2 rounded border px-3 py-2 text-left transition-colors ${on ? 'border-gold bg-gold/10 text-gold-soft' : 'border-rim text-mist hover:border-rim-strong hover:text-parchment'}`;
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h4 className="label" id="rank-pick">Players</h4>
          <div role="radiogroup" aria-labelledby="rank-pick" className="mt-2 flex flex-wrap gap-2">
            {([['all', 'Master and above', '4400+ SR', all.length > 0], ['top', 'Demigod only', 'top rank, 5000+ SR', top.length > 0]] as const).map(([id, label, hint, ok]) => (
              <button key={id} type="button" role="radio" aria-checked={tier === id} disabled={!ok} onClick={() => { setRank(id === 'top' ? 'demigod' : 'master'); setSel(0); }} className={`${pill(tier === id)} disabled:cursor-not-allowed disabled:opacity-40`}>
                <span className="font-cond text-[1.05rem]">{label}</span>
                <span className="text-xs text-fog">{ok ? hint : onlyWinning ? 'none at 50%+' : 'no builds'}</span>
              </button>
            ))}
          </div>
        </div>
        <label className="flex cursor-pointer items-center gap-2 text-sm text-mist">
          <input type="checkbox" checked={onlyWinning} onChange={(e) => { setOnlyWinning(e.target.checked); setSel(0); }} className="h-4 w-4 accent-[var(--color-gold)]" />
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
                    <StarterIcon r={sb.starter} />
                    <span className="font-cond text-[1.05rem]">{sb.starter.name}</span>
                    <span className="num text-xs text-fog">{sb.builds} builds · {pct(sb.winRate)} won</span>
                  </button>
                );
              })}
            </div>
          </div>
          {cur && <StarterBuildView key={`${tier}-${cur.starter.name}-${onlyWinning}`} sb={cur} tier={tier} godId={godId} aspectId={aspectId} roleId={roleId} />}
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
export function PlayedBuild({ godId, roleId, aspectId = 'none' }: { godId: string; roleId: RoleId; aspectId?: string }) {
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
      <StarterPicker key={`${godId}-${roleId}`} role={role} godId={godId} aspectId={aspectId} roleId={roleId} />
      {role.starterBuilds?.length ? (
        <p className="text-xs text-fog">
          Each slot lists the items players with this starter bought there most often (at least twice), with when to take which. The advice comes from what each item does; enemy-team numbers are shown only where the difference is clear. Slot order is inventory order, which normally follows the buying order.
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
