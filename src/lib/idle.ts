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

/** Waits until the loading screen is gone, so nobody misses the start of an animation. */
export const opened = () => new Promise<void>((done) => (document.documentElement.classList.contains('is-opening') ? addEventListener('opened', () => done(), { once: true }) : done()));

/** The page has loaded and had a moment for its own 3D files, or somebody started to scroll. */
const loaded = () => new Promise<void>((done) => {
  addEventListener('scroll', () => done(), { once: true, passive: true });
  const later = () => setTimeout(done, 1800);
  if (document.readyState === 'complete') later();
  else addEventListener('load', later, { once: true });
});
/** Builds a scene when its element comes near. Without WebGL the page keeps what it already shows. */
export function whenNear(el: HTMLElement, build: () => Promise<unknown>) {
  const near = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    near.disconnect();
    // What is further down waits until the first screen has its files, or until somebody scrolls.
    const first = entry.boundingClientRect.top < innerHeight * 0.95 ? undefined : loaded();
    Promise.resolve(first).then(build).catch((error) => {
      delete el.dataset.wait; // the loading screen should not wait for something that failed
      console.error(error);
    });
  }, { rootMargin: '40% 0px' });
  near.observe(el);
}
