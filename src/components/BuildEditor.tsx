import { Search, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useData } from '../data/DataContext';
import { aspectOptions } from '../lib/config';
import { gold, titleCase } from '../lib/format';
import { buildCost, ITEM_SLOTS, type UserBuild } from '../lib/myBuilds';
import type { God, Item, RoleId } from '../types/data';
import { ItemIcon } from './ItemIcon';
import { RoleIcon } from './RoleIcon';

const ROLES: RoleId[] = ['solo', 'jungle', 'mid', 'carry', 'support'];
type Slot = { kind: 'starter' } | { kind: 'item'; index: number } | { kind: 'relic' };
const CATS = [
  { id: 'all', label: 'All' },
  { id: 'offensive', label: 'Offense' },
  { id: 'defensive', label: 'Defense' },
  { id: 'hybrid', label: 'Hybrid' },
] as const;

/** Physical gods want Strength items, magical gods Intelligence items; items with neither fit both. */
function fits(item: Item, god: God) {
  const keys = new Set((item.stats ?? []).map((s) => s.stat));
  if (god.damageType === 'physical') return !keys.has('intelligence') || keys.has('strength');
  if (god.damageType === 'magical') return !keys.has('strength') || keys.has('intelligence');
  return true;
}

function SlotButton({ item, label, active, onClick, onClear }: { item?: Item; label: string; active: boolean; onClick: () => void; onClear: () => void }) {
  return (
    <div className="relative flex flex-col items-center gap-1">
      <span className="num text-xs text-gold-soft">{label}</span>
      <button
        type="button"
        onClick={onClick}
        aria-pressed={active}
        aria-label={`${label}: ${item ? item.name : 'empty'}. ${active ? 'Choosing now' : 'Choose'}`}
        className={`grid h-14 w-14 place-items-center rounded-[3px] border transition-shadow ${active ? 'border-glow shadow-[0_0_14px_rgb(70_211_230/0.5)]' : 'border-rim hover:border-gold'} ${item ? '' : 'bg-abyss/60'}`}
      >
        {item ? <ItemIcon item={item} size={52} /> : <span className="text-2xl text-fog" aria-hidden="true">+</span>}
      </button>
      <span className="w-16 truncate text-center text-[0.7rem] text-mist">{item?.name ?? '\u00a0'}</span>
      {item && (
        <button type="button" onClick={onClear} aria-label={`Remove ${item.name}`} className="absolute -right-1 top-4 rounded-full border border-rim bg-deep p-0.5 text-fog hover:text-bad">
          <X size={12} />
        </button>
      )}
    </div>
  );
}

/** Make or change a build: pick the starter, five items and a relic, then an optional skill order and notes. */
export function BuildEditor({ initial, onSave, onCancel }: { initial: UserBuild; onSave: (b: UserBuild) => void; onCancel: () => void }) {
  const ds = useData();
  const god = ds.god(initial.godId)!;
  const [b, setB] = useState<UserBuild>(initial);
  const [slot, setSlot] = useState<Slot>(initial.starter ? { kind: 'item', index: Math.max(0, initial.items.findIndex((x) => !x)) } : { kind: 'starter' });
  const [q, setQ] = useState('');
  const [cat, setCat] = useState<(typeof CATS)[number]['id']>('all');
  const [onlyFits, setOnlyFits] = useState(true);
  const abilities = ds.abilities(god.id)?.abilities.filter((a) => ['1', '2', '3', '4'].includes(a.slot)) ?? [];
  const abilityName = (n: string) => abilities.find((a) => a.slot === n)?.name ?? `Ability ${n}`;
  const aspects = aspectOptions(ds, god.id);
  const set = (patch: Partial<UserBuild>) => setB((x) => ({ ...x, ...patch }));

  const pool = useMemo(() => {
    const kind = slot.kind;
    const used = new Set([b.starter, ...b.items, b.relic].filter(Boolean));
    return ds.dataset.items
      .filter((i) => (kind === 'starter' ? i.category === 'starter' || i.category === 'upgraded-starter' : kind === 'relic' ? i.category === 'relic' : ['offensive', 'defensive', 'hybrid'].includes(i.category)))
      .filter((i) => kind !== 'item' || cat === 'all' || i.category === cat)
      .filter((i) => !onlyFits || fits(i, god))
      .filter((i) => !q || i.name.toLowerCase().includes(q.toLowerCase()) || (i.stats ?? []).some((s) => s.stat.toLowerCase().includes(q.toLowerCase())))
      .sort((a, x) => Number(used.has(a.id)) - Number(used.has(x.id)) || a.name.localeCompare(x.name));
  }, [ds, slot.kind, cat, onlyFits, q, god, b.starter, b.items, b.relic]);

  const choose = (id: string) => {
    if (slot.kind === 'starter') { set({ starter: id }); setSlot({ kind: 'item', index: Math.max(0, b.items.findIndex((x) => !x)) }); }
    else if (slot.kind === 'relic') set({ relic: id });
    else {
      const items = b.items.map((x) => (x === id ? null : x)); // an item only once
      items[slot.index] = id;
      set({ items });
      const next = items.findIndex((x, i) => !x && i > slot.index);
      if (next >= 0) setSlot({ kind: 'item', index: next });
      else if (!b.relic) setSlot({ kind: 'relic' });
    }
    setQ('');
  };

  // Skill order
  const first = b.skills?.firstLevels ?? [];
  const prio = b.skills?.priority ?? [];
  const setSkills = (firstLevels: string[], priority: string[]) => set({ skills: firstLevels.length || priority.length ? { firstLevels, priority } : null });
  const slotLabel = slot.kind === 'starter' ? 'starter' : slot.kind === 'relic' ? 'relic' : `item ${slot.index + 1}`;
  const canSave = b.name.trim() && (b.starter || b.items.some(Boolean));

  return (
    <section className="panel space-y-6 p-4 sm:p-6" aria-label="Build editor">
      <div className="flex flex-wrap items-end gap-4">
        <label className="min-w-[14rem] flex-1">
          <span className="label">Build name</span>
          <input value={b.name} maxLength={60} onChange={(e) => set({ name: e.target.value })} className="mt-1 h-10 w-full rounded-[3px] border border-rim bg-abyss/70 px-3 text-parchment focus:border-gold focus:outline-none" />
        </label>
        <label>
          <span className="label">Role</span>
          <select value={b.roleId} onChange={(e) => set({ roleId: e.target.value as RoleId })} className="mt-1 h-10 rounded-[3px] border border-rim bg-abyss/70 px-2 text-parchment">
            {ROLES.map((r) => <option key={r} value={r}>{titleCase(r)}</option>)}
          </select>
        </label>
        {aspects.length > 1 && (
          <label>
            <span className="label">Aspect</span>
            <select value={b.aspectId} onChange={(e) => set({ aspectId: e.target.value })} className="mt-1 h-10 rounded-[3px] border border-rim bg-abyss/70 px-2 text-parchment">
              {aspects.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
            </select>
          </label>
        )}
      </div>

      <div>
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="font-display text-lg">Items</h3>
          <p className="num text-mist">Total {gold(buildCost(b, ds))}</p>
        </div>
        <div className="mt-2 flex flex-wrap items-start gap-3">
          <SlotButton label="Starter" item={b.starter ? ds.item(b.starter) : undefined} active={slot.kind === 'starter'} onClick={() => setSlot({ kind: 'starter' })} onClear={() => set({ starter: null })} />
          <span className="mt-9 text-fog" aria-hidden="true">›</span>
          {Array.from({ length: ITEM_SLOTS }, (_, i) => (
            <SlotButton key={i} label={`Item ${i + 1}`} item={b.items[i] ? ds.item(b.items[i]!) : undefined} active={slot.kind === 'item' && slot.index === i}
              onClick={() => setSlot({ kind: 'item', index: i })} onClear={() => set({ items: b.items.map((x, j) => (j === i ? null : x)) })} />
          ))}
          <span className="mt-9 hidden text-fog sm:inline" aria-hidden="true">|</span>
          <SlotButton label="Relic" item={b.relic ? ds.item(b.relic) : undefined} active={slot.kind === 'relic'} onClick={() => setSlot({ kind: 'relic' })} onClear={() => set({ relic: null })} />
        </div>
      </div>

      <div className="rounded-[3px] border border-rim bg-abyss/40 p-3 sm:p-4">
        <p className="font-cond text-parchment">Choose the <b className="text-gold-soft">{slotLabel}</b></p>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <label className="relative min-w-[12rem] flex-1">
            <span className="sr-only">Search items</span>
            <Search size={16} aria-hidden="true" className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-fog" />
            <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by name or stat" className="h-9 w-full rounded-[3px] border border-rim bg-abyss/70 pl-8 pr-2 text-parchment focus:border-gold focus:outline-none" />
          </label>
          {slot.kind === 'item' && (
            <div role="radiogroup" aria-label="Item type" className="flex gap-1">
              {CATS.map((c) => (
                <button key={c.id} type="button" role="radio" aria-checked={cat === c.id} onClick={() => setCat(c.id)}
                  className={`rounded-full border px-2.5 py-1 font-cond text-sm ${cat === c.id ? 'border-gold bg-gold/10 text-gold-soft' : 'border-rim text-mist'}`}>{c.label}</button>
              ))}
            </div>
          )}
          <label className="flex items-center gap-1.5 font-cond text-sm text-mist">
            <input type="checkbox" checked={onlyFits} onChange={(e) => setOnlyFits(e.target.checked)} className="accent-[#d4af6a]" />
            Only {god.damageType} items
          </label>
        </div>
        <ul className="mt-3 grid max-h-72 grid-cols-[repeat(auto-fill,minmax(3.5rem,1fr))] gap-1.5 overflow-y-auto pr-1" aria-label={`Items for ${slotLabel}`}>
          {pool.map((i) => (
            <li key={i.id}>
              <button type="button" onClick={() => choose(i.id)} aria-label={`${i.name}, ${gold(i.cost ?? 0)}`} title={i.name}
                className="flex w-full flex-col items-center gap-0.5 rounded-[3px] p-1 hover:bg-slate">
                <ItemIcon item={i} size={44} />
                <span className="w-full truncate text-center text-[0.65rem] text-mist">{i.name}</span>
              </button>
            </li>
          ))}
          {!pool.length && <li className="col-span-full py-4 text-center text-fog">No item matches.</li>}
        </ul>
      </div>

      <div>
        <h3 className="font-display text-lg">Skill order <span className="font-sans text-sm font-normal text-fog">(optional)</span></h3>
        <div className="mt-2 grid gap-4 md:grid-cols-2">
          <div>
            <p className="label">Levels 1 to 3</p>
            <div className="mt-1 flex flex-wrap gap-2">
              {[0, 1, 2].map((lvl) => (
                <label key={lvl} className="flex items-center gap-1.5">
                  <span className="num text-sm text-fog">Lv {lvl + 1}</span>
                  <select value={first[lvl] ?? ''} aria-label={`Level ${lvl + 1}`} onChange={(e) => { const f = [...first]; f[lvl] = e.target.value; setSkills(f.filter(Boolean), prio); }}
                    className="h-9 rounded-[3px] border border-rim bg-abyss/70 px-1.5 text-parchment">
                    <option value="">–</option>
                    {['1', '2', '3'].map((n) => <option key={n} value={n}>{n}: {abilityName(n)}</option>)}
                  </select>
                </label>
              ))}
            </div>
          </div>
          <div>
            <p className="label">Then max in this order (click in order)</p>
            <div className="mt-1 flex flex-wrap items-center gap-1.5">
              {['1', '2', '3', '4'].map((n) => {
                const pos = prio.indexOf(n);
                return (
                  <button key={n} type="button" aria-pressed={pos >= 0}
                    onClick={() => setSkills(first, pos >= 0 ? prio.filter((x) => x !== n) : [...prio, n])}
                    className={`inline-flex items-center gap-1.5 rounded-[3px] border px-2 py-1 font-cond text-sm ${pos >= 0 ? 'border-gold bg-gold/10 text-gold-soft' : 'border-rim text-mist hover:text-parchment'}`}>
                    {pos >= 0 && <span className="num grid h-5 w-5 place-items-center rounded-full bg-gold text-abyss">{pos + 1}</span>}
                    {n}: {abilityName(n)}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      <label className="block">
        <span className="label">Notes <span className="text-fog">(optional, e.g. when to swap items)</span></span>
        <textarea value={b.notes} maxLength={500} rows={3} onChange={(e) => set({ notes: e.target.value })} className="mt-1 w-full rounded-[3px] border border-rim bg-abyss/70 p-3 text-parchment focus:border-gold focus:outline-none" />
      </label>

      <div className="flex flex-wrap items-center gap-2">
        <button type="button" disabled={!canSave} onClick={() => onSave({ ...b, name: b.name.trim() })}
          className="rounded-[3px] border border-gold bg-gold/20 px-5 py-2 font-cond text-[1.05rem] font-semibold text-gold-soft hover:bg-gold/30 disabled:cursor-not-allowed disabled:opacity-50">
          Save build
        </button>
        <button type="button" onClick={onCancel} className="rounded-[3px] border border-rim px-4 py-2 font-cond text-[1.05rem] text-parchment hover:border-rim-strong">Cancel</button>
        {!canSave && <span className="text-sm text-fog">Add a name and at least one item to save.</span>}
        <span className="ml-auto flex items-center gap-1.5 font-cond text-sm text-fog"><RoleIcon role={b.roleId} size={15} />Saved in this browser only</span>
      </div>
    </section>
  );
}
