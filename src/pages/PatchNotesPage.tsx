import { ExternalLink } from 'lucide-react';
import { Link } from 'react-router-dom';
import { PatchImpact } from '../components/PatchImpact';
import { Chip, PageHeader } from '../components/ui';
import { useData } from '../data/DataContext';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import { isOutdated } from '../lib/outdated';
import { godUrl } from '../lib/url';

export default function PatchNotesPage() {
  const ds = useData();
  useDocumentMeta('Patch notes', 'Recent SMITE 2 patches with short summaries and links to the full notes.');
  const { meta } = ds.dataset;
  const stale = [...ds.dataset.builds, ...ds.dataset.matchups, ...ds.dataset.viability].filter((e) => isOutdated(e, meta)).length;
  const godLinks = (ids: string[]) =>
    ids.map((id, i) => {
      const g = ds.god(id);
      return (
        <span key={id}>
          {i > 0 && ', '}
          {g ? <Link className="link" to={godUrl(id)}>{g.name}</Link> : id}
        </span>
      );
    });
  const itemNames = (ids: string[]) => ids.map((id) => ds.item(id)?.name ?? id).join(', ');

  return (
    <>
      <PageHeader title="Patch notes" intro="Short summaries in our own words with links to the complete notes. SmiteOracle data is checked against the current patch; anything checked on an older patch is flagged where it appears." />
      <div className="panel mb-6 p-4 text-[0.95rem]">
        Current data patch: <b className="text-gold-soft">{meta.currentPatch}, {meta.currentPatchName}</b> ({meta.currentPatchDate}).{' '}
        {stale ? `${stale} ratings, builds or matchups were last checked on an older patch.` : 'All ratings, builds and matchups were checked on this patch.'}
      </div>
      <ol className="space-y-4">
        {ds.dataset.patches.map((p) => (
          <li key={p.id} className="panel p-5">
            <div className="flex flex-wrap items-baseline justify-between gap-3">
              <h2 className="font-display text-2xl">{p.id}: {p.name}</h2>
              <time className="num text-mist" dateTime={p.date}>{p.date}</time>
            </div>
            {p.id === meta.currentPatch && <div className="mt-2"><Chip tone="gold">Current</Chip></div>}
            {p.summary ? (
              <ul className="mt-3 list-disc space-y-1 pl-5 text-mist">{p.summary.map((s) => <li key={s}>{s}</li>)}</ul>
            ) : (
              <p className="mt-3 text-fog">Not summarised yet. Read the full notes for details.</p>
            )}
            <dl className="mt-3 grid gap-x-4 gap-y-1 text-[0.95rem] sm:grid-cols-[9rem_1fr]">
              {p.newGods.length > 0 && <><dt className="label">New gods</dt><dd>{godLinks(p.newGods)}</dd></>}
              {p.godChanges && p.godChanges.buffs.length > 0 && <><dt className="label">God buffs</dt><dd className="text-mist">{godLinks(p.godChanges.buffs)}</dd></>}
              {p.godChanges && p.godChanges.nerfs.length > 0 && <><dt className="label">God nerfs</dt><dd className="text-mist">{godLinks(p.godChanges.nerfs)}</dd></>}
              {p.godChanges && p.godChanges.other.length > 0 && <><dt className="label">Other god changes</dt><dd className="text-mist">{godLinks(p.godChanges.other)}</dd></>}
              {p.itemChanges && p.itemChanges.buffs.length > 0 && <><dt className="label">Item buffs</dt><dd className="text-mist">{itemNames(p.itemChanges.buffs)}</dd></>}
              {p.itemChanges && p.itemChanges.nerfs.length > 0 && <><dt className="label">Item nerfs</dt><dd className="text-mist">{itemNames(p.itemChanges.nerfs)}</dd></>}
              {p.itemChanges && p.itemChanges.other.length > 0 && <><dt className="label">Other item changes</dt><dd className="text-mist">{itemNames(p.itemChanges.other)}</dd></>}
            </dl>
            <PatchImpact patch={p} />
            <a href={p.url} target="_blank" rel="noreferrer" className="link mt-3 inline-flex items-center gap-1 font-cond">Full notes on the SMITE 2 Wiki <ExternalLink size={14} /></a>
          </li>
        ))}
      </ol>
    </>
  );
}
