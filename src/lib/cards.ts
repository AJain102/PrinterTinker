import { readFileSync } from 'node:fs';
import { imageMetadata } from 'astro/assets/utils';
import type { Card } from '../components/Library';
import { models, type Model } from './models';
import { render, size } from './renders';
import { url } from './site';

/** What a list needs to know about a model. The kitchen sign has no 3D file, so it uses its photo. */
export async function card(model: Model): Promise<Card> {
  const { slug, name, kind, line, photos } = model;
  const r = render(slug);
  const [photo] = photos ?? [];
  const shape = photo && (await imageMetadata(readFileSync(`public/media/${photo.src}.webp`), photo.src));
  return {
    slug, name, kind, line,
    href: url(`models/${slug}/`),
    printed: !!photos,
    photo: photo && { small: url(`media/${photo.src}-s.webp`), src: url(`media/${photo.src}.webp`), alt: photo.alt, w: shape!.width, h: shape!.height },
    size: r && size(r.real),
    span: r ? r.real[0] : 0,
    image: r ? { src: r.src, small: r.small, set: r.set, w: r.w, h: r.h } : { src: url(`media/${photos![0].src}.webp`), small: url(`media/${photos![0].src}-s.webp`), w: 640, h: 640 },
    glb: r?.glb, lean: r?.lean, parts: r?.parts, moves: r?.moves,
  };
}
export const cards = await Promise.all(models.map(card));
