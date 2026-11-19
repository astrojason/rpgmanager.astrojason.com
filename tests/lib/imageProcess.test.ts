// @vitest-environment node
import { describe, expect, it } from 'vitest';
import sharp from 'sharp';
import { processImage, MAX_DIMENSION } from '@/lib/imageProcess';

const solid = (w: number, h: number, fmt: 'png' | 'jpeg' | 'webp' = 'png') =>
  sharp({ create: { width: w, height: h, channels: 3, background: '#a33' } })[fmt]().toBuffer();

describe('processImage', () => {
  it('uses 800px for portraits and 1600px for maps', () => {
    expect(MAX_DIMENSION.npcs).toBe(800);
    expect(MAX_DIMENSION.pcs).toBe(800);
    expect(MAX_DIMENSION.maps).toBe(1600);
  });

  it('shrinks a large png to the folder cap and re-encodes as webp', async () => {
    const out = await processImage(await solid(3000, 2000), 'image/png', 'npcs');
    expect(out.contentType).toBe('image/webp');
    expect(out.ext).toBe('webp');
    const meta = await sharp(out.data).metadata();
    expect(meta.format).toBe('webp');
    expect(meta.width).toBe(800);
    expect(meta.height).toBe(533);
  });

  it('allows larger maps', async () => {
    const out = await processImage(await solid(4000, 2000, 'jpeg'), 'image/jpeg', 'maps');
    expect((await sharp(out.data).metadata()).width).toBe(1600);
  });

  it('never enlarges small images', async () => {
    const out = await processImage(await solid(100, 60), 'image/png', 'npcs');
    const meta = await sharp(out.data).metadata();
    expect([meta.width, meta.height]).toEqual([100, 60]);
  });

  it('keeps portrait orientation proportions (caps the longest side)', async () => {
    const out = await processImage(await solid(1000, 2000), 'image/png', 'npcs');
    const meta = await sharp(out.data).metadata();
    expect([meta.width, meta.height]).toEqual([400, 800]);
  });

  it('turns an animated gif into a smaller-capped (480px) animated webp', async () => {
    const f = (c: string) => sharp({ create: { width: 1200, height: 900, channels: 3, background: c } }).png().toBuffer();
    const gif = await sharp([await f('red'), await f('blue'), await f('green')], { join: { animated: true } }).gif().toBuffer();
    const out = await processImage(gif, 'image/gif', 'pcs');
    const meta = await sharp(out.data, { animated: true }).metadata();
    expect(meta.format).toBe('webp');
    expect(meta.pages).toBe(3);
    expect(meta.width).toBe(480);
  });

  it('throws a descriptive error for data that is not an image', async () => {
    await expect(processImage(Buffer.from('not an image'), 'image/png', 'npcs')).rejects.toThrow(/image/i);
  });
});
