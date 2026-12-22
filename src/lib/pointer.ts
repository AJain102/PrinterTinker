// Everything on the site that answers the pointer. No dependencies.
// Mark elements up with data attributes as described at each effect, then call init() once per page.
// Only translate, scale, rotate, transform and opacity ever move.

const still = matchMedia('(prefers-reduced-motion: reduce)');
const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n));

class Spring {
  v = 0;
  to: number;
  constructor(public x: number, private stiffness: number, private damping: number) {
    this.to = x;
  }
  jump(x: number) {
    this.x = this.to = x;
    this.v = 0;
  }
  /** Returns true while it is still moving. */
  step(dt: number) {
    this.v += ((this.to - this.x) * this.stiffness - this.v * this.damping) * dt;
    this.x += this.v * dt;
    if (!still.matches && (Math.abs(this.to - this.x) > 0.01 || Math.abs(this.v) > 0.05)) return true;
    this.jump(this.to);
    return false;
  }
}

/** Starts every effect on the page and returns a function that removes them all. */
export function init(root: ParentNode = document) {
  const ac = new AbortController();
  const { signal } = ac;
  const made: Element[] = [];
  const cleanups: (() => void)[] = [];
  const mouse = { x: 0, y: 0 };

  const make = (className: string, parent: Element = document.body, tag = 'div') => {
    const el = document.createElement(tag);
    el.className = className;
    el.setAttribute('aria-hidden', 'true');
    parent.append(el);
    made.push(el);
    return el;
  };

  // One animation loop for the whole page. It sleeps when nothing is moving.
  const running = new Set<(dt: number) => boolean>();
  let raf = 0;
  let last = 0;
  const tick = (now: number) => {
    const dt = Math.min((now - last) / 1000, 1 / 30);
    last = now;
    for (const step of running) if (!step(dt)) running.delete(step);
    raf = running.size ? requestAnimationFrame(tick) : 0;
  };
  const wake = (step: (dt: number) => boolean) => {
    running.add(step);
    if (raf) return;
    last = performance.now();
    raf = requestAnimationFrame(tick);
  };

  // Enter, move and leave for any selector, from a single set of listeners.
  type Hover = { enter?(el: HTMLElement): void; move?(el: HTMLElement): void; leave?(el: HTMLElement): void };
  const hovers: { selector: string; on: Hover; el: HTMLElement | null }[] = [];
  const hover = (selector: string, on: Hover) => hovers.push({ selector, on, el: null });
  const over = (target: Element | null) => {
    for (const h of hovers) {
      const el = target?.closest<HTMLElement>(h.selector) ?? null;
      if (el === h.el) continue;
      if (h.el) h.on.leave?.(h.el);
      h.el = el;
      if (el) h.on.enter?.(el);
    }
  };
  const isMouse = (e: PointerEvent) => e.pointerType !== 'touch';
  const aim = (e: PointerEvent) => ((mouse.x = e.clientX), (mouse.y = e.clientY));
  document.addEventListener('pointerover', (e) => isMouse(e) && (aim(e), over(e.target as Element)), { signal });
  document.addEventListener('pointermove', (e) => {
    if (!isMouse(e)) return;
    aim(e);
    for (const h of hovers) if (h.el) h.on.move?.(h.el);
    pull();
  }, { signal, passive: true });
  document.documentElement.addEventListener('pointerleave', () => {
    over(null);
    mouse.x = mouse.y = -9999;
    pull();
  }, { signal });

  // Magnetic: the pull starts before the cursor arrives, and the label leans further than its box.
  const FIELD = 40;
  const magnets = [...root.querySelectorAll<HTMLElement>('[data-magnetic]')].map((el) => {
    const x = new Spring(0, 190, 13);
    const y = new Spring(0, 190, 13);
    const label = el.querySelector<HTMLElement>('[data-magnetic-label]');
    const step = (dt: number) => {
      const moving = [x.step(dt), y.step(dt)].some(Boolean);
      el.style.translate = `${x.x}px ${y.x}px`;
      if (label) label.style.translate = `${x.x * 0.5}px ${y.x * 0.5}px`;
      return moving;
    };
    cleanups.push(() => {
      el.style.translate = '';
      if (label) label.style.translate = '';
    });
    return { el, x, y, step };
  });
  function pull() {
    if (still.matches) return;
    // Measure from where each button rests, not from where it has been pulled to.
    const near = magnets.map(({ el, x, y }) => {
      const box = el.getBoundingClientRect();
      const dx = mouse.x - (box.left + box.width / 2 - x.x);
      const dy = mouse.y - (box.top + box.height / 2 - y.x);
      const outside = Math.hypot(Math.max(0, Math.abs(dx) - box.width / 2), Math.max(0, Math.abs(dy) - box.height / 2));
      return { dx, dy, outside: box.width ? outside : Infinity }; // a button in a closed tab has no size
    });
    // Only the closest one answers, so neighbors never lean into each other.
    const closest = Math.min(...near.map((n) => n.outside));
    magnets.forEach(({ x, y, step }, i) => {
      const { dx, dy, outside } = near[i];
      const grip = outside === closest ? Math.max(0, 1 - outside / FIELD) : 0;
      const [tx, ty] = [clamp(dx * 0.2, -11, 11) * grip, clamp(dy * 0.4, -8, 8) * grip];
      if (tx === x.to && ty === y.to) return;
      [x.to, y.to] = [tx, ty];
      wake(step);
    });
  }

  // Fill: the block of color comes in from the side the cursor came from, and leaves with it.
  const side = (el: HTMLElement) => {
    const box = el.getBoundingClientRect();
    const [x, y] = [(mouse.x - box.left) / box.width - 0.5, (mouse.y - box.top) / box.height - 0.5];
    // Wide rows only ever fill from above or below.
    const sideways = box.width < box.height * 8 && Math.abs(x) > Math.abs(y);
    el.style.setProperty('--fx', sideways ? `${Math.sign(x) * 102}%` : '0%');
    el.style.setProperty('--fy', sideways ? '0%' : `${(Math.sign(y) || 1) * 102}%`);
  };
  const left = new WeakMap<HTMLElement, number>();
  hover('.fill', {
    enter(el) {
      if (performance.now() - (left.get(el) ?? -1e4) < 500) return; // still sliding out, so let it turn around
      el.dataset.cut = '';
      side(el);
      void el.offsetWidth; // park the block on that side before it animates
      delete el.dataset.cut;
    },
    leave(el) {
      left.set(el, performance.now());
      side(el);
    },
  });

  // Frame: four corner brackets that glide between things and select them, like picking a part in CAD.
  const frame = make('pt-frame');
  const corners = [0, 1, 2, 3].map(() => make('pt-corner', frame));
  const edges = [0, 1, 2, 3].map(() => new Spring(0, 420, 36)); // left, top, right, bottom
  let framed: HTMLElement | null = null;
  const stepFrame = (dt: number) => {
    if (framed && !framed.isConnected) unframe();
    if (framed) {
      const b = framed.getBoundingClientRect();
      [b.left - 6, b.top - 6, b.right + 6, b.bottom + 6].forEach((n, i) => (edges[i].to = n));
    }
    const moving = edges.map((e) => e.step(dt)).some(Boolean);
    const [l, t, r, b] = edges.map((e) => e.x);
    [[l, t], [r, t], [r, b], [l, b]].forEach(([x, y], i) => (corners[i].style.transform = `translate(${x}px, ${y}px) rotate(${i * 90}deg)`));
    return moving || !!framed; // keep following while something is selected, because it may move
  };
  const unframe = () => {
    framed = null;
    frame.classList.remove('is-on');
  };
  hover('[data-frame]', {
    enter(el) {
      if (!frame.classList.contains('is-on')) edges.forEach((e, i) => e.jump(i % 2 ? mouse.y : mouse.x));
      framed = el;
      frame.style.color = getComputedStyle(el).getPropertyValue('--frame');
      frame.classList.add('is-on');
      wake(stepFrame);
    },
    leave: unframe,
  });

  // Tag: a short word that trails the cursor. The normal cursor always stays.
  const tag = make('pt-tag label');
  const tagX = new Spring(0, 320, 30);
  const tagY = new Spring(0, 320, 30);
  const stepTag = (dt: number) => {
    const moving = [tagX.step(dt), tagY.step(dt)].some(Boolean);
    tag.style.translate = `${tagX.x}px ${tagY.x}px`;
    return moving;
  };
  const aimTag = () => {
    const flip = mouse.x + tag.offsetWidth + 28 > innerWidth;
    tagX.to = flip ? mouse.x - tag.offsetWidth - 14 : mouse.x + 16;
    tagY.to = Math.min(mouse.y + 18, innerHeight - tag.offsetHeight - 8);
    wake(stepTag);
  };
  hover('[data-cursor]', {
    enter(el) {
      tag.textContent = el.dataset.cursor!;
      aimTag();
      if (!tag.classList.contains('is-on')) (tagX.jump(tagX.to), tagY.jump(tagY.to));
      tag.classList.add('is-on');
    },
    move: aimTag,
    leave: () => tag.classList.remove('is-on'),
  });

  // Marker: one line or block that slides between the links of a menu and rests on the current one.
  for (const menu of root.querySelectorAll<HTMLElement>('[data-marker]')) {
    const bar = make('pt-marker', menu, menu.matches('ul, ol') ? 'li' : 'span');
    const items = [...menu.querySelectorAll<HTMLElement>('a, button')];
    const current = () => items.find((i) => i.matches('[aria-current]:not([aria-current=false]), [aria-pressed=true], [aria-selected=true]'));
    let on: HTMLElement | undefined;
    const go = (item = current()) => {
      on?.removeAttribute('data-on');
      on = item;
      if (!item) return void bar.style.setProperty('--w', '0');
      item.dataset.on = '';
      // From nothing, it grows in place instead of flying in from the corner.
      const hidden = !+bar.style.getPropertyValue('--w');
      if (hidden) bar.style.transition = 'none';
      const [m, b] = [menu.getBoundingClientRect(), item.getBoundingClientRect()];
      bar.style.setProperty('--x', `${b.left - m.left - menu.clientLeft}px`);
      bar.style.setProperty('--y', `${b.top - m.top - menu.clientTop}px`);
      bar.style.setProperty('--h', `${b.height}`);
      if (hidden) {
        void bar.offsetWidth;
        bar.style.transition = '';
      }
      bar.style.setProperty('--w', `${b.width}`);
    };
    for (const item of items) {
      item.addEventListener('pointerenter', (e) => isMouse(e) && go(item), { signal });
      item.addEventListener('focus', () => item.matches(':focus-visible') && go(item), { signal });
      item.addEventListener('blur', () => go(), { signal });
    }
    menu.addEventListener('pointerleave', () => go(), { signal });
    const changed = new MutationObserver(() => go());
    changed.observe(menu, { subtree: true, attributeFilter: ['aria-current', 'aria-pressed', 'aria-selected'] });
    const resized = new ResizeObserver(() => go()); // also places it the first time, and again once fonts load
    resized.observe(menu);
    cleanups.push(() => (changed.disconnect(), resized.disconnect(), on?.removeAttribute('data-on')));
  }

  // Roll: letters step up one after another and a second copy follows.
  for (const el of root.querySelectorAll<HTMLElement>('[data-roll]')) {
    const text = el.textContent!.trim();
    const letters = [...text].map((c, i) => {
      const s = document.createElement('span');
      s.dataset.c = s.textContent = c === ' ' ? '\u00a0' : c;
      s.style.setProperty('--i', `${i}`);
      return s;
    });
    const shown = document.createElement('span');
    shown.className = 'pt-roll';
    shown.setAttribute('aria-hidden', 'true');
    shown.append(...letters);
    const spoken = document.createElement('span');
    spoken.className = 'pt-spoken';
    spoken.textContent = text;
    el.replaceChildren(spoken, shown);
    cleanups.push(() => (el.textContent = text));
  }

  // Copy: the label flips to its second line once the text is on the clipboard.
  const status = make('pt-spoken');
  status.removeAttribute('aria-hidden');
  status.setAttribute('role', 'status');
  document.addEventListener('click', async (e) => {
    const el = (e.target as Element).closest<HTMLElement>('[data-copy]');
    if (!el) return;
    const text = el.dataset.copy!;
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      if (text.includes('@')) location.href = `mailto:${text}`;
      return;
    }
    el.dataset.copied = '';
    status.textContent = 'Copied';
    setTimeout(() => {
      delete el.dataset.copied;
      status.textContent = '';
    }, 1800);
  }, { signal });

  return () => {
    ac.abort();
    cancelAnimationFrame(raf);
    running.clear();
    cleanups.forEach((undo) => undo());
    made.forEach((el) => el.remove());
  };
}
