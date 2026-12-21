import { thumbUrl } from '../lib/assets';
import { RankToggle } from '../components/RankToggle';
import { cardArtFile } from '../lib/roleStyle';
import { Check, Columns2, ExternalLink, Link2, Package, Star, Swords, Users } from 'lucide-react';
import { useCallback, useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { BuildCard } from '../components/BuildCard';
import { GodPortrait } from '../components/GodPortrait';
import { LiveMatchupPanel, StrongAgainst, WatchOutFor } from '../components/LiveMatchups';
import { CopyBuildContext, PlayedBuild, PlayedSummary, TopPlayedBuild, useHasPlayedBuilds } from '../components/PlayedPanels';
import { ItemIcon } from '../components/ItemIcon';
import { RoleIcon } from '../components/RoleIcon';
import { TrendBadge } from '../components/Trend';
import { usePlayed } from '../data/played';
import { MyBuildsSection } from '../components/MyBuildsSection';
import { ITEM_SLOTS, newBuild, type UserBuild } from '../lib/myBuilds';
import { useRank } from '../hooks/useRank';
import { rankedTierOf } from '../lib/rankedTiers';
import { Chip, EditorialChip, InsufficientData, Notice, OutdatedChip, SourceChip, TierBadge, tierTextClass } from '../components/ui';
import { useData } from '../data/DataContext';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import { useFavorites, useRecent } from '../hooks/useStoredList';
import { aspectOptions, resolveConfig, roleCells } from '../lib/config';
import { CONTEXT_LABEL, MATCHUP_LABEL, TIER_LABEL, isViable, titleCase } from '../lib/format';
import { matchupsFor, sectionMatchups } from '../lib/matchups';
import { isOutdated } from '../lib/outdated';
import { encodeConfig, godUrl, type GodTab } from '../lib/url';
import { smitesourceUrl } from '../lib/external';
import type { Matchup, Profile, RoleId, Tier } from '../types/data';
import { NO_ASPECT } from '../types/data';
import { NotFoundPage } from './NotFoundPage';

const TABS: { id: GodTab; label: string }[] = [
  { id: 'builds', label: 'Builds' },
  { id: 'overview', label: 'Overview' },
  { id: 'matchups', label: 'Matchups' },
  { id: 'abilities', label: 'Abilities' },
];

/** Tier, ranked win rate and this week's trend for the chosen role, right under the god's name. */
function RankedSummary({ godId, roleId, roleName, tier: siteTier }: { godId: string; roleId: RoleId; roleName: string; tier: Tier }) {
  const played = usePlayed();
  const rank = useRank();
  const r = played.status === 'ready' ? played.data.gods[godId]?.roles[roleId] : undefined;
  // Demigod gets its own ranking; Master+ keeps the site's rating (ranked tiers with editorial fallbacks).
  const tier: Tier = rank === 'demigod' && played.status === 'ready' ? rankedTierOf(played.data, godId, roleId) ?? 'insufficient-data' : siteTier;
  return (
    <>
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2" aria-label={`${roleName} at a glance`}>
      <span className="flex items-center gap-2">
        <RoleIcon role={roleId} size={20} />
        <TierBadge tier={tier} showLabel />
      </span>
      {played.status === 'ready' && (r && r.games >= 50 ? (
        <span className="num flex flex-wrap items-center gap-x-3 text-[1.05rem] text-parchment">
          <span><span className={`text-xl font-semibold ${r.winRate >= 0.5 ? 'text-good' : 'text-bad'}`}>{(r.winRate * 100).toFixed(1)}%</span> win rate</span>
          <span className="text-mist">{r.games.toLocaleString('en-US')} games</span>
          <span className="text-mist">{Math.round(r.share * 100)}% of picks</span>
          <TrendBadge trend={r.trend} className="text-[1rem]" />
        </span>
      ) : <span className="font-cond text-mist">Rarely played as {roleName} at this rank</span>)}
      <RankToggle className="ml-auto" />
      </div>
      <StrongAgainst godId={godId} roleId={roleId} />
    </>
  );
}

/** Ranked use and win rate of one aspect choice in the chosen role, shown on the aspect button. */
function AspectStat({ godId, roleId, aspectId }: { godId: string; roleId: RoleId; aspectId: string }) {
  const played = usePlayed();
  if (played.status !== 'ready') return null;
  const a = played.data.gods[godId]?.roles[roleId]?.aspects.find((x) => x.aspectId === aspectId);
  if (!a || a.games < 20) return <span className="mt-0.5 block font-cond text-[0.78rem] text-fog">rarely played</span>;
  return (
    <span className="num mt-0.5 block text-[0.8rem] text-mist">
      {Math.round(a.useRate * 100)}% of games, <span className={a.winRate >= 0.5 ? 'text-good' : 'text-bad'}>{(a.winRate * 100).toFixed(1)}%</span> won
    </span>
  );
}

function GodHeaderArt({ name }: { name: string }) {
  const [failed, setFailed] = useState(false);
  const src = failed ? null : thumbUrl(cardArtFile(name), 400);
  if (!src) return null;
  const mask = 'radial-gradient(52% 64% at 58% 42%, #000 15%, transparent 68%)';
  return (
    <img
      src={src}
      alt=""
      aria-hidden="true"
      onError={() => setFailed(true)}
      className="pointer-events-none absolute -top-8 right-0 h-[270px] w-[min(58%,680px)] object-cover object-[50%_20%] opacity-60 max-sm:h-[260px] max-sm:w-[75%] max-sm:opacity-25"
      style={{ maskImage: mask, WebkitMaskImage: mask } as CSSProperties}
    />
  );
}

export function GodDetailPage() {
  const { godId = '' } = useParams();
  const ds = useData();
  const god = ds.god(godId);
  const [params, setParams] = useSearchParams();
  const { isFavorite, toggle } = useFavorites();
  const { push } = useRecent();
  const [linkCopied, setLinkCopied] = useState(false);
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  useEffect(() => {
    if (god) push(god.id);
  }, [god, push]);

  const cfg = god ? resolveConfig(ds, god.id, { aspect: params.get('aspect'), role: params.get('role') }) : null;
  const aspectName = !god || !cfg ? '' : cfg.aspectId === NO_ASPECT ? 'No Aspect' : ds.aspect(god.id, cfg.aspectId)?.name ?? '';
  const roleName = cfg ? ds.dataset.roles.find((r) => r.id === cfg.roleId)?.name ?? cfg.roleId : '';
  useDocumentMeta(
    god ? `${god.name} ${roleName} ${aspectName === 'No Aspect' ? '' : aspectName}`.trim() : 'God not found',
    god ? `${god.name} in SMITE 2: role viability, ${roleName} build, ability order and counters with ${aspectName}.` : undefined,
  );

  if (!god || !cfg) return <NotFoundPage message={`No god with the id "${godId}" is in the roster.`} />;

  const tabParam = params.get('tab') as GodTab | null;
  const tab: GodTab = TABS.some((t) => t.id === tabParam) ? tabParam! : 'builds';
  const mode = params.get('mode') ?? 'conquest';
  const cells = roleCells(ds, god.id, cfg.aspectId);
  const active = cells.find((c) => c.roleId === cfg.roleId)!;
  const options = aspectOptions(ds, god.id);
  const aspect = ds.aspect(god.id, cfg.aspectId);
  const shareUrl = typeof window !== 'undefined' ? window.location.href : '';

  const update = (next: { aspect?: string; role?: RoleId; tab?: GodTab }) => {
    const p = new URLSearchParams(params);
    const a = next.aspect ?? cfg.aspectId;
    // Keep the aspect in the link (also No Aspect) so a role switch stays on the setup you're viewing;
    // only links without an aspect pick the best setup for the role.
    if (a === NO_ASPECT && options.length <= 1) p.delete('aspect');
    else p.set('aspect', a);
    p.set('role', next.role ?? cfg.roleId);
    const t = next.tab ?? tab;
    if (t === 'builds') p.delete('tab');
    else p.set('tab', t);
    // Replace instead of push: Back (or the iPhone swipe) goes to the previous page, not the previous role or aspect.
    setParams(p, { replace: true });
  };

  // Switching the aspect keeps the role, and switching the role keeps the aspect.
  const changeAspect = (aspectId: string) => {
    if (aspectId !== cfg.aspectId) update({ aspect: aspectId });
  };
  const changeRole = (roleId: RoleId) => {
    if (roleId !== cfg.roleId) update({ role: roleId });
  };

  const onTabKey = (e: KeyboardEvent, i: number) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    const next = TABS[(i + (e.key === 'ArrowRight' ? 1 : TABS.length - 1)) % TABS.length];
    update({ tab: next.id });
    tabRefs.current[next.id]?.focus();
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setLinkCopied(true);
      window.setTimeout(() => setLinkCopied(false), 1600);
    } catch {
      /* clipboard unavailable: the address bar still has the link */
    }
  };

  const fav = isFavorite(god.id);

  return (
    <div className="relative">
      {/* God art behind the header, faded into the page like the in-game god screen. */}
      <GodHeaderArt name={god.name} />
      {/* Identity */}
      <header className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-5">
        <div className="flex min-w-0 flex-1 items-center gap-4 sm:gap-5">
        <GodPortrait god={god} size={104} className="max-sm:!h-20 max-sm:!w-20" />
        <div className="min-w-0 flex-1">
          <h1 className="font-display text-4xl leading-none sm:text-6xl">{god.name}</h1>
          <p className="mt-2 text-base text-mist sm:text-lg">
            {god.title ? `${god.title}, ` : ''}{god.pantheon} pantheon, {god.attackRange} {god.damageType}
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            <Chip title="Role listed on the SMITE 2 Wiki"><RoleIcon role={god.wikiRole} size={13} /> Wiki role: {titleCase(god.wikiRole)}</Chip>
            {god.specializations?.map((s) => <Chip key={s}>{s}</Chip>)}
            {god.sourceUrl && <a href={god.sourceUrl} target="_blank" rel="noreferrer" className="inline-flex"><SourceChip status={god.verification} /></a>}
          </div>
          <RankedSummary godId={god.id} roleId={cfg.roleId} roleName={roleName} tier={active.tier} />
        </div>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={() => toggle(god.id)} aria-pressed={fav} className="inline-flex items-center gap-1.5 rounded border border-trim bg-abyss/80 px-3 py-2 font-cond text-parchment backdrop-blur-sm hover:border-gold hover:text-gold-soft">
            <Star size={16} fill={fav ? 'currentColor' : 'none'} className={fav ? 'text-gold' : ''} /> {fav ? 'Favorite' : 'Add favorite'}
          </button>
          <button type="button" onClick={copyLink} className="inline-flex items-center gap-1.5 rounded border border-trim bg-abyss/80 px-3 py-2 font-cond text-parchment backdrop-blur-sm hover:border-gold hover:text-gold-soft">
            {linkCopied ? <Check size={16} /> : <Link2 size={16} />} {linkCopied ? 'Link copied' : 'Share'}
          </button>
        </div>
      </header>

      {god.detailLevel === 'roster' && (
        <div className="mt-6">
          <Notice tone="info">
            {god.name} is in the roster but has no reviewed guide yet. Kit, builds and matchups show as insufficient data rather than guesses.
            {god.aspectNote && <> {god.aspectNote}</>}
          </Notice>
        </div>
      )}
      {mode !== 'conquest' && (
        <div className="mt-4"><Notice>Only Conquest has data so far. Showing Conquest.</Notice></div>
      )}
      {cfg.aspectNotice && <div className="mt-4"><Notice>{cfg.aspectNotice}</Notice></div>}

      {/* Configuration: aspect + role */}
      <section aria-label="Configuration" className="-mx-4 lg:sticky lg:top-14 lg:z-20 mt-8 border-y border-rim bg-abyss/92 px-4 py-4 backdrop-blur sm:-mx-6 sm:px-6">
        <p className="mb-3 flex flex-wrap items-baseline gap-x-2 font-cond text-[1.05rem]" aria-live="polite">
          <span className="text-fog">Showing</span>
          <span className="text-parchment">{god.name}</span>
          <span className="text-fog">with</span>
          <span className="text-ichor">{aspectName}</span>
          <span className="text-fog">as</span>
          <span className="text-gold-soft">{roleName}</span>
          <span className="hidden text-fog sm:inline">in Conquest, patch {ds.dataset.meta.currentPatch}</span>
        </p>
        <div className="grid gap-4 lg:grid-cols-[minmax(0,22rem)_1fr] lg:items-end">
          <div role="radiogroup" aria-label="Aspect" className="flex flex-wrap gap-2">
            {options.map((o) => {
              const on = o.id === cfg.aspectId;
              return (
                <button
                  key={o.id}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  onClick={() => changeAspect(o.id)}
                  title={o.summary}
                  className={`rounded border px-3 py-2 text-left font-cond text-[0.98rem] leading-tight transition-colors ${on ? 'border-ichor/70 bg-ichor/10 text-parchment' : 'border-rim text-mist hover:text-parchment'}`}
                >
                  {o.name}
                  {options.length > 1 && <AspectStat godId={god.id} roleId={cfg.roleId} aspectId={o.id} />}
                </button>
              );
            })}
            {ds.dataset.aspects.filter((a) => a.godId === god.id && a.status === 'unreleased').map((a) => (
              <p key={a.id} className="w-full text-sm text-gold-soft" title={a.summary}>{a.name}: not in the game yet. {a.statusNote}</p>
            ))}
            {options.length === 1 && !ds.dataset.aspects.some((a) => a.godId === god.id && a.status === 'unreleased') && (
              <p className="w-full text-sm text-fog">
                {god.aspectCoverage === 'unknown' ? 'Aspects for this god have not been collected yet.' : god.aspectNote ?? 'This god has no aspect.'}
              </p>
            )}
          </div>
          <div className="grid grid-cols-5 gap-2 pb-1.5 pt-1.5 sm:gap-3" role="group" aria-label="Role">
            {cells.map((c) => {
              const role = ds.dataset.roles.find((r) => r.id === c.roleId)!;
              const on = c.roleId === cfg.roleId;
              return (
                <button key={c.roleId} type="button" className="pillar" aria-pressed={on} onClick={() => changeRole(c.roleId)} aria-label={`${role.name}: ${TIER_LABEL[c.tier]}`}>
                  <RoleIcon role={c.roleId} size={18} className={on ? 'text-gold-soft' : 'text-mist'} />
                  <span className={`font-display text-2xl leading-none sm:text-3xl ${tierTextClass(c.tier)}`}>
                    {c.tier === 'not-recommended' ? '—' : c.tier === 'insufficient-data' ? '?' : c.tier}
                  </span>
                  <span className="font-cond text-[0.85rem] text-parchment">{role.name}</span>
                  <span className="hidden font-cond text-[0.72rem] text-fog sm:block">{TIER_LABEL[c.tier]}</span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      <div className="mt-4 space-y-3">
        {!isViable(active.tier) && god.detailLevel === 'full' && (
          <Notice>
            {roleName} with {aspectName} is rated “{TIER_LABEL[active.tier]}”. No competitive build is offered for this setup
            {active.entry ? `: ${active.entry.explanation}` : '.'}
          </Notice>
        )}
      </div>

      {/* Tabs */}
      <div role="tablist" aria-label={`${god.name} sections`} className="mt-6 flex gap-1 overflow-x-auto border-b border-rim">
        {TABS.map((t, i) => (
          <button
            key={t.id}
            ref={(el) => { tabRefs.current[t.id] = el; }}
            role="tab"
            id={`tab-${t.id}`}
            aria-selected={tab === t.id}
            aria-controls={`panel-${t.id}`}
            tabIndex={tab === t.id ? 0 : -1}
            onClick={() => update({ tab: t.id })}
            onKeyDown={(e) => onTabKey(e, i)}
            className={`-mb-px border-b-2 px-4 py-2.5 font-cond text-[1.05rem] transition-colors ${tab === t.id ? 'border-gold text-gold-soft' : 'border-transparent text-mist hover:text-parchment'}`}
          >
            {t.label}
          </button>
        ))}
      </div>
      <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`} className="pt-6">
        {tab === 'overview' && <Overview godId={god.id} aspectId={cfg.aspectId} roleId={cfg.roleId} onTab={(t) => update({ tab: t })} />}
        {tab === 'builds' && <BuildsTab godId={god.id} aspectId={cfg.aspectId} roleId={cfg.roleId} shareUrl={shareUrl} />}
        {tab === 'matchups' && <MatchupsTab godId={god.id} aspectId={cfg.aspectId} roleId={cfg.roleId} />}
        {tab === 'abilities' && <AbilitiesTab godId={god.id} aspectId={cfg.aspectId} aspectName={aspect?.name} />}
      </div>
      {/* Tools that open with this god pre-filled */}
      <h2 className="mt-10 font-display text-xl font-bold">More for {god.name}</h2>
      <nav aria-label={`Tools for ${god.name}`} className="mt-3 flex flex-wrap gap-2">
        {[
          { to: `/counter-picks?enemy=${encodeConfig({ godId: god.id, aspectId: cfg.aspectId, roleId: cfg.roleId })}`, icon: Swords, label: `Counter picks vs ${god.name}` },
          { to: `/compare?a=${encodeConfig({ godId: god.id, aspectId: cfg.aspectId, roleId: cfg.roleId })}`, icon: Columns2, label: `Compare ${god.name}` },
          { to: `/team-builder?${cfg.roleId}=${god.id}:${cfg.aspectId}`, icon: Users, label: `Team with ${god.name}` },
          { to: '/items', icon: Package, label: 'Item database' },
        ].map(({ to, icon: Icon, label }) => (
          <Link key={label} to={to} className="inline-flex items-center gap-1.5 rounded border border-rim px-3 py-1.5 font-cond text-mist hover:border-gold-dim hover:text-gold-soft">
            <Icon size={16} aria-hidden="true" /> {label}
          </Link>
        ))}
        <a
          href={smitesourceUrl(god.id)}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1.5 rounded border border-rim px-3 py-1.5 font-cond text-mist hover:border-gold-dim hover:text-gold-soft"
        >
          <ExternalLink size={16} aria-hidden="true" /> Win rates and community builds on SmiteSource
        </a>
      </nav>

    </div>
  );
}

/* ---------- Overview ---------- */

/** With or without the aspect, per role: how often each is played in ranked and how often it wins. */
function AspectComparison({ godId, activeRole }: { godId: string; activeRole: RoleId }) {
  const ds = useData();
  const played = usePlayed();
  const options = aspectOptions(ds, godId);
  if (options.length < 2 || played.status !== 'ready') return null;
  const pg = played.data.gods[godId];
  const roles = ds.dataset.roles.map((r) => ({ role: r, data: pg?.roles[r.id] })).filter((x) => x.data && x.data.games >= 50);
  if (!roles.length) return null;
  const cols = options.map((o) => o.id);
  const name = (id: string) => (id === NO_ASPECT ? 'No Aspect' : options.find((o) => o.id === id)?.name.replace('Aspect of ', '') ?? id);
  return (
    <section className="panel p-5" aria-labelledby="aspect-compare">
      <h3 id="aspect-compare" className="font-display text-xl">Aspect or not</h3>
      <p className="mt-1 text-sm text-mist">Ranked Conquest, Master and above, last 30 days. Share of the role&apos;s games, then win rate.</p>
      <div className="mt-3 overflow-x-auto">
        <table className="w-full min-w-[22rem] border-collapse text-left">
          <thead>
            <tr className="border-b border-rim text-[0.85rem] text-fog">
              <th className="py-1.5 font-medium">Role</th>
              {cols.map((c) => <th key={c} className="py-1.5 font-medium">{name(c)}</th>)}
            </tr>
          </thead>
          <tbody>
            {roles.map(({ role, data }) => (
              <tr key={role.id} className={`border-b border-rim/60 ${role.id === activeRole ? 'bg-slate/50' : ''}`}>
                <th scope="row" className="py-2 pr-3 font-cond font-medium text-parchment">
                  <span className="flex items-center gap-1.5"><RoleIcon role={role.id} size={16} />{role.name}</span>
                </th>
                {cols.map((c) => {
                  const a = data!.aspects.find((x) => x.aspectId === c);
                  return (
                    <td key={c} className="num py-2 pr-3">
                      {a && a.games >= 20 ? (
                        <>
                          <span className="text-mist">{Math.round(a.useRate * 100)}%</span>{' '}
                          <span className={`font-semibold ${a.winRate >= 0.5 ? 'text-good' : 'text-bad'}`}>{(a.winRate * 100).toFixed(1)}%</span>
                          <span className="block text-xs text-fog">{a.games.toLocaleString('en-US')} games</span>
                        </>
                      ) : <span className="text-fog">{a ? `${a.games} games` : '—'}</span>}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

const PROFILE_LABELS: [keyof Profile, string][] = [
  ['damage', 'Damage'], ['survivability', 'Survivability'], ['mobility', 'Mobility'], ['crowdControl', 'Crowd control'],
  ['early', 'Early game'], ['late', 'Late game'], ['teamfight', 'Team fights'],
];

export function ProfileBars({ profile }: { profile: Profile }) {
  return (
    <dl className="space-y-2">
      {PROFILE_LABELS.map(([k, l]) => (
        <div key={k} className="grid grid-cols-[8.5rem_1fr_1.5rem] items-center gap-3">
          <dt className="label">{l}</dt>
          <dd className="flex gap-1" aria-label={`${profile[k]} out of 5`}>
            {[1, 2, 3, 4, 5].map((n) => (
              <span key={n} className={`h-2 flex-1 rounded-sm ${n <= profile[k] ? 'bg-gold' : 'bg-rim'}`} />
            ))}
          </dd>
          <span className="num text-right text-mist">{profile[k]}</span>
        </div>
      ))}
    </dl>
  );
}

function Overview({ godId, aspectId, roleId, onTab }: { godId: string; aspectId: string; roleId: RoleId; onTab: (t: GodTab) => void }) {
  const ds = useData();
  const v = ds.viability(godId, aspectId, roleId);
  const aspect = ds.aspect(godId, aspectId);
  const builds = ds.builds(godId, aspectId, roleId);
  const rec = v && isViable(v.tier) ? builds[0] : undefined;
  const hasPlayed = useHasPlayedBuilds(godId, roleId);

  if (!v)
    return (
      <InsufficientData>
        No editorial assessment exists for this god, aspect and role yet. Ratings, builds and matchups appear here once a maintainer reviews them; nothing is filled in automatically.
      </InsufficientData>
    );

  return (
    <div className="grid gap-8 lg:grid-cols-[1.5fr_1fr]">
      <div className="space-y-6">
        <section className="panel p-5">
          <div className="flex flex-wrap items-center gap-3">
            <TierBadge tier={v.tier} size="lg" />
            <div>
              <h2 className="font-display text-2xl">{TIER_LABEL[v.tier]} in {titleCase(roleId)}</h2>
              <div className="mt-1 flex flex-wrap gap-2">
                {v.tierSource === 'ranked' ? <Chip tone="good" title="Tier from ranked match results (most played setup for this role)">Ranked data</Chip> : v.tierSource === 'usage' ? <Chip tone="warn" title="Rarely played in ranked for this role">Rarely played</Chip> : <EditorialChip confidence={v.confidence} />}
                {isOutdated(v, ds.dataset.meta) && <OutdatedChip patch={v.patch} />}
              </div>
            </div>
          </div>
          <p className="mt-4 max-w-prose leading-relaxed text-parchment">{v.explanation}</p>
          {v.playstyle && <p className="mt-3 max-w-prose leading-relaxed text-mist"><span className="label">How to play: </span>{v.playstyle}</p>}
          <div className="mt-4 border-t border-rim pt-3"><PlayedSummary godId={godId} roleId={roleId} /></div>
        </section>

        {(v.strengths || v.weaknesses) && (
          <section className="grid gap-4 sm:grid-cols-2">
            <div className="panel p-4">
              <h3 className="font-display text-lg text-good">Strengths</h3>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-mist marker:text-good">{v.strengths?.map((s) => <li key={s}>{s}</li>)}</ul>
            </div>
            <div className="panel p-4">
              <h3 className="font-display text-lg text-bad">Weaknesses</h3>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-mist marker:text-bad">{v.weaknesses?.map((s) => <li key={s}>{s}</li>)}</ul>
            </div>
          </section>
        )}

        {aspect && (
          <section className="panel p-5">
            <h3 className="font-display text-xl text-ichor">{aspect.name}</h3>
            <p className="mt-1 text-mist">{aspect.summary}</p>
            <ul className="mt-3 space-y-1.5 text-[0.95rem]">
              {aspect.changes.map((c) => (
                <li key={c.slot + c.change} className="flex gap-2"><span className="num w-16 shrink-0 text-fog">{c.slot === 'passive' ? 'Passive' : c.slot === 'basic' ? 'Attack' : `Ability ${c.slot}`}</span><span className="text-parchment">{c.change}</span></li>
              ))}
            </ul>
            {aspect.availableFrom && <p className="mt-2 text-sm text-gold-soft">Available from {aspect.availableFrom}.</p>}
            {aspect.sourceUrl && <a className="link mt-3 inline-block text-sm" href={aspect.sourceUrl} target="_blank" rel="noreferrer">Source</a>}
          </section>
        )}

        <AspectComparison godId={godId} activeRole={roleId} />
      </div>

      <aside className="space-y-6">
        {v.profile ? (
          <section className="panel p-5">
            <h3 className="font-display text-lg">Profile</h3>
            <p className="label mb-3">Editorial 1–5 scale for this setup</p>
            <ProfileBars profile={v.profile} />
          </section>
        ) : null}
        <section className="panel p-5">
          <h3 className="font-display text-lg">{hasPlayed ? 'What top players build' : 'Recommended build'}</h3>
          {hasPlayed ? (
            <div className="mt-2"><TopPlayedBuild godId={godId} roleId={roleId} onOpen={() => onTab('builds')} /></div>
          ) : rec ? (
            <>
              <div className="mt-3 flex flex-wrap gap-2">
                {[rec.starter, ...rec.core].map((id) => { const it = ds.item(id); return it ? <ItemIcon key={id} item={it} size={40} /> : null; })}
              </div>
              <button type="button" onClick={() => onTab('builds')} className="link mt-3 font-cond">See full build</button>
            </>
          ) : (
            <p className="mt-2 text-mist">No build for this setup{isViable(v.tier) ? ' yet' : ' because it is not rated viable'}.</p>
          )}
        </section>
        <section className="panel p-5">
          <h3 className="font-display text-lg">Watch out for</h3>
          <WatchOutFor godId={godId} roleId={roleId} />
          <button type="button" onClick={() => onTab('matchups')} className="link mt-3 font-cond">All matchups</button>
        </section>
      </aside>
    </div>
  );
}

/* ---------- Builds ---------- */

function BuildsTab({ godId, aspectId, roleId, shareUrl }: { godId: string; aspectId: string; roleId: RoleId; shareUrl: string }) {
  const ds = useData();
  const [draft, setDraft] = useState<UserBuild | null>(null);
  const top = useRef<HTMLDivElement>(null);
  const copy = useCallback((d: { starter: string | null; items: string[]; relic: string | null }) => {
    const b = newBuild(godId, roleId, aspectId, ds.god(godId)?.name ?? godId);
    setDraft({ ...b, starter: d.starter, items: Array.from({ length: ITEM_SLOTS }, (_, i) => d.items[i] ?? null), relic: d.relic });
    requestAnimationFrame(() => top.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  }, [ds, godId, roleId, aspectId]);
  return (
    <div className="space-y-8" ref={top}>
      <MyBuildsSection godId={godId} roleId={roleId} aspectId={aspectId} start={{ build: draft, clear: () => setDraft(null) }} />
      <CopyBuildContext.Provider value={copy}>
        <PlayedBuild godId={godId} roleId={roleId} aspectId={aspectId} />
      </CopyBuildContext.Provider>
      <EditorialBuilds godId={godId} aspectId={aspectId} roleId={roleId} shareUrl={shareUrl} />
    </div>
  );
}

function EditorialBuilds({ godId, aspectId, roleId, shareUrl }: { godId: string; aspectId: string; roleId: RoleId; shareUrl: string }) {
  const hasPlayed = useHasPlayedBuilds(godId, roleId);
  if (!hasPlayed) return <EditorialBuildList godId={godId} aspectId={aspectId} roleId={roleId} shareUrl={shareUrl} />;
  return (
    <details className="panel p-5">
      <summary className="cursor-pointer font-cond text-lg text-mist hover:text-parchment">SmiteOracle&apos;s own editorial builds (written from the kits, not from games)</summary>
      <div className="mt-5"><EditorialBuildList godId={godId} aspectId={aspectId} roleId={roleId} shareUrl={shareUrl} /></div>
    </details>
  );
}

function EditorialBuildList({ godId, aspectId, roleId, shareUrl }: { godId: string; aspectId: string; roleId: RoleId; shareUrl: string }) {
  const ds = useData();
  const v = ds.viability(godId, aspectId, roleId);
  const builds = ds.builds(godId, aspectId, roleId);
  if (!v || !isViable(v.tier))
    return (
      <InsufficientData title={v ? `No editorial build: rated ${TIER_LABEL[v.tier].toLowerCase()}` : 'No editorial build'}>
        {v
          ? 'SmiteOracle writes its own builds only for setups rated C or better. What ranked players build is shown above.'
          : 'This configuration has not been assessed yet.'}
      </InsufficientData>
    );
  if (!builds.length)
    return <InsufficientData title="No editorial build yet">This setup is rated {v.tier}, but nobody has written and reviewed a build for it yet.</InsufficientData>;
  return (
    <div className="space-y-6">
      <h3 className="font-display text-xl">Editorial builds</h3>
      <p className="max-w-prose text-sm text-fog">
        SmiteOracle&apos;s own drafts for patch {ds.dataset.meta.currentPatch}, written from the kits. Item stats and costs come from the SMITE 2 Wiki; hover or focus an item for details.
      </p>
      {builds.map((b) => <BuildCard key={b.id} build={b} shareUrl={shareUrl} />)}
    </div>
  );
}

/* ---------- Matchups ---------- */

const RATING_TONE = {
  'hard-counter': 'text-bad border-bad/50',
  'strong-counter': 'text-bad border-bad/40',
  even: 'text-even border-rim',
  favorable: 'text-good border-good/40',
  'highly-favorable': 'text-good border-good/50',
} as const;

function MatchupRow({ m }: { m: Matchup }) {
  const ds = useData();
  const opp = ds.god(m.opponentGodId);
  if (!opp) return null;
  const oppAspect = m.opponentAspectId === '*' ? 'any aspect' : m.opponentAspectId === NO_ASPECT ? 'No Aspect' : ds.aspect(opp.id, m.opponentAspectId)?.name;
  return (
    <li className="panel p-4">
      <div className="flex flex-wrap items-center gap-3">
        <GodPortrait god={opp} size={44} />
        <div className="min-w-0 flex-1">
          <Link to={godUrl(opp.id, { role: m.opponentRoleId, aspect: m.opponentAspectId === '*' ? undefined : m.opponentAspectId })} className="font-display text-lg hover:text-gold-soft">{opp.name}</Link>
          <p className="label">{titleCase(m.opponentRoleId)}, {oppAspect}, {CONTEXT_LABEL[m.context]}</p>
        </div>
        <span className={`rounded border px-2 py-0.5 font-cond ${RATING_TONE[m.rating]}`}>{MATCHUP_LABEL[m.rating]}</span>
      </div>
      <p className="mt-3 leading-relaxed text-parchment">{m.explanation}</p>
      <dl className="mt-3 grid gap-2 text-[0.95rem] sm:grid-cols-[9rem_1fr]">
        <dt className="label">Abilities to watch</dt><dd className="text-mist">{m.abilitiesToWatch.join(', ')}</dd>
        <dt className="label">Counterplay</dt><dd className="text-mist">{m.counterplay}</dd>
        <dt className="label">Counter items</dt>
        <dd className="flex flex-wrap gap-2">{m.counterItems.map((id) => { const it = ds.item(id); return it ? <ItemIcon key={id} item={it} size={32} /> : null; })}</dd>
      </dl>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <EditorialChip confidence={m.confidence} />
        {m.aspectId === '*' && <Chip>Applies to every aspect of this god</Chip>}
      </div>
    </li>
  );
}

function MatchupsTab({ godId, aspectId, roleId }: { godId: string; aspectId: string; roleId: RoleId }) {
  const ds = useData();
  const list = matchupsFor(ds, godId, aspectId, roleId);
  const s = sectionMatchups(list);
  const focus =
    roleId === 'jungle' ? 'Jungle matchups focus on jungle pressure, ganks and objectives.'
    : roleId === 'carry' || roleId === 'support' ? 'Duo-lane matchups consider both lane opponents and partner synergy.'
    : 'Lane matchups come first, then team-fight threats.';
  if (!list.length)
    return (
      <div className="space-y-8">
        <LiveMatchupPanel godId={godId} roleId={roleId} />
        <InsufficientData title="No editorial matchups">
          No editorial matchups are written for this god, aspect and role. They are only written where the kits support a clear judgement.
        </InsufficientData>
      </div>
    );
  const block = (title: string, items: Matchup[], tone: string, empty: string) => (
    <section aria-label={title}>
      <h3 className={`font-display text-xl ${tone}`}>{title} <span className="num text-base text-fog">({items.length})</span></h3>
      {items.length ? <ul className="mt-3 space-y-3">{items.map((m) => <MatchupRow key={m.id} m={m} />)}</ul> : <p className="mt-2 text-mist">{empty}</p>}
    </section>
  );
  return (
    <div className="space-y-8">
      <LiveMatchupPanel godId={godId} roleId={roleId} />
      <p className="max-w-prose text-sm text-fog">{focus} The ratings below are editorial theorycraft from the kits.</p>
      {block('Best picks against this god', s.counters, 'text-bad', 'No recorded counters for this setup.')}
      {block('Strong against', s.strongAgainst, 'text-good', 'No recorded favourable matchups for this setup.')}
      {block('Even or skill-dependent', s.neutral, 'text-even', 'No recorded even matchups for this setup.')}
    </div>
  );
}

/* ---------- Abilities ---------- */

function AbilitiesTab({ godId, aspectId, aspectName }: { godId: string; aspectId: string; aspectName?: string }) {
  const ds = useData();
  const kit = ds.abilities(godId);
  const aspect = ds.aspect(godId, aspectId);
  if (!kit) return <InsufficientData>The kit for this god has not been collected yet. See the wiki page linked in the header.</InsufficientData>;
  const label = (s: string) => (s === 'passive' ? 'Passive' : s === 'basic' ? 'Basic attack' : s === '4' ? 'Ultimate' : `Ability ${s}`);
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <SourceChip status={kit.verification} />
        {kit.sourceUrl && <a href={kit.sourceUrl} className="link text-sm" target="_blank" rel="noreferrer">Wiki source</a>}
        {aspectName && <Chip tone="ichor">Showing changes from {aspectName}</Chip>}
      </div>
      <ul className="grid gap-3 md:grid-cols-2">
        {kit.abilities.map((a) => {
          const change = aspect?.changes.find((c) => c.slot === a.slot);
          return (
            <li key={a.slot} className={`panel p-4 ${change ? 'border-ichor/50' : ''}`}>
              <p className="label">{label(a.slot)}</p>
              <h3 className="font-display text-xl">{a.name}</h3>
              <p className="mt-1 leading-relaxed text-mist">{a.summary}</p>
              {change && <p className="mt-2 leading-relaxed text-parchment"><span className="font-cond text-ichor">With aspect: </span>{change.change}</p>}
              <div className="mt-2 flex flex-wrap gap-1.5">
                {a.damage && a.damage !== 'none' && <Chip>{titleCase(a.damage)} damage</Chip>}
                {a.cc?.map((c) => <Chip key={c} tone="gold">{c === 'cc' ? 'Crowd control' : titleCase(c)}</Chip>)}
                {a.tags?.map((t) => <Chip key={t}>{titleCase(t)}</Chip>)}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
