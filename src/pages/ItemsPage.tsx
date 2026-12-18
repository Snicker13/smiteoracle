import { Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { ItemDetails, ItemIcon, categoryLabel } from '../components/ItemIcon';
import { PageHeader, SourceChip } from '../components/ui';
import { useData } from '../data/DataContext';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import { STAT_LABELS } from '../lib/format';
import type { ItemCategory } from '../types/data';

const CATS: ItemCategory[] = ['starter', 'upgraded-starter', 'component', 'offensive', 'defensive', 'hybrid', 'relic', 'curio', 'consumable'];

export default function ItemsPage() {
  const ds = useData();
  useDocumentMeta('Items', 'Searchable SMITE 2 item database with costs, stats, passives and actives.');
  const [q, setQ] = useState('');
  const [cat, setCat] = useState<ItemCategory | 'all'>('all');
  const [stat, setStat] = useState('');
  const [onlyDetailed, setOnlyDetailed] = useState(false);
  const items = useMemo(
    () =>
      ds.dataset.items
        .filter((i) => cat === 'all' || i.category === cat)
        .filter((i) => !q || i.name.toLowerCase().includes(q.toLowerCase()) || (i.passive ?? '').toLowerCase().includes(q.toLowerCase()))
        .filter((i) => !stat || i.stats?.some((s) => s.stat === stat))
        .filter((i) => !onlyDetailed || i.stats != null)
        .sort((a, b) => CATS.indexOf(a.category) - CATS.indexOf(b.category) || (a.cost ?? 0) - (b.cost ?? 0) || a.name.localeCompare(b.name)),
    [ds, q, cat, stat, onlyDetailed],
  );
  const detailed = ds.dataset.items.filter((i) => i.stats != null).length;
  return (
    <>
      <PageHeader
        title="Items"
        intro={`${ds.dataset.items.length} items from the SMITE 2 Wiki item list. ${detailed} have full stats and effects collected; the others show name and cost until they are checked.`}
      />
      <div className="panel mb-6 flex flex-wrap items-end gap-4 p-4">
        <label className="relative min-w-[14rem] flex-1">
          <span className="label">Search</span>
          <Search size={17} aria-hidden="true" className="absolute bottom-2.5 left-3 text-fog" />
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Name or effect" className="w-full rounded border border-rim bg-abyss/70 py-2 pl-9 pr-3 focus:border-gold-dim focus:outline-none" />
        </label>
        <label>
          <span className="label block">Category</span>
          <select value={cat} onChange={(e) => setCat(e.target.value as ItemCategory | 'all')} className="rounded border border-rim bg-deep px-2 py-2">
            <option value="all">All</option>
            {CATS.map((c) => <option key={c} value={c}>{categoryLabel(c)}</option>)}
          </select>
        </label>
        <label>
          <span className="label block">Has stat</span>
          <select value={stat} onChange={(e) => setStat(e.target.value)} className="rounded border border-rim bg-deep px-2 py-2">
            <option value="">Any</option>
            {Object.entries(STAT_LABELS).filter(([k]) => !k.includes('%')).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
          </select>
        </label>
        <label className="flex items-center gap-2 pb-2 text-mist">
          <input type="checkbox" checked={onlyDetailed} onChange={(e) => setOnlyDetailed(e.target.checked)} className="accent-[#d9b45a]" /> Only items with stats
        </label>
      </div>
      <p className="label mb-3" aria-live="polite">{items.length} items</p>
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((i) => (
          <li key={i.id} className="panel flex gap-3 p-3">
            <ItemIcon item={i} size={48} />
            <div className="min-w-0 flex-1 text-sm">
              <ItemDetails item={i} />
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <SourceChip status={i.verification} />
                {i.sourceUrl && <a className="link text-[0.8rem]" href={i.sourceUrl} target="_blank" rel="noreferrer">Wiki</a>}
              </div>
              {i.notes && <p className="mt-1 text-[0.8rem] text-fog">{i.notes}</p>}
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
