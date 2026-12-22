import { still } from './idle';

const GLYPHS = 'ABCDEFGHKLMNPRSTUVXYZ0123456789/+-';
const EASE = 'cubic-bezier(0.16, 1, 0.3, 1)';

/** Letters flicker through random characters and settle from left to right. Works on any element, links inside it survive. */
export function scramble(el: HTMLElement, duration = 700) {
  if (still() || el.dataset.scrambling) return;
  el.dataset.scrambling = 'yes';
  const nodes: { node: Text; text: string }[] = [];
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) nodes.push({ node: walker.currentNode as Text, text: walker.currentNode.nodeValue! });
  const total = nodes.reduce((sum, { text }) => sum + text.length, 0);
  // Hold the box still while the letters inside it change width.
  const { minHeight, minWidth } = el.style;
  el.style.minHeight = el.offsetHeight + 'px';
  el.style.minWidth = el.offsetWidth + 'px';

  const start = performance.now();
  let last = -1;
  const frame = (now: number) => {
    const t = Math.min(1, Math.max(0, (now - start) / duration));
    const step = Math.floor((now - start) / 40); // 25 changes a second reads as a flicker, 60 is a blur
    if (step !== last || t === 1) {
      last = step;
      let index = 0;
      for (const { node, text } of nodes)
        node.nodeValue = text.replace(/[\s\S]/g, (letter) => {
          const settled = index++ / total < t * 1.15 - 0.15;
          if (settled || t === 1 || !/[\p{L}\p{N}]/u.test(letter)) return letter;
          const glyph = GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
          return letter === letter.toLowerCase() ? glyph.toLowerCase() : glyph;
        });
    }
    if (t < 1 && el.isConnected) return void requestAnimationFrame(frame);
    for (const { node, text } of nodes) node.nodeValue = text;
    Object.assign(el.style, { minHeight, minWidth });
    delete el.dataset.scrambling;
  };
  requestAnimationFrame(frame);
}

/** Digits roll up like a counter and stop on the real number. "49+" keeps its plus. */
export function count(el: HTMLElement) {
  if (still() || el.querySelector('.reel')) return;
  const text = el.textContent!.trim();
  const reels = [...text].map((letter, i) => {
    if (!/\d/.test(letter)) return document.createTextNode(letter);
    const reel = document.createElement('span');
    reel.className = 'reel';
    reel.dataset.digit = letter; // keeps the width of the final digit
    const strip = document.createElement('span');
    const digits = Array.from({ length: 10 + Number(letter) + 1 }, (_, n) => n % 10);
    strip.append(...digits.map((n) => Object.assign(document.createElement('span'), { textContent: String(n) })));
    reel.append(strip);
    const distance = ((digits.length - 1) / digits.length) * 100;
    strip.animate([{ transform: 'none' }, { transform: `translateY(-${distance}%)` }], { duration: 1200 + i * 180, easing: EASE, fill: 'both' });
    return reel;
  });
  const spoken = Object.assign(document.createElement('span'), { className: 'sr-only', textContent: text });
  const shown = document.createElement('span');
  shown.setAttribute('aria-hidden', 'true');
  shown.append(...reels);
  el.replaceChildren(spoken, shown);
  const done = Promise.allSettled(shown.getAnimations({ subtree: true }).map((a) => a.finished));
  done.then(() => el.contains(shown) && (el.textContent = text));
}

/** Runs `play` each time the element comes on screen, so text in a hidden tab plays when its tab opens. */
function whenShown(elements: HTMLElement[], play: (el: HTMLElement) => void) {
  const observer = new IntersectionObserver((entries) => {
    for (const { isIntersecting, target } of entries) if (isIntersecting) play(target as HTMLElement);
  });
  for (const el of elements) observer.observe(el);
  return () => observer.disconnect();
}

/**
 * data-scramble          letters settle into place when the element appears
 * data-scramble="hover"  the same, when the link or button around it is hovered or focused
 * data-count             digits roll up to the number
 */
export function init(root: ParentNode = document) {
  const all = (selector: string) => [...root.querySelectorAll<HTMLElement>(selector)];
  const listeners = new AbortController();
  for (const el of all('[data-scramble="hover"]')) {
    const owner = el.closest('a, button') ?? el;
    for (const event of ['pointerenter', 'focus']) owner.addEventListener(event, () => scramble(el, 420), listeners);
  }
  const cleanups = [
    whenShown(all('[data-scramble]:not([data-scramble="hover"])'), (el) => scramble(el)),
    whenShown(all('[data-count]'), count),
  ];
  return () => (listeners.abort(), cleanups.forEach((run) => run()));
}
