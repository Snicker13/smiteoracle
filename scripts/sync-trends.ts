/**
 * Adds win-rate trends to src/data/played-builds.json: for every god and role, ranked results of the
 * last 7 days and of the 7 days before (the 14-day window minus the 7-day window), Master and above.
 * Runs after sync-smitebrain.ts in the daily refresh. NODE_USE_ENV_PROXY=1 npx tsx scripts/sync-trends.ts
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { PlayedData, PlayedTrend } from '../src/types/played';

const API = 'https://api.smitebrain.com/v1';
const RANK = 'master';
const PAUSE_MS = 300;
const file = resolve(import.meta.dirname, '../src/data/played-builds.json');

interface Row { role?: string; games: number; wins?: number; winRate: number }
interface Resp { data: Row & { roles: Row[] } }

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
async function get<T>(path: string): Promise<T> {
  for (let attempt = 1; ; attempt++) {
    const res = await fetch(API + path, { headers: { Accept: 'application/json' } });
    if (res.ok) return (await res.json()) as T;
    if (attempt >= 4 || (res.status < 500 && res.status !== 429)) throw new Error(`${res.status} for ${path}`);
    await sleep(4000 * attempt);
  }
}

const wins = (r: Row) => r.wins ?? Math.round(r.winRate * r.games);
const r4 = (x: number) => Math.round(x * 10000) / 10000;

function trend(r7: Row | undefined, r14: Row | undefined): PlayedTrend | undefined {
  if (!r7 || !r14) return undefined;
  const pg = r14.games - r7.games;
  const pw = wins(r14) - wins(r7);
  return {
    recent: { games: r7.games, winRate: r4(wins(r7) / Math.max(1, r7.games)) },
    previous: { games: pg, winRate: pg > 0 ? r4(pw / pg) : 0 },
  };
}

async function main() {
  const data = JSON.parse(readFileSync(file, 'utf8')) as PlayedData;
  const sbGods = ((await get<{ data: { id: string; slug: string }[] }>('/gods')).data);
  const sbIdBySlug = new Map(sbGods.map((g) => [g.slug, g.id]));
  let n = 0;
  for (const [godId, god] of Object.entries(data.gods)) {
    const sbId = sbIdBySlug.get(godId) ?? godId;
    const [a, b] = [await get<Resp>(`/stats/gods/${sbId}?rank=${RANK}&window=7d&limit=1`), await get<Resp>(`/stats/gods/${sbId}?rank=${RANK}&window=14d&limit=1`)];
    await sleep(PAUSE_MS);
    god.trend = trend(a.data, b.data);
    for (const [role, r] of Object.entries(god.roles)) {
      r!.trend = trend(a.data.roles.find((x) => x.role === role), b.data.roles.find((x) => x.role === role));
    }
    n++;
  }
  data.source.trendWindow = { recent: '7d', previous: '7d before that', fetchedAt: new Date().toISOString() };
  writeFileSync(file, JSON.stringify(data));
  console.log(`Trends added for ${n} gods.`);
}

main().catch((e) => { console.error(e); process.exit(1); });
