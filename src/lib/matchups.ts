import type { DataSource } from '../data/provider';
import type { Matchup, RoleId } from '../types/data';

export interface MatchupSections {
  counters: Matchup[]; // opponents that beat this configuration
  strongAgainst: Matchup[]; // opponents this configuration beats
  neutral: Matchup[];
}

/** Matchups that apply to exactly this god/aspect/role (aspect-specific entries or '*'). */
export function matchupsFor(ds: DataSource, godId: string, aspectId: string, roleId: RoleId): Matchup[] {
  return ds.matchups(godId).filter((m) => m.roleId === roleId && (m.aspectId === aspectId || m.aspectId === '*'));
}

const ORDER = { 'hard-counter': 0, 'strong-counter': 1, 'highly-favorable': 0, favorable: 1, even: 0 } as const;

export function sectionMatchups(list: Matchup[]): MatchupSections {
  const s: MatchupSections = { counters: [], strongAgainst: [], neutral: [] };
  for (const m of list) {
    if (m.rating === 'hard-counter' || m.rating === 'strong-counter') s.counters.push(m);
    else if (m.rating === 'favorable' || m.rating === 'highly-favorable') s.strongAgainst.push(m);
    else s.neutral.push(m);
  }
  s.counters.sort((a, b) => ORDER[a.rating] - ORDER[b.rating]);
  s.strongAgainst.sort((a, b) => ORDER[a.rating] - ORDER[b.rating]);
  return s;
}
