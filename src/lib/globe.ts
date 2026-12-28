import * as THREE from 'three';
import { unpack } from '../viewer/parts';
import { onPause, paused, still } from './idle';
import { loadToy, type Toy } from './toy';
import { createWorld, ease, loadModel } from './world';

export interface Entry {
  slug: string;
  name: string;
  href: string;
  src: string;
  moves?: boolean;
}
interface Spot extends Entry {
  mesh: THREE.Mesh;
  /** Its place on the ball, which has a radius of 1. */
  place: THREE.Vector3;
  phase: number;
  grown: number;
}
const REST = 0.3;
const SIZE = 0.3;
/** Seconds a model takes to fly to the front, how long it stays there, and the wait before the next one. */
const [FLY, SHOW, GAP] = [1.5, 5.2, 0.7];
const smooth = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);

/**
 * A small world with every model standing off its surface. Drag to spin it, click a model to open it.
 * While nobody touches it, one model after another flies to the front, shows how it moves and goes home.
 */
export async function createGlobe(stage: HTMLElement, file: string, entries: Entry[]) {
  const canvas = stage.querySelector('canvas')!;
  const tag = stage.querySelector<HTMLElement>('[data-name]')!;
  const model = await loadModel(file);
  model.updateMatrixWorld(true);
  const world = createWorld(canvas, {
    fov: 22,
    shadow: 1.6,
    onSize(w, h) {
      const { camera } = world;
      const far = 1.3 / Math.tan((camera.fov * Math.PI) / 360) / Math.min(1, w / h);
      camera.position.set(0, 0, far);
      camera.near = far - 2.6;
      camera.far = far + 2;
      camera.updateProjectionMatrix();
    },
  });
  const { scene, camera } = world;

  // The planet is a ball of build plate: pale, with the grid lines of a CAD sketch.
  const core = new THREE.Group();
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.76, 96, 64), new THREE.MeshStandardMaterial({ color: '#d3e2ee', roughness: 0.85 }));
  ball.receiveShadow = true;
  const line = new THREE.LineBasicMaterial({ color: '#7f9dbb', transparent: true, opacity: 0.55 });
  const ring = (r: number) => new THREE.BufferGeometry().setFromPoints(Array.from({ length: 97 }, (_, i) => new THREE.Vector3(Math.cos((i / 96) * Math.PI * 2) * r, 0, Math.sin((i / 96) * Math.PI * 2) * r)));
  for (let i = -5; i <= 5; i++) {
    const loop = new THREE.Line(ring(0.763 * Math.cos((i * Math.PI) / 12)), line);
    loop.position.y = 0.763 * Math.sin((i * Math.PI) / 12);
    core.add(loop);
  }
  for (let i = 0; i < 12; i++) {
    const loop = new THREE.Line(ring(0.763), line);
    loop.rotation.set(Math.PI / 2, 0, (i * Math.PI) / 12);
    core.add(loop);
  }
  core.add(ball);
  scene.add(core);

  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45 });
  const shapes = new Map<string, THREE.BufferGeometry>();
  model.traverse((node) => {
    if (!(node instanceof THREE.Mesh)) return;
    const shape = unpack(node);
    const packed = node.geometry.getAttribute('color');
    const colors = new THREE.Float32BufferAttribute(packed.count * 3, 3);
    for (let i = 0; i < packed.count; i++) colors.setXYZ(i, packed.getX(i), packed.getY(i), packed.getZ(i));
    shapes.set(node.name, shape.setAttribute('color', colors));
    node.geometry.dispose();
  });
  const known = entries.filter(({ slug }) => shapes.has(slug));
  const spots = known.map((entry, i): Spot => {
    const y = 1 - ((i + 0.5) / known.length) * 2;
    const [r, a] = [Math.sqrt(1 - y * y), i * Math.PI * (3 - Math.sqrt(5))];
    const mesh = new THREE.Mesh(shapes.get(entry.slug), material);
    mesh.castShadow = mesh.receiveShadow = true;
    scene.add(mesh);
    return { ...entry, mesh, place: new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r), phase: i * 2.4, grown: 1 };
  });

  let [yaw, pitch, vy, vp, time] = [0, REST, 0, 0, 0];
  let born = still() ? 1 : 0;
  let down: { x: number; y: number; id: number } | undefined;
  let moved = false;
  let over: Spot | undefined;
  let quiet = 1.5; // seconds until the next model may come forward
  let star: { spot: Spot; toy: Toy; t: number; back: boolean } | undefined;
  let next: { spot: Spot; toy?: Toy } | undefined;
  const shown = new Set<Spot>();
  const spin = new THREE.Quaternion();
  const angles = new THREE.Euler();

  /** Where a model is now, as it goes around with the ball. */
  const settle = (spot: Spot, out: THREE.Object3D) => {
    out.position.copy(spot.place).applyQuaternion(spin);
    out.quaternion.setFromEuler(angles.set(0.42, Math.sin(time * 0.5 + spot.phase) * 0.55 + 0.5 + spot.phase, 0));
  };
  const call = () => {
    // Somebody from the front half, and everybody once before anyone comes twice.
    const ready = spots.filter((s) => s.moves && !shown.has(s) && s.place.clone().applyQuaternion(spin).z > 0.35);
    if (!ready.length) return void (spots.filter((s) => s.moves && !shown.has(s)).length < 8 && shown.clear());
    const spot = ready[Math.floor(Math.random() * ready.length)];
    shown.add(spot);
    const coming: typeof next = { spot };
    next = coming;
    loadToy(spot.src, SIZE).then((toy) => (coming.toy = toy), () => (next = undefined));
  };
  const from = new THREE.Object3D();
  const front = new THREE.Object3D();
  const label = (spot: Spot | undefined, at?: THREE.Vector3, low = 0) => {
    tag.classList.toggle('is-on', !!spot);
    if (!spot || !at) return;
    if (tag.textContent !== spot.name) tag.textContent = spot.name;
    const p = at.clone().setY(at.y - low).project(camera);
    const [w, h] = [canvas.clientWidth, canvas.clientHeight];
    const x = Math.max(4, Math.min(w - tag.offsetWidth - 4, ((p.x + 1) / 2) * w - tag.offsetWidth / 2));
    tag.style.translate = `${x}px ${Math.min(h - tag.offsetHeight - 4, ((1 - p.y) / 2) * h + 6)}px`;
  };

  world.run((dt) => {
    const calm = paused();
    if (!calm) time += dt;
    born = Math.min(1, born + dt / 1.8);
    if (!down) {
      const idle = calm || over ? 0 : star ? 0.07 : 0.17;
      vy = ease(vy, idle, over ? 7 : 1.5, dt);
      vp = ease(vp, 0, 1.8, dt);
      yaw += vy * dt;
      pitch = Math.max(-1.2, Math.min(1.2, pitch + vp * dt));
      if (!over && !calm) pitch = ease(pitch, REST, 0.35, dt);
    }
    spin.setFromEuler(angles.set(pitch, yaw, 0, 'XYZ'));
    core.quaternion.copy(spin);
    core.scale.setScalar(smooth(Math.min(1, born * 1.8)) || 0.001);

    spots.forEach((spot, i) => {
      settle(spot, spot.mesh);
      // At the start they burst out of the ball one after another.
      const t = Math.max(0, Math.min(1, (born * 1.8 - 0.5 - (i / spots.length) * 0.6) / 0.6));
      const pop = 1 + 1.9 * (t - 1) ** 3 + 0.9 * (t - 1) ** 2;
      spot.grown = ease(spot.grown, spot === over ? 1.45 : 1, 12, dt);
      spot.mesh.position.multiplyScalar(0.7 + 0.3 * pop + (spot.grown - 1) * 0.25);
      spot.mesh.scale.setScalar(Math.max(0.001, SIZE * pop * spot.grown));
      spot.mesh.visible = spot !== star?.spot;
    });

    // The loop: one model at a time comes to the front.
    quiet = down || over || calm ? Math.max(quiet, 1.2) : quiet - dt;
    if (born === 1 && !calm && !still()) {
      if (!next && !star?.back) call();
      if (!star && next?.toy && quiet <= 0) {
        star = { spot: next.spot, toy: next.toy, t: 0, back: false };
        next = undefined;
        scene.add(star.toy.group);
      }
    }
    if (star) {
      const { spot, toy } = star;
      if (!star.back && (down || star.t > FLY + SHOW)) (star.back = true), (star.t = Math.min(FLY, star.t));
      star.t += star.back ? -dt : dt;
      const k = smooth(Math.max(0, Math.min(1, star.t / FLY)));
      settle(spot, from);
      front.position.set(0, -0.02 + Math.sin(time * 1.6) * 0.025, 1.42);
      front.quaternion.setFromEuler(angles.set(0.42, 0.5 + star.t * 0.55, 0));
      toy.group.position.lerpVectors(from.position, front.position, k);
      toy.group.position.y += Math.sin(k * Math.PI) * 0.22;
      toy.group.quaternion.slerpQuaternions(from.quaternion, front.quaternion, k);
      toy.group.scale.setScalar(1 + k * 1.35);
      toy.play(!star.back && star.t > FLY * 0.6 && star.t < FLY + SHOW - 1.2, dt);
      if (star.back && star.t <= 0) {
        scene.remove(toy.group);
        toy.dispose();
        star = undefined;
        quiet = GAP;
      }
    }
    if (over) label(over, over.mesh.position, SIZE * 0.75);
    else if (star && star.t > FLY * 0.8) label(star.spot, star.toy.group.position, SIZE * 1.3);
    else label(undefined);
    return !calm || !!down || !!star || born < 1 || Math.abs(vy) + Math.abs(vp) > 0.003 || spots.some((s) => Math.abs(s.grown - (s === over ? 1.45 : 1)) > 0.01);
  });
  onPause(world.wake);

  const ray = new THREE.Raycaster();
  const under = (e: PointerEvent | MouseEvent) => {
    const box = canvas.getBoundingClientRect();
    ray.setFromCamera(new THREE.Vector2(((e.clientX - box.left) / box.width) * 2 - 1, 1 - ((e.clientY - box.top) / box.height) * 2), camera);
    const [hit] = ray.intersectObjects([ball, ...spots.map((s) => s.mesh).filter((m) => m.visible), ...(star ? [star.toy.group] : [])]);
    if (!hit || hit.object === ball) return;
    return spots.find((s) => s.mesh === hit.object) ?? star?.spot;
  };
  const point = (spot?: Spot) => {
    over = spot === star?.spot ? undefined : spot;
    canvas.style.cursor = spot ? 'pointer' : '';
    world.wake();
  };
  let before = { x: 0, y: 0, at: 0 };
  canvas.addEventListener('pointerdown', (e) => {
    if (e.button) return;
    down = { x: e.clientX, y: e.clientY, id: e.pointerId };
    before = { x: e.clientX, y: e.clientY, at: e.timeStamp };
    moved = false;
    vy = vp = 0;
    world.wake();
  });
  canvas.addEventListener('pointermove', (e) => !down && e.pointerType !== 'touch' && point(under(e)));
  canvas.addEventListener('pointerleave', () => point());
  addEventListener('pointermove', (e) => {
    if (down?.id !== e.pointerId) return;
    const [dx, dy, dt] = [e.clientX - before.x, e.clientY - before.y, Math.max(1, e.timeStamp - before.at) / 1000];
    if (!moved && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6) (moved = true), point();
    before = { x: e.clientX, y: e.clientY, at: e.timeStamp };
    const radius = Math.min(canvas.clientWidth, canvas.clientHeight) / 2.6;
    yaw += dx / radius;
    pitch = Math.max(-1.2, Math.min(1.2, pitch + dy / radius));
    vy = Math.max(-7, Math.min(7, vy * 0.6 + (dx / radius / dt) * 0.4));
    vp = Math.max(-4, Math.min(4, vp * 0.6 + (dy / radius / dt) * 0.4));
  }, { passive: true });
  const up = (e: PointerEvent) => {
    if (down?.id !== e.pointerId) return;
    down = undefined;
    if (still() || e.timeStamp - before.at > 80) vy = vp = 0;
    world.wake();
  };
  addEventListener('pointerup', up);
  addEventListener('pointercancel', up);
  canvas.addEventListener('click', (e) => {
    const spot = !moved && under(e);
    if (spot) location.href = spot.href;
  });
  return world;
}
