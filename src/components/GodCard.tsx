import { Star } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useData } from '../data/DataContext';
import { useFavorites } from '../hooks/useStoredList';
import type { God, RoleId } from '../types/data';
import type { RoleMatch } from '../lib/roster';
import { godUrl } from '../lib/url';
import { titleCase } from '../lib/format';
import { GodPortrait } from './GodPortrait';
import { RoleIcon } from './RoleIcon';
import { TierBadge } from './ui';

export function GodCard({ god, match, role }: { god: God; match?: RoleMatch | null; role?: RoleId | 'all' }) {
  const ds = useData();
  const { isFavorite, toggle } = useFavorites();
  const aspects = ds.aspects(god.id);
  const fav = isFavorite(god.id);
  const targetRole = role && role !== 'all' ? role : undefined;
  const href = godUrl(god.id, { role: targetRole, aspect: match?.aspectId ?? undefined });
  const aspectName = match?.aspectId ? ds.aspect(god.id, match.aspectId)?.name : null;

  return (
    <article className="panel group relative flex gap-3 p-3 transition-colors hover:border-rim-strong">
      <GodPortrait god={god} size={60} className="shrink-0" />
      <div className="min-w-0 flex-1">
        <h3 className="truncate font-display text-lg leading-tight">
          <Link to={href} className="after:absolute after:inset-0 after:content-[''] focus-visible:outline-none">
            {god.name}
          </Link>
        </h3>
        <p className="label truncate">
          {god.pantheon}, {god.attackRange} {god.damageType}
        </p>
        <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
          <span className="inline-flex items-center gap-1 text-mist" title="Role listed on the SMITE 2 Wiki">
            <RoleIcon role={god.wikiRole} size={14} /> {titleCase(god.wikiRole)}
          </span>
          {match?.tier && <TierBadge tier={match.tier} size="sm" />}
          {aspectName && <span className="font-cond text-ichor">with {aspectName}</span>}
          {match?.via === 'wiki' && !match.tier && <span className="font-cond text-fog">wiki role, not rated</span>}
        </div>
        <p className="mt-1 truncate font-cond text-[0.85rem] text-fog">
          {aspects.length
            ? aspects.map((a) => a.name.replace('Aspect of ', '')).join(', ')
            : god.aspectCoverage === 'unknown' ? 'Aspect data not collected' : god.aspectNote ?? 'No aspects'}
        </p>
      </div>
      <button
        type="button"
        onClick={() => toggle(god.id)}
        aria-pressed={fav}
        aria-label={fav ? `Remove ${god.name} from favorites` : `Add ${god.name} to favorites`}
        className="relative z-10 self-start rounded p-1 text-fog hover:text-gold"
      >
        <Star size={18} fill={fav ? 'currentColor' : 'none'} className={fav ? 'text-gold' : ''} />
      </button>
      {god.detailLevel === 'full' && (
        <span className="absolute bottom-2 right-2 font-cond text-[0.75rem] text-gold-dim" title="Full kit, aspects and builds available">
          Full guide
        </span>
      )}
    </article>
  );
}
