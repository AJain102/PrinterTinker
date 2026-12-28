/** One switch for everything that moves by itself. The visitor's choice is remembered. */
const KEY = 'motion-paused';
const query = '(prefers-reduced-motion: reduce)';

let off = false;
try {
  off = localStorage.getItem(KEY) === '1';
} catch {} // storage can be blocked, and there is none while the site is being built

/** The visitor's computer asks for less motion. */
export const still = () => matchMedia(query).matches;
export const paused = () => off || still();

/** Runs now, and again whenever the switch changes. Returns a cleanup function. */
export function onPause(run: (paused: boolean) => void) {
  const media = matchMedia(query);
  const tell = () => run(paused());
  document.addEventListener('motionpause', tell);
  media.addEventListener('change', tell);
  tell();
  return () => {
    document.removeEventListener('motionpause', tell);
    media.removeEventListener('change', tell);
  };
}

export function setPaused(value: boolean) {
  off = value;
  try {
    localStorage.setItem(KEY, value ? '1' : '0');
  } catch {}
  document.dispatchEvent(new Event('motionpause'));
}

/** Builds a scene when its element comes near. Without WebGL the page keeps what it already shows. */
export function whenNear(el: Element, build: () => Promise<unknown>) {
  const near = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    near.disconnect();
    build().catch(console.error);
  }, { rootMargin: '40% 0px' });
  near.observe(el);
}
