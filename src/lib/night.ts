import { paused, still } from './idle';

/** Night workshop: the room lights go off, and a print head under the menu lights the page. The script in the head turns it on before anything is drawn. */
const KEY = 'night';
const root = globalThis.document?.documentElement;

export const night = () => !!root?.classList.contains('night');
/** Runs whenever the lights go on or off. Returns a cleanup function. */
export function onNight(run: () => void) {
  document.addEventListener('nightchange', run);
  return () => document.removeEventListener('nightchange', run);
}

export function init() {
  const button = document.querySelector<HTMLElement>('[data-night]')!;
  const theme = document.querySelector<HTMLMetaElement>('meta[name=theme-color]')!;

  const set = (on: boolean) => {
    root.classList.toggle('night', on);
    show();
    document.dispatchEvent(new Event('nightchange'));
  };
  const show = () => {
    button.setAttribute('aria-pressed', `${night()}`);
    theme.content = getComputedStyle(document.querySelector('.site-header')!).backgroundColor;
  };
  // Another tab may have changed it, and pages that were loaded ahead or come back from memory missed that.
  const sync = () => {
    try {
      const on = localStorage.getItem(KEY) === '1';
      if (on !== night()) set(on);
    } catch {} // storage can be blocked
  };
  for (const type of ['storage', 'pageshow']) addEventListener(type, sync);
  document.addEventListener('prerenderingchange', sync);
  show();

  button.addEventListener('click', () => {
    const on = !night();
    try {
      localStorage.setItem(KEY, on ? '1' : '0');
    } catch {}
    // The other version is printed over this one, like a page change.
    if (document.startViewTransition && !still()) document.startViewTransition(() => set(on));
    else set(on);
  });

  // It runs along its rail with the pointer. Without a mouse it goes back and forth as the page is scrolled.
  const move = (part: number) => night() && root.style.setProperty('--at', `${(part * 100).toFixed(1)}`);
  addEventListener('pointermove', (e) => e.pointerType === 'mouse' && !paused() && move(e.clientX / innerWidth), { passive: true });
  addEventListener('scroll', () => {
    if (paused() || matchMedia('(hover: hover)').matches) return;
    move(0.5 + 0.36 * Math.sin(scrollY / 420));
  }, { passive: true });
}
