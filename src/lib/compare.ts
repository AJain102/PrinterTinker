import * as THREE from 'three';
import { unpack } from '../viewer/parts';
import { paused, onPause } from './idle';
import { createWorld, ease, loadModel } from './world';

export interface Thing {
  id: string;
  name: string;
  /** The 3D file. Without one it is a plain block or disc of the given size. */
  src?: string;
  /** Width, height and depth in millimetres, as it stands. */
  mm: [number, number, number];
  round?: boolean;
}

/** Two things on one floor at the same scale. Everything is measured in millimetres and shrunk to fit at the end. */
export function createCompare(canvas: HTMLCanvasElement) {
  const world = createWorld(canvas, { fov: 20, shadow: 8, onSize: () => frame(1) });
  const { scene, camera } = world;
  // Light from the side, so white models keep their shape.
  scene.children.find((o) => o instanceof THREE.DirectionalLight)!.position.set(-7, 7, 2.5);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.ShadowMaterial({ opacity: 0.22, color: '#16223a' }));
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  const row = new THREE.Group();
  scene.add(floor, row);

  const shape = (geometry: THREE.BufferGeometry, color: THREE.ColorRepresentation) => {
    const mesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ color, roughness: 0.46 }));
    mesh.castShadow = mesh.receiveShadow = true;
    return mesh;
  };
  async function build({ src, mm: [w, h, d], round }: Thing) {
    const body = new THREE.Group();
    if (src) {
      const file = await loadModel(src);
      file.updateMatrixWorld(true);
      file.traverse((o) => o instanceof THREE.Mesh && body.add(shape(unpack(o), (o.material as THREE.MeshStandardMaterial).color)));
    } else body.add(shape(round ? new THREE.CylinderGeometry(w / 2, w / 2, d, 48).rotateX(Math.PI / 2) : new THREE.BoxGeometry(w, h, d), round ? '#aab6c4' : '#33393f'));
    const box = new THREE.Box3().setFromObject(body);
    const middle = box.getCenter(new THREE.Vector3());
    body.position.set(-middle.x, -box.min.y, -middle.z);
    const size = box.getSize(new THREE.Vector3());
    const spin = new THREE.Group().add(body);
    return { spin, height: size.y, radius: Math.hypot(size.x, size.z) / 2 };
  }
  type Stand = Awaited<ReturnType<typeof build>>;
  const shown: (Stand | undefined)[] = [];
  const goal = { x: [0, 0], scale: 0.01, height: 5, half: 5 };
  let scale = 0;
  let turn = 0;
  let push = 0;

  function plan() {
    const [a, b] = shown;
    if (!a || !b) return;
    const gap = Math.max(a.radius, b.radius) * 0.18;
    const wide = 2 * a.radius + gap + 2 * b.radius;
    goal.x = [a.radius - wide / 2, wide / 2 - b.radius];
    const tall = Math.max(a.height, b.height);
    // They always take up the same room on screen, so what changes is the scale.
    goal.scale = 10 / Math.max(wide, tall * 1.15);
    goal.half = (wide / 2) * goal.scale;
    goal.height = tall * goal.scale;
    if (!scale) scale = goal.scale;
  }
  function frame(rate: number) {
    const tan = Math.tan((camera.fov * Math.PI) / 360);
    const far = Math.max((goal.height / 2 + 0.9) / tan, (goal.half + 0.5) / tan / camera.aspect) + goal.half * 0.5;
    const to = new THREE.Vector3(0, goal.height / 2 + far * 0.2, far);
    camera.position.lerp(to, rate);
    camera.lookAt(0, camera.position.y - camera.position.z * 0.2, 0);
  }
  world.run((dt) => {
    if (!shown[0] || !shown[1]) return false;
    const calm = paused();
    const rate = calm ? 1 : 1 - Math.exp(-6 * dt);
    scale += (goal.scale - scale) * rate;
    push = ease(push, 0, 3, dt);
    turn += (calm ? 0 : 0.35 * dt) + push * dt;
    shown.forEach((s, i) => {
      s!.spin.scale.setScalar(scale);
      s!.spin.rotation.y = turn;
      const y = s!.spin.position.y;
      s!.spin.position.set(s!.spin.position.x + (goal.x[i] * goal.scale - s!.spin.position.x) * rate, y > 0.01 ? y * (1 - rate) : 0, 0);
    });
    frame(rate);
    return !calm || Math.abs(push) > 0.01 || Math.abs(goal.scale - scale) > 1e-5;
  });

  let held: number | undefined;
  canvas.addEventListener('pointerdown', (e) => (canvas.setPointerCapture(e.pointerId), (held = e.clientX)));
  canvas.addEventListener('pointermove', (e) => {
    if (held === undefined) return;
    turn += (e.clientX - held) * 0.01;
    push = (e.clientX - held) * 0.25;
    held = e.clientX;
    world.wake();
  });
  for (const type of ['pointerup', 'pointercancel']) canvas.addEventListener(type, () => (held = undefined));
  const stop = onPause(world.wake);

  const latest = [0, 0];
  return {
    async show(i: 0 | 1, thing: Thing) {
      const ask = ++latest[i];
      const next = await build(thing);
      if (ask !== latest[i]) return; // another one was picked in the meantime
      const old = shown[i];
      if (old) {
        row.remove(old.spin);
        old.spin.traverse((o) => o instanceof THREE.Mesh && (o.geometry.dispose(), (o.material as THREE.Material).dispose()));
      }
      shown[i] = next;
      plan();
      next.spin.position.set(goal.x[i] * goal.scale, old && !paused() ? 2.5 : 0, 0);
      row.add(next.spin);
      world.wake();
    },
    turn: (by: number) => ((turn += by), world.wake()),
    dispose: () => (stop(), world.dispose()),
  };
}
