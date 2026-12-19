// Official god and item icons are Hi-Rez Studios property. SmiteOracle does not copy them:
// it stores only the wiki file names and the browser loads each image from the SMITE 2 Wiki.
//
// VITE_OFFICIAL_IMAGES=off   → always use the generated emblems and tiles
// VITE_ASSET_BASE=/assets/   → load from your own folder instead (only with permission)
const env = import.meta.env;

export const OFFICIAL_IMAGES: boolean = env.VITE_OFFICIAL_IMAGES !== 'off';
export const ASSET_BASE: string = env.VITE_ASSET_BASE || 'https://wiki.smite2.com/images/';

export function imageUrl(file: string | null | undefined): string | null {
  if (!OFFICIAL_IMAGES || !file) return null;
  return ASSET_BASE + encodeURIComponent(file);
}

/** A resized copy from the wiki's thumbnail service; falls back to the full file with a custom asset folder. */
export function thumbUrl(file: string | null | undefined, width: number): string | null {
  if (!OFFICIAL_IMAGES || !file) return null;
  if (env.VITE_ASSET_BASE) return ASSET_BASE + encodeURIComponent(file);
  const f = encodeURIComponent(file);
  return `${ASSET_BASE}thumb/${f}/${width}px-${f}`;
}
