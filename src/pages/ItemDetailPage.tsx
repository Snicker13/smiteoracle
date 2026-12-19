import { ArrowLeft } from 'lucide-react';
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { GodPortrait } from '../components/GodPortrait';
import { ItemDetails, ItemIcon } from '../components/ItemIcon';
import { SmitebrainCredit } from '../components/PlayedPanels';
import { RoleIcon } from '../components/RoleIcon';
import { Chip, InsufficientData, SourceChip } from '../components/ui';
import { useData } from '../data/DataContext';
import { useItemUsage, usePlayed } from '../data/played';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import { titleCase } from '../lib/format';
import { godUrl } from '../lib/url';
import type { RoleId } from '../types/data';
import { NotFoundPage } from './NotFoundPage';

const ROLES: RoleId[] = ['solo', 'jungle', 'mid', 'carry', 'support'];
const KIND: Record<string, string> = { core: 'Item', starter: 'Starter', relic: 'Relic' };
const pct = (x: number) => `${(x * 100).toFixed(1)}%`;

export default function ItemDetailPage() {
  const { itemId = '' } = useParams();
  const ds = useData();
  const item = ds.item(itemId);
  const played = usePlayed();
  const usage = useItemUsage();
  const [role, setRole] = useState<RoleId | 'all'>('all');
  useDocumentMeta(item ? item.name : 'Item not found', item ? `${item.name} in SMITE 2: stats, effect, and which gods buy it in ranked games.` : undefined);
  if (!item) return <NotFoundPage message={`No item with the id "${itemId}" is in the database.`} />;

  const overall = played.status === 'ready' ? played.data.items?.[item.id] : undefined;
  const rows = usage.status === 'ready' ? (usage.usage[item.id] ?? []) : [];
  const shown = (role === 'all' ? rows : rows.filter((r) => r.role === role)).slice(0, 25);
  const from = ds.dataset.items.filter((i) => i.upgradesTo === item.id);
  const into = item.upgradesTo ? ds.item(item.upgradesTo) : undefined;

  return (
    <>
      <Link to="/items" className="link mb-4 inline-flex items-center gap-1 font-cond"><ArrowLeft size={16} aria-hidden="true" />All items</Link>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,22rem)_1fr]">
        <section className="panel min-w-0 space-y-4 p-5" aria-label="Item">
          <div className="flex items-center gap-4">
            <ItemIcon item={item} size={72} />
            <div className="min-w-0">
              <h1 className="font-display text-3xl leading-tight">{item.name}</h1>
              <span className="ornament mt-2" aria-hidden="true" />
            </div>
          </div>
          <div className="text-[0.95rem]"><ItemDetails item={item} hideName /></div>
          {(from.length > 0 || into) && (
            <div className="space-y-2 border-t border-rim pt-3">
              {from.length > 0 && (
                <p className="flex flex-wrap items-center gap-2 text-sm text-mist">Upgrades from
                  {from.map((f) => <Link key={f.id} to={`/items/${f.id}`} className="inline-flex items-center gap-1.5 hover:text-gold-soft"><ItemIcon item={f} size={28} />{f.name}</Link>)}
                </p>
              )}
              {into && <p className="flex flex-wrap items-center gap-2 text-sm text-mist">Upgrades into <Link to={`/items/${into.id}`} className="inline-flex items-center gap-1.5 hover:text-gold-soft"><ItemIcon item={into} size={28} />{into.name}</Link></p>}
            </div>
          )}
          <div className="flex flex-wrap items-center gap-2 border-t border-rim pt-3">
            <SourceChip status={item.verification} />
            {item.statsSource
              ? <a className="link text-sm" href={item.statsSource.url} target="_blank" rel="noreferrer">Stats by {item.statsSource.name}</a>
              : item.sourceUrl && <a className="link text-sm" href={item.sourceUrl} target="_blank" rel="noreferrer">Wiki</a>}
          </div>
        </section>

        <section className="min-w-0 space-y-4" aria-labelledby="item-gods">
          <div className="panel p-5">
            <h2 id="item-gods" className="font-display text-2xl font-bold">Who buys it</h2>
            <span className="ornament mt-2" aria-hidden="true" />
            {overall && (
              <p className="num mt-3 text-[1.05rem] text-parchment">
                Bought in <b>{pct(overall.useRate)}</b> of ranked games, <span className={overall.winRate >= 0.5 ? 'text-good' : 'text-bad'}>{pct(overall.winRate)}</span> of them won ({overall.games.toLocaleString('en-US')} games).
              </p>
            )}
            <div role="radiogroup" aria-label="Role" className="mt-4 flex flex-wrap gap-1.5">
              {(['all', ...ROLES] as const).map((r) => (
                <button key={r} type="button" role="radio" aria-checked={role === r} onClick={() => setRole(r)}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-cond text-[0.95rem] ${role === r ? 'border-gold bg-gold/10 text-gold-soft' : 'border-rim text-mist hover:text-parchment'}`}>
                  {r !== 'all' && <RoleIcon role={r} size={15} />}{r === 'all' ? 'All roles' : titleCase(r)}
                </button>
              ))}
            </div>

            {usage.status === 'loading' && <p className="mt-4 text-fog">Loading ranked data…</p>}
            {usage.status === 'error' && <p className="mt-4 text-mist">Ranked data could not be loaded right now.</p>}
            {usage.status === 'ready' && (shown.length ? (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full min-w-[30rem] border-collapse text-left">
                  <thead>
                    <tr className="border-b border-rim text-[0.85rem] text-fog">
                      <th className="py-1.5 font-medium">God</th>
                      <th className="py-1.5 font-medium">Role</th>
                      <th className="py-1.5 text-right font-medium" title="Share of this god's games in this role that had the item">Bought in</th>
                      <th className="py-1.5 text-right font-medium">Win rate</th>
                      <th className="py-1.5 text-right font-medium">Games</th>
                    </tr>
                  </thead>
                  <tbody>
                    {shown.map((r) => {
                      const g = ds.god(r.godId);
                      if (!g) return null;
                      return (
                        <tr key={`${r.godId}-${r.role}-${r.kind}`} className="group relative border-b border-rim/60 hover:bg-slate/50">
                          <td className="py-1.5">
                            <Link to={godUrl(g.id, { role: r.role })} className="flex items-center gap-2.5 font-semibold text-parchment after:absolute after:inset-0 after:content-[''] group-hover:text-gold-soft">
                              <GodPortrait god={g} size={30} />{g.name}
                              {r.kind !== 'core' && <Chip>{KIND[r.kind]}</Chip>}
                            </Link>
                          </td>
                          <td className="py-1.5"><span className="flex items-center gap-1.5 font-cond text-mist"><RoleIcon role={r.role} size={15} />{titleCase(r.role)}</span></td>
                          <td className="num py-1.5 text-right text-parchment">{pct(r.useRate)}</td>
                          <td className={`num py-1.5 text-right font-semibold ${r.winRate >= 0.5 ? 'text-good' : 'text-bad'}`}>{pct(r.winRate)}</td>
                          <td className="num py-1.5 text-right text-mist">{r.games.toLocaleString('en-US')}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="mt-4"><InsufficientData>No god{role !== 'all' ? ` in ${titleCase(role)}` : ''} has this item among its most-bought items in ranked games.</InsufficientData></div>
            ))}
            {played.status === 'ready' && <div className="mt-3"><SmitebrainCredit source={played.data.source} /></div>}
          </div>
        </section>
      </div>
    </>
  );
}
