import { Check, Copy, Link2 } from 'lucide-react';
import { useState } from 'react';
import { useData } from '../data/DataContext';
import type { Build } from '../types/data';
import { buildAsText, buildTotals } from '../lib/buildMath';
import { gold, statLabel, titleCase } from '../lib/format';
import { isOutdated } from '../lib/outdated';
import { ItemIcon } from './ItemIcon';
import { Chip, EditorialChip, OutdatedChip, StatsOrNone } from './ui';

async function copy(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

export function BuildCard({ build, shareUrl }: { build: Build; shareUrl: string }) {
  const ds = useData();
  const [copied, setCopied] = useState<'build' | 'link' | 'failed' | null>(null);
  const totals = buildTotals(ds, build);
  const kit = ds.abilities(build.godId);
  const slotName = (s: string) => kit?.abilities.find((a) => a.slot === s)?.name ?? `Ability ${s}`;
  const item = (id: string) => ds.item(id);

  const flash = (k: 'build' | 'link', ok: boolean) => {
    setCopied(ok ? k : 'failed');
    window.setTimeout(() => setCopied(null), 1800);
  };

  return (
    <article className="panel hairline-gold p-5" aria-labelledby={`build-${build.id}`}>
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 id={`build-${build.id}`} className="font-display text-2xl">{build.name}</h3>
          <div className="mt-2 flex flex-wrap gap-2">
            {build.isRecommended && <Chip tone="gold">Recommended</Chip>}
            <Chip>{titleCase(build.archetype)}</Chip>
            <EditorialChip confidence={build.confidence} />
            <Chip title="Review status">{build.reviewStatus === 'draft' ? 'Draft, awaiting review' : 'Reviewed'}</Chip>
            {isOutdated(build, ds.dataset.meta) && <OutdatedChip patch={build.patch} />}
          </div>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={async () => flash('build', await copy(buildAsText(ds, build, shareUrl)))} className="inline-flex items-center gap-1.5 rounded border border-rim px-3 py-1.5 font-cond text-mist hover:border-gold-dim hover:text-gold-soft">
            {copied === 'build' ? <Check size={16} /> : <Copy size={16} />} {copied === 'build' ? 'Copied' : 'Copy build'}
          </button>
          <button type="button" onClick={async () => flash('link', await copy(shareUrl))} className="inline-flex items-center gap-1.5 rounded border border-rim px-3 py-1.5 font-cond text-mist hover:border-gold-dim hover:text-gold-soft">
            {copied === 'link' ? <Check size={16} /> : <Link2 size={16} />} {copied === 'link' ? 'Copied' : 'Copy link'}
          </button>
        </div>
      </header>
      {copied === 'failed' && <p role="alert" className="mt-2 text-sm text-bad">Clipboard is blocked here. Copy the address bar instead.</p>}
      <p className="mt-3 max-w-prose text-mist">{build.summary}</p>

      <div className="mt-5 grid gap-6 lg:grid-cols-[auto_1fr]">
        <div className="flex gap-6">
          <div>
            <h4 className="label mb-2">Starter</h4>
            {item(build.starter) && <ItemIcon item={item(build.starter)!} showName note={build.itemNotes[build.starter]} />}
          </div>
          <div>
            <h4 className="label mb-2">Relics</h4>
            <div className="flex gap-3">
              {build.relics.map((r) => item(r) && <ItemIcon key={r} item={item(r)!} showName />)}
            </div>
          </div>
        </div>
        <div>
          <h4 className="label mb-2">Purchase order</h4>
          <ol className="flex flex-wrap gap-x-3 gap-y-3">
            {build.core.map((id, i) => (
              <li key={id} className="relative flex flex-col items-center">
                <span className="num absolute -left-1 -top-1 z-10 grid h-5 w-5 place-items-center rounded-full border border-gold-dim bg-abyss text-[0.75rem] text-gold-soft" aria-hidden="true">{i + 1}</span>
                {item(id) && <ItemIcon item={item(id)!} showName note={build.itemNotes[id]} />}
              </li>
            ))}
          </ol>
        </div>
      </div>

      {build.situational.length > 0 && (
        <div className="mt-5">
          <h4 className="label mb-2">Situational swaps</h4>
          <ul className="space-y-2">
            {build.situational.map((s) => (
              <li key={s.itemId + (s.replaces ?? '')} className="flex items-center gap-3">
                {item(s.itemId) && <ItemIcon item={item(s.itemId)!} size={34} />}
                <span className="text-[0.95rem] text-mist">
                  <b className="font-semibold text-parchment">{item(s.itemId)?.name}</b>
                  {s.replaces && <> instead of {item(s.replaces)?.name}</>}: {s.when}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="mt-6 grid gap-6 md:grid-cols-2">
        <div>
          <h4 className="label mb-2">Ability leveling</h4>
          <p className="text-parchment">
            First levels: <span className="num text-gold-soft">{build.abilityOrder.firstLevels.join(' › ')}</span>
          </p>
          <ol className="mt-2 space-y-1">
            {build.abilityOrder.priority.map((s, i) => (
              <li key={s} className="flex items-center gap-2 text-[0.95rem]">
                <span className="num w-5 text-fog">{i + 1}.</span>
                <span className="num rounded border border-rim px-1.5 text-gold-soft">{s}</span>
                <span className="text-mist">{slotName(s)}{s === '4' ? ' (whenever available)' : ''}</span>
              </li>
            ))}
          </ol>
          <p className="mt-2 text-sm text-fog">{build.abilityOrder.note}</p>
        </div>
        <div>
          <h4 className="label mb-2">Totals</h4>
          <p className="num text-xl text-gold-soft">{totals.totalCost != null ? gold(totals.totalCost) : 'Cost unknown'}</p>
          <dl className="mt-2 grid grid-cols-2 gap-x-4 gap-y-0.5 text-[0.92rem]">
            {Object.entries(totals.stats).map(([k, v]) => (
              <div key={k} className="num flex justify-between border-b border-rim/50 py-0.5">
                <dt className="text-mist">{statLabel(k)}</dt>
                <dd className="text-parchment">+{v.value}{v.unit}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-2 text-sm text-fog">
            Gold for the starter and six items. Stats are the raw numbers printed on the items; passives, adaptive bonuses, evolutions, god base stats and caps are not included.
            {!totals.statsComplete && ' Some items have no collected stats, so totals are incomplete.'}
          </p>
        </div>
      </div>

      <div className="mt-6 grid gap-4 md:grid-cols-3">
        {(['early', 'mid', 'late'] as const).map((k) => (
          <div key={k}>
            <h4 className="label mb-1">{titleCase(k)} game</h4>
            <p className="text-[0.95rem] leading-relaxed text-mist">{build.phases[k]}</p>
          </div>
        ))}
      </div>
      <p className="mt-4 text-[0.95rem] text-mist">
        <span className="label">Power spikes: </span>{build.phases.powerSpikes.join(', ')}
      </p>
      <div className="mt-4 border-t border-rim pt-3"><StatsOrNone stats={build.stats} /></div>
    </article>
  );
}
