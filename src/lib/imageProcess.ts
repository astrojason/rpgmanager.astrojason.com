import sharp from 'sharp';

/** Longest-side cap per storage folder. Maps stay larger so the hover-area editor stays precise. */
export const MAX_DIMENSION: Record<string, number> = {
  maps: 1600,
  npcs: 800,
  pcs: 800,
  deities: 800,
  factions: 800,
  items: 800,
};

const WEBP_QUALITY = 82;
const DEFAULT_MAX = 800;
/** Animations multiply every pixel by the frame count, so they get a tighter cap and quality. */
const ANIMATED_MAX = 480;
const ANIMATED_QUALITY = 70;

export interface ProcessedImage {
  data: Buffer;
  contentType: 'image/webp';
  ext: 'webp';
}

/**
 * Normalizes an uploaded image: applies EXIF rotation, caps the longest side for its folder
 * (never enlarging), and re-encodes as WebP. Animated GIFs become animated WebPs.
 */
export async function processImage(data: Buffer, _contentType: string, folder: string): Promise<ProcessedImage> {
  try {
    const animated = ((await sharp(data, { animated: true }).metadata()).pages ?? 1) > 1;
    const max = animated ? Math.min(ANIMATED_MAX, MAX_DIMENSION[folder] ?? DEFAULT_MAX) : MAX_DIMENSION[folder] ?? DEFAULT_MAX;
    const out = await sharp(data, { animated: true })
      .rotate()
      .resize({ width: max, height: max, fit: 'inside', withoutEnlargement: true })
      .webp({ quality: animated ? ANIMATED_QUALITY : WEBP_QUALITY })
      .toBuffer();
    return { data: out, contentType: 'image/webp', ext: 'webp' };
  } catch (e) {
    throw new Error(`Could not process file as an image: ${e instanceof Error ? e.message : String(e)}`);
  }
}
