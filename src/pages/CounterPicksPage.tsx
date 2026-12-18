import { Plus, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ConfigPicker, type PickerValue } from '../components/ConfigPicker';
import { GodPortrait } from '../components/GodPortrait';
import { RoleIcon } from '../components/RoleIcon';
import { Notice, PageHeader, TierBadge } from '../components/ui';
import { useData } from '../data/DataContext';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import { recommendPicks } from '../lib/analysis';
import { decodeConfig, godUrl } from '../lib/url';
import type { RoleId } from '../types/data';
import { NO_ASPECT } from '../types/data';

const empty = (): PickerValue => ({ godId: '', aspectId: NO_ASPECT, roleId: null });

export default function CounterPicksPage() {
  const ds = useData();
  useDocumentMeta('Counter picks', 'Find a SMITE 2 pick for your role against known enemy gods, aspects and roles.');
  const [params] = useSearchParams();
  const preset = decodeConfig(params.get('enemy'));
  const presetOk = preset && ds.god(preset.godId) ? preset : null;
  const [role, setRole] = useState<RoleId>(presetOk?.roleId ?? 'mid');
  const [enemies, setEnemies] = useState<PickerValue[]>(presetOk ? [presetOk] : [empty()]);
  const [allies, setAllies] = useState<PickerValue[]>([]);
  const [includeAspects, setIncludeAspects] = useState(true);

  const chosenEnemies = enemies.filter((e) => e.godId);
  const chosenAllies = allies.filter((a) => a.godId);
  const recs = useMemo(
    () => recommendPicks(ds, { role, enemies: chosenEnemies, allies: chosenAllies, includeAspects }).slice(0, 8),
    [ds, role, enemies, allies, includeAspects],
  );
  const used = [...enemies, ...allies].map((p) => p.godId).filter(Boolean);
  const listEditor = (title: string, list: PickerValue[], setList: (l: PickerValue[]) => void, max: number) => (
    <section className="panel space-y-3 p-4" aria-label={title}>
      <div className="flex items-center justify-between">
        <h2 className="font-display text-xl">{title}</h2>
        <button type="button" disabled={list.length >= max} onClick={() => setList([...list, empty()])} className="inline-flex items-center gap-1 rounded border border-rim px-2 py-1 font-cond text-mist hover:text-gold-soft disabled:opacity-40">
          <Plus size={15} /> Add
        </button>
      </div>
      {list.length === 0 && <p className="text-sm text-fog">None added.</p>}
      {list.map((p, i) => (
        <div key={i} className="flex items-end gap-2">
          <div className="flex-1"><ConfigPicker label={`${title} ${i + 1}`} value={p} exclude={used} onChange={(v) => setList(list.map((x, j) => (j === i ? v : x)))} /></div>
          <button type="button" aria-label={`Remove ${title.toLowerCase()} ${i + 1}`} onClick={() => setList(list.filter((_, j) => j !== i))} className="mb-1 rounded p-1.5 text-fog hover:text-bad"><Trash2 size={17} /></button>
        </div>
      ))}
    </section>
  );

  return (
    <>
      <PageHeader
        title="Counter picks"
        intro="Add the enemy gods you know about, then choose your role. Suggestions combine the editorial role ratings, recorded matchups and your team's damage mix and crowd control. They are reasoned suggestions, not proven results."
      />
      <div className="grid gap-6 lg:grid-cols-[1fr_1.1fr]">
        <div className="space-y-4">
          <section className="panel p-4">
            <h2 className="font-display text-xl">Your role</h2>
            <div className="mt-3 flex flex-wrap gap-2" role="radiogroup" aria-label="Your role">
              {ds.dataset.roles.map((r) => (
                <button key={r.id} type="button" role="radio" aria-checked={role === r.id} onClick={() => setRole(r.id)} className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-cond ${role === r.id ? 'border-gold-dim bg-gold/10 text-gold-soft' : 'border-rim text-mist'}`}>
                  <RoleIcon role={r.id} size={15} /> {r.name}
                </button>
              ))}
            </div>
            <label className="mt-3 flex items-center gap-2 text-mist">
              <input type="checkbox" checked={includeAspects} onChange={(e) => setIncludeAspects(e.target.checked)} className="accent-[#d9b45a]" /> Suggest aspect configurations too
            </label>
          </section>
          {listEditor('Enemies', enemies, setEnemies, 5)}
          {listEditor('Allies', allies, setAllies, 4)}
        </div>
        <section aria-labelledby="recs" aria-live="polite">
          <h2 id="recs" className="font-display text-2xl">Suggestions</h2>
          {!chosenEnemies.length && <p className="mt-2 text-mist">Add at least one enemy to get matchup-based suggestions. Until then the list is sorted by role rating only.</p>}
          {recs.length === 0 ? (
            <div className="mt-4"><Notice>No rated configuration exists for this role yet.</Notice></div>
          ) : (
            <ol className="mt-4 space-y-3">
              {recs.map((r, i) => {
                const g = ds.god(r.godId)!;
                const v = ds.viability(r.godId, r.aspectId, r.roleId)!;
                const asp = r.aspectId === NO_ASPECT ? 'No Aspect' : ds.aspect(r.godId, r.aspectId)?.name;
                return (
                  <li key={`${r.godId}-${r.aspectId}`} className="panel p-4">
                    <div className="flex items-center gap-3">
                      <span className="num w-6 text-fog">{i + 1}</span>
                      <GodPortrait god={g} size={44} />
                      <div className="min-w-0 flex-1">
                        <Link to={godUrl(r.godId, { aspect: r.aspectId, role: r.roleId })} className="font-display text-lg hover:text-gold-soft">{g.name}</Link>
                        <p className="font-cond text-ichor">{asp}</p>
                      </div>
                      <TierBadge tier={v.tier} size="sm" />
                      <span className="num rounded border border-rim px-2 text-mist" title="Editorial score">{r.score}</span>
                    </div>
                    <ul className="mt-3 list-disc space-y-1 pl-5 text-[0.95rem] text-mist">{r.reasons.map((x) => <li key={x}>{x}</li>)}</ul>
                    {r.missing.length > 0 && <p className="mt-2 text-sm text-gold-soft">No matchup data against {r.missing.join(', ')}, so those enemies did not affect this score.</p>}
                  </li>
                );
              })}
            </ol>
          )}
        </section>
      </div>
    </>
  );
}
