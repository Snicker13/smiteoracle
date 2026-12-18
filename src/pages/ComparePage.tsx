import { Link, useSearchParams } from 'react-router-dom';
import { ConfigPicker, type PickerValue } from '../components/ConfigPicker';
import { GodPortrait } from '../components/GodPortrait';
import { ItemIcon } from '../components/ItemIcon';
import { EditorialChip, InsufficientData, PageHeader, TierBadge } from '../components/ui';
import { useData } from '../data/DataContext';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import { hardCcCount } from '../lib/analysis';
import { buildTotals } from '../lib/buildMath';
import { gold, titleCase } from '../lib/format';
import { matchupsFor, sectionMatchups } from '../lib/matchups';
import { decodeConfig, encodeConfig, godUrl } from '../lib/url';
import type { Profile, RoleId } from '../types/data';
import { NO_ASPECT } from '../types/data';

const KEYS: [keyof Profile, string][] = [
  ['damage', 'Damage potential'], ['survivability', 'Survivability'], ['mobility', 'Mobility'], ['crowdControl', 'Crowd control'],
  ['early', 'Early game'], ['late', 'Late game'], ['teamfight', 'Team fights'],
];

function Side({ v }: { v: PickerValue }) {
  const ds = useData();
  const god = ds.god(v.godId);
  if (!god || !v.roleId) return <InsufficientData title="Choose a god and role" />;
  const via = ds.viability(god.id, v.aspectId, v.roleId);
  const build = ds.builds(god.id, v.aspectId, v.roleId)[0];
  const counters = sectionMatchups(matchupsFor(ds, god.id, v.aspectId, v.roleId)).counters;
  const asp = v.aspectId === NO_ASPECT ? 'No Aspect' : ds.aspect(god.id, v.aspectId)?.name;
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <GodPortrait god={god} size={64} />
        <div>
          <Link to={godUrl(god.id, { aspect: v.aspectId, role: v.roleId })} className="font-display text-2xl hover:text-gold-soft">{god.name}</Link>
          <p className="font-cond text-ichor">{asp}, {titleCase(v.roleId)}</p>
        </div>
        <span className="ml-auto"><TierBadge tier={via?.tier ?? 'insufficient-data'} showLabel /></span>
      </div>
      <p className="text-[0.95rem] text-mist">{via?.explanation ?? 'No assessment for this configuration.'}</p>
      <div>
        <p className="label mb-1">Recommended build</p>
        {build ? (
          <>
            <div className="flex flex-wrap gap-1.5">{[build.starter, ...build.core].map((id) => { const it = ds.item(id); return it ? <ItemIcon key={id} item={it} size={34} /> : null; })}</div>
            <p className="num mt-1 text-sm text-fog">{build.name}, {gold(buildTotals(ds, build).totalCost)}</p>
          </>
        ) : <p className="text-fog">No build.</p>}
      </div>
      <div>
        <p className="label mb-1">Hard crowd control in kit</p>
        <p className="num text-parchment">{hardCcCount(ds, god.id) ?? 'Kit not collected'}{v.aspectId !== NO_ASPECT && hardCcCount(ds, god.id) != null ? ' (base kit; the aspect may change this)' : ''}</p>
      </div>
      <div>
        <p className="label mb-1">Counterplay: watch out for</p>
        <p className="text-mist">{counters.length ? counters.map((m) => ds.god(m.opponentGodId)?.name).join(', ') : 'No recorded counters.'}</p>
      </div>
    </div>
  );
}

export default function ComparePage() {
  const ds = useData();
  useDocumentMeta('Compare gods', 'Side-by-side comparison of two SMITE 2 gods, each with its own aspect and role.');
  const [params, setParams] = useSearchParams();
  const a = decodeConfig(params.get('a')) ?? { godId: 'thor', aspectId: NO_ASPECT, roleId: 'jungle' as RoleId };
  const b = decodeConfig(params.get('b')) ?? { godId: 'loki', aspectId: NO_ASPECT, roleId: 'jungle' as RoleId };
  const set = (k: 'a' | 'b', v: PickerValue) => {
    const p = new URLSearchParams(params);
    if (v.godId && v.roleId) p.set(k, encodeConfig({ godId: v.godId, aspectId: v.aspectId, roleId: v.roleId }));
    setParams(p, { replace: true });
  };
  const pa = ds.viability(a.godId, a.aspectId, a.roleId)?.profile;
  const pb = ds.viability(b.godId, b.aspectId, b.roleId)?.profile;
  const na = ds.god(a.godId)?.name ?? 'A';
  const nb = ds.god(b.godId)?.name ?? 'B';

  return (
    <>
      <PageHeader title="Compare" intro="Choose two gods, each with its own aspect and role. Profile ratings are editorial judgements on a 1–5 scale, not measured values." />
      <div className="grid gap-6 md:grid-cols-2">
        <section className="panel space-y-4 p-4" aria-label="First god">
          <ConfigPicker label="First god" requireRole value={a} onChange={(v) => set('a', v)} />
          <Side v={a} />
        </section>
        <section className="panel space-y-4 p-4" aria-label="Second god">
          <ConfigPicker label="Second god" requireRole value={b} onChange={(v) => set('b', v)} />
          <Side v={b} />
        </section>
      </div>
      <section className="panel mt-6 p-5" aria-labelledby="profile-compare">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="profile-compare" className="font-display text-2xl">Profile</h2>
          <EditorialChip confidence="low" />
        </div>
        {pa && pb ? (
          <table className="mt-4 w-full border-collapse text-left">
            <caption className="sr-only">Editorial profile comparison</caption>
            <thead>
              <tr className="label"><th className="py-2 font-medium">Attribute</th><th className="py-2 text-right font-medium">{na}</th><th className="w-1/2 py-2 font-medium" aria-hidden="true" /><th className="py-2 font-medium">{nb}</th></tr>
            </thead>
            <tbody>
              {KEYS.map(([k, l]) => (
                <tr key={k} className="border-t border-rim/60">
                  <th scope="row" className="py-2 font-cond font-medium text-mist">{l}</th>
                  <td className="num px-2 text-right text-parchment">{pa[k]}</td>
                  <td className="px-2">
                    <div className="flex items-center gap-1" aria-hidden="true">
                      <div className="flex flex-1 justify-end"><span className="h-2 rounded-l bg-gold" style={{ width: `${pa[k] * 20}%` }} /></div>
                      <span className="h-4 w-px bg-rim-strong" />
                      <div className="flex-1"><span className="block h-2 rounded-r bg-ichor" style={{ width: `${pb[k] * 20}%` }} /></div>
                    </div>
                  </td>
                  <td className="num px-2 text-parchment">{pb[k]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className="mt-3 text-mist">At least one side has no editorial profile for its configuration, so the profile cannot be compared.</p>
        )}
      </section>
    </>
  );
}
