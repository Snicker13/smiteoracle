import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ConfigPicker, type PickerValue } from '../components/ConfigPicker';
import { GodPortrait } from '../components/GodPortrait';
import { ItemIcon } from '../components/ItemIcon';
import { Chip, EditorialChip, InsufficientData, PageHeader, TierBadge } from '../components/ui';
import { TopPlayedBuild } from '../components/PlayedPanels';
import { WatchOutFor } from '../components/LiveMatchups';
import { usePlayed } from '../data/played';
import { fetchHeadToHead } from '../lib/matchupApi';
import { useRank } from '../hooks/useRank';
import { useEffect, useState } from 'react';
import { useData } from '../data/DataContext';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import { hardCcCount } from '../lib/analysis';
import { buildTotals } from '../lib/buildMath';
import { gold, isViable, titleCase } from '../lib/format';
import { decodeConfig, encodeConfig, godUrl } from '../lib/url';
import type { Profile, RoleId } from '../types/data';
import { NO_ASPECT } from '../types/data';

const KEYS: [keyof Profile, string][] = [
  ['damage', 'Damage potential'], ['survivability', 'Survivability'], ['mobility', 'Mobility'], ['crowdControl', 'Crowd control'],
  ['early', 'Early game'], ['late', 'Late game'], ['teamfight', 'Team fights'],
];

function Side({ v }: { v: PickerValue }) {
  const ds = useData();
  const played = usePlayed();
  const navigate = useNavigate();
  const god = ds.god(v.godId);
  if (!god || !v.roleId) return <InsufficientData title="Choose a god and role" />;
  const via = ds.viability(god.id, v.aspectId, v.roleId);
  const build = via && isViable(via.tier) ? ds.builds(god.id, v.aspectId, v.roleId)[0] : undefined;
  const ranked = played.status === 'ready' ? played.data.gods[god.id]?.roles[v.roleId] : undefined;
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
        <p className="label mb-1">Ranked, all aspects</p>
        <p className="num text-parchment">
          {played.status === 'loading' ? 'Loading…' : ranked ? `${(ranked.winRate * 100).toFixed(1)}% win rate over ${ranked.games.toLocaleString('en-US')} games (${Math.round(ranked.share * 100)}% of ${god.name}'s games)` : `Rarely played as ${titleCase(v.roleId)}`}
        </p>
      </div>
      <div>
        <TopPlayedBuild godId={god.id} roleId={v.roleId} onOpen={() => navigate(godUrl(god.id, { aspect: v.aspectId, role: v.roleId ?? undefined, tab: 'builds' }))} />
        {!ranked && build ? (
          <>
            <div className="flex flex-wrap gap-1.5">{[build.starter, ...build.core].map((id) => { const it = ds.item(id); return it ? <ItemIcon key={id} item={it} size={34} /> : null; })}</div>
            <p className="num mt-1 text-sm text-fog">{build.name}, {gold(buildTotals(ds, build).totalCost)}</p>
          </>
        ) : null}
      </div>
      <div>
        <p className="label mb-1">Hard crowd control in kit</p>
        <p className="num text-parchment">{hardCcCount(ds, god.id) ?? 'Kit not collected'}{v.aspectId !== NO_ASPECT && hardCcCount(ds, god.id) != null ? ' (base kit; the aspect may change this)' : ''}</p>
      </div>
      <div>
        <p className="label mb-1">Watch out for (ranked)</p>
        <WatchOutFor godId={god.id} roleId={v.roleId} />
      </div>
    </div>
  );
}

function HeadToHead({ a, b }: { a: { godId: string; roleId: RoleId }; b: { godId: string; roleId: RoleId } }) {
  const ds = useData();
  const ga = ds.god(a.godId);
  const gb = ds.god(b.godId);
  const [st, setSt] = useState<{ key: string; r: Awaited<ReturnType<typeof fetchHeadToHead>> | 'error' } | null>(null);
  const rank = useRank();
  const key = `${a.godId}:${a.roleId}:${b.godId}:${rank}`;
  useEffect(() => {
    if (!ga || !gb || ga.id === gb.id) return;
    let alive = true;
    fetchHeadToHead(ga.name, a.roleId, gb.name, rank).then((r) => alive && setSt({ key, r }), () => alive && setSt({ key, r: 'error' }));
    return () => { alive = false; };
  }, [key, ga, gb, a.roleId, rank]);
  if (!ga || !gb || ga.id === gb.id) return null;
  const cur = st?.key === key ? st.r : undefined;
  return (
    <section className="panel mt-6 p-5" aria-label="Head to head">
      <h2 className="font-display text-2xl">Head to head</h2>
      {cur === undefined && <p className="mt-2 text-fog">Loading ranked results…</p>}
      {cur === 'error' && <p className="mt-2 text-mist">Ranked results could not be loaded right now.</p>}
      {cur === null && <p className="mt-2 text-mist">{ga.name} ({titleCase(a.roleId)}) and {gb.name} have not met in recorded ranked games.</p>}
      {cur && cur !== 'error' && (
        <p className="num mt-2 text-lg text-parchment">
          {ga.name} as {titleCase(a.roleId)} won <span className={cur.delta >= 0 ? 'text-good' : 'text-bad'}>{(cur.winRate * 100).toFixed(1)}%</span> of {cur.games} ranked games against {gb.name}
          <span className="text-mist"> ({cur.delta >= 0 ? '+' : ''}{(cur.delta * 100).toFixed(1)} points vs {ga.name}&apos;s usual {(cur.baseline * 100).toFixed(1)}%).</span>
          {cur.games < 30 && <span className="ml-2 align-middle"><Chip tone="warn">Small sample</Chip></span>}
        </p>
      )}
      <p className="mt-2 text-xs text-fog">Ranked Conquest, {rank === 'demigod' ? 'Demigod only' : 'Master and above'}, last 30 days, any role for {gb.name}. Stats by <a className="link" href="https://smitebrain.com" target="_blank" rel="noreferrer">smitebrain</a>.</p>
    </section>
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
      <PageHeader title="Compare" intro="Choose two gods, each with its own aspect and role: ranked win rates, real builds and how they did against each other. The profile at the bottom is editorial." />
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
      <HeadToHead a={a} b={b} />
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
