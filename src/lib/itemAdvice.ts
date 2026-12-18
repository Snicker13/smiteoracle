/** Turns item tags from the sync into plain advice. All wording is SmiteOracle's own. */
export interface AdvicePick {
  name: string;
  count: number;
  tags?: string[];
  magEnemies?: number | null;
}

const has = (p: AdvicePick, t: string) => (p.tags ?? []).includes(t);

/** One line on when to take this item. */
export function adviceFor(p: AdvicePick): string {
  if (has(p, 'anti-heal')) return 'Cuts enemy healing. Take it against healers and lifesteal.';
  if (has(p, 'prot-magical')) return 'Magical protection. Take it against mages and other magical damage.';
  if (has(p, 'prot-physical')) return 'Physical protection. Take it against physical damage: hunters, assassins and warriors.';
  if (has(p, 'prot-both')) return 'Protects against both damage types. Safe when the enemy team is mixed.';
  if (has(p, 'penetration')) return 'Penetration. Take it when enemies stack protections or play tanks.';
  if (has(p, 'anti-crit')) return 'Reduces critical hits. Take it against crit hunters.';
  if (has(p, 'tenacity')) return 'Tenacity. Take it against teams with lots of crowd control.';
  if (has(p, 'crit')) return 'Critical strikes. Most damage when you are ahead.';
  if (has(p, 'lifesteal')) return 'Lifesteal. Sustain for long fights.';
  if (has(p, 'attack-speed')) return 'Attack speed. More basic-attack damage.';
  if (has(p, 'cooldown')) return 'Cooldown rate. Use your abilities more often.';
  if (has(p, 'active')) return 'Has an active effect. Use it at the right moment in fights.';
  if (has(p, 'health')) return 'Extra health for more durability.';
  if (has(p, 'strength') || has(p, 'intelligence')) return 'Raw damage.';
  return 'Popular pick in this slot.';
}

/** Players' real choice, if the enemy team's damage mix clearly differed. */
export function evidenceFor(p: AdvicePick, groupAvg: number | null | undefined): string | null {
  if (p.magEnemies == null || groupAvg == null || p.count < 4) return null;
  const d = p.magEnemies - groupAvg;
  if (d >= 0.5) return `Players took it more against magical teams (${p.magEnemies.toFixed(1)} magical enemies on average, usually ${groupAvg.toFixed(1)}).`;
  if (d <= -0.5) return `Players took it more against physical teams (${p.magEnemies.toFixed(1)} magical enemies on average, usually ${groupAvg.toFixed(1)}).`;
  return null;
}

/** A short "against X take A, against Y take B" line when the options clearly split. */
export function slotHint(picks: AdvicePick[]): string | null {
  const mag = picks.find((p) => has(p, 'prot-magical'));
  const phys = picks.find((p) => has(p, 'prot-physical'));
  const heal = picks.find((p) => has(p, 'anti-heal'));
  const parts: string[] = [];
  if (mag && phys) parts.push(`against magical damage take ${mag.name}, against physical damage take ${phys.name}`);
  else if (mag) parts.push(`against magical damage take ${mag.name}`);
  else if (phys) parts.push(`against physical damage take ${phys.name}`);
  if (heal) parts.push(`against healers take ${heal.name}`);
  if (!parts.length) return null;
  const s = parts.join('; ');
  return s.charAt(0).toUpperCase() + s.slice(1) + '.';
}
