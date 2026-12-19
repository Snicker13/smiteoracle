import type { Dataset } from '../types/data';
import type { PlayedData, PlayedRate } from '../types/played';

const ROLES = new Set(['solo', 'jungle', 'mid', 'carry', 'support']);

/** Checks the smitebrain snapshot against the main dataset so a bad refresh fails the build instead of the page. */
export function validatePlayed(ds: Dataset, p: PlayedData): { errors: string[]; warnings: string[] } {
  const errors: string[] = [];
  const warnings: string[] = [];
  const gods = new Set(ds.gods.map((g) => g.id));
  const items = new Set(ds.items.map((i) => i.id));
  const aspects = new Set(ds.aspects.map((a) => `${a.godId}:${a.id}`));
  const rate = (label: string, r: PlayedRate) => {
    if (!(r.games >= 0)) errors.push(`${label}: bad game count`);
    for (const k of ['winRate', 'lo', 'hi'] as const) if (!(r[k] >= 0 && r[k] <= 1)) errors.push(`${label}: ${k} out of range`);
  };
  if (p.source?.name !== 'smitebrain' || !p.source.url) errors.push('played: source must name smitebrain with a link (attribution)');
  for (const [id, it] of Object.entries(p.items ?? {})) {
    if (!items.has(id)) errors.push(`played items: unknown item ${id}`);
    rate(`played item ${id}`, it);
  }
  for (const [godId, g] of Object.entries(p.gods)) {
    if (!gods.has(godId)) errors.push(`played: unknown god ${godId}`);
    rate(`played ${godId}`, g);
    for (const [roleId, r] of Object.entries(g.roles)) {
      const L = `played ${godId}/${roleId}`;
      if (!ROLES.has(roleId)) errors.push(`${L}: unknown role`);
      if (!r) continue;
      rate(L, r);
      for (const it of [...r.starters, ...r.relics, ...r.core]) {
        rate(`${L} ${it.name}`, it);
        if (it.itemId && !items.has(it.itemId)) errors.push(`${L}: unknown item ${it.itemId}`);
        if (!(it.useRate >= 0 && it.useRate <= 1)) errors.push(`${L} ${it.name}: useRate out of range`);
      }
      for (const a of r.aspects) {
        if (a.aspectId && a.aspectId !== 'none' && !aspects.has(`${godId}:${a.aspectId}`)) errors.push(`${L}: unknown aspect ${a.aspectId}`);
        if (a.aspectId === null) warnings.push(`${L}: aspect "${a.name}" not in aspects.json`);
      }
      for (const sb of [...(r.starterBuilds ?? []), ...(r.starterBuildsTop ?? [])]) {
        const refs = [sb.starter, ...sb.relics, ...sb.slots.flatMap((x) => x.picks), ...(sb.paths ?? []).flatMap((pa) => [pa.first, ...pa.slots.flatMap((x) => x.picks)])];
        for (const it of refs) if (it.itemId && !items.has(it.itemId)) errors.push(`${L}: unknown item ${it.itemId}`);
        if (!(sb.winRate >= 0 && sb.winRate <= 1) || sb.wins > sb.builds) errors.push(`${L} ${sb.starter.name}: bad win counts`);
        for (const pa of sb.paths ?? []) if (pa.wins > pa.builds || pa.builds > sb.builds) errors.push(`${L} ${sb.starter.name}/${pa.first.name}: bad path counts`);
        for (const x of sb.slots) if (x.picks.some((pk) => pk.count > x.of)) errors.push(`${L} ${sb.starter.name}: slot ${x.position} counts exceed builds`);
      }
      for (const m of r.matchups) {
        if (!gods.has(m.opponentGodId)) errors.push(`${L}: unknown opponent ${m.opponentGodId}`);
        rate(`${L} vs ${m.opponentGodId}`, m);
      }
    }
  }
  return { errors, warnings };
}
