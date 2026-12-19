import type { RoleId } from '../types/data';

/** Each Conquest role has its own color, used for the role stripe on god tiles and the meta strip. */
export const ROLE_COLOR: Record<RoleId, string> = {
  solo: 'var(--color-role-solo)',
  jungle: 'var(--color-role-jungle)',
  mid: 'var(--color-role-mid)',
  carry: 'var(--color-role-carry)',
  support: 'var(--color-role-support)',
};

/** Card art (400×600) on the SMITE 2 Wiki, loaded as a smaller thumbnail. */
export function cardArtFile(godName: string) {
  return `T_${godName.replace(/ /g, '_')}(S2)_Default.png`;
}
