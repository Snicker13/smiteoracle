import { Link, useSearchParams } from 'react-router-dom';
import { RankToggle } from '../components/RankToggle';
import { useRank } from '../hooks/useRank';
import { GodPortrait } from '../components/GodPortrait';
import { TrendBadge } from '../components/Trend';
import { RoleIcon } from '../components/RoleIcon';
import { EditorialChip, PageHeader, TierBadge } from '../components/ui';
import { useData } from '../data/DataContext';
import { usePlayed } from '../data/played';
import { SmitebrainCredit } from '../components/PlayedPanels';
import { MIN_ROLE_GAMES, rankRole } from '../lib/rankedTiers';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import { ROLE_ORDER, TIER_LABEL, titleCase } from '../lib/format';
import { godUrl } from '../lib/url';
import type { RoleId, Tier } from '../types/data';
import { NO_ASPECT } from '../types/data';

const SHOWN: Tier[] = ['S', 'A', 'B', 'C', 'D'];
type AspectFilter = 'all' | 'none' | 'with';
type Source = 'ranked' | 'editorial';

export default function TierListPage() {
  const rank = useRank();
  const ds = useData();
  const [params, setParams] = useSearchParams();
  const role = ROLE_ORDER.includes(params.get('role') as RoleId) ? (params.get('role') as RoleId) : 'solo';
  const af = (['none', 'with'].includes(params.get('aspect') ?? '') ? params.get('aspect') : 'all') as AspectFilter;
  const source: Source = params.get('source') === 'editorial' ? 'editorial' : 'ranked';
  useDocumentMeta(`${titleCase(role)} tier list`, `SMITE 2 ${role} tier list from ranked games, with an editorial list as an alternative.`);
  const set = (p: { role?: RoleId; aspect?: AspectFilter; source?: Source }) => setParams({ role: p.role ?? role, aspect: p.aspect ?? af, source: p.source ?? source }, { replace: true });
  const played = usePlayed();

  const entries = ds.dataset.viability.filter(
    (v) => v.roleId === role && SHOWN.includes(v.tier) && (af === 'all' || (af === 'none' ? v.aspectId === NO_ASPECT : v.aspectId !== NO_ASPECT)),
  );
  const rated = new Set(ds.dataset.viability.map((v) => v.godId)).size;

  return (
    <>
      <PageHeader
        title="Tier lists"
        intro={source === 'ranked'
          ? `Calculated from ranked Conquest games at ${rank === 'demigod' ? 'Demigod rank only' : 'Master rank and above'} over the last 30 days. Every god with enough games in a role is ranked; tiers are given by position within the role.`
          : `Editorial ratings for ${rated} of ${ds.dataset.gods.length} gods, patch ${ds.dataset.meta.currentPatch}, from reading the kits. Each aspect is rated as its own configuration.`}
      >
        {source === 'ranked' && <RankToggle />}
      </PageHeader>
      <div className="mb-6 flex flex-wrap items-center gap-4">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Role">
          {ds.dataset.roles.map((r) => (
            <button key={r.id} type="button" aria-pressed={role === r.id} onClick={() => set({ role: r.id })} className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-cond ${role === r.id ? 'border-gold-dim bg-gold/10 text-gold-soft' : 'border-rim text-mist'}`}>
              <RoleIcon role={r.id} size={15} /> {r.name}
            </button>
          ))}
        </div>
        <div className="flex gap-1 rounded-full border border-rim p-0.5" role="group" aria-label="Source">
          {([['ranked', 'Ranked data'], ['editorial', 'Editorial']] as const).map(([id, label]) => (
            <button key={id} type="button" aria-pressed={source === id} onClick={() => set({ source: id })} className={`rounded-full px-3 py-0.5 font-cond ${source === id ? 'bg-gold/15 text-gold-soft' : 'text-mist'}`}>{label}</button>
          ))}
        </div>
        {source === 'editorial' && <label className="flex items-center gap-2">
          <span className="label">Configurations</span>
          <select value={af} onChange={(e) => set({ aspect: e.target.value as AspectFilter })} className="rounded border border-rim bg-deep px-2 py-1">
            <option value="all">All</option>
            <option value="none">No Aspect only</option>
            <option value="with">With aspect only</option>
          </select>
        </label>}
        {source === 'editorial' && <EditorialChip confidence="low" />}
      </div>
      {source === 'ranked' ? <RankedTiers role={role} played={played} /> : <>
      <div className="space-y-3">
        {SHOWN.map((t) => {
          const rows = entries.filter((e) => e.tier === t);
          return (
            <section key={t} aria-label={`${t} tier`} className="grid gap-3 rounded-md border border-rim bg-deep/60 p-3 sm:grid-cols-[6rem_1fr]">
              <div className="flex items-center gap-3 sm:flex-col sm:items-start">
                <TierBadge tier={t} size="lg" />
                <span className="label">{TIER_LABEL[t]}</span>
              </div>
              {rows.length ? (
                <ul className="grid gap-2 md:grid-cols-2 xl:grid-cols-3">
                  {rows.map((v) => {
                    const g = ds.god(v.godId)!;
                    const asp = v.aspectId === NO_ASPECT ? null : ds.aspect(v.godId, v.aspectId)?.name;
                    return (
                      <li key={`${v.godId}-${v.aspectId}`}>
                        <Link to={godUrl(v.godId, { aspect: v.aspectId, role })} className="panel flex gap-3 p-3 hover:border-rim-strong">
                          <GodPortrait god={g} size={44} />
                          <span className="min-w-0">
                            <span className="block font-display text-lg leading-tight">{g.name}</span>
                            <span className={`block font-cond ${asp ? 'text-ichor' : 'text-fog'}`}>{asp ?? 'No Aspect'}</span>
                            <span className="mt-1 line-clamp-2 block text-sm text-mist">{v.explanation}</span>
                          </span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <p className="self-center text-fog">None rated {t} in this view.</p>
              )}
            </section>
          );
        })}
      </div>
      <p className="mt-6 text-sm text-fog">Applies to patch {ds.dataset.meta.currentPatch}. Editorial ratings come from reading kits and aspects, not from match results.</p>
      </>}
    </>
  );
}

function RankedTiers({ role, played }: { role: RoleId; played: ReturnType<typeof usePlayed> }) {
  const ds = useData();
  if (played.status === 'loading') return <p className="text-fog">Loading ranked stats…</p>;
  if (played.status === 'error') return <p className="text-mist">Ranked stats could not be loaded. Switch to Editorial to see SmiteOracle&apos;s own ratings.</p>;
  const { entries, roleAvg, unranked } = rankRole(played.data, role);
  return (
    <>
      <div className="space-y-3">
        {SHOWN.map((t) => {
          const rows = entries.filter((e) => e.tier === t);
          return (
            <section key={t} aria-label={`${t} tier`} className="grid gap-3 rounded-md border border-rim bg-deep/60 p-3 sm:grid-cols-[6rem_1fr]">
              <div className="flex items-center gap-3 sm:flex-col sm:items-start">
                <TierBadge tier={t} size="lg" />
                <span className="label">{TIER_LABEL[t]}</span>
              </div>
              {rows.length ? (
                <ul className="grid grid-cols-3 gap-1.5 sm:grid-cols-2 sm:gap-2 xl:grid-cols-3">
                  {rows.map((e) => {
                    const g = ds.god(e.godId);
                    if (!g) return null;
                    const trend = played.data.gods[e.godId]?.roles[role]?.trend;
                    return (
                      <li key={e.godId}>
                        <Link to={godUrl(e.godId, { role, tab: 'builds' })} className="panel flex h-full flex-col items-center gap-1 px-1.5 py-2 text-center hover:border-rim-strong sm:flex-row sm:gap-3 sm:p-3 sm:text-left">
                          <GodPortrait god={g} size={44} />
                          <span className="w-full min-w-0">
                            <span className="block truncate font-display text-[0.85rem] leading-tight sm:text-lg">{g.name}</span>
                            <span className="num flex flex-wrap items-center justify-center gap-x-1.5 text-sm text-mist sm:justify-start">
                              <span>{(e.winRate * 100).toFixed(1)}%<span className="hidden sm:inline"> win rate</span></span>
                              <span className="hidden sm:inline">· {e.games.toLocaleString('en-US')} games</span>
                              <TrendBadge trend={trend} />
                            </span>
                            {e.niche && <span className="mt-0.5 inline-block font-cond text-sm text-gold-soft" title={`Only ${Math.round(e.share * 100)}% of this god's games are in this role: likely a few specialists. Capped at B.`}>Niche<span className="hidden sm:inline"> pick ({Math.round(e.share * 100)}% of games)</span></span>}
                          </span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <p className="self-center text-fog">No god in this tier.</p>
              )}
            </section>
          );
        })}
      </div>
      <div className="mt-6 space-y-2 text-sm text-fog">
        <p>
          How it works: each god&apos;s win rate in this role is adjusted for sample size (gods with few games are pulled toward the role average of {(roleAvg * 100).toFixed(1)}%), then ranked. Top 10% are S, the next 20% A, the next 30% B, the next 25% C, the rest D. A role that makes up under 10% of a god's games is a niche pick (probably a few specialists) and goes no higher than B. All aspects are counted together.
          {unranked.length > 0 && ` ${unranked.length} gods with fewer than ${MIN_ROLE_GAMES} games in this role are not ranked.`}
        </p>
        <SmitebrainCredit source={played.data.source} />
      </div>
    </>
  );
}
