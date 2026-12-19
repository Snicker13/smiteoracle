import type { Dataset } from '../types/data';
import meta from './meta.json';
import roles from './roles.json';
import gameModes from './game-modes.json';
import gods from './gods.json';
import abilities from './abilities.json';
import aspects from './aspects.json';
import items from './items.json';
import viability from './role-viability.json';
import builds from './builds.json';
import matchups from './matchups.json';
import synergies from './synergies.json';
import patches from './patches.json';
import sources from './sources.json';


/** The bundled, static dataset. JSON is cast once here; validateDataset() checks it at build and test time. */
export const localDataset: Dataset = {
  meta,
  roles,
  gameModes,
  gods,
  abilities,
  aspects,
  items,
  viability,
  builds,
  matchups,
  synergies,
  patches,
  sources,
} as unknown as Dataset;
