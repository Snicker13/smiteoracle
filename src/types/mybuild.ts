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
  addedAt: string; // ISO date
}
