import { Check } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { BuildEditor } from '../components/BuildEditor';
import { UserBuildCard } from '../components/MyBuildsSection';
import { InsufficientData, PageHeader } from '../components/ui';
import { useData } from '../data/DataContext';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import { decodeBuild, saveBuild, useMyBuilds, type UserBuild } from '../lib/myBuilds';
import { godUrl } from '../lib/url';

/** Every build saved in this browser, and the landing spot for shared build links (?build=…). */
export default function MyBuildsPage() {
  const ds = useData();
  const builds = useMyBuilds();
  const [params, setParams] = useSearchParams();
  const code = params.get('build');
  const shared = useMemo(() => (code ? decodeBuild(code, ds) : null), [code, ds]);
  const [editing, setEditing] = useState<UserBuild | null>(null);
  const [savedName, setSavedName] = useState<string | null>(null);
  useDocumentMeta(shared ? `${shared.name}: shared build` : 'My builds', 'Your own SMITE 2 builds, saved in this browser and shareable by link.');

  const dropCode = () => { const p = new URLSearchParams(params); p.delete('build'); setParams(p, { replace: true }); };
  const keepShared = () => {
    if (!shared) return;
    saveBuild(shared);
    setSavedName(shared.name);
    dropCode();
  };

  const byGod = useMemo(() => {
    const m = new Map<string, UserBuild[]>();
    for (const b of builds) m.set(b.godId, [...(m.get(b.godId) ?? []), b]);
    return [...m.entries()].sort((a, b) => (ds.god(a[0])?.name ?? '').localeCompare(ds.god(b[0])?.name ?? ''));
  }, [builds, ds]);

  return (
    <div className="space-y-8">
      <PageHeader title="My builds" intro="Builds you made are saved in this browser, on this device. Share one with the Copy share link button: whoever opens the link can save it too." />

      {code && !shared && (
        <InsufficientData title="This build link does not work">The link is incomplete or for a god that is not on the site. Ask for the link again.</InsufficientData>
      )}
      {shared && (
        <section aria-label="Shared build" className="space-y-3">
          <h2 className="font-display text-2xl font-bold">Shared with you</h2>
          <UserBuildCard b={shared} showGod actions={false} />
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={keepShared} className="rounded-[3px] border border-gold bg-gold/20 px-5 py-2 font-cond text-[1.05rem] font-semibold text-gold-soft hover:bg-gold/30">Save to my builds</button>
            <button type="button" onClick={dropCode} className="rounded-[3px] border border-rim px-4 py-2 font-cond text-[1.05rem] text-parchment hover:border-rim-strong">Dismiss</button>
          </div>
        </section>
      )}
      {savedName && <p role="status" className="flex items-center gap-2 text-good"><Check size={18} aria-hidden="true" />Saved “{savedName}” to your builds.</p>}

      {editing ? (
        <BuildEditor key={editing.id} initial={editing} onCancel={() => setEditing(null)} onSave={(b) => { saveBuild(b); setEditing(null); }} />
      ) : byGod.length ? (
        byGod.map(([godId, list]) => (
          <section key={godId} className="space-y-3" aria-label={ds.god(godId)?.name ?? godId}>
            {list.map((b) => <UserBuildCard key={b.id} b={b} showGod onEdit={() => setEditing(b)} />)}
          </section>
        ))
      ) : (
        !shared && (
          <div className="panel p-6">
            <p className="text-mist">No builds yet. Open a god, go to the <b className="text-parchment">Builds</b> tab and press <b className="text-parchment">New build</b>, or copy a ranked build there and change it.</p>
            <Link to={godUrl('achilles')} className="link mt-3 inline-block font-cond">Try it with Achilles</Link>
          </div>
        )
      )}
    </div>
  );
}
