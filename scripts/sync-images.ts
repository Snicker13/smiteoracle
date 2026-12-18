// Refreshes the wiki image file names stored on gods and items. It reads only the two normal
// wiki list pages (allowed by robots.txt) and writes file NAMES into the JSON; it never
// downloads or stores the images. The site loads them from the wiki at runtime.
import { readFileSync, writeFileSync } from 'node:fs';

const UA = { 'User-Agent': 'SmiteOracle image-name sync (fan project; run manually)' };
const norm = (s: string) => s.replace(/[’‘]/g, "'").trim().toLowerCase();
const decode = (s: string) => {
  const t = s.replace(/&#0?39;/g, "'").replace(/&amp;/g, '&').replace(/&quot;/g, '"');
  try { return decodeURIComponent(t); } catch { return t; }
};

async function page(url: string) {
  const r = await fetch(url, { headers: UA });
  if (!r.ok) throw new Error(`${url}: HTTP ${r.status}`);
  return r.text();
}

function godImages(html: string) {
  const out = new Map<string, string>();
  for (const m of html.matchAll(/<img src="\/images\/(?:thumb\/)?([^/?"]+\.png)/g)) {
    const file = decode(m[1]);
    if (file.startsWith('NewUI') || file === 'Gems.png' || file.startsWith('Transparent')) continue;
    const rest = html.slice((m.index ?? 0) + m[0].length, (m.index ?? 0) + m[0].length + 2500);
    const name = rest.match(/text-shadow:[^>]*>([^<]+)<\/div>/)?.[1];
    if (name && !out.has(norm(decode(name)))) out.set(norm(decode(name)), file);
  }
  return out;
}

function itemImages(html: string) {
  const out = new Map<string, string>();
  for (const m of html.matchAll(/<a href="\/w\/[^"#?]+"[^>]*title="([^"]+)"[^>]*>\s*<img[^>]+src="([^"]+)"/g)) {
    const file = m[2].match(/\/images\/(?:thumb\/)?([^/?]+)/)?.[1];
    if (file && !out.has(norm(decode(m[1])))) out.set(norm(decode(m[1])), decode(file));
  }
  return out;
}

const [gHtml, iHtml] = await Promise.all([page('https://wiki.smite2.com/w/Gods'), page('https://wiki.smite2.com/w/Items')]);
const gMap = godImages(gHtml);
const iMap = itemImages(iHtml);

const update = (path: string, map: Map<string, string>) => {
  const list = JSON.parse(readFileSync(path, 'utf8')) as Array<{ name: string; image?: string | null }>;
  const missing: string[] = [];
  for (const e of list) {
    const f = map.get(norm(e.name));
    if (f) e.image = f;
    else { e.image ??= null; missing.push(e.name); }
  }
  writeFileSync(path, JSON.stringify(list, null, 1) + '\n');
  console.log(`${path}: ${list.length - missing.length}/${list.length} with images${missing.length ? `; missing: ${missing.join(', ')}` : ''}`);
};
update('src/data/gods.json', gMap);
update('src/data/items.json', iMap);
