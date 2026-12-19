// Shared data model. Every UI component reads data through these types via the
// DataProvider, never from hard-coded literals.

export type RoleId = 'solo' | 'jungle' | 'mid' | 'carry' | 'support';
export type GameModeId = 'conquest';
export type AspectId = string; // 'none' means "No Aspect"
export const NO_ASPECT = 'none' as const;

export type Tier = 'S' | 'A' | 'B' | 'C' | 'D' | 'not-recommended' | 'insufficient-data';

/** verified: checked against the cited source. partial: some fields checked.
 *  editorial: opinion of the maintainers, not measured. demo: placeholder fixture. */
export type VerificationStatus = 'verified' | 'partial' | 'editorial' | 'demo' | 'needs-review';
export type RecommendationType = 'editorial' | 'statistical';
export type Confidence = 'low' | 'medium' | 'high';
export type ReviewStatus = 'draft' | 'reviewed';

export interface Provenance {
  sourceUrl: string | null;
  lastUpdated: string; // ISO date
  patch: string; // e.g. "OB50"
  verification: VerificationStatus;
}

/** Only filled when a real, citable dataset exists. Never estimated. */
export interface MatchStats {
  winRate: number; // 0..1
  pickRate: number; // 0..1
  sampleSize: number;
  source: string;
  sourceUrl: string;
  collectedAt: string;
}

export interface Role {
  id: RoleId;
  name: string;
  short: string;
  description: string;
}

export interface GameMode {
  id: GameModeId;
  name: string;
  roles: RoleId[];
}

export interface God extends Provenance {
  id: string;
  name: string;
  title: string | null;
  pantheon: string;
  attackRange: 'melee' | 'ranged';
  damageType: 'physical' | 'magical';
  /** The single role the official wiki lists for the god. A fact, not a rating. */
  wikiRole: RoleId;
  releaseDate: string | null;
  /** 'full' = kit, aspects and editorial configurations exist. 'roster' = listing only. */
  detailLevel: 'full' | 'roster';
  /** complete: every aspect is in aspects.json. partial: some known. unknown: not collected. */
  aspectCoverage: 'complete' | 'partial' | 'unknown';
  aspectNote?: string;
  /** Optional local portrait path; overrides `image`. */
  portrait?: string | null;
  /** File name of the god icon on the SMITE 2 Wiki (loaded at runtime, not bundled). */
  image?: string | null;
  specializations?: string[];
}

export type CcType =
  | 'stun' | 'root' | 'slow' | 'knockback' | 'blind' | 'disarm' | 'knockup' | 'tremble' | 'push' | 'cc';

export interface Ability {
  slot: 'passive' | 'basic' | '1' | '2' | '3' | '4';
  name: string;
  summary: string;
  cc?: CcType[];
  damage?: 'physical' | 'magical' | 'true' | 'mixed' | 'none';
  tags?: string[]; // e.g. 'mobility', 'heal', 'buff', 'wall'
}

export interface AbilitySet extends Provenance {
  godId: string;
  abilities: Ability[];
}

export interface AspectChange {
  slot: Ability['slot'];
  change: string;
}

export interface Aspect extends Provenance {
  id: AspectId;
  godId: string;
  name: string;
  summary: string;
  changes: AspectChange[];
  introducedPatch?: string;
  availableFrom?: string;
  /** Announced (e.g. in patch notes) but not in the game yet: hidden from pickers and lists. */
  status?: 'unreleased';
  statusNote?: string;
}

/** Editorial 1–5 profile used for comparison and team analysis. */
export interface Profile {
  damage: number;
  survivability: number;
  mobility: number;
  crowdControl: number;
  early: number;
  late: number;
  teamfight: number;
}

export interface RoleViability extends Provenance {
  godId: string;
  aspectId: AspectId;
  roleId: RoleId;
  gameMode: GameModeId;
  tier: Tier;
  recommendationType: RecommendationType;
  confidence: Confidence;
  reviewStatus: ReviewStatus;
  explanation: string;
  playstyle?: string;
  strengths?: string[];
  weaknesses?: string[];
  profile?: Profile;
  stats: MatchStats | null;
  /** Set when ranked data changed the rating: the original editorial tier and text. */
  editorialTier?: Tier;
  editorialExplanation?: string;
  /** 'ranked' when the tier comes from match data (see scripts/apply-ranked-tiers.ts). */
  tierSource?: 'ranked' | 'usage';
}

export type ItemCategory =
  | 'starter' | 'upgraded-starter' | 'offensive' | 'defensive' | 'hybrid' | 'relic' | 'curio' | 'consumable' | 'component';

export interface ItemStat {
  stat: string; // canonical key, see STAT_LABELS
  value: number;
  unit?: '%' | '';
}

export interface Item extends Provenance {
  id: string;
  name: string;
  category: ItemCategory;
  tier: 1 | 2 | 3 | null;
  cost: number | null; // total cost in gold
  stats: ItemStat[] | null; // null = not collected yet
  passive?: string | null;
  active?: string | null;
  cooldown?: number | null;
  upgradesTo?: string | null; // item id
  notes?: string;
  /** Full effect text from the game, when passive and active are not split (filled from smitebrain). */
  effect?: string | null;
  /** Where stats and effect came from, when not the wiki page in sourceUrl. */
  statsSource?: { name: string; url: string };
  /** File name of the item icon on the SMITE 2 Wiki (loaded at runtime, not bundled). */
  image?: string | null;
}

export interface BuildPhaseAdvice {
  early: string;
  mid: string;
  late: string;
  powerSpikes: string[];
}

export interface SituationalSwap {
  itemId: string;
  replaces?: string; // item id
  when: string;
}

export interface Build extends Provenance {
  id: string;
  godId: string;
  aspectId: AspectId;
  roleId: RoleId;
  gameMode: GameModeId;
  name: string;
  archetype: 'damage' | 'tank' | 'bruiser' | 'hybrid' | 'utility' | 'anti-heal' | 'situational' | 'crit' | 'on-hit';
  isRecommended: boolean;
  recommendationType: RecommendationType;
  confidence: Confidence;
  reviewStatus: ReviewStatus;
  starter: string;
  relics: string[];
  /** Ordered purchase sequence of completed items. */
  core: string[];
  situational: SituationalSwap[];
  itemNotes: Record<string, string>;
  abilityOrder: { priority: Array<'1' | '2' | '3' | '4'>; firstLevels: Array<'1' | '2' | '3' | '4'>; note: string };
  phases: BuildPhaseAdvice;
  summary: string;
  stats: MatchStats | null;
}

/** Rating from the SUBJECT's point of view against the opponent. */
export type MatchupRating = 'hard-counter' | 'strong-counter' | 'even' | 'favorable' | 'highly-favorable';
export type MatchupContext = 'lane' | 'jungle' | 'duo-lane' | 'teamfight';

export interface Matchup extends Provenance {
  id: string;
  godId: string;
  /** Specific aspect, 'none', or '*' when it applies regardless of the subject's aspect. */
  aspectId: AspectId | '*';
  roleId: RoleId;
  opponentGodId: string;
  opponentAspectId: AspectId | '*';
  opponentRoleId: RoleId;
  context: MatchupContext;
  rating: MatchupRating;
  explanation: string;
  abilitiesToWatch: string[];
  counterplay: string;
  counterItems: string[]; // item ids
  recommendationType: RecommendationType;
  confidence: Confidence;
  stats: MatchStats | null;
}

export interface Synergy extends Provenance {
  id: string;
  a: { godId: string; aspectId: AspectId | '*'; roleId: RoleId };
  b: { godId: string; aspectId: AspectId | '*'; roleId: RoleId };
  strength: 1 | 2 | 3;
  explanation: string;
  recommendationType: RecommendationType;
  confidence: Confidence;
}

export interface PatchNote {
  id: string; // "OB50"
  name: string;
  date: string;
  url: string;
  officialUrl?: string | null;
  summary: string[] | null; // own-words summary; null = not summarised
  newGods: string[];
  newAspects: string[];
  godChanges?: { buffs: string[]; nerfs: string[]; other: string[] };
  itemChanges?: { buffs: string[]; nerfs: string[]; other: string[] };
}

export interface Source {
  id: string;
  name: string;
  url: string;
  license: string;
  usedFor: string;
  accessedAt: string;
}

export interface DatasetMeta {
  currentPatch: string;
  currentPatchName: string;
  currentPatchDate: string;
  datasetVersion: string;
  lastReviewed: string;
  playableGodCount: number;
  notes: string[];
}

export interface Dataset {
  meta: DatasetMeta;
  roles: Role[];
  gameModes: GameMode[];
  gods: God[];
  abilities: AbilitySet[];
  aspects: Aspect[];
  items: Item[];
  viability: RoleViability[];
  builds: Build[];
  matchups: Matchup[];
  synergies: Synergy[];
  patches: PatchNote[];
  sources: Source[];
}
