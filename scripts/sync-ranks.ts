/**
 * Adds two things to src/data/played-builds.json, after sync-smitebrain.ts and sync-trends.ts:
 *  1. ranks.demigod: the same per-god and per-role stats (aspects, starters, relics, core items) for
 *     Demigod only (5000+ SR), so the site can switch between Master+ and Demigod.
 *  2. patch: each god's Master+ win rate on the current patch and on the previous one (patch impact).
 * NODE_USE_ENV_PROXY=1 npx tsx scripts/sync-ranks.ts
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { Aspect, Item } from '../src/types/data';
import type { PlayedData, PlayedRank } from '../src/types/played';

const API = 'https://api.smitebrain.com/v1';
const WINDOW = '30d';
const LIMIT = 10;
const MIN_ROLE_GAMES = 15;
const PAUSE_MS = 300;
const ROLES = ['solo', 'jungle', 'mid', 'carry', 'support'] as const;
const dataDir = resolve(import.meta.dirname, '../src/data');
const file = resolve(dataDir, 'played-builds.json');

interface Raw {
  role?: string; games: number; wins?: number; winRate: number; winRateLowerBound: number; winRateUpperBound: number;
  share?: number; useRate?: number; pickRate?: number; aspect?: string | null; item?: string; type?: string;
}
interface Resp {
  data: Raw & { roles: Raw[]; aspects: Raw[]; starters: Raw[]; relics: Raw[]; core: Raw[] };
  meta: { names: Record<string, string>; computedAt: string; scope: { window: { id: string; patch: string | null; startsAt: string; endsAt: string; patches: string[] } }; sample: { matches: number; games: number; winRate: number } };
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const r4 = (n: number) => Math.round(n * 10000) / 10000;
const slugify = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const aspectKey = (s: string) => s.toLowerCase().replace(/^aspect of (the )?/, '').replace(/[^a-z]/g, '');

async function get<T>(path: string): Promise<T> {
  for (let attempt = 1; ; attempt++) {
    const res = await fetch(API + path, { headers: { Accept: 'application/json' } });
    if (res.ok) return (await res.json()) as T;
    if (attempt >= 4 || (res.status < 500 && res.status !== 429)) throw new Error(`${res.status} for ${path}`);
    await sleep(4000 * attempt);
  }
}

async function main() {
  const data = JSON.parse(readFileSync(file, 'utf8')) as PlayedData;
  const aspects = JSON.parse(readFileSync(resolve(dataDir, 'aspects.json'), 'utf8')) as Aspect[];
  const items = new Set((JSON.parse(readFileSync(resolve(dataDir, 'items.json'), 'utf8')) as Item[]).map((i) => i.id));
  const sbItems = (await get<{ data: { id: string; slug: string }[] }>('/items')).data;
  const itemBySbId = new Map(sbItems.map((i) => [i.id, i.slug]));

  const stat = (x: Raw) => ({ games: x.games, winRate: r4(x.winRate), lo: r4(x.winRateLowerBound), hi: r4(x.winRateUpperBound) });
  const itemRow = (names: Record<string, string>) => (x: Raw) => {
    const slug = itemBySbId.get(x.item!) ?? slugify(names[x.item!] ?? '');
    return { ...(items.has(slug) ? { itemId: slug } : {}), name: names[x.item!] ?? x.item!, ...stat(x), useRate: r4(x.useRate ?? 0) };
  };

  // 1. Demigod only
  const demigod: PlayedRank = { source: {}, gods: {}, items: {} };
  for (const godId of Object.keys(data.gods)) {
    const base = await get<Resp>(`/stats/gods/${godId}?rank=demigod&window=${WINDOW}&limit=1`);
    await sleep(PAUSE_MS);
    if (!demigod.source.computedAt) {
      const m = base.meta;
      demigod.source = { rank: 'demigod', rankLabel: 'Demigod only', startsAt: m.scope.window.startsAt, endsAt: m.scope.window.endsAt, patches: m.scope.window.patches, computedAt: m.computedAt, sample: m.sample };
    }
    const roles: PlayedRank['gods'][string]['roles'] = {};
    for (const rr of base.data.roles) {
      if (!ROLES.includes(rr.role as (typeof ROLES)[number]) || rr.games < MIN_ROLE_GAMES) continue;
      const r = await get<Resp>(`/stats/gods/${godId}?rank=demigod&window=${WINDOW}&role=${rr.role}&limit=${LIMIT}`);
      await sleep(PAUSE_MS);
      const n = r.meta.names;
      const row = itemRow(n);
      roles[rr.role as (typeof ROLES)[number]] = {
        ...stat(r.data),
        share: r4(rr.share ?? 0),
        aspects: r.data.aspects.map((a) => {
          const name = a.aspect ? n[a.aspect] ?? a.aspect : null;
          const ours = name ? aspects.find((x) => x.godId === godId && aspectKey(x.name) === aspectKey(name)) : null;
          return { aspectId: a.aspect ? ours?.id ?? null : 'none', name: name ?? 'No Aspect', ...stat(a), useRate: r4(a.useRate ?? 0) };
        }),
        starters: r.data.starters.slice(0, 4).map(row),
        relics: r.data.relics.slice(0, 5).map(row),
        core: r.data.core.filter((c) => c.type !== 'consumable').map(row),
        matchups: [],
      };
    }
    demigod.gods[godId] = { ...stat(base.data), pickRate: r4(base.data.pickRate ?? 0), roles };
  }
  const itemResp = await get<{ data: Raw[] }>(`/stats/items?rank=demigod&window=${WINDOW}&includeComponents=false`);
  for (const it of itemResp.data) {
    const slug = itemBySbId.get(it.item!);
    if (slug && items.has(slug)) demigod.items![slug] = { ...stat(it), useRate: r4(it.useRate ?? 0) };
  }
  data.ranks = { demigod };
  console.log(`Demigod stats for ${Object.keys(demigod.gods).length} gods.`);

  // 2. Patch impact (Master+): current patch against the previous one
  let current = '';
  let previous = '';
  for (const [godId, god] of Object.entries(data.gods)) {
    const cur = await get<Resp>(`/stats/gods/${godId}?rank=master&window=current-patch&limit=1`);
    const prev = await get<Resp>(`/stats/gods/${godId}?rank=master&window=previous-patch&limit=1`);
    await sleep(PAUSE_MS);
    current = cur.meta.scope.window.patch ?? current;
    previous = prev.meta.scope.window.patch ?? previous;
    const side = (x: Resp['data']) => ({
      games: x.games,
      winRate: r4(x.winRate),
      roles: Object.fromEntries(x.roles.filter((r) => ROLES.includes(r.role as (typeof ROLES)[number])).map((r) => [r.role, { games: r.games, winRate: r4(r.winRate) }])),
    });
    god.patch = { current: side(cur.data), previous: side(prev.data) };
  }
  data.source.patchWindow = { current: current.toUpperCase(), previous: previous.toUpperCase() };
  console.log(`Patch impact: ${current} against ${previous}.`);

  writeFileSync(file, JSON.stringify(data));
}

main().catch((e) => { console.error(e); process.exit(1); });
