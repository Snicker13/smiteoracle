import type { RoleId } from './data';

/** Aggregated ranked match data from the public smitebrain API (https://smitebrain.com). Real numbers, never estimated. */
export interface PlayedRate {
  games: number;
  winRate: number; // 0..1
  lo: number; // lower bound of the win-rate interval
  hi: number; // upper bound
}

export interface PlayedItem extends PlayedRate {
  itemId?: string; // our item id, when the item exists in items.json
  name: string;
  useRate: number; // 0..1 share of games in this role that used the item
}

export interface PlayedAspect extends PlayedRate {
  aspectId: string | null; // 'none' for No Aspect, null if the aspect is not in aspects.json
  name: string;
  useRate: number;
}

export interface PlayedMatchup extends PlayedRate {
  opponentGodId: string;
  opponentRole: RoleId | null;
  delta: number; // win-rate difference against this god's usual win rate in the role
}

export interface PlayedRef {
  itemId?: string;
  name: string;
}

export interface PlayedPick extends PlayedRef {
  count: number;
  tags?: string[]; // what the item is for, e.g. prot-magical, anti-heal
  magEnemies?: number | null; // average magical gods on the enemy team when this item was taken here
  parts?: PlayedRef[]; // tier-1 parts (first item only), in recipe order
}

/** Consensus build from recent individual ranked builds that started with the same item. */
export interface PlayedStarterBuild {
  starter: PlayedRef;
  magEnemies?: number | null; // average magical gods on the enemy team in these games
  builds: number;
  wins: number;
  winRate: number;
  demigodBuilds: number;
  slots: PlayedSlot[];
  paths?: PlayedPath[]; // the same starter split by first item, most played first
  relics: PlayedPick[];
  curios?: PlayedPick[];
}

export interface PlayedSlot {
  position: number;
  of: number;
  picks: PlayedPick[]; // picks[0] is the chosen item
}

/** Builds with the same starter and the same first item. */
export interface PlayedPath {
  first: PlayedRef;
  builds: number;
  wins: number;
  winRate: number;
  slots: PlayedSlot[];
}

/** Ranked results of the last 7 days against the 7 days before. */
export interface PlayedTrend {
  recent: { games: number; winRate: number };
  previous: { games: number; winRate: number };
}

export interface PlayedRole extends PlayedRate {
  share: number; // share of this god's games played in this role
  trend?: PlayedTrend;
  aspects: PlayedAspect[];
  starters: PlayedItem[];
  relics: PlayedItem[];
  core: PlayedItem[];
  matchups: PlayedMatchup[];
  keptBuilds?: number;
  topBuilds?: number; // of keptBuilds, how many are from Demigod games
  starterBuilds?: PlayedStarterBuild[]; // Master and above
  starterBuildsTop?: PlayedStarterBuild[]; // Demigod only
}

/** A god's Master+ win rate on the current patch and the one before (patch impact). */
export interface PlayedPatchSide { games: number; winRate: number; roles: Partial<Record<RoleId, { games: number; winRate: number }>> }
export interface PlayedPatch { current: PlayedPatchSide; previous: PlayedPatchSide }

export interface PlayedGod extends PlayedRate {
  pickRate: number;
  trend?: PlayedTrend;
  patch?: PlayedPatch;
  roles: Partial<Record<RoleId, PlayedRole>>;
}

export interface PlayedSource {
  name: string;
  url: string;
  api: string;
  rank: string;
  rankLabel: string;
  window: string;
  startsAt: string;
  endsAt: string;
  patches: string[];
  computedAt: string;
  fetchedAt: string;
  sample: { matches: number; games: number; winRate: number };
  buildRanks?: string[];
  trendWindow?: { recent: string; previous: string; fetchedAt: string };
  patchWindow?: { current: string; previous: string };
}

/** Stats for one rank other than the default Master+ (same shape, without builds, matchups or trends). */
export interface PlayedRank {
  source: Partial<PlayedSource>;
  gods: Record<string, PlayedRate & { pickRate: number; roles: Partial<Record<RoleId, PlayedRole>> }>;
  items?: Record<string, PlayedRate & { useRate: number }>;
}

export interface PlayedData {
  source: PlayedSource;
  gods: Record<string, PlayedGod>;
  /** Per item, all gods and roles: games it was in, win rate, share of games (useRate). */
  items?: Record<string, PlayedRate & { useRate: number }>;
  /** Demigod-only stats, for the rank switch. */
  ranks?: { demigod?: PlayedRank };
}

/** Which gods buy an item, per role (from each god's most-bought items in ranked games). */
export interface ItemUsageRow {
  godId: string;
  role: RoleId;
  kind: 'core' | 'starter' | 'relic';
  games: number;
  winRate: number;
  useRate: number;
}
export type ItemUsage = Record<string, ItemUsageRow[]>;
