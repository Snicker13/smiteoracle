import type { RoleId } from './data';

/** A build entered by the site owner (Sama). Shown first on the god page. */
export interface MyBuild {
  id: string;
  godId: string;
  roleId: RoleId;
  aspectId?: string; // omit = any aspect
  starter: string; // item id
  relics: string[];
  items: string[]; // purchase order, up to 6
  note?: string;
  /** Levels 1-3, then the max order, e.g. firstLevels ['1','2','3'], priority ['4','2','1','3']. */
  skillOrder?: { firstLevels: string[]; priority: string[] };
  addedAt: string; // ISO date
}
