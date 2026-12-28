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

/** Starts every effect on the page. */
export function init() {
  const mouse = { x: 0, y: 0 };

  const make = (className: string, parent: Element = document.body, tag = 'div') => {
    const el = document.createElement(tag);
    el.className = className;
    el.setAttribute('aria-hidden', 'true');
    parent.append(el);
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
  document.addEventListener('pointerover', (e) => isMouse(e) && (aim(e), over(e.target as Element)));
  document.addEventListener('pointermove', (e) => {
    if (!isMouse(e)) return;
    aim(e);
    for (const h of hovers) if (h.el) h.on.move?.(h.el);
    pull();
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => {
    over(null);
    mouse.x = mouse.y = -9999;
    pull();
  });

  // Magnetic: the pull starts before the cursor arrives, and the label leans further than its box.
  const FIELD = 40;
  const magnets = [...document.querySelectorAll<HTMLElement>('[data-magnetic]')].map((el) => {
    const x = new Spring(0, 190, 13);
    const y = new Spring(0, 190, 13);
    const label = el.querySelector<HTMLElement>('[data-magnetic-label]');
    const step = (dt: number) => {
      const moving = [x.step(dt), y.step(dt)].some(Boolean);
      el.style.translate = `${x.x}px ${y.x}px`;
      if (label) label.style.translate = `${x.x * 0.5}px ${y.x * 0.5}px`;
      return moving;
    };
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
      if (performance.now() - (left.get(el) ?? -1e4) < 180) return; // still sliding out, so let it turn around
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

  // Tilt: a card turns toward the cursor like something held in the hand. [data-lift] inside it stands out from its surface.
  type Tilt = { x: Spring; y: Spring; step(dt: number): boolean };
  const tilts = new WeakMap<HTMLElement, Tilt>();
  const tilt = (el: HTMLElement) => {
    const known = tilts.get(el);
    if (known) return known;
    const [x, y] = [new Spring(0, 170, 16), new Spring(0, 170, 16)];
    const step = (dt: number) => {
      const moving = [x.step(dt), y.step(dt)].some(Boolean);
      el.style.transform = x.x || y.x ? `perspective(${Math.max(600, el.offsetWidth * 2.4)}px) rotateX(${y.x.toFixed(2)}deg) rotateY(${x.x.toFixed(2)}deg)` : '';
      return moving;
    };
    const made = { x, y, step };
    tilts.set(el, made);
    return made;
  };
  const lean = (el: HTMLElement) => {
    if (still.matches) return;
    const box = el.getBoundingClientRect();
    const { x, y, step } = tilt(el);
    const most = +el.dataset.tilt! || 14;
    x.to = clamp((mouse.x - box.left) / box.width - 0.5, -0.5, 0.5) * 2 * most;
    y.to = clamp((mouse.y - box.top) / box.height - 0.5, -0.5, 0.5) * -2 * most;
    wake(step);
  };
  hover('[data-tilt]', {
    enter: (el) => (lean(el), el.toggleAttribute('data-tilted', !still.matches)),
    move: lean,
    leave(el) {
      const { x, y, step } = tilt(el);
      x.to = y.to = 0;
      el.removeAttribute('data-tilted');
      wake(step);
    },
  });

  // Tag: a short word that trails the cursor. The normal cursor always stays.
  const tag = make('pt-tag');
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
  for (const menu of document.querySelectorAll<HTMLElement>('[data-marker]')) {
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
      item.addEventListener('pointerenter', (e) => isMouse(e) && go(item));
      item.addEventListener('focus', () => item.matches(':focus-visible') && go(item));
      item.addEventListener('blur', () => go());
    }
    menu.addEventListener('pointerleave', () => go());
    const changed = new MutationObserver(() => go());
    changed.observe(menu, { subtree: true, attributeFilter: ['aria-current', 'aria-pressed', 'aria-selected'] });
    const resized = new ResizeObserver(() => go()); // also places it the first time, and again once fonts load
    resized.observe(menu);
  }
}
