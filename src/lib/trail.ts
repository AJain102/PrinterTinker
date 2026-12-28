import { gsap } from 'gsap';
import { still } from './idle';

/** The line on the Experience page, until the 3D strand is there or when it cannot be. It fills as you scroll, a dot rides on its end, and each entry lights up when the dot gets there. */
export function init() {
  const trail = document.querySelector<HTMLElement>('[data-trail]');
  if (!trail) return;
  const [bar, dot] = ['[data-trail-bar]', '[data-trail-dot]'].map((s) => trail.querySelector<HTMLElement>(s)!);
  const stops = [...trail.querySelectorAll<HTMLElement>('[data-stop]')];
  if (still()) return stops.forEach((stop) => stop.classList.add('on'));

  let tall = 0;
  let at: number[] = [];
  const now = { y: 0 };
  const draw = () => {
    if (trail.classList.contains('is-live')) return; // the 3D strand has taken over
    bar.style.transform = `scaleY(${tall ? now.y / tall : 0})`;
    dot.style.transform = `translateY(${now.y}px)`;
    stops.forEach((stop, i) => stop.classList.toggle('on', now.y >= at[i] - 4));
  };
  // The dot trails a little behind the scrolling, so it glides instead of jumping.
  const glide = gsap.quickTo(now, 'y', { duration: 0.55, ease: 'power3.out', onUpdate: draw });
  const follow = () => {
    const top = trail.getBoundingClientRect().top;
    const end = innerHeight + scrollY >= document.documentElement.scrollHeight - 4;
    glide(end ? tall : gsap.utils.clamp(0, tall, innerHeight * 0.55 - top));
  };
  const measure = () => {
    const top = trail.getBoundingClientRect().top;
    tall = trail.offsetHeight;
    at = stops.map((stop) => stop.querySelector('[data-node]')!.getBoundingClientRect().top - top);
    follow();
  };
  new ResizeObserver(measure).observe(trail);
  addEventListener('scroll', follow, { passive: true });
}
