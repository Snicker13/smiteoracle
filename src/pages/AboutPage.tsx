import type { ReactNode } from 'react';
import { PageHeader } from '../components/ui';
import { useData } from '../data/DataContext';
import { useDocumentMeta } from '../hooks/useDocumentMeta';

export default function AboutPage() {
  const { dataset: d } = useData();
  useDocumentMeta('Data and sources', 'Where SmiteOracle data comes from, what is verified and what is editorial.');
  const full = d.gods.filter((g) => g.detailLevel === 'full');
  const verifiedItems = d.items.filter((i) => i.verification === 'verified').length;
  const rows: [string, string, ReactNode][] = [
    ['Roster', `${d.gods.length} gods: name, pantheon, attack type, wiki role, release date`, 'Verified against the SMITE 2 Wiki'],
    ['Kits', `${full.length} gods`, 'Verified, summarised in our own words'],
    ['Aspects', `${d.aspects.length} aspects`, 'Verified from god pages and patch notes'],
    ['Items', `${d.items.length} items, ${verifiedItems} with stats and effects`, 'Costs from the item list; stats from item pages'],
    ['Role ratings', `${d.viability.length} god × aspect × role ratings`, 'Editorial draft, low to medium confidence'],
    ['Builds', `${d.builds.length} builds`, 'Editorial draft'],
    ['Matchups', `${d.matchups.length} matchups`, 'Editorial draft'],
    ['Images', `${d.gods.filter((g) => g.image).length} god icons, ${d.items.filter((i) => i.image).length} item icons`, 'Loaded from the SMITE 2 Wiki at view time; not copied into SmiteOracle'],
    ['Ranked stats and played builds', 'Win rate and games per god and role, most-built items, aspect use, results against common opponents. Ranked Conquest, Master and above, last 30 days', <>Stats by <a className="link" href="https://smitebrain.com" target="_blank" rel="noreferrer">smitebrain</a> (public API, refreshed daily)</>],
  ];
  return (
    <div className="max-w-4xl">
      <PageHeader title="Data and sources" intro="What SmiteOracle knows, where it comes from, and how sure we are." />
      <table className="w-full border-collapse text-left text-[0.95rem]">
        <caption className="sr-only">Data coverage</caption>
        <thead><tr className="label"><th className="py-2 font-medium">Data</th><th className="py-2 font-medium">Coverage</th><th className="py-2 font-medium">Status</th></tr></thead>
        <tbody>
          {rows.map(([a, b, c]) => (
            <tr key={a} className="border-t border-rim/60 align-top"><th scope="row" className="py-2 pr-4 font-cond font-medium">{a}</th><td className="py-2 pr-4 text-mist">{b}</td><td className="py-2 text-mist">{c}</td></tr>
          ))}
        </tbody>
      </table>
      <h2 className="mt-10 font-display text-2xl">How to read ratings</h2>
      <p className="mt-2 leading-relaxed text-mist">
        Tiers (S, A, B, C, D, Not recommended) are editorial judgements from reading each kit and aspect. They are not computed from matches. “Insufficient data” means nobody has assessed that configuration; SmiteOracle never fills gaps with guesses. Builds are only published for configurations rated C or better.
      </p>
      <h2 className="mt-8 font-display text-2xl">Sources</h2>
      <ul className="mt-3 space-y-3">
        {d.sources.map((s) => (
          <li key={s.id} className="panel p-4">
            <a className="link font-display text-lg" href={s.url} target="_blank" rel="noreferrer">{s.name}</a>
            <p className="mt-1 text-sm text-mist">Used for: {s.usedFor}. License: {s.license}. Accessed {s.accessedAt}.</p>
          </li>
        ))}
      </ul>
      <h2 className="mt-8 font-display text-2xl">Disclaimer</h2>
      <p className="mt-2 leading-relaxed text-mist">
        SmiteOracle is an unofficial, non-commercial fan project. It is not affiliated with or endorsed by Hi-Rez Studios or Titan Forge Games. SMITE and all related names are trademarks of Hi-Rez Studios. God icons and item icons are Hi-Rez property: SmiteOracle stores only their file names and your browser loads them from the SMITE 2 Wiki. SmiteOracle has no licence for them; if an image is unavailable, a generated emblem is shown instead. Text derived from the SMITE 2 Wiki is shared under CC BY-NC-SA 3.0.
      </p>
      <p className="mt-3 text-sm text-fog">Dataset {d.meta.datasetVersion}, last reviewed {d.meta.lastReviewed}.</p>
    </div>
  );
}
