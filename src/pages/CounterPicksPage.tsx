import { Plus, Trash2 } from 'lucide-react';
import { useCallback, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ConfigPicker, type PickerValue } from '../components/ConfigPicker';
import { GodPortrait } from '../components/GodPortrait';
import { RoleIcon } from '../components/RoleIcon';
import { Chip, Notice, PageHeader, TierBadge } from '../components/ui';
import { useData } from '../data/DataContext';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import { recommendPicks } from '../lib/analysis';
import { useCounterPicks, type CounterCandidate } from '../lib/counterApi';
import { decodeConfig, godUrl } from '../lib/url';
import type { RoleId } from '../types/data';
import { NO_ASPECT } from '../types/data';

const empty = (): PickerValue => ({ godId: '', aspectId: NO_ASPECT, roleId: null });
const pct = (n: number) => `${(n * 100).toFixed(1)}%`;
const SMALL = 30;

export default function CounterPicksPage() {
  const ds = useData();
  useDocumentMeta('Counter picks', 'Find a SMITE 2 pick for your role against the enemy gods, from ranked match results.');
  const [params] = useSearchParams();
  const preset = decodeConfig(params.get('enemy'));
  const presetOk = preset && ds.god(preset.godId) ? preset : null;
  const [role, setRole] = useState<RoleId>(presetOk?.roleId ?? 'mid');
  const [enemies, setEnemies] = useState<PickerValue[]>(presetOk ? [presetOk] : [empty()]);

  const chosen = enemies.filter((e) => e.godId);
  const enemyNames = useMemo(() => chosen.map((e) => ds.god(e.godId)!.name), [chosen, ds]);
  const byName = useMemo(() => new Map(ds.dataset.gods.map((g) => [g.name.toLowerCase(), g.id])), [ds]);
  const idByName = useCallback((n: string) => byName.get(n.toLowerCase()), [byName]);
  const state = useCounterPicks(role, enemyNames, idByName);
  const used = enemies.map((p) => p.godId).filter(Boolean);
  const taken = new Set(used);

  return (
    <>
      <PageHeader
        title="Counter picks"
        intro="Add the enemy gods, choose your role, and see which gods actually won most against them in ranked games."
      />
      <div className="grid gap-6 lg:grid-cols-[1fr_1.3fr]">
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
          </section>
          <section className="panel space-y-3 p-4" aria-label="Enemies">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl">Enemies</h2>
              <button type="button" disabled={enemies.length >= 5} onClick={() => setEnemies([...enemies, empty()])} className="inline-flex items-center gap-1 rounded border border-rim px-2 py-1 font-cond text-mist hover:text-gold-soft disabled:opacity-40">
                <Plus size={15} /> Add
              </button>
            </div>
            {enemies.map((p, i) => (
              <div key={i} className="flex items-end gap-2">
                <div className="flex-1"><ConfigPicker label={`Enemy ${i + 1}`} value={p} exclude={used} onChange={(v) => setEnemies(enemies.map((x, j) => (j === i ? v : x)))} /></div>
                <button type="button" aria-label={`Remove enemy ${i + 1}`} onClick={() => setEnemies(enemies.filter((_, j) => j !== i))} className="mb-1 rounded p-1.5 text-fog hover:text-bad"><Trash2 size={17} /></button>
              </div>
            ))}
            <p className="text-sm text-fog">Up to 5. With several enemies, a pick needs games against each of them, so add the ones that matter most (usually your lane opponents) first.</p>
          </section>
        </div>

        <section aria-labelledby="recs" aria-live="polite">
          <h2 id="recs" className="font-display text-2xl">Best picks</h2>
          {state.status === 'idle' && <p className="mt-2 text-mist">Add at least one enemy god.</p>}
          {state.status === 'loading' && <p className="mt-2 text-fog">Looking up ranked results…</p>}
          {state.status === 'ready' && (
            <>
              <p className="mt-2 text-sm text-mist">
                Ranked Conquest, {state.result.rank === 'master' ? 'Master and above' : 'Obsidian and above (Master had too few games)'}, last 30 days. Sorted by the matchup win rate you can count on (its lower bound), so small samples rank lower.
              </p>
              {state.result.candidates.filter((c) => !taken.has(c.godId)).length === 0 ? (
                <div className="mt-4"><Notice>No {role} pick has enough games against all of these enemies. Remove one enemy and try again.</Notice></div>
              ) : (
                <ol className="mt-4 space-y-3">
                  {state.result.candidates.filter((c) => !taken.has(c.godId)).map((c, i) => <CandidateRow key={c.godId} c={c} i={i} role={role} />)}
                </ol>
              )}
              <p className="mt-4 text-xs text-fog">
                Stats by <a className="link" href="https://smitebrain.com" target="_blank" rel="noreferrer">smitebrain</a>, loaded live. Win rates count all aspects together.
              </p>
            </>
          )}
          {state.status === 'error' && <EditorialFallback role={role} enemies={chosen} message={state.message} />}
        </section>
      </div>
    </>
  );
}

function CandidateRow({ c, i, role }: { c: CounterCandidate; i: number; role: RoleId }) {
  const ds = useData();
  const g = ds.god(c.godId);
  if (!g) return null;
  const up = c.against.delta >= 0;
  return (
    <li className="panel p-4">
      <div className="flex items-center gap-3">
        <span className="num w-6 text-fog">{i + 1}</span>
        <GodPortrait god={g} size={44} />
        <div className="min-w-0 flex-1">
          <Link to={godUrl(c.godId, { aspect: NO_ASPECT, role, tab: 'builds' })} className="font-display text-lg hover:text-gold-soft">{g.name}</Link>
          <p className="num text-sm text-mist">{pct(c.overall.winRate)} win rate overall as {role} ({c.overall.games.toLocaleString('en-US')} games)</p>
        </div>
        <div className="text-right">
          <p className={`num font-display text-xl ${up ? 'text-good' : 'text-mist'}`}>{pct(c.against.winRate)}</p>
          <p className="num text-xs text-fog">vs these enemies</p>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        {c.perEnemy.map((m) => {
          const e = ds.god(m.godId);
          return (
            <span key={m.godId} className="num inline-flex items-center gap-1.5 rounded border border-rim px-2 py-0.5 text-sm text-mist">
              {e && <GodPortrait god={e} size={20} />}vs {e?.name ?? m.godId}: {pct(m.winRate)} <span className="text-fog">({m.games})</span>
            </span>
          );
        })}
        <span className={`num text-sm ${up ? 'text-good' : 'text-fog'}`}>{up ? '+' : ''}{(c.against.delta * 100).toFixed(1)} points vs his usual</span>
        {c.against.games < SMALL && <Chip tone="warn" title="Fewer than 30 games against these enemies">Small sample</Chip>}
      </div>
    </li>
  );
}

/** Used only when smitebrain can't be reached: SmiteOracle's editorial reasoning. */
function EditorialFallback({ role, enemies, message }: { role: RoleId; enemies: PickerValue[]; message: string }) {
  const ds = useData();
  const recs = recommendPicks(ds, { role, enemies, allies: [], includeAspects: true }).slice(0, 8);
  return (
    <div className="mt-3 space-y-3">
      <Notice>Ranked results could not be loaded ({message}). Showing SmiteOracle&apos;s editorial suggestions instead.</Notice>
      <ol className="space-y-3">
        {recs.map((r, i) => {
          const g = ds.god(r.godId)!;
          const v = ds.viability(r.godId, r.aspectId, r.roleId)!;
          return (
            <li key={`${r.godId}-${r.aspectId}`} className="panel p-4">
              <div className="flex items-center gap-3">
                <span className="num w-6 text-fog">{i + 1}</span>
                <GodPortrait god={g} size={44} />
                <Link to={godUrl(r.godId, { aspect: r.aspectId, role: r.roleId })} className="min-w-0 flex-1 font-display text-lg hover:text-gold-soft">{g.name}</Link>
                <TierBadge tier={v.tier} size="sm" />
              </div>
              <ul className="mt-3 list-disc space-y-1 pl-5 text-[0.95rem] text-mist">{r.reasons.map((x) => <li key={x}>{x}</li>)}</ul>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
