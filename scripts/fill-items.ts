/**
 * Fills stats, effect text and cooldown for items that only have a name and cost,
 * from smitebrain's public item data (https://smitebrain.com/items). Items already
 * checked against the wiki are left alone. Run with: NODE_USE_ENV_PROXY=1 npx tsx scripts/fill-items.ts
 */
import { readFileSync, writeFileSync } from 'node:fs';
import type { Item, ItemStat } from '../src/types/data';

const FILE = new URL('../src/data/items.json', import.meta.url);
const API = 'https://api.smitebrain.com/v1/items';

interface SbStat { stat: string; value: number; unit: 'flat' | 'percent' }
interface SbItem {
  slug: string; name: string; status: string; type: string; cost: number | null;
  hasActiveEffect: boolean; cooldown: number | null; stats: SbStat[] | null;
  summary: string | null; description: string | null; url: string;
}

// smitebrain stat key → our canonical key (see STAT_LABELS in src/lib/format.ts)
const KEY: Record<string, string> = {
  health: 'maxHealth', mana: 'maxMana', manaRegen: 'manaRegen', healthRegen: 'healthRegen',
  strength: 'strength', intelligence: 'intelligence', attackDamage: 'attackDamage', attackSpeed: 'attackSpeed',
  critChance: 'criticalChance', lifesteal: 'lifesteal', cooldownRate: 'cooldownRate',
  physicalProtection: 'physicalProtection', physicalProtectionItem: 'physicalProtection',
  magicalProtection: 'magicalProtection', magicalProtectionItem: 'magicalProtection',
  magicalPenetration: 'penetration', physicalPenetration: 'penetration',
  plating: 'plating', dampening: 'dampening', tenacity: 'tenacity',
  echo: 'echo', pathfinding: 'pathfinding', movementSpeed: 'movementSpeed',
};

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');

function convert(stats: SbStat[]): ItemStat[] {
  return stats.map((s) => {
    const stat = KEY[s.stat];
    if (!stat) throw new Error(`Unknown smitebrain stat ${s.stat}`);
    return { stat, value: s.value, unit: s.unit === 'percent' ? '%' : '' };
  });
}

/** Cleans the game text: drops the trailing "Cooldown: Ns" (shown separately) and tidies spacing. */
function effectText(d: string | null): string | null {
  if (!d) return null;
  const t = d.replace(/\r/g, '').replace(/\n?\s*Cooldown:\s*\d+(\.\d+)?s\s*$/i, '').replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
  return t || null;
}

async function main() {
  const res = await fetch(API, { headers: { Accept: 'application/json' } });
  if (!res.ok) throw new Error(`smitebrain answered ${res.status}`);
  const sb = ((await res.json()) as { data: SbItem[] }).data.filter((x) => x.status === 'active');
  const byName = new Map(sb.map((x) => [norm(x.name), x]));
  const items = JSON.parse(readFileSync(FILE, 'utf8')) as Item[];
  const today = new Date().toISOString().slice(0, 10);
  let filled = 0;
  const missing: string[] = [];
  for (const it of items) {
    if (it.verification === 'verified' || it.category === 'consumable' || it.category === 'component') continue;
    const s = byName.get(norm(it.name));
    if (!s) { missing.push(it.name); continue; }
    it.stats = convert(s.stats ?? []);
    const text = effectText(s.description);
    it.passive = null;
    it.active = null;
    it.effect = text;
    it.cooldown = s.cooldown ?? null;
    if (it.cost == null && s.cost != null) it.cost = s.cost;
    it.statsSource = { name: 'smitebrain', url: s.url };
    it.verification = 'verified';
    it.lastUpdated = today;
    delete it.notes;
    filled++;
  }
  writeFileSync(FILE, JSON.stringify(items, null, 1) + '\n');
  console.log(`Filled ${filled} items from smitebrain.${missing.length ? ` Not found there: ${missing.join(', ')}` : ''}`);
}

main().catch((e) => { console.error(e); process.exit(1); });
