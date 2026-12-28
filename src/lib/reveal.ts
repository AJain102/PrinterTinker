/** Plays an element's entrance the first time it is seen. global.css says how each kind of `data-in` arrives. */
export function init() {
  const root = document.documentElement;
  if (!root.classList.contains('anim')) return; // reduced motion, or the script in the head gave up waiting
  root.dataset.ready = '';
  const observer = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting) continue;
      observer.unobserve(target);
      target.classList.add('in');
      if (target instanceof HTMLElement && target.dataset.count) count(target, +target.dataset.count);
    }
  }, { rootMargin: '0px 0px -12% 0px' });
  for (const group of document.querySelectorAll('[data-in-group]')) [...group.children].forEach((child, i) => (child as HTMLElement).style.setProperty('--i', `${i}`));
  document.querySelectorAll('main :is(h1, h2):not(astro-island *), [data-in], [data-in-group], [data-count]').forEach((el) => observer.observe(el));
}

/** Counts up to the number that is already there. */
function count(el: HTMLElement, to: number) {
  const start = performance.now();
  const tick = (now: number) => {
    const t = Math.min(1, Math.max(0, now - start) / 1100);
    el.textContent = `${Math.round(to * (1 - (1 - t) ** 4))}`;
    if (t < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
