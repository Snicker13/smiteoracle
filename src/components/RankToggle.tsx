import { RANK_HINT, RANK_LABEL, setRank, useRank, type Rank } from '../hooks/useRank';

/** Switch every ranked number on the site between Master+ and Demigod only. */
export function RankToggle({ className = '' }: { className?: string }) {
  const rank = useRank();
  return (
    <div role="radiogroup" aria-label="Rank" className={`inline-flex items-center gap-1 rounded-[3px] border border-rim bg-abyss/60 p-0.5 ${className}`}>
      {(['master', 'demigod'] as Rank[]).map((r) => (
        <button
          key={r}
          type="button"
          role="radio"
          aria-checked={rank === r}
          onClick={() => setRank(r)}
          title={RANK_HINT[r]}
          className={`rounded-[2px] px-3 py-1 font-cond text-[0.95rem] font-semibold transition-colors ${rank === r ? 'bg-gold/20 text-gold-soft shadow-[inset_0_0_0_1px_var(--color-gold-dim)]' : 'text-mist hover:text-parchment'}`}
        >
          {RANK_LABEL[r]}<span className="ml-1 hidden font-normal text-fog sm:inline">{RANK_HINT[r]}</span>
        </button>
      ))}
    </div>
  );
}
