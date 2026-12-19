import { Link, useSearchParams } from 'react-router-dom';
import { GodPortrait } from '../components/GodPortrait';
import { ItemIcon } from '../components/ItemIcon';
import { RoleIcon } from '../components/RoleIcon';
import { Chip, PageHeader, TierBadge } from '../components/ui';
import { useData } from '../data/DataContext';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import { buildTotals } from '../lib/buildMath';
import { ROLE_ORDER, gold, titleCase } from '../lib/format';
import { godUrl } from '../lib/url';
import type { RoleId } from '../types/data';

export default function BuildsPage() {
  const ds = useData();
  useDocumentMeta('Builds', 'Role- and aspect-specific SMITE 2 builds, with item order, relics and ability leveling.');
  const [params, setParams] = useSearchParams();
  const role = ROLE_ORDER.includes(params.get('role') as RoleId) ? (params.get('role') as RoleId) : null;
  const list = ds.dataset.builds.filter((b) => !role || b.roleId === role);
  return (
    <>
      <PageHeader
        title="Builds"
        intro="Every build belongs to one god, one aspect (or No Aspect) and one role. Open a build to see the full purchase order, situational swaps and ability leveling."
      />
      <div className="mb-5 flex flex-wrap gap-2" role="group" aria-label="Filter by role">
        <button type="button" aria-pressed={!role} onClick={() => setParams({}, { replace: true })} className={`rounded-full border px-3 py-1 font-cond ${!role ? 'border-gold-dim bg-gold/10 text-gold-soft' : 'border-rim text-mist'}`}>All roles</button>
        {ds.dataset.roles.map((r) => (
          <button key={r.id} type="button" aria-pressed={role === r.id} onClick={() => setParams({ role: r.id }, { replace: true })} className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-cond ${role === r.id ? 'border-gold-dim bg-gold/10 text-gold-soft' : 'border-rim text-mist'}`}>
            <RoleIcon role={r.id} size={15} /> {r.name}
          </button>
        ))}
      </div>
      <ul className="space-y-3">
        {list.map((b) => {
          const g = ds.god(b.godId)!;
          const v = ds.viability(b.godId, b.aspectId, b.roleId);
          const asp = b.aspectId === 'none' ? 'No Aspect' : ds.aspect(b.godId, b.aspectId)?.name;
          const t = buildTotals(ds, b);
          return (
            <li key={b.id} className="panel flex flex-wrap items-center gap-4 p-4">
              <GodPortrait god={g} size={48} />
              <div className="min-w-[12rem] flex-1">
                <Link to={godUrl(b.godId, { aspect: b.aspectId, role: b.roleId, tab: 'builds' })} className="font-display text-xl hover:text-gold-soft">
                  {g.name}: {b.name}
                </Link>
                <p className="label flex flex-wrap items-center gap-2">
                  <span className="text-ichor">{asp}</span>
                  <span className="inline-flex items-center gap-1"><RoleIcon role={b.roleId} size={13} />{titleCase(b.roleId)}</span>
                  {v && <TierBadge tier={v.tier} size="sm" />}
                  {!b.isRecommended && <Chip>Alternative</Chip>}
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {[b.starter, ...b.core].map((id) => { const it = ds.item(id); return it ? <ItemIcon key={id} item={it} size={34} /> : null; })}
              </div>
              <span className="num w-20 text-right text-gold-soft">{gold(t.totalCost)}</span>
            </li>
          );
        })}
      </ul>
    </>
  );
}
