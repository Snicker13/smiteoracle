// Small localStorage wrappers. Storage can be unavailable (private mode, sandboxed frames),
// so every access is guarded and falls back to an in-memory value.
const memory = new Map<string, string>();

function read(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return memory.get(key) ?? null;
  }
}
function write(key: string, value: string) {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    memory.set(key, value);
  }
}

export function readList(key: string): string[] {
  try {
    const v = JSON.parse(read(key) ?? '[]');
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}
export function writeList(key: string, list: string[]) {
  write(key, JSON.stringify(list));
}

export const FAVORITES_KEY = 'smiteforge:favorites';
export const RECENT_KEY = 'smiteforge:recent';
