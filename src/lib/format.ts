import type { Confidence, MatchupRating, RoleId, Tier, VerificationStatus } from '../types/data';

export const ROLE_ORDER: RoleId[] = ['solo', 'jungle', 'mid', 'carry', 'support'];

export const TIER_RANK: Record<Tier, number> = {
  S: 6, A: 5, B: 4, C: 3, D: 2, 'not-recommended': 1, 'insufficient-data': 0,
};

export const TIER_LABEL: Record<Tier, string> = {
  S: 'Excellent', A: 'Strong', B: 'Viable', C: 'Situational', D: 'Off-meta',
  'not-recommended': 'Not recommended', 'insufficient-data': 'Insufficient data',
};

export const TIER_SHORT: Record<Tier, string> = {
  S: 'S', A: 'A', B: 'B', C: 'C', D: 'D', 'not-recommended': '—', 'insufficient-data': '?',
};

/** Tiers that count as a playable configuration worth showing builds for. */
export const VIABLE_TIERS: Tier[] = ['S', 'A', 'B', 'C'];
export const isViable = (t: Tier) => VIABLE_TIERS.includes(t);

export const MATCHUP_LABEL: Record<MatchupRating, string> = {
  'hard-counter': 'Hard counter',
  'strong-counter': 'Strong counter',
  even: 'Even',
  favorable: 'Favorable',
  'highly-favorable': 'Highly favorable',
};

export const MATCHUP_SCORE: Record<MatchupRating, number> = {
  'hard-counter': -3, 'strong-counter': -2, even: 0, favorable: 2, 'highly-favorable': 3,
};

export const CONTEXT_LABEL = { lane: 'Lane', jungle: 'Jungle / ganks', 'duo-lane': 'Duo lane', teamfight: 'Team fight' } as const;

export const CONFIDENCE_LABEL: Record<Confidence, string> = { low: 'Low confidence', medium: 'Medium confidence', high: 'High confidence' };

export const VERIFICATION_LABEL: Record<VerificationStatus, string> = {
  verified: 'Verified against source',
  partial: 'Partly verified',
  editorial: 'Editorial',
  demo: 'Demonstration data',
  'needs-review': 'Needs review',
};

export const STAT_LABELS: Record<string, string> = {
  strength: 'Strength', intelligence: 'Intelligence', attackDamage: 'Attack Damage', attackSpeed: 'Attack Speed',
  criticalChance: 'Critical Chance', penetration: 'Penetration', 'penetration%': 'Penetration (%)', lifesteal: 'Lifesteal', cooldownRate: 'Cooldown Rate',
  maxHealth: 'Max Health', maxMana: 'Max Mana', healthRegen: 'Health Regen', manaRegen: 'Mana Regen',
  physicalProtection: 'Physical Protection', magicalProtection: 'Magical Protection', tenacity: 'Tenacity',
  plating: 'Plating', dampening: 'Dampening', echo: 'Echo', pathfinding: 'Pathfinding', movementSpeed: 'Movement Speed',
};

export const statLabel = (k: string) => STAT_LABELS[k] ?? k;
export const gold = (n: number | null | undefined) => (n == null ? '—' : `${n.toLocaleString('en-US')} g`);
export const titleCase = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
