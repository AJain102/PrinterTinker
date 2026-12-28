import { onPause, paused } from './idle';
import { loadToy, type Toy } from './toy';
import { createWorld, ease } from './world';

/** Models that hang in the air around a picture, some in front of it. They drift, keep working, and shift with the pointer. */
export async function createFloaters(canvas: HTMLCanvasElement) {
  // The place is a part of the canvas, from its top left corner, and `z` is how far in front of the page.
  const wanted: { slug: string; x: number; y: number; z: number; size: number }[] = JSON.parse(canvas.dataset.floaters!);
  const world = createWorld(canvas, {
    fov: 24,
    onSize(w, h) {
      const { camera } = world;
      camera.position.set(0, 0, 0.5 / Math.tan((camera.fov * Math.PI) / 360));
      wide = w / h;
    },
  });
  let wide = 1;
  const toys: (Toy | undefined)[] = [];
  wanted.forEach(({ slug, size }, i) =>
    loadToy(`${import.meta.env.BASE_URL}3d/${slug}.glb`, size).then((toy) => {
      world.scene.add(toy.group);
      toy.group.scale.setScalar(0.001);
      toys[i] = toy;
      world.wake();
    }, console.error),
  );
  const mouse = { x: 0, y: 0 };
  const lean = { x: 0, y: 0 };
  let time = 0;
  let calm = 0;
  addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch') return;
    [mouse.x, mouse.y] = [(e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1];
    world.wake();
  }, { passive: true });
  world.run((dt) => {
    const stop = paused();
    if (!stop) time += dt;
    lean.x = ease(lean.x, mouse.x, 4, dt);
    lean.y = ease(lean.y, mouse.y, 4, dt);
    toys.forEach((toy, i) => {
      if (!toy) return;
      const { x, y, z } = wanted[i];
      toy.group.position.set((x - 0.5) * wide - lean.x * z * 0.16, 0.5 - y + Math.sin(time * 0.8 + i * 2.1) * 0.012 + lean.y * z * 0.12, z * 0.5);
      toy.group.rotation.set(0.45 + Math.sin(time * 0.5 + i) * 0.14 + lean.y * 0.25, time * 0.35 + i * 2 + lean.x * 0.5, 0);
      toy.group.scale.setScalar(ease(toy.group.scale.x, 1, 5, dt));
      toy.play(!stop, dt);
    });
    calm = stop && Math.abs(lean.x - mouse.x) + Math.abs(lean.y - mouse.y) < 0.002 ? calm + 1 : 0;
    return calm < 60;
  });
  onPause(world.wake);
}
