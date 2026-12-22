import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);
const mm = gsap.matchMedia();

for (const box of document.querySelectorAll('[data-video]')) {
  const video = box.querySelector('video')!;
  const button = box.querySelector('button')!;
  const toggle = () => (video.paused ? video.play().catch(() => {}) : video.pause());
  button.addEventListener('click', toggle);
  video.addEventListener('click', toggle);
  video.addEventListener('play', () => (button.textContent = 'Pause video'));
  video.addEventListener('pause', () => (button.textContent = 'Play video'));
}

mm.add('(prefers-reduced-motion: no-preference)', () => {
  for (const el of gsap.utils.toArray<HTMLElement>('[data-rise]')) {
    gsap.from(el, { y: 56, opacity: 0, duration: 1.1, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 92%', once: true } });
  }
  for (const video of document.querySelectorAll<HTMLVideoElement>('[data-video] video'))
    ScrollTrigger.create({ trigger: video, start: 'top 80%', once: true, onEnter: () => video.play().catch(() => {}) });
  // The photo is taller than its frame and drifts inside it.
  for (const el of gsap.utils.toArray<HTMLElement>('[data-drift] > img')) {
    gsap.fromTo(
      el,
      { yPercent: -6, scale: 1.14 },
      { yPercent: 6, scale: 1.14, ease: 'none', scrollTrigger: { trigger: el.parentElement, scrub: true } },
    );
  }
});

mm.add('(prefers-reduced-motion: no-preference) and (min-width: 768px)', () => {
  const track = document.querySelector<HTMLElement>('[data-track]');
  if (!track) return;
  const distance = () => track.scrollWidth - innerWidth;
  gsap.to(track, {
    x: () => -distance(),
    ease: 'none',
    scrollTrigger: { trigger: track.parentElement, pin: true, scrub: 0.6, end: () => '+=' + distance(), invalidateOnRefresh: true },
  });
});

mm.add('(prefers-reduced-motion: no-preference) and (hover: hover)', () => {
  const listeners = new AbortController();
  for (const el of document.querySelectorAll<HTMLElement>('[data-magnetic]')) {
    const x = gsap.quickTo(el, 'x', { duration: 0.8, ease: 'expo.out' });
    const y = gsap.quickTo(el, 'y', { duration: 0.8, ease: 'expo.out' });
    el.addEventListener(
      'pointermove',
      (e) => {
        const box = el.getBoundingClientRect();
        x((e.clientX - box.left - box.width / 2) * 0.25);
        y((e.clientY - box.top - box.height / 2) * 0.35);
      },
      listeners,
    );
    el.addEventListener('pointerleave', () => (x(0), y(0)), listeners);
  }
  return () => listeners.abort();
});
