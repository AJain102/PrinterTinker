import { paused, still } from './idle';

/** Spins every [data-globe]. Drag to turn it, let go to keep it rolling, click a model to open it. */
export function init() {
  for (const globe of document.querySelectorAll<HTMLElement>('[data-globe]')) start(globe);
}

function start(globe: HTMLElement) {
  const items = [...globe.querySelectorAll('li')];
  const tag = globe.querySelector<HTMLElement>('.globe-name')!;
  // Evenly spread over the ball.
  const points = items.map((_, i) => {
    const y = 1 - ((i + 0.5) / items.length) * 2;
    const [r, a] = [Math.sqrt(1 - y * y), i * Math.PI * (3 - Math.sqrt(5))];
    return [Math.cos(a) * r, y, Math.sin(a) * r];
  });
  let [yaw, pitch, vy, vp] = [0, -0.25, 0, 0];
  let radius = 200;
  let cell = 90;
  let last = 0;
  let raf = 0;
  let seen = false;
  let down: { x: number; y: number; id: number } | undefined;
  let moved = false;
  let over: HTMLElement | null = null;
  let grown = still() ? 1 : 0;

  const draw = () => {
    const [cy, sy, cp, sp] = [Math.cos(yaw), Math.sin(yaw), Math.cos(pitch), Math.sin(pitch)];
    const size = radius * (1 - (1 - grown) ** 3);
    points.forEach(([x, y, z], i) => {
      const x1 = x * cy + z * sy;
      const z1 = z * cy - x * sy;
      const y2 = y * cp - z1 * sp;
      const z2 = y * sp + z1 * cp;
      const near = 2.6 / (2.6 - z2); // things at the front are larger and farther apart
      const { style } = items[i];
      style.transform = `translate(${(x1 * near * size).toFixed(1)}px, ${(y2 * near * size).toFixed(1)}px) scale(${(near * near * 0.62).toFixed(3)})`;
      style.zIndex = `${Math.round((z2 + 1) * 500)}`;
      style.opacity = `${Math.min(1, 0.12 + (z2 + 1) * 0.7).toFixed(2)}`;
      style.pointerEvents = z2 < 0 ? 'none' : '';
    });
    if (!over) return;
    const [a, b] = [over.getBoundingClientRect(), globe.getBoundingClientRect()];
    const x = Math.max(0, Math.min(b.width - tag.offsetWidth, a.left + a.width / 2 - b.left - tag.offsetWidth / 2));
    tag.style.translate = `${x}px ${Math.min(b.height - tag.offsetHeight, a.bottom - b.top)}px`;
  };
  const frame = (now: number) => {
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    if (!down) {
      // It keeps rolling after a throw, then settles into a slow turn. It waits while somebody points at a model.
      const idle = paused() || over ? 0 : 0.16;
      vy += (idle - vy) * (1 - Math.exp(-dt * (over ? 7 : 1.5)));
      vp += (0 - vp) * (1 - Math.exp(-dt * 1.8));
      yaw += vy * dt;
      pitch += vp * dt;
      if (!over) pitch += (-0.25 - pitch) * (1 - Math.exp(-dt * 0.35));
    }
    grown = Math.min(1, grown + dt / 1.3);
    draw();
    raf = down || !paused() || Math.abs(vy) + Math.abs(vp) > 0.003 || grown < 1 ? requestAnimationFrame(frame) : 0;
  };
  const wake = () => {
    if (raf || !seen) return;
    last = performance.now();
    raf = requestAnimationFrame(frame);
  };

  new ResizeObserver(() => {
    const side = Math.min(globe.clientWidth, globe.clientHeight);
    cell = Math.max(58, side * 0.18);
    // The front of the ball swells by the perspective, so the ball itself is smaller than the space.
    radius = (side / 2 - cell * 0.42) / 1.085;
    globe.style.setProperty('--cell', `${cell}px`);
    draw();
  }).observe(globe);
  new IntersectionObserver(([entry]) => {
    seen = entry.isIntersecting;
    if (seen) return wake();
    cancelAnimationFrame(raf);
    raf = 0;
  }).observe(globe);
  document.addEventListener('motionpause', wake);

  const name = (el: HTMLElement | null) => {
    over = el;
    tag.classList.toggle('is-on', !!el);
    if (el) tag.textContent = el.getAttribute('aria-label');
    draw();
    wake();
  };
  globe.addEventListener('pointerover', (e) => e.pointerType !== 'touch' && !down && name((e.target as Element).closest('a')));
  globe.addEventListener('pointerleave', () => name(null));
  let before = { x: 0, y: 0, at: 0 };
  globe.addEventListener('pointerdown', (e) => {
    if (e.button) return;
    down = { x: e.clientX, y: e.clientY, id: e.pointerId };
    before = { x: e.clientX, y: e.clientY, at: e.timeStamp };
    moved = false;
    vy = vp = 0;
    wake();
  });
  addEventListener('pointermove', (e) => {
    if (down?.id !== e.pointerId) return;
    const [dx, dy, dt] = [e.clientX - before.x, e.clientY - before.y, Math.max(1, e.timeStamp - before.at) / 1000];
    if (!moved && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6) (moved = true), name(null);
    before = { x: e.clientX, y: e.clientY, at: e.timeStamp };
    yaw += dx / radius;
    pitch = Math.max(-1.3, Math.min(1.3, pitch - dy / radius));
    vy = Math.max(-7, Math.min(7, vy * 0.6 + (dx / radius / dt) * 0.4));
    vp = Math.max(-4, Math.min(4, vp * 0.6 + (-dy / radius / dt) * 0.4));
  }, { passive: true });
  const up = (e: PointerEvent) => {
    if (down?.id !== e.pointerId) return;
    down = undefined;
    if (still() || e.timeStamp - before.at > 80) vy = vp = 0;
    wake();
  };
  addEventListener('pointerup', up);
  addEventListener('pointercancel', up);
  globe.addEventListener('click', (e) => moved && e.preventDefault(), true);
  globe.addEventListener('dragstart', (e) => e.preventDefault());
}
