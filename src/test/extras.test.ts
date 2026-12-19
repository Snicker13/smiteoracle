import { describe, expect, it } from 'vitest';
import { isStale } from '../components/PlayedPanels';

describe('stale ranked data', () => {
  it('flags data two or more days old', () => {
    expect(isStale(new Date(Date.now() - 3 * 86_400_000).toISOString())).toBe(true);
    expect(isStale(new Date(Date.now() - 3_600_000).toISOString())).toBe(false);
    expect(isStale('not a date')).toBe(false);
  });
});
