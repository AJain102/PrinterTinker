import * as THREE from 'three';
import { onPause, paused } from './idle';
import { glyphMaterial, loadGlyphs, standOn } from './letters';
import { createWorld, ease } from './world';

/** The hot end of a printer: brass tip, heater block, cooling fins. The tip is at the origin and it points down the z axis. */
export function createHotEnd() {
  const head = new THREE.Group();
  const add = (shape: THREE.BufferGeometry, color: string, z: number, metal = 0) => {
    const mesh = new THREE.Mesh(shape.rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color, roughness: metal ? 0.3 : 0.5, metalness: metal }));
    mesh.position.z = z;
    mesh.castShadow = true;
    head.add(mesh);
  };
  add(new THREE.CylinderGeometry(9, 2.2, 14, 24), '#d3a45c', 10, 0.75);
  add(new THREE.CylinderGeometry(10, 10, 6, 6), '#d3a45c', 20, 0.75);
  add(new THREE.BoxGeometry(34, 16, 24), '#e8684a', 32);
  add(new THREE.CylinderGeometry(5, 5, 14, 20), '#aab6c4', 46, 0.8);
  for (let i = 0; i < 6; i++) add(new THREE.CylinderGeometry(16, 16, 3.2, 32), '#aab6c4', 54 + i * 7, 0.7);
  add(new THREE.CylinderGeometry(8, 8, 44, 24), '#8b98a8', 72, 0.7);
  return head;
}

/**
 * The line on the Experience page as a real strand of filament. It is laid down from the title to the last entry as you scroll,
 * with a small coil at every entry, and the nozzle that prints it rides on its end. One unit is one pixel of the page.
 */
export function createFilament(trail: HTMLElement, canvas: HTMLCanvasElement) {
  const nodes = [...trail.querySelectorAll<HTMLElement>('[data-node]')];
  const stops = [...trail.querySelectorAll<HTMLElement>('[data-stop]')];
  const thick = innerWidth < 1024 ? 4 : 6.5;
  const world = createWorld(canvas, {
    fov: 16,
    onSize(_, h) {
      const { camera } = world;
      far = h / 2 / Math.tan((camera.fov * Math.PI) / 360);
      camera.near = far * 0.3;
      camera.far = far * 1.4;
      camera.updateProjectionMatrix();
      measure();
    },
  });
  const { scene, camera, renderer } = world;
  let far = 1000;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const sun = scene.children.find((o): o is THREE.DirectionalLight => o instanceof THREE.DirectionalLight)!;
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.radius = 6;
  scene.add(sun.target);

  const plastic = new THREE.MeshStandardMaterial({ color: '#1f5fc4', roughness: 0.38 });
  const strand = new THREE.Mesh(new THREE.BufferGeometry(), plastic);
  strand.castShadow = strand.receiveShadow = true;
  strand.frustumCulled = false;
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShadowMaterial({ opacity: 0.2, color: '#16223a' }));
  floor.receiveShadow = true;
  const start = new THREE.Mesh(new THREE.SphereGeometry(thick, 20, 12), plastic);
  start.castShadow = true;
  scene.add(strand, floor, start);

  const head = createHotEnd();
  head.rotation.set(-0.62, 0.3, 0);
  const size = innerWidth < 1024 ? 0.55 : 1;
  head.scale.setScalar(size);
  scene.add(head);

  // The years stand on the page as solid numbers.
  const years: { el: HTMLElement; mesh: THREE.Group }[] = [];
  loadGlyphs(`${import.meta.env.BASE_URL}3d/digits.glb`).then((glyphs) => {
    const material = glyphMaterial();
    for (const el of trail.querySelectorAll<HTMLElement>('[data-year]')) {
      const mesh = new THREE.Group();
      years.push({ el, mesh });
      scene.add(mesh);
    }
    placeYears = () => {
      const box = trail.getBoundingClientRect();
      for (const { el, mesh } of years) standOn(el, mesh, glyphs, material, box.left + box.width / 2, box.top);
    };
    placeYears();
    trail.classList.add('has-years');
    world.wake();
  }, console.error);
  let placeYears = () => {};

  let path: THREE.CatmullRomCurve3 | undefined;
  let tall = 0;
  let rings = 1;
  let height: number[] = []; // how far down the page each step of the strand is
  let at: number[] = [];
  let goal = 0;
  let now = 0;
  let first = true;
  const RADIAL = 10;

  function measure() {
    const box = trail.getBoundingClientRect();
    tall = box.height;
    const w = box.width;
    const spots = nodes.map((node) => {
      const b = node.getBoundingClientRect();
      return [b.left + b.width / 2 - box.left - w / 2, b.top + b.height / 2 - box.top];
    });
    const z = thick;
    const coil = thick * 2.3;
    const points = [new THREE.Vector3(spots[0][0], -thick, z)];
    start.position.copy(points[0]);
    spots.forEach(([x, y], i) => {
      const next = spots[i + 1];
      const before = spots[i - 1] ?? [x, 0];
      const way = Math.sign(x - before[0]) || 1;
      // One turn around the entry's point, climbing over itself.
      for (let k = 0; k <= 10; k++) {
        const a = -Math.PI / 2 + (k / 10) * Math.PI * 2 * way;
        points.push(new THREE.Vector3(x + Math.cos(a) * coil, -(y + Math.sin(a) * coil), z + (k / 10) * thick * 1.7));
      }
      if (next) {
        const gap = next[1] - y;
        points.push(new THREE.Vector3(x + way * coil * 1.4, -(y + gap * 0.16), z), new THREE.Vector3((x + next[0]) / 2, -(y + gap * 0.5), z), new THREE.Vector3(next[0] - (Math.sign(next[0] - x) || 1) * coil * 1.4, -(y + gap * 0.84), z));
      }
    });
    const [lastX] = spots[spots.length - 1];
    points.push(new THREE.Vector3(lastX, -tall + 12, z));
    path = new THREE.CatmullRomCurve3(points, false, 'centripetal');
    path.arcLengthDivisions = 1200;
    rings = Math.min(2600, Math.round(tall / 2.2));
    strand.geometry.dispose();
    strand.geometry = new THREE.TubeGeometry(path, rings, thick, RADIAL);
    let deepest = 0;
    height = Array.from({ length: rings + 1 }, (_, i) => (deepest = Math.max(deepest, -path!.getPointAt(i / rings).y)));
    at = spots.map(([, y]) => y);
    floor.scale.set(w * 1.5, tall * 1.2, 1);
    floor.position.y = -tall / 2;
    placeYears();
    follow();
    if (first) now = goal * 0.4;
    first = false;
    world.wake();
  }
  function follow() {
    const top = trail.getBoundingClientRect().top;
    const end = innerHeight + scrollY >= document.documentElement.scrollHeight - 4;
    goal = end ? tall : Math.max(40, Math.min(tall, innerHeight * 0.58 - top));
    world.wake();
  }
  new ResizeObserver(measure).observe(trail);
  addEventListener('scroll', follow, { passive: true });

  const tip = new THREE.Vector3();
  world.run((dt) => {
    if (!path) return false;
    now = paused() ? goal : ease(now, goal, 5.5, dt);
    if (Math.abs(now - goal) < 0.3) now = goal;
    // The canvas stays in the window while the page moves behind it.
    const box = trail.getBoundingClientRect();
    const view = canvas.getBoundingClientRect();
    camera.position.set(view.left + view.width / 2 - box.left - box.width / 2, box.top - view.top - view.height / 2, far);
    sun.target.position.set(camera.position.x, camera.position.y, 0);
    sun.position.set(camera.position.x - 260, camera.position.y + 420, 900);
    const half = Math.max(view.height, view.width) * 0.62;
    Object.assign(sun.shadow.camera, { left: -half, right: half, top: half, bottom: -half, near: 200, far: 1800 });
    sun.shadow.camera.updateProjectionMatrix();

    let [lo, hi] = [0, rings];
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (height[mid] < now) lo = mid + 1;
      else hi = mid;
    }
    strand.geometry.setDrawRange(0, lo * RADIAL * 6);
    path.getPointAt(Math.min(1, lo / rings), tip);
    head.position.copy(tip).setZ(tip.z + thick * 0.6);
    head.rotation.z = Math.sin(now * 0.012) * 0.1;
    // They turn as they pass by.
    for (const { mesh } of years) mesh.children.forEach((digit) => {
      const from = (mesh.position.y + digit.position.y - camera.position.y) / view.height;
      digit.rotation.set(from * 0.9 - 0.05, Math.max(-0.7, Math.min(0.7, (camera.position.x - digit.position.x) / view.width * 0.6 - 0.25)), 0);
    });
    stops.forEach((stop, i) => stop.classList.toggle('on', now >= at[i] - 8));
    return now !== goal;
  });
  onPause(world.wake);
  trail.classList.add('is-live');
}
