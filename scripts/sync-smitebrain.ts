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

type Equip = { slot: string; position: number | null; item: string; type: string; tier: number | null };
type KeptBuild = { playedOn: string; patch: string; role: string; result: 'win' | 'loss'; aspect: string | null; equipment: Equip[]; opponents: string[] };
type Bulk = { data: { god: string; builds: KeptBuild[] }[]; meta: { names: Record<string, string> } };
const BUILD_RANKS = ['master', 'demigod'] as const;
const MIN_STARTER_BUILDS = 5;
const MIN_PATH_BUILDS = 3; // a build path (same starter and same first item) needs at least this many games
const MAX_PATHS = 4;
const BULK_PAUSE_MS = 3000; // the bulk route allows 30 requests per minute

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
  const gods = readJson<{ id: string; damageType?: string }[]>('gods.json');
  const items = new Set(readJson<{ id: string }[]>('items.json').map((i) => i.id));
  const aspects = readJson<{ id: string; godId: string; name: string }[]>('aspects.json');

  const sbItems = (await get<{ data: { id: string; slug: string; upgradeOf?: string | null; stats?: { stat: string }[] | null; keywords?: string[] | null; type?: string; tier?: number | null; buildsFrom?: string[] | null }[] }>('/items')).data;
  const sbById = new Map(sbItems.map((x) => [x.id, x]));
  /** Tier-1 parts an item is built from (through tier 2), in recipe order. */
  const tier1Of = (id: string): string[] => {
    const outIds: string[] = [];
    const walk = (x: string, depth: number) => {
      for (const c of sbById.get(x)?.buildsFrom ?? []) {
        if (sbById.get(c)?.tier === 1) { if (!outIds.includes(c)) outIds.push(c); }
        else if (depth < 3) walk(c, depth + 1);
      }
    };
    walk(id, 0);
    return outIds;
  };
  // Short tags describing what an item is for; the site turns them into its own advice text.
  const tagsOf = new Map<string, string[]>();
  for (const it of sbItems) {
    const st = new Set((it.stats ?? []).map((x) => x.stat));
    const kw = new Set(it.keywords ?? []);
    const has = (...k: string[]) => k.some((x) => st.has(x));
    const t: string[] = [];
    const phys = has('physicalProtection', 'physicalProtectionItem');
    const mag = has('magicalProtection', 'magicalProtectionItem');
    if ((phys && mag) || kw.has('omni protect')) t.push('prot-both');
    else if (phys) t.push('prot-physical');
    else if (mag) t.push('prot-magical');
    if (kw.has('heal reduction') || kw.has('anti lifesteal')) t.push('anti-heal');
    if (kw.has('anti tank') || has('magicalPenetration', 'physicalPenetration') || kw.has('penetration')) t.push('penetration');
    if (has('critChance') || kw.has('critical')) t.push('crit');
    if (has('attackSpeed')) t.push('attack-speed');
    if (has('lifesteal')) t.push('lifesteal');
    if (has('cooldownRate')) t.push('cooldown');
    if (has('tenacity') || kw.has('anti cc') || kw.has('cc immunity')) t.push('tenacity');
    if (kw.has('anti critical')) t.push('anti-crit');
    if (kw.has('anti shield')) t.push('anti-shield');
    if (kw.has('active items')) t.push('active');
    if (has('health')) t.push('health');
    if (has('strength', 'attackDamage')) t.push('strength');
    if (has('intelligence')) t.push('intelligence');
    tagsOf.set(it.id, t);
  }
  const baseOf = (id: string): string => { let cur = id; for (let i = 0; i < 3; i++) { const up = sbItems.find((x) => x.id === cur)?.upgradeOf; if (!up) break; cur = up; } return cur; };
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
  // Phase 2: kept individual builds (up to 50 per god, role and rank), grouped by starter.
  const names: Record<string, string> = {};
  const kept = new Map<string, { b: KeptBuild; demigod: boolean }[]>(); // key god:role
  for (const role of ROLES) {
    for (const rank of BUILD_RANKS) {
      const bulk = await get<Bulk>(`/recent-builds?rank=${rank}&role=${role}&window=${WINDOW}`);
      await sleep(BULK_PAUSE_MS);
      Object.assign(names, bulk.meta.names);
      for (const g of bulk.data) {
        const godId = godBySbId.get(g.god);
        if (!godId) continue;
        const key = `${godId}:${role}`;
        const list = kept.get(key) ?? [];
        const sig = (b: KeptBuild) => [b.playedOn, b.result, b.aspect, ...b.equipment.map((e) => `${e.slot}${e.position}${e.item}`), ...b.opponents].join('|');
        const seen = new Map(list.map((x) => [sig(x.b), x]));
        for (const b of g.builds) {
          const prev = seen.get(sig(b));
          if (prev) prev.demigod ||= rank === 'demigod';
          else { const x = { b, demigod: rank === 'demigod' }; list.push(x); seen.set(sig(b), x); }
        }
        kept.set(key, list);
      }
    }
    process.stdout.write(`kept builds: ${role} done\n`);
  }
  const ourGods = new Map(gods.map((g) => [g.id, g]));
  const magEnemies = (b: KeptBuild) => b.opponents.filter((o) => ourGods.get(godBySbId.get(o) ?? '')?.damageType === 'magical').length;
  const avg = (xs: number[]) => (xs.length ? Math.round((xs.reduce((a, c) => a + c, 0) / xs.length) * 100) / 100 : null);
  const ref = (id: string) => { const slug = itemBySbId.get(id) ?? slugify(names[id] ?? ''); return { ...(items.has(slug) ? { itemId: slug } : {}), name: names[id] ?? id }; };
  const consensus = (g: { b: KeptBuild; demigod: boolean }[], fixedFirst?: string) => {
    const chosen = new Set<string>();
    const slots = [];
        for (let pos = 1; pos <= 6; pos++) {
          if (pos === 1 && fixedFirst) {
            const of = g.filter(({ b }) => b.equipment.some((q) => q.slot === 'core' && q.position === 1 && q.tier === 3)).length;
            chosen.add(fixedFirst);
            slots.push({ position: 1, of, picks: [{ ...ref(fixedFirst), count: g.length }] });
            continue;
          }
          const count = new Map<string, number>();
          const mags = new Map<string, number[]>();
          let of = 0;
          for (const { b } of g) {
            const e = b.equipment.find((q) => q.slot === 'core' && q.position === pos);
            if (!e || e.tier !== 3) continue; // skip empty slots and unfinished tier-1/2 parts
            of++;
            count.set(e.item, (count.get(e.item) ?? 0) + 1);
            mags.set(e.item, [...(mags.get(e.item) ?? []), magEnemies(b)]);
          }
          const ranked = [...count.entries()].filter(([id]) => !chosen.has(id)).sort((a, b) => b[1] - a[1]).slice(0, 3);
          if (!ranked.length) break;
          chosen.add(ranked[0][0]);
          slots.push({ position: pos, of, picks: ranked.map(([id, n]) => ({ ...ref(id), count: n, tags: tagsOf.get(id) ?? [], magEnemies: avg(mags.get(id) ?? []), ...(pos === 1 ? { parts: tier1Of(id).map(ref) } : {}) })) });
        }
    return slots;
  };
  const groupByStarter = (list: { b: KeptBuild; demigod: boolean }[]) => {
    const byStarter = new Map<string, typeof list>();
    for (const x of list) {
      const st = x.b.equipment.find((e) => e.slot === 'starter');
      if (!st) continue;
      const base = baseOf(st.item);
      byStarter.set(base, [...(byStarter.get(base) ?? []), x]);
    }
    return [...byStarter.entries()]
      .filter(([, g]) => g.length >= MIN_STARTER_BUILDS)
      .sort((a, b) => b[1].length - a[1].length)
      .map(([starter, g]) => {
        const slots = consensus(g);
        const firstItem = (b: KeptBuild) => b.equipment.find((q) => q.slot === 'core' && q.position === 1 && q.tier === 3)?.item;
        const byFirst = new Map<string, typeof g>();
        for (const x of g) { const f = firstItem(x.b); if (f) byFirst.set(f, [...(byFirst.get(f) ?? []), x]); }
        const paths = [...byFirst.entries()].filter(([, pg]) => pg.length >= MIN_PATH_BUILDS).sort((a, b) => b[1].length - a[1].length).slice(0, MAX_PATHS).map(([f, pg]) => {
          const w = pg.filter((x) => x.b.result === 'win').length;
          return { first: ref(f), builds: pg.length, wins: w, winRate: r4(w / pg.length), slots: consensus(pg, f) };
        });
        const relicCount = new Map<string, number>();
        const curioCount = new Map<string, number>();
        for (const { b } of g) for (const e of b.equipment) {
          if (e.slot === 'relic') relicCount.set(e.item, (relicCount.get(e.item) ?? 0) + 1);
          if (e.slot === 'curio') curioCount.set(e.item, (curioCount.get(e.item) ?? 0) + 1);
        }
        const wins = g.filter((x) => x.b.result === 'win').length;
        return {
          starter: ref(starter),
          magEnemies: avg(g.map((x) => magEnemies(x.b))),
          builds: g.length,
          wins,
          winRate: r4(wins / g.length),
          demigodBuilds: g.filter((x) => x.demigod).length,
          slots,
          paths,
          relics: [...relicCount.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([id, n]) => ({ ...ref(id), count: n })),
          curios: [...curioCount.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([id, n]) => ({ ...ref(id), count: n })),
        };
      });
  };
  let groups = 0;
  for (const [key, list] of kept) {
    const [godId, role] = key.split(':');
    const roleOut = (out[godId] as { roles: Record<string, Record<string, unknown>> } | undefined)?.roles[role];
    if (!roleOut) continue;
    const starterBuilds = groupByStarter(list);
    const top = list.filter((x) => x.demigod);
    roleOut.keptBuilds = list.length;
    roleOut.topBuilds = top.length;
    roleOut.starterBuilds = starterBuilds;
    roleOut.starterBuildsTop = groupByStarter(top);
    groups += starterBuilds.length;
  }
  console.log(`Starter builds: ${groups} groups.`);

  // Item stats across all gods and roles (Master+, 30 days).
  const itemStats: Record<string, unknown> = {};
  const itemResp = await get<{ data: (Raw & { item: string; slot?: string })[] }>(`/stats/items?rank=${RANK}&window=${WINDOW}&includeComponents=false`);
  for (const it of itemResp.data) {
    const slug = itemBySbId.get(it.item);
    if (slug && items.has(slug)) itemStats[slug] = { ...stat(it), useRate: r4(it.useRate ?? 0) };
  }
  console.log(`Item stats: ${Object.keys(itemStats).length} items.`);

  const file = { source: { ...source, buildRanks: [...BUILD_RANKS], fetchedAt: new Date().toISOString() }, gods: out, items: itemStats };
  writeFileSync(resolve(dataDir, 'played-builds.json'), JSON.stringify(file) + '\n');
  console.log(`Wrote played-builds.json for ${Object.keys(out).length} gods.`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
