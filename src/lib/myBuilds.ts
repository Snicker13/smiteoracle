import { useSyncExternalStore } from 'react';
import type { DataSource } from '../data/provider';
import type { RoleId } from '../types/data';

/** A build someone made on the site. Kept in this browser only; shared by link. */
export interface UserBuild {
  id: string;
  godId: string;
  roleId: RoleId;
  aspectId: string; // 'none' or an aspect id
  name: string;
  starter: string | null; // item id
  items: (string | null)[]; // 5 item slots after the starter, in buying order
  relic: string | null;
  /** Levels 1 to 3, then the order to max abilities. Ability numbers '1'–'4'. */
  skills: { firstLevels: string[]; priority: string[] } | null;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export const ITEM_SLOTS = 5;
const KEY = 'smiteoracle:my-builds';
const EVENT = 'smiteoracle:my-builds';
const ROLES: RoleId[] = ['solo', 'jungle', 'mid', 'carry', 'support'];

function read(): UserBuild[] {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return Array.isArray(raw) ? raw.filter((b) => b && typeof b.id === 'string' && typeof b.godId === 'string') : [];
  } catch {
    return [];
  }
}

let cache: UserBuild[] | null = null;
function write(list: UserBuild[]) {
  cache = list;
  try { localStorage.setItem(KEY, JSON.stringify(list)); } catch { /* storage full or blocked: kept for this visit */ }
  window.dispatchEvent(new Event(EVENT));
}
function subscribe(cb: () => void) {
  const on = (e: Event) => {
    if (e instanceof StorageEvent && e.key !== KEY) return;
    cache = read();
    cb();
  };
  window.addEventListener(EVENT, on);
  window.addEventListener('storage', on);
  return () => { window.removeEventListener(EVENT, on); window.removeEventListener('storage', on); };
}
const snapshot = () => (cache ??= read());
const EMPTY: UserBuild[] = [];

/** All saved builds, newest first; updates live across tabs. */
export function useMyBuilds(): UserBuild[] {
  return useSyncExternalStore(subscribe, snapshot, () => EMPTY);
}

export function saveBuild(b: UserBuild) {
  const list = snapshot();
  const now = new Date().toISOString();
  const next = { ...b, updatedAt: now };
  write(list.some((x) => x.id === b.id) ? list.map((x) => (x.id === b.id ? next : x)) : [next, ...list]);
}

export function deleteBuild(id: string) {
  write(snapshot().filter((b) => b.id !== id));
}

/** For tests: forget the in-memory copy so the next read comes from storage. */
export function resetMyBuildsCache() { cache = null; }

export function newBuild(godId: string, roleId: RoleId, aspectId: string, godName: string): UserBuild {
  const now = new Date().toISOString();
  return {
    id: `b${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`,
    godId, roleId, aspectId,
    name: `My ${godName} build`,
    starter: null, items: Array(ITEM_SLOTS).fill(null), relic: null, skills: null, notes: '',
    createdAt: now, updatedAt: now,
  };
}

/* ---------- Share links: the build packed into the address ---------- */

interface Packed { g: string; r: RoleId; a: string; n: string; s: string | null; i: (string | null)[]; l: string | null; k: [string, string] | null; t: string }

function toBase64Url(s: string) {
  const bytes = new TextEncoder().encode(s);
  let bin = '';
  bytes.forEach((b) => { bin += String.fromCharCode(b); });
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function fromBase64Url(s: string) {
  const bin = atob(s.replace(/-/g, '+').replace(/_/g, '/'));
  return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
}

export function encodeBuild(b: UserBuild): string {
  const p: Packed = {
    g: b.godId, r: b.roleId, a: b.aspectId, n: b.name, s: b.starter, i: b.items, l: b.relic,
    k: b.skills ? [b.skills.firstLevels.join(''), b.skills.priority.join('')] : null, t: b.notes,
  };
  return toBase64Url(JSON.stringify(p));
}

/**
 * Reads a shared build and checks it against the site's data: unknown gods or roles make it invalid;
 * unknown items are dropped. Returns null for anything that is not a build.
 */
export function decodeBuild(code: string, ds: DataSource): UserBuild | null {
  try {
    const p = JSON.parse(fromBase64Url(code)) as Packed;
    if (!p || typeof p.g !== 'string' || !ds.god(p.g) || !ROLES.includes(p.r)) return null;
    const item = (id: unknown) => (typeof id === 'string' && ds.item(id) ? id : null);
    const digits = (s: unknown) => (typeof s === 'string' ? s.split('').filter((c) => '1234'.includes(c)).slice(0, 4) : []);
    const items = Array.from({ length: ITEM_SLOTS }, (_, i) => item(Array.isArray(p.i) ? p.i[i] : null));
    const aspectId = p.a === 'none' || (typeof p.a === 'string' && ds.aspect(p.g, p.a)) ? p.a : 'none';
    const first = p.k ? digits(p.k[0]).slice(0, 3) : [];
    const now = new Date().toISOString();
    return {
      ...newBuild(p.g, p.r, aspectId, ds.god(p.g)!.name),
      name: typeof p.n === 'string' && p.n.trim() ? p.n.slice(0, 60) : `${ds.god(p.g)!.name} build`,
      starter: item(p.s), items, relic: item(p.l),
      skills: p.k && first.length === 3 ? { firstLevels: first, priority: digits(p.k[1]) } : null,
      notes: typeof p.t === 'string' ? p.t.slice(0, 500) : '',
      createdAt: now, updatedAt: now,
    };
  } catch {
    return null;
  }
}

export function shareUrl(b: UserBuild): string {
  return `${window.location.origin}${import.meta.env.BASE_URL.replace(/\/$/, '')}/my-builds?build=${encodeBuild(b)}`;
}

/** Total gold of everything in the build. */
export function buildCost(b: UserBuild, ds: DataSource): number {
  return [b.starter, ...b.items, b.relic].reduce((t, id) => t + (id ? ds.item(id)?.cost ?? 0 : 0), 0);
}
