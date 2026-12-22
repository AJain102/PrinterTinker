import { onPause } from './idle';

/**
 * Puts a new picture in a frame by printing it over the old one, bottom to top, behind an orange line.
 * The frame needs a size of its own. Call it again at any time, even halfway through.
 */
export async function printSwap(frame: HTMLElement, next: HTMLElement) {
  frame.classList.add('print-frame');
  const turn = String(Number(frame.dataset.turn ?? 0) + 1);
  frame.dataset.turn = turn;
  if (next instanceof HTMLImageElement) await next.decode().catch(() => {});
  if (frame.dataset.turn !== turn) return; // something newer was asked for while this one loaded

  const old = [...frame.children];
  const sheet = document.createElement('div');
  sheet.className = 'sheet sheet-print'; // the animation itself is in animations.css
  sheet.append(next);
  frame.append(sheet);
  await Promise.allSettled(sheet.getAnimations().map((animation) => animation.finished));
  for (const el of old) el.remove();
}

/**
 * <button data-slides> holding a few <img>: shows them one after the other, by itself.
 * Pressing it goes to the next one straight away.
 */
export function init(root: ParentNode = document) {
  const cleanups = [...root.querySelectorAll<HTMLElement>('[data-slides]')].map((frame) => {
    const slides = [...frame.querySelectorAll('img')];
    if (slides.length < 2) return () => {};
    let now = 0;
    let timer = 0;
    let visible = false;
    let stopped = false;
    frame.classList.add('print-frame');
    frame.replaceChildren(slides[0]);
    const next = () => printSwap(frame, slides[(now = (now + 1) % slides.length)]);
    const schedule = () => {
      clearInterval(timer);
      if (visible && !stopped) timer = window.setInterval(next, Number(frame.dataset.slides) || 4000);
    };
    const press = () => (next(), schedule());
    frame.addEventListener('click', press);
    const observer = new IntersectionObserver(([entry]) => ((visible = entry.isIntersecting), schedule()));
    observer.observe(frame);
    const stop = onPause((value) => ((stopped = value), schedule()));
    return () => {
      stop();
      observer.disconnect();
      clearInterval(timer);
      frame.removeEventListener('click', press);
      frame.dataset.turn = '-1';
      frame.replaceChildren(...slides);
      frame.classList.remove('print-frame');
    };
  });
  return () => cleanups.forEach((run) => run());
}
