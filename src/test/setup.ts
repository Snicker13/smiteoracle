import '@testing-library/jest-dom/vitest';

// jsdom does not scroll. Recent Chrome returns a Promise from scrollTo; mimic that so an
// effect that accidentally returns it fails in tests too.
window.scrollTo = (() => Promise.resolve()) as unknown as typeof window.scrollTo;

// No real network in tests: every test that needs smitebrain stubs fetch itself.
import { afterEach, beforeEach, vi } from 'vitest';
import { clearLiveMatchupCache } from '../lib/matchupApi';
import { setRank } from '../hooks/useRank';
import { resetMyBuildsCache } from '../lib/myBuilds';
import { setPlayedForTests } from '../data/played';
beforeEach(() => {
  vi.stubGlobal('fetch', vi.fn(async () => { throw new Error('network disabled in tests'); }));
  clearLiveMatchupCache();
});
afterEach(() => {
  vi.unstubAllGlobals();
  setPlayedForTests(undefined);
  localStorage.removeItem('smiteoracle:rank');
  setRank('master');
  localStorage.removeItem('smiteoracle:my-builds');
  resetMyBuildsCache();
});

// jsdom has no scrolling; the home page scrolls to "Find a god" when a role is picked.
if (!Element.prototype.scrollIntoView) Element.prototype.scrollIntoView = () => {};
