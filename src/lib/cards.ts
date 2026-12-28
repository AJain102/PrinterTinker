import type { Card } from '../components/Library';
import { models, type Model } from './models';
import { render, size } from './renders';
import { url } from './site';

/** What a list needs to know about a model. The kitchen sign has no 3D file, so it uses its photo. */
export function card(model: Model): Card {
  const { slug, name, kind, line, photos } = model;
  const r = render(slug);
  return {
    slug, name, kind, line,
    href: url(`models/${slug}/`),
    printed: !!photos,
    size: r && size(r.real),
    span: r ? r.real[0] : 0,
    image: r ? { src: r.src, small: r.small, set: r.set, w: r.w, h: r.h } : { src: url(`media/${photos![0].src}.webp`), small: url(`media/${photos![0].src}-s.webp`), w: 640, h: 640 },
    glb: r?.glb, lean: r?.lean, parts: r?.parts, moves: r?.moves,
  };
}
export const cards = models.map(card);
