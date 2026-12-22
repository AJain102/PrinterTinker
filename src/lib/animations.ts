import { init as slides } from './slides';
import { init as text } from './text';

/** Starts everything that needs a script. Entrances and page changes are only CSS, in animations.css. */
export function init(root: ParentNode = document) {
  const cleanups = [text(root), slides(root)];
  return () => cleanups.forEach((run) => run());
}
