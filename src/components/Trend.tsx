import type { PlayedTrend } from '../types/played';

/** Both weeks need this many games before a change is shown; below it the swing is mostly noise. */
export const TREND_MIN_GAMES = 100;

/** Win-rate change in points (last 7 days minus the 7 days before), or null when the sample is too small. */
export function trendDelta(t: PlayedTrend | undefined): number | null {
  if (!t || t.recent.games < TREND_MIN_GAMES || t.previous.games < TREND_MIN_GAMES) return null;
  return (t.recent.winRate - t.previous.winRate) * 100;
}

const pct = (x: number) => `${(x * 100).toFixed(1)}%`;

export function trendTitle(t: PlayedTrend) {
  return `Last 7 days ${pct(t.recent.winRate)} (${t.recent.games.toLocaleString('en-US')} games), 7 days before ${pct(t.previous.winRate)} (${t.previous.games.toLocaleString('en-US')} games)`;
}

/** Small arrow with the change in win rate this week. Shows nothing when the sample is too small. */
export function TrendBadge({ trend, className = '' }: { trend: PlayedTrend | undefined; className?: string }) {
  const d = trendDelta(trend);
  if (d == null || !trend) return null;
  const flat = Math.abs(d) < 0.5;
  const tone = flat ? 'text-mist' : d > 0 ? 'text-good' : 'text-bad';
  const label = flat ? 'steady' : `${d > 0 ? '+' : '−'}${Math.abs(d).toFixed(1)}`;
  return (
    <span className={`num inline-flex items-center gap-0.5 whitespace-nowrap ${tone} ${className}`} title={trendTitle(trend)} aria-label={`This week: ${flat ? 'steady' : `${d > 0 ? 'up' : 'down'} ${Math.abs(d).toFixed(1)} points`}. ${trendTitle(trend)}`}>
      <span aria-hidden="true">{flat ? '▬' : d > 0 ? '▲' : '▼'}</span>
      {label}
    </span>
  );
}
