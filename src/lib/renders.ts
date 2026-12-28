import renders from '../data/renders.json';
import { url } from './site';

interface Render {
  /** Size of the picture, and the box around the model in it without its shadow. */
  w: number;
  h: number;
  box: [number, number, number, number];
  /** Pixels per millimetre in the picture. */
  k: number;
  /** Width, height and depth in millimetres, as it stands in the picture. */
  mm: [number, number, number];
  /** How far the camera looks down, in degrees. */
  lean: number;
  parts: number;
  /** The three sides in millimetres, longest first. The picture may show it turned. */
  real: [number, number, number];
}
const all = renders as unknown as Record<string, Render>;

/** The picture and the 3D file of a model. Models without a file have only photos. */
export function render(slug: string) {
  const r = all[slug];
  return r && { ...r, src: url(`render/${slug}.webp`), small: url(`render/${slug}-s.webp`), glb: url(`3d/${slug}.glb`) };
}
/** "80 × 46 × 17 mm" */
export const size = (real: number[]) => `${real.map((n) => Math.round(n)).join(' × ')} mm`;
