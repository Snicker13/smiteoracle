import { Star } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useData } from '../data/DataContext';
import { usePlayed } from '../data/played';
import { useFavorites } from '../hooks/useStoredList';
import { thumbUrl } from '../lib/assets';
import { resolveConfig } from '../lib/config';
import { useRank } from '../hooks/useRank';
import { rankedTierOf } from '../lib/rankedTiers';
import { titleCase } from '../lib/format';
import type { RoleMatch } from '../lib/roster';
import { cardArtFile, ROLE_COLOR } from '../lib/roleStyle';
import { godUrl } from '../lib/url';
import type { God, RoleId, Tier } from '../types/data';
import { GodPortrait } from './GodPortrait';
import { RoleIcon } from './RoleIcon';
import { TrendBadge } from './Trend';
import { tierTextClass } from './ui';

const ROLES: RoleId[] = ['solo', 'jungle', 'mid', 'carry', 'support'];
const SHORT: Partial<Record<Tier, string>> = { 'not-recommended': 'NR', 'insufficient-data': '?' };

/** God tile in the style of the in-game god select: card art, role stripe, tier and ranked win rate. */
export function GodCard({ god, match, role }: { god: God; match?: RoleMatch | null; role?: RoleId | 'all' }) {
  const ds = useData();
  const played = usePlayed();
  const { isFavorite, toggle } = useFavorites();
  const [artFailed, setArtFailed] = useState(false);
  const fav = isFavorite(god.id);
  const pg = played.status === 'ready' ? played.data.gods[god.id] : undefined;

  // The role to show: the filtered role, otherwise the role this god is played in most at high rank.
  const filtered = role && role !== 'all' ? role : undefined;
  const mostPlayed = pg ? ROLES.filter((r) => pg.roles[r]).sort((a, b) => pg.roles[b]!.games - pg.roles[a]!.games)[0] : undefined;
  const shownRole: RoleId = filtered ?? mostPlayed ?? god.wikiRole ?? 'solo';
  const aspectId = match?.aspectId ?? resolveConfig(ds, god.id, { role: shownRole }).aspectId;
  const rank = useRank();
  const tier = rank === 'demigod' && played.status === 'ready'
    ? rankedTierOf(played.data, god.id, shownRole) ?? null
    : match?.tier ?? ds.viability(god.id, aspectId, shownRole)?.tier ?? null;
  const ranked = pg?.roles[shownRole];
  const href = godUrl(god.id, { role: filtered, aspect: match?.aspectId ?? undefined });
  const aspectName = match?.aspectId ? ds.aspect(god.id, match.aspectId)?.name : null;
  const art = artFailed ? null : thumbUrl(cardArtFile(god.name), 240);
  const unreleased = ds.dataset.aspects.filter((a) => a.godId === god.id && a.status === 'unreleased').map((a) => a.name.replace('Aspect of ', ''));

  return (
    <article className="god-tile group" style={{ ['--role' as string]: ROLE_COLOR[shownRole] }}>
      <div className="god-tile-frame">
        {art ? (
          <img src={art} alt="" loading="lazy" decoding="async" onError={() => setArtFailed(true)} className="god-tile-art" />
        ) : (
          <div className="grid h-full place-items-center bg-slate"><GodPortrait god={god} size={88} /></div>
        )}
        <div className="god-tile-shade" aria-hidden="true" />

        <Link to={href} aria-label={god.name} className="absolute inset-0 z-[5] focus-visible:outline-none" />

        <div
          className="absolute left-1.5 top-1.5 flex items-center gap-1.5 rounded-[3px] border bg-abyss/85 py-1 pl-1 pr-2 shadow-[0_2px_10px_rgb(0_0_0/0.55)] backdrop-blur-sm"
          style={{ borderColor: 'color-mix(in srgb, var(--role) 70%, transparent)' }}
          title={`${titleCase(shownRole)}${tier ? `, tier ${tier}` : ''}`}
        >
          <RoleIcon role={shownRole} size={22} />
          {tier && <span className={`font-display text-[1.25rem] font-bold leading-none drop-shadow-[0_1px_0_rgb(0_0_0/0.8)] ${tierTextClass(tier)}`}>{SHORT[tier] ?? tier}</span>}
        </div>

        <button
          type="button"
          onClick={() => toggle(god.id)}
          aria-pressed={fav}
          aria-label={fav ? `Remove ${god.name} from favorites` : `Add ${god.name} to favorites`}
          className="absolute right-1.5 top-1.5 z-10 rounded-sm bg-abyss/70 p-1 text-mist opacity-80 backdrop-blur-sm hover:text-gold-soft hover:opacity-100"
        >
          <Star size={16} fill={fav ? 'currentColor' : 'none'} className={fav ? 'text-gold-soft' : ''} />
        </button>

        <div className="absolute inset-x-0 bottom-0 px-2.5 pb-2.5">
          <h3 className="font-display text-[1.05rem] font-bold leading-tight text-parchment drop-shadow">{god.name}</h3>
          <p className="mt-0.5 truncate font-cond text-[0.8rem] text-mist">{god.pantheon}, {god.attackRange} {god.damageType}</p>
          <p className="num mt-1 truncate text-[0.85rem] text-parchment">
            {ranked && ranked.games >= 50
              ? <>{titleCase(shownRole)} <span className={ranked.winRate >= 0.5 ? 'text-good' : 'text-bad'}>{(ranked.winRate * 100).toFixed(1)}%</span> <TrendBadge trend={ranked.trend} className="text-[0.8rem]" /></>
              : played.status === 'ready' ? <span className="text-fog">Rarely played as {titleCase(shownRole)}</span> : '\u00a0'}
          </p>
          {aspectName && <p className="truncate font-cond text-[0.8rem] text-ichor">with {aspectName}</p>}
          {!aspectName && unreleased.length > 0 && <p className="truncate font-cond text-[0.8rem] text-fog">{unreleased.join(', ')} not out yet</p>}
        </div>
      </div>
    </article>
  );
}
