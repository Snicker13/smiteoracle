import type { DatasetMeta, Provenance } from '../types/data';

/** An entry is outdated when it was last checked on a different patch than the current one. */
export const isOutdated = (entry: Pick<Provenance, 'patch'>, meta: Pick<DatasetMeta, 'currentPatch'>) =>
  entry.patch !== meta.currentPatch;
