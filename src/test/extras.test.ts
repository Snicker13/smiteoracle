import { describe, expect, it } from 'vitest';
import { isStale } from '../components/PlayedPanels';
import { validateMyBuilds } from '../lib/validateMyBuilds';
import { editorialDataset } from './fixtures';
import type { MyBuild } from '../types/mybuild';

const base: MyBuild = { id: 'x', godId: 'achilles', roleId: 'solo', starter: 'warriors-axe', relics: [], items: ['runeforged-hammer'], addedAt: '2026-12-18' };

describe('stale ranked data', () => {
  it('flags data two or more days old', () => {
    expect(isStale(new Date(Date.now() - 3 * 86_400_000).toISOString())).toBe(true);
    expect(isStale(new Date(Date.now() - 3_600_000).toISOString())).toBe(false);
    expect(isStale('not a date')).toBe(false);
  });
});

describe("Sama's skill order", () => {
  it('accepts a valid order and rejects a broken one', () => {
    const ds = editorialDataset();
    expect(validateMyBuilds(ds, [{ ...base, skillOrder: { firstLevels: ['1', '2', '3'], priority: ['4', '2', '1', '3'] } }])).toEqual([]);
    const errs = validateMyBuilds(ds, [{ ...base, skillOrder: { firstLevels: ['1', '5'], priority: ['2', '2'] } }]);
    expect(errs.length).toBe(3);
  });
});
