import { ease } from './world';

/** The cards on the Experience page. They swing in like doors as they scroll into view, keep a slight angle so their sides show, and turn to the pointer. */
export function createSlabs(trail: HTMLElement) {
  const slabs = [...trail.querySelectorAll<HTMLElement>('[data-slab]')].map((el) => ({ el, side: +el.dataset.slab!, now: { x: 14, y: 0, z: -160 }, to: { x: 14, y: 0, z: -160 } }));
  const wide = matchMedia('(min-width: 1024px)');
  const mouse = { x: 0, y: 0, on: false };
  let raf = 0;
  let last = 0;
  const aim = () => {
    const most = wide.matches ? 1 : 0.55;
    for (const slab of slabs) {
      // The place of the list item, which does not move with the card.
      const box = slab.el.parentElement!.getBoundingClientRect();
      const from = (box.top + box.height / 2 - innerHeight / 2) / (innerHeight / 2 + box.height / 2);
      const near = Math.max(-1, Math.min(1, from));
      // 0 while it can be read, up to 1 as it comes in from below or leaves at the top.
      const edge = Math.max(0, (Math.abs(near) - 0.45) / 0.55) ** 1.5 * Math.sign(near);
      slab.to.y = slab.side * (14 + Math.abs(edge) * 34) * most;
      slab.to.x = (2 + edge * 26) * most;
      slab.to.z = -Math.abs(edge) * 170;
      if (mouse.on && mouse.x > box.left && mouse.x < box.right && mouse.y > box.top && mouse.y < box.bottom) {
        slab.to.y = ((mouse.x - box.left) / box.width - 0.5) * 18;
        slab.to.x = ((mouse.y - box.top) / box.height - 0.5) * -14;
        slab.to.z = 36;
      }
    }
  };
  const frame = (now: number) => {
    const dt = Math.min((now - last) / 1000, 1 / 20);
    last = now;
    let moving = false;
    aim();
    for (const { el, now: at, to } of slabs) {
      let moved = false;
      for (const key of ['x', 'y', 'z'] as const) {
        if (Math.abs(at[key] - to[key]) < 0.02) continue;
        at[key] = ease(at[key], to[key], 6, dt);
        moved = true;
      }
      if (!moved) continue;
      moving = true;
      el.style.setProperty('--rx', `${at.x.toFixed(2)}deg`);
      el.style.setProperty('--ry', `${at.y.toFixed(2)}deg`);
      el.style.setProperty('--rz', `${at.z.toFixed(1)}px`);
    }
    raf = moving ? requestAnimationFrame(frame) : 0;
  };
  const wake = () => {
    if (raf) return;
    last = performance.now();
    raf = requestAnimationFrame(frame);
  };
  addEventListener('scroll', wake, { passive: true });
  addEventListener('resize', wake);
  addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch') return;
    Object.assign(mouse, { x: e.clientX, y: e.clientY, on: true });
    wake();
  }, { passive: true });
  wake();
}
