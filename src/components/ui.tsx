import { AlertTriangle, BadgeCheck, CircleHelp, Clock, PenLine } from 'lucide-react';
import type { ReactNode } from 'react';
import type { Confidence, Tier, VerificationStatus } from '../types/data';
import { CONFIDENCE_LABEL, TIER_LABEL, TIER_SHORT, VERIFICATION_LABEL } from '../lib/format';

const TIER_CLASS: Record<Tier, string> = {
  S: 'text-tier-s border-tier-s/60 bg-tier-s/10',
  A: 'text-tier-a border-tier-a/60 bg-tier-a/10',
  B: 'text-tier-b border-tier-b/60 bg-tier-b/10',
  C: 'text-tier-c border-tier-c/60 bg-tier-c/10',
  D: 'text-tier-d border-tier-d/50 bg-tier-d/10',
  'not-recommended': 'text-tier-nr border-tier-nr/60 bg-transparent',
  'insufficient-data': 'text-fog border-rim border-dashed bg-transparent',
};

export function TierBadge({ tier, size = 'md', showLabel = false }: { tier: Tier; size?: 'sm' | 'md' | 'lg'; showLabel?: boolean }) {
  const dims = size === 'lg' ? 'h-12 min-w-12 text-3xl' : size === 'sm' ? 'h-6 min-w-6 text-sm' : 'h-8 min-w-8 text-lg';
  return (
    <span className="inline-flex items-center gap-2">
      <span
        className={`inline-grid place-items-center rounded-[3px] border px-1 font-display leading-none ${dims} ${TIER_CLASS[tier]}`}
        title={TIER_LABEL[tier]}
        aria-label={`Tier: ${TIER_LABEL[tier]}`}
      >
        {TIER_SHORT[tier]}
      </span>
      {showLabel && <span className="label">{TIER_LABEL[tier]}</span>}
    </span>
  );
}

const TIER_SOLID: Record<Tier, string> = {
  S: 'bg-tier-s text-abyss',
  A: 'bg-tier-a text-abyss',
  B: 'bg-tier-b text-abyss',
  C: 'bg-tier-c text-abyss',
  D: 'bg-tier-d text-abyss',
  'not-recommended': 'bg-tier-nr text-parchment',
  'insufficient-data': 'bg-slate text-mist',
};

/** Filled tier block for use on top of god art, where outlined badges get lost. */
export function TierBlock({ tier, size = 'md' }: { tier: Tier; size?: 'md' | 'lg' }) {
  const dims = size === 'lg' ? 'h-12 min-w-12 text-[1.9rem]' : 'h-7 min-w-7 text-[1.05rem]';
  return (
    <span
      className={`inline-grid place-items-center rounded-[3px] px-1 font-display font-bold leading-none shadow-[0_2px_8px_rgb(0_0_0/0.6),inset_0_0_0_1px_rgb(255_255_255/0.25)] ${dims} ${TIER_SOLID[tier]}`}
      title={TIER_LABEL[tier]}
      aria-label={`Tier: ${TIER_LABEL[tier]}`}
    >
      {TIER_SHORT[tier]}
    </span>
  );
}

export function tierTextClass(t: Tier) {
  return TIER_CLASS[t].split(' ')[0];
}

export function Chip({ children, tone = 'default', title }: { children: ReactNode; tone?: 'default' | 'gold' | 'ichor' | 'warn' | 'good' | 'bad'; title?: string }) {
  const tones = {
    default: 'border-rim text-mist',
    gold: 'border-gold-dim text-gold-soft',
    ichor: 'border-ichor/50 text-ichor',
    warn: 'border-gold/50 text-gold',
    good: 'border-good/50 text-good',
    bad: 'border-bad/50 text-bad',
  };
  return (
    <span title={title} className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2 py-0.5 font-cond text-[0.8rem] leading-5 ${tones[tone]}`}>
      {children}
    </span>
  );
}

export function SourceChip({ status }: { status: VerificationStatus }) {
  const Icon = status === 'verified' ? BadgeCheck : status === 'editorial' ? PenLine : CircleHelp;
  const tone = status === 'verified' ? 'good' : status === 'editorial' ? 'ichor' : 'warn';
  return (
    <Chip tone={tone} title={VERIFICATION_LABEL[status]}>
      <Icon size={13} aria-hidden="true" /> {VERIFICATION_LABEL[status]}
    </Chip>
  );
}

export function EditorialChip({ confidence }: { confidence: Confidence }) {
  return (
    <Chip tone="ichor" title="Maintainer assessment from kit analysis, not measured match data">
      <PenLine size={13} aria-hidden="true" /> Editorial, {CONFIDENCE_LABEL[confidence].toLowerCase()}
    </Chip>
  );
}

export function OutdatedChip({ patch }: { patch: string }) {
  return (
    <Chip tone="warn" title="Checked on an older patch; may no longer be accurate">
      <Clock size={13} aria-hidden="true" /> Checked on {patch}
    </Chip>
  );
}

export function InsufficientData({ title = 'Insufficient data', children }: { title?: string; children?: ReactNode }) {
  return (
    <div className="rounded-md border border-dashed border-rim p-5 text-mist" role="status">
      <p className="flex items-center gap-2 font-cond text-lg text-parchment">
        <CircleHelp size={18} aria-hidden="true" className="text-fog" /> {title}
      </p>
      {children && <div className="mt-1.5 max-w-prose text-[0.95rem] leading-relaxed">{children}</div>}
    </div>
  );
}

export function Notice({ children, tone = 'warn', action }: { children: ReactNode; tone?: 'warn' | 'info'; action?: ReactNode }) {
  return (
    <div
      role="status"
      className={`flex flex-wrap items-start gap-3 rounded-md border px-4 py-3 text-[0.95rem] ${tone === 'warn' ? 'border-gold/40 bg-gold/5 text-gold-soft' : 'border-aegean/40 bg-aegean/5 text-parchment'}`}
    >
      <AlertTriangle size={18} aria-hidden="true" className="mt-0.5 shrink-0" />
      <div className="min-w-0 flex-1">{children}</div>
      {action}
    </div>
  );
}

export function StatsOrNone({ stats }: { stats: { winRate: number; pickRate: number; sampleSize: number; source: string; sourceUrl: string } | null }) {
  if (!stats)
    return (
      <p className="label">
        Win rate, pick rate, sample size: <span className="text-fog">insufficient data</span>
      </p>
    );
  return (
    <p className="label num">
      Win rate {(stats.winRate * 100).toFixed(1)}%, pick rate {(stats.pickRate * 100).toFixed(1)}%, {stats.sampleSize.toLocaleString()} matches, source{' '}
      <a className="link" href={stats.sourceUrl} target="_blank" rel="noreferrer">{stats.source}</a>
    </p>
  );
}

export function PageHeader({ title, intro, children }: { title: string; intro?: ReactNode; children?: ReactNode }) {
  return (
    <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div className="max-w-2xl">
        <h1 className="font-display text-4xl text-parchment sm:text-5xl">{title}</h1>
        <span className="ornament mt-3" aria-hidden="true" />
        {intro && <p className="mt-3 text-[1.05rem] leading-relaxed text-mist">{intro}</p>}
      </div>
      {children}
    </header>
  );
}
