import { useId, useState } from 'react';
import type { Item } from '../types/data';
import { imageUrl } from '../lib/assets';
import { gold, statLabel } from '../lib/format';

const CAT_STYLE: Record<Item['category'], { ring: string; fill: string; label: string }> = {
  starter: { ring: '#d4af6a', fill: '#2a2312', label: 'Starter' },
  'upgraded-starter': { ring: '#f1d79c', fill: '#30270f', label: 'Upgraded starter' },
  offensive: { ring: '#ec6a5e', fill: '#2a1418', label: 'Offensive' },
  defensive: { ring: '#5aa9e6', fill: '#0f2033', label: 'Defensive' },
  hybrid: { ring: '#9a8cf8', fill: '#1d1838', label: 'Hybrid' },
  relic: { ring: '#79b8a3', fill: '#10251f', label: 'Relic' },
  curio: { ring: '#a3abc0', fill: '#1a1f2c', label: 'Curio' },
  consumable: { ring: '#e07a9a', fill: '#2a1420', label: 'Consumable' },
  component: { ring: '#8c93a8', fill: '#161b28', label: 'Tier 1 component' },
};

export const categoryLabel = (c: Item['category']) => CAT_STYLE[c].label;

function glyph(name: string) {
  const words = name.replace(/['’]s\b/g, '').replace(/^The /, '').split(/[\s-]+/).filter(Boolean);
  return (words.length > 1 ? words[0][0] + words[1][0] : name.slice(0, 2)).toUpperCase();
}

/** Item icon from the SMITE 2 Wiki (generated tile as fallback) with an accessible tooltip on hover and focus. */
export function ItemIcon({ item, size = 44, showName = false, note }: { item: Item; size?: number; showName?: boolean; note?: string }) {
  const [open, setOpen] = useState(false);
  const [failed, setFailed] = useState(false);
  const tipId = useId();
  const s = CAT_STYLE[item.category];
  const src = imageUrl(item.image);
  return (
    <span className="relative inline-flex flex-col items-center gap-1">
      <button
        type="button"
        aria-describedby={open ? tipId : undefined}
        aria-label={item.name}
        onMouseEnter={() => setOpen(true)}
        onMouseLeave={() => setOpen(false)}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={(e) => e.key === 'Escape' && setOpen(false)}
        className="rounded-[4px]"
      >
        {src && !failed ? (
          <img
            src={src}
            alt=""
            width={size}
            height={size}
            loading="lazy"
            decoding="async"
            onError={() => setFailed(true)}
            style={{ width: size, height: size, borderColor: s.ring }}
            className="block rounded-[5px] border-[1.5px] bg-deep object-cover"
          />
        ) : (
          <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
            <rect x="1" y="1" width="46" height="46" rx="5" fill={s.fill} stroke={s.ring} strokeWidth="1.5" />
            <path d="M6 10 L10 6 M38 6 L42 10 M42 38 L38 42 M10 42 L6 38" stroke={s.ring} strokeOpacity="0.5" strokeWidth="1.2" />
            <text x="24" y="25" textAnchor="middle" dominantBaseline="central" fontFamily="Cinzel, serif" fontSize="16" fill="#ece6d6">
              {glyph(item.name)}
            </text>
          </svg>
        )}
      </button>
      {showName && <span className="max-w-[6.5rem] text-center font-cond text-[0.82rem] leading-tight text-mist">{item.name}</span>}
      {open && (
        <span
          id={tipId}
          role="tooltip"
          className="panel absolute bottom-full left-1/2 z-40 mb-2 w-72 -translate-x-1/2 p-3 text-left text-sm shadow-2xl shadow-black/60"
        >
          <ItemDetails item={item} note={note} />
        </span>
      )}
    </span>
  );
}

export function ItemDetails({ item, note, hideName = false }: { item: Item; note?: string; hideName?: boolean }) {
  return (
    <span className="block">
      <span className="flex items-baseline justify-between gap-2">
        {!hideName && <span className="font-display text-base text-parchment">{item.name}</span>}
        <span className="num text-gold-soft">{item.cost ? gold(item.cost) : item.category === 'relic' ? 'Free' : '—'}</span>
      </span>
      <span className="label block">{categoryLabel(item.category)}{item.tier ? `, tier ${item.tier}` : ''}</span>
      {item.stats && item.stats.length > 0 && (
        <span className="mt-2 block space-y-0.5">
          {item.stats.map((st) => (
            <span key={st.stat + (st.unit ?? "")} className="num flex justify-between text-parchment">
              <span className="text-mist">{statLabel(st.stat)}</span>
              <span>+{st.value}{st.unit}</span>
            </span>
          ))}
        </span>
      )}
      {item.passive && <span className="mt-2 block leading-snug text-mist"><b className="font-semibold text-parchment">Passive.</b> {item.passive}</span>}
      {item.active && <span className="mt-2 block leading-snug text-mist"><b className="font-semibold text-parchment">Active.</b> {item.active}{item.cooldown ? ` Cooldown ${item.cooldown}s.` : ''}</span>}
      {item.effect && <span className="mt-2 block whitespace-pre-line leading-snug text-mist">{item.effect}{item.cooldown ? `\nCooldown ${item.cooldown}s.` : ''}</span>}
      {item.stats == null && <span className="mt-2 block text-fog">Stats and effects not collected yet.</span>}
      {note && <span className="mt-2 block border-t border-rim pt-2 leading-snug text-gold-soft">{note}</span>}
    </span>
  );
}
