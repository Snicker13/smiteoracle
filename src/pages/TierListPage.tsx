import { Link, useSearchParams } from 'react-router-dom';
import { GodPortrait } from '../components/GodPortrait';
import { RoleIcon } from '../components/RoleIcon';
import { EditorialChip, PageHeader, TierBadge } from '../components/ui';
import { useData } from '../data/DataContext';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import { ROLE_ORDER, TIER_LABEL, titleCase } from '../lib/format';
import { godUrl } from '../lib/url';
import type { RoleId, Tier } from '../types/data';
import { NO_ASPECT } from '../types/data';

const SHOWN: Tier[] = ['S', 'A', 'B', 'C', 'D'];
type AspectFilter = 'all' | 'none' | 'with';

export default function TierListPage() {
  const ds = useData();
  const [params, setParams] = useSearchParams();
  const role = ROLE_ORDER.includes(params.get('role') as RoleId) ? (params.get('role') as RoleId) : 'solo';
  const af = (['none', 'with'].includes(params.get('aspect') ?? '') ? params.get('aspect') : 'all') as AspectFilter;
  useDocumentMeta(`${titleCase(role)} tier list`, `Editorial SMITE 2 ${role} tier list, with aspect configurations listed separately.`);
  const set = (p: { role?: RoleId; aspect?: AspectFilter }) => setParams({ role: p.role ?? role, aspect: p.aspect ?? af });

  const entries = ds.dataset.viability.filter(
    (v) => v.roleId === role && SHOWN.includes(v.tier) && (af === 'all' || (af === 'none' ? v.aspectId === NO_ASPECT : v.aspectId !== NO_ASPECT)),
  );
  const rated = new Set(ds.dataset.viability.map((v) => v.godId)).size;

  return (
    <>
      <PageHeader
        title="Tier lists"
        intro={`Editorial ratings for ${rated} of ${ds.dataset.gods.length} gods, patch ${ds.dataset.meta.currentPatch}. Each aspect is rated as its own configuration. Gods without a review are left out rather than guessed.`}
      />
      <div className="mb-6 flex flex-wrap items-center gap-4">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Role">
          {ds.dataset.roles.map((r) => (
            <button key={r.id} type="button" aria-pressed={role === r.id} onClick={() => set({ role: r.id })} className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-cond ${role === r.id ? 'border-gold-dim bg-gold/10 text-gold-soft' : 'border-rim text-mist'}`}>
              <RoleIcon role={r.id} size={15} /> {r.name}
            </button>
          ))}
        </div>
        <label className="flex items-center gap-2">
          <span className="label">Configurations</span>
          <select value={af} onChange={(e) => set({ aspect: e.target.value as AspectFilter })} className="rounded border border-rim bg-deep px-2 py-1">
            <option value="all">All</option>
            <option value="none">No Aspect only</option>
            <option value="with">With aspect only</option>
          </select>
        </label>
        <EditorialChip confidence="low" />
      </div>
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
      <p className="mt-6 text-sm text-fog">Applies to patch {ds.dataset.meta.currentPatch}. No statistics are shown because no permitted public match-data source exists for SMITE 2.</p>
    </>
  );
}
