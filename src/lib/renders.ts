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
  /** The 3D file knows how its parts move. */
  moves?: boolean;
  /** The three sides in millimetres, longest first. The picture may show it turned. */
  real: [number, number, number];
}
const all = renders as unknown as Record<string, Render>;

/** The picture and the 3D file of a model. Models without a file have only photos. */
export function render(slug: string) {
  const r = all[slug];
  if (!r) return;
  const file = (size: string) => url(`render/${slug}${size}.webp`);
  // Each picture comes in three sizes, measured along its longest side.
  const wide = (side: number) => Math.round((r.w * side) / Math.max(r.w, r.h));
  const set = `${file('-s')} ${wide(480)}w, ${file('-m')} ${wide(900)}w, ${file('')} ${r.w}w`;
  return { ...r, src: file(''), small: file('-s'), set, close: { src: file('-close'), set: `${file('-close-s')} 800w, ${file('-close')} 1600w` }, glb: url(`3d/${slug}.glb`) };
}
/** "80 × 46 × 17 mm" */
export const size = (real: number[]) => `${real.map((n) => Math.round(n)).join(' × ')} mm`;
