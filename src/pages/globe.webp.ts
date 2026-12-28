import { existsSync } from 'node:fs';
import sharp from 'sharp';
import { models } from '../lib/models';
import { CELL, COLUMNS } from '../lib/globe-sheet';

/** Every model's picture on one sheet, so the globe is a single download. Made again with each build. */
export async function GET() {
  const input = (slug: string, photo?: string) => (existsSync(`public/render/${slug}-s.webp`) ? `public/render/${slug}-s.webp` : `public/media/${photo}-s.webp`);
  const cells = await Promise.all(
    models.map(async ({ slug, photos }, i) => ({
      input: await sharp(input(slug, photos?.[0].src)).resize(CELL - 8, CELL - 8, { fit: 'contain', background: '#0000' }).toBuffer(),
      left: (i % COLUMNS) * CELL + 4,
      top: Math.floor(i / COLUMNS) * CELL + 4,
    })),
  );
  const sheet = sharp({ create: { width: COLUMNS * CELL, height: Math.ceil(models.length / COLUMNS) * CELL, channels: 4, background: '#0000' } });
  return new Response(new Uint8Array(await sheet.composite(cells).webp({ quality: 82 }).toBuffer()));
}
