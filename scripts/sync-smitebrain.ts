/**
 * Refreshes src/data/played-builds.json from the public smitebrain API (https://api.smitebrain.com).
 * The API is free, needs no key and asks for the credit "Stats by smitebrain" with a link to
 * https://smitebrain.com wherever its numbers are shown. SmiteOracle shows that credit next to the data.
 *
 * Scope: ranked Conquest, Master rank and above, last 30 days. One request at a time with a pause,
 * and per-role requests only for roles a god is actually played in.
 *
 * Usage: npm run sync-played   (in a proxied sandbox: NODE_USE_ENV_PROXY=1 npm run sync-played)
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const API = 'https://api.smitebrain.com/v1';
const RANK = 'master';
const WINDOW = '30d';
const LIMIT = 10;
const MIN_ROLE_GAMES = 15;
const PAUSE_MS = 300;
const UA = 'SmiteOracle personal fan site (https://smiteoracle.pages.dev; github.com/Snicker13/smiteoracle)';
const ROLES = ['solo', 'jungle', 'mid', 'carry', 'support'] as const;

const dataDir = resolve(import.meta.dirname, '../src/data');
const readJson = <T,>(f: string): T => JSON.parse(readFileSync(resolve(dataDir, f), 'utf8')) as T;

type Raw = { item?: string; aspect?: string | null; opponent?: string; games: number; wins: number; winRate: number; winRateLowerBound: number; winRateUpperBound: number; useRate?: number; share?: number; delta?: number; opponentRole?: string; type?: string; tier?: number; role?: string };
type Resp = { data: { games: number; wins: number; winRate: number; winRateLowerBound: number; winRateUpperBound: number; pickRate: number; roles: Raw[]; aspects: Raw[]; starters: Raw[]; relics: Raw[]; curios: Raw[]; core: Raw[]; matchups: Raw[] }; meta: { computedAt: string; release: string; names: Record<string, string>; scope: { window: { startsAt: string; endsAt: string; patches: string[] } }; sample: { matches: number; games: number; winRate: number } } };

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
async function get<T>(path: string): Promise<T> {
  for (let attempt = 1; ; attempt++) {
    const res = await fetch(API + path, { headers: { 'User-Agent': UA, Accept: 'application/json' } });
    if (res.ok) return (await res.json()) as T;
    if (attempt >= 3 || (res.status < 500 && res.status !== 429)) throw new Error(`${res.status} for ${path}`);
    await sleep(5000 * attempt);
  }
}

const slugify = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const r4 = (n: number) => Math.round(n * 10000) / 10000;
const aspectKey = (s: string) => s.toLowerCase().replace(/^aspect of (the )?/, '').replace(/[^a-z]/g, '');

async function main() {
  const gods = readJson<{ id: string }[]>('gods.json');
  const items = new Set(readJson<{ id: string }[]>('items.json').map((i) => i.id));
  const aspects = readJson<{ id: string; godId: string; name: string }[]>('aspects.json');

  const sbItems = (await get<{ data: { id: string; slug: string }[] }>('/items')).data;
  const itemBySbId = new Map(sbItems.map((i) => [i.id, i.slug]));
  const sbGods = (await get<{ data: { id: string; slug: string }[] }>('/gods')).data;
  const godBySbId = new Map(sbGods.map((g) => [g.id, g.slug]));

  const stat = (x: Raw) => ({ games: x.games, winRate: r4(x.winRate), lo: r4(x.winRateLowerBound), hi: r4(x.winRateUpperBound) });
  const itemRow = (names: Record<string, string>) => (x: Raw) => {
    const slug = itemBySbId.get(x.item!) ?? slugify(names[x.item!] ?? '');
    return { ...(items.has(slug) ? { itemId: slug } : {}), name: names[x.item!] ?? x.item!, ...stat(x), useRate: r4(x.useRate ?? 0) };
  };

  let source: Record<string, unknown> | null = null;
  const out: Record<string, unknown> = {};
  for (const g of gods) {
    const base = await get<Resp>(`/stats/gods/${g.id}?rank=${RANK}&window=${WINDOW}&limit=1`);
    await sleep(PAUSE_MS);
    if (!source) {
      const m = base.meta;
      source = { name: 'smitebrain', url: 'https://smitebrain.com', api: API, rank: RANK, rankLabel: 'Master and above', window: WINDOW, startsAt: m.scope.window.startsAt, endsAt: m.scope.window.endsAt, patches: m.scope.window.patches, computedAt: m.computedAt, release: m.release, sample: m.sample };
    }
    const roles: Record<string, unknown> = {};
    for (const rr of base.data.roles) {
      if (!ROLES.includes(rr.role as (typeof ROLES)[number]) || rr.games < MIN_ROLE_GAMES) continue;
      const r = await get<Resp>(`/stats/gods/${g.id}?rank=${RANK}&window=${WINDOW}&role=${rr.role}&limit=${LIMIT}`);
      await sleep(PAUSE_MS);
      const n = r.meta.names;
      const row = itemRow(n);
      roles[rr.role!] = {
        ...stat(r.data),
        share: r4(rr.share ?? 0),
        aspects: r.data.aspects.map((a) => {
          const name = a.aspect ? n[a.aspect] ?? a.aspect : null;
          const ours = name ? aspects.find((x) => x.godId === g.id && aspectKey(x.name) === aspectKey(name)) : null;
          return { aspectId: a.aspect ? ours?.id ?? null : 'none', name: name ?? 'No Aspect', ...stat(a), useRate: r4(a.useRate ?? 0) };
        }),
        starters: r.data.starters.slice(0, 4).map(row),
        relics: r.data.relics.slice(0, 5).map(row),
        core: r.data.core.filter((c) => c.type !== 'consumable').map(row),
        matchups: r.data.matchups.map((m) => ({ opponentGodId: godBySbId.get(m.opponent!) ?? slugify(n[m.opponent!] ?? ''), opponentRole: m.opponentRole ?? null, ...stat(m), delta: r4(m.delta ?? 0) })),
      };
    }
    out[g.id] = { ...stat(base.data), pickRate: r4(base.data.pickRate), roles };
    process.stdout.write(`${g.id}: ${base.data.games} games, roles ${Object.keys(roles).join(',') || '-'}\n`);
  }
  const file = { source: { ...source, fetchedAt: new Date().toISOString() }, gods: out };
  writeFileSync(resolve(dataDir, 'played-builds.json'), JSON.stringify(file) + '\n');
  console.log(`Wrote played-builds.json for ${Object.keys(out).length} gods.`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
