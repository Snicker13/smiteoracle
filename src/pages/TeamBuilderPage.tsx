import { Link } from 'react-router-dom';
import { useSearchParams } from 'react-router-dom';
import { GodPortrait } from '../components/GodPortrait';
import { RoleIcon } from '../components/RoleIcon';
import { InsufficientData, PageHeader, TierBadge } from '../components/ui';
import { useData } from '../data/DataContext';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import { analyzeTeam, type TeamSlot } from '../lib/analysis';
import { aspectOptions } from '../lib/config';
import { ROLE_ORDER } from '../lib/format';
import { godUrl } from '../lib/url';
import { NO_ASPECT } from '../types/data';
import type { RoleId } from '../types/data';
import { usePlayed } from '../data/played';
import { SmitebrainCredit } from '../components/PlayedPanels';
import { resolveConfig } from '../lib/config';
import { titleCase } from '../lib/format';
import { ProfileBars } from './GodDetailPage';

export default function TeamBuilderPage() {
  const ds = useData();
  useDocumentMeta('Team builder', 'Build a five-god SMITE 2 Conquest team and see its role coverage, damage mix, strengths and weaknesses.');
  const [params, setParams] = useSearchParams();
  const slots: TeamSlot[] = ROLE_ORDER.map((roleId) => {
    const [godId, aspectId] = (params.get(roleId) ?? '').split(':');
    return { roleId, godId: godId && ds.god(godId) ? godId : null, aspectId: aspectId || NO_ASPECT };
  });
  const setSlot = (roleId: string, godId: string | null, aspectId: string) => {
    const p = new URLSearchParams(params);
    if (godId) p.set(roleId, `${godId}:${aspectId}`);
    else p.delete(roleId);
    setParams(p, { replace: true });
  };
  const a = analyzeTeam(ds, slots);
  const played = usePlayed();
  const rankedOf = (godId: string | null, roleId: RoleId) => (godId && played.status === 'ready' ? played.data.gods[godId]?.roles[roleId] : undefined);
  const picked = slots.filter((s) => s.godId).map((s) => ({ s, r: rankedOf(s.godId, s.roleId) }));
  const withData = picked.filter((x) => x.r && x.r.games >= 50);
  const avgWr = withData.length ? withData.reduce((t, x) => t + x.r!.winRate, 0) / withData.length : null;
  const offRole = picked.filter((x) => !x.r || x.r.games < 50).map((x) => `${ds.god(x.s.godId!)!.name} (${titleCase(x.s.roleId)})`);
  const used = slots.map((s) => s.godId).filter(Boolean);

  return (
    <>
      <PageHeader title="Team builder" intro="Fill each Conquest role. You see each pick's ranked win rate in its role, plus an editorial profile of the team. The team is saved in the address, so you can share the link." />
      <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
        <ul className="space-y-3">
          {slots.map((s) => {
            const role = ds.dataset.roles.find((r) => r.id === s.roleId)!;
            const god = s.godId ? ds.god(s.godId) : null;
            const v = god ? ds.viability(god.id, s.aspectId, s.roleId) : null;
            return (
              <li key={s.roleId} className="panel flex flex-wrap items-center gap-3 p-3">
                <span className="flex w-24 items-center gap-2 font-cond text-parchment"><RoleIcon role={s.roleId} size={18} className="text-gold-soft" />{role.name}</span>
                {god ? <GodPortrait god={god} size={40} /> : <span className="grid h-10 w-10 place-items-center rounded-full border border-dashed border-rim text-fog">?</span>}
                <label className="min-w-[9rem] flex-1">
                  <span className="sr-only">{role.name} god</span>
                  <select value={s.godId ?? ''} onChange={(e) => setSlot(s.roleId, e.target.value || null, e.target.value ? resolveConfig(ds, e.target.value, { role: s.roleId }).aspectId : NO_ASPECT)} className="w-full rounded border border-rim bg-deep px-2 py-1.5">
                    <option value="">Empty</option>
                    {ds.dataset.gods.filter((g) => !used.includes(g.id) || g.id === s.godId).map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
                  </select>
                </label>
                <label className="min-w-[9rem] flex-1">
                  <span className="sr-only">{role.name} aspect</span>
                  <select disabled={!god} value={s.aspectId} onChange={(e) => setSlot(s.roleId, s.godId, e.target.value)} className="w-full rounded border border-rim bg-deep px-2 py-1.5 disabled:opacity-50">
                    {(god ? aspectOptions(ds, god.id) : [{ id: NO_ASPECT, name: 'No Aspect' }]).map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
                  </select>
                </label>
                {god && <TierBadge tier={v?.tier ?? 'insufficient-data'} size="sm" />}
                {god && (() => {
                  const r = rankedOf(god.id, s.roleId);
                  if (played.status !== 'ready') return null;
                  return r && r.games >= 50
                    ? <span className="num text-sm text-mist" title={`${r.games} ranked games as ${role.name}`}>{(r.winRate * 100).toFixed(1)}%</span>
                    : <span className="font-cond text-sm text-gold-soft" title="Fewer than 50 ranked games in this role">Rarely played here</span>;
                })()}
                {god && <Link className="link font-cond text-sm" to={godUrl(god.id, { aspect: s.aspectId, role: s.roleId })}>Guide</Link>}
              </li>
            );
          })}
        </ul>
        <section className="space-y-4" aria-labelledby="analysis">
          <h2 id="analysis" className="font-display text-2xl">Analysis</h2>
          {a.filled === 0 ? (
            <p className="text-mist">Pick at least one god to start.</p>
          ) : (
            <>
              <div className="panel p-4" aria-label="Ranked strength">
                <p className="label">Ranked strength</p>
                {played.status === 'loading' && <p className="text-fog">Loading ranked stats…</p>}
                {played.status === 'ready' && (avgWr != null ? (
                  <p className="num text-2xl text-gold-soft">{(avgWr * 100).toFixed(1)}% <span className="text-base text-mist">average win rate of {withData.length} pick{withData.length > 1 ? 's' : ''} in their roles</span></p>
                ) : <p className="text-mist">No pick has enough ranked games in its role yet.</p>)}
                {played.status === 'ready' && offRole.length > 0 && <p className="mt-2 text-sm text-gold-soft">Rarely played in this role at high rank: {offRole.join(', ')}.</p>}
                {played.status === 'ready' && <div className="mt-2"><SmitebrainCredit source={played.data.source} /></div>}
              </div>
              <div className="panel p-4">
                <p className="label">Role coverage</p>
                <p className="num text-2xl text-gold-soft">{a.filled} / 5</p>
                <p className="label mt-3">Damage mix</p>
                <div className="mt-1 flex h-3 overflow-hidden rounded bg-rim" role="img" aria-label={`${a.physical} physical, ${a.magical} magical`}>
                  <span className="bg-bad/80" style={{ width: `${(a.physical / a.filled) * 100}%` }} />
                  <span className="bg-aegean/80" style={{ width: `${(a.magical / a.filled) * 100}%` }} />
                </div>
                <p className="mt-1 text-sm text-mist">{a.physical} physical, {a.magical} magical</p>
              </div>
              {a.averages ? (
                <div className="panel p-4">
                  <p className="label mb-3">Average profile of {a.profiled} assessed picks (editorial)</p>
                  <ProfileBars profile={a.averages} />
                </div>
              ) : (
                <InsufficientData>None of the picks has an editorial profile for its role yet.</InsufficientData>
              )}
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="panel p-4">
                  <h3 className="font-display text-lg text-good">Strengths</h3>
                  {a.strengths.length ? <ul className="mt-2 list-disc space-y-1 pl-5 text-mist">{a.strengths.map((s) => <li key={s}>{s}</li>)}</ul> : <p className="mt-2 text-fog">Add more assessed picks.</p>}
                </div>
                <div className="panel p-4">
                  <h3 className="font-display text-lg text-bad">Weaknesses</h3>
                  {a.weaknesses.length ? <ul className="mt-2 list-disc space-y-1 pl-5 text-mist">{a.weaknesses.map((s) => <li key={s}>{s}</li>)}</ul> : <p className="mt-2 text-fog">None found from the available data.</p>}
                </div>
              </div>
              {a.unassessed.length > 0 && <p className="text-sm text-gold-soft">No assessment for: {a.unassessed.join(', ')}. They count for damage type only.</p>}
            </>
          )}
        </section>
      </div>
    </>
  );
}
