import '@testing-library/jest-dom/vitest';

// jsdom does not scroll. Recent Chrome returns a Promise from scrollTo; mimic that so an
// effect that accidentally returns it fails in tests too.
window.scrollTo = (() => Promise.resolve()) as unknown as typeof window.scrollTo;
