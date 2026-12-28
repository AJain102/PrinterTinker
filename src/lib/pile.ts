import * as CANNON from 'cannon-es';
import * as THREE from 'three';
import { unpack } from '../viewer/parts';
import { createWorld, loadModel } from './world';

export interface Toy {
  slug: string;
  name: string;
  src: string;
  href: string;
}
interface Thing extends Toy {
  body: CANNON.Body;
  group: THREE.Group;
}
/** Half the depth of the box they lie in. The longest side of every model is about 1. */
const DEEP = 1.15;
const TILT = 0.34;

/** The model at one size around its middle, and a simple solid of about the same shape for it to bump into things with. */
async function load(toy: Toy, size: number): Promise<Thing> {
  const scene = await loadModel(toy.src);
  scene.updateMatrixWorld(true);
  const group = new THREE.Group();
  const box = new THREE.Box3();
  const parts: { shape: THREE.BufferGeometry; color: THREE.Color }[] = [];
  scene.traverse((node) => {
    if (!(node instanceof THREE.Mesh)) return;
    const shape = unpack(node);
    shape.computeBoundingBox();
    box.union(shape.boundingBox!);
    parts.push({ shape, color: (node.material as THREE.MeshStandardMaterial).color });
  });
  const span = box.getSize(new THREE.Vector3());
  const middle = box.getCenter(new THREE.Vector3());
  const k = size / Math.max(span.x, span.y, span.z);
  for (const { shape, color } of parts) {
    shape.translate(-middle.x, -middle.y, -middle.z).scale(k, k, k);
    const mesh = new THREE.Mesh(shape, new THREE.MeshStandardMaterial({ color, roughness: 0.5 }));
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
  }
  const [x, y, z] = span.multiplyScalar(k).toArray();
  const body = new CANNON.Body({ mass: Math.max(0.25, x * y * z) * 2, linearDamping: 0.08, angularDamping: 0.2, allowSleep: true, sleepSpeedLimit: 0.18, sleepTimeLimit: 0.6 });
  const alike = (a: number, b: number) => Math.abs(a - b) < 0.12 * Math.max(a, b);
  const turn = new CANNON.Quaternion();
  if (alike(x, y) && alike(y, z)) body.addShape(new CANNON.Sphere(((x + y + z) / 6) * 0.98));
  else if (alike(x, z)) body.addShape(new CANNON.Cylinder(x / 2, x / 2, y, 14));
  else if (alike(x, y)) body.addShape(new CANNON.Cylinder(x / 2, x / 2, z, 14), undefined, turn.setFromEuler(Math.PI / 2, 0, 0));
  else if (alike(y, z)) body.addShape(new CANNON.Cylinder(y / 2, y / 2, x, 14), undefined, turn.setFromEuler(0, 0, Math.PI / 2));
  else body.addShape(new CANNON.Box(new CANNON.Vec3(x / 2, y / 2, z / 2)));
  return { ...toy, body, group };
}

/** Real models fall into the page and lie in a pile. Grab one and throw it. A tap opens it. */
export async function createPile(stage: HTMLElement, toys: Toy[]) {
  const canvas = stage.querySelector('canvas')!;
  const label = stage.querySelector<HTMLElement>('[data-label]')!;
  const small = canvas.clientWidth < 1000;
  const space = new CANNON.World({ gravity: new CANNON.Vec3(0, -11, 0), allowSleep: true });
  space.broadphase = new CANNON.SAPBroadphase(space);
  (space.solver as CANNON.GSSolver).iterations = 14;
  Object.assign(space.defaultContactMaterial, { friction: 0.42, restitution: 0.22, contactEquationStiffness: 5e6, contactEquationRelaxation: 3 });

  const wall = (turn: [number, number, number]) => {
    const body = new CANNON.Body({ type: CANNON.Body.STATIC, shape: new CANNON.Plane() });
    body.quaternion.setFromEuler(...turn);
    space.addBody(body);
    return body;
  };
  wall([-Math.PI / 2, 0, 0]);
  wall([0, 0, 0]).position.z = -DEEP;
  wall([0, Math.PI, 0]).position.z = DEEP;
  const left = wall([0, Math.PI / 2, 0]);
  const right = wall([0, -Math.PI / 2, 0]);

  const things: Thing[] = [];
  let wide = 4;
  const world = createWorld(canvas, {
    fov: 20,
    shadow: 8,
    onSize(w, h) {
      const { camera } = world;
      // The view is 3.5 units high, or 4.2 wide on a phone.
      const high = Math.max(3.5, 4.2 / (w / h));
      const far = high / 2 / Math.tan((camera.fov * Math.PI) / 360);
      camera.position.set(0, Math.sin(TILT) * far + high * 0.4, Math.cos(TILT) * far);
      camera.lookAt(0, high * 0.4, 0);
      wide = (high * w) / h / 2 - 0.1;
      left.position.x = -wide;
      right.position.x = wide;
      for (const { body } of things) {
        body.wakeUp();
        body.position.x = Math.max(-wide + 0.5, Math.min(wide - 0.5, body.position.x));
      }
    },
  });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.ShadowMaterial({ opacity: 0.2, color: '#16223a' }));
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  world.scene.add(ground);

  const loaded = await Promise.all(toys.slice(0, small ? 10 : toys.length).map((toy) => load(toy, small ? 1.05 : 1.3)));
  loaded.forEach((thing, i) => {
    const { body, group } = thing;
    const across = ((i * 0.618) % 1) * 2 - 1;
    body.position.set(across * (wide - 0.9), 4.5 + i * 0.75, ((i % 3) - 1) * 0.3);
    body.quaternion.setFromEuler(i, i * 1.7, i * 0.6);
    body.angularVelocity.set((i % 3) - 1, (i % 4) - 2, (i % 5) - 2);
    space.addBody(body);
    world.scene.add(group);
    things.push(thing);
  });

  // The pointer holds a model at the point where it was grabbed.
  const hand = new CANNON.Body({ type: CANNON.Body.KINEMATIC, collisionFilterGroup: 0, collisionFilterMask: 0 });
  space.addBody(hand);
  let grip: CANNON.PointToPointConstraint | undefined;
  let held: Thing | undefined;
  let start = { x: 0, y: 0, at: 0 };
  let moved = false;
  const ray = new THREE.Raycaster();
  const plane = new THREE.Plane();
  const aim = ({ clientX, clientY }: { clientX: number; clientY: number }) => {
    const box = canvas.getBoundingClientRect();
    ray.setFromCamera(new THREE.Vector2(((clientX - box.left) / box.width) * 2 - 1, 1 - ((clientY - box.top) / box.height) * 2), world.camera);
  };
  const under = (e: { clientX: number; clientY: number }) => {
    aim(e);
    const [hit] = ray.intersectObjects(things.map((t) => t.group));
    const thing = hit && things.find((t) => t.group === hit.object.parent);
    return thing && { thing, point: hit.point };
  };
  const name = (thing?: Thing) => {
    label.textContent = thing?.name ?? '';
    canvas.style.cursor = held ? 'grabbing' : thing ? 'grab' : '';
  };

  // Only a finger that lands on a model holds it. Anywhere else the page scrolls.
  canvas.addEventListener('touchstart', (e) => e.touches.length === 1 && under(e.touches[0]) && e.preventDefault(), { passive: false });
  canvas.addEventListener('pointerdown', (e) => {
    const found = under(e);
    if (!found || e.button) return;
    const { thing, point } = found;
    held = thing;
    moved = false;
    start = { x: e.clientX, y: e.clientY, at: performance.now() };
    canvas.setPointerCapture(e.pointerId);
    plane.setFromNormalAndCoplanarPoint(new THREE.Vector3(0, 0, 1), point);
    hand.position.set(point.x, point.y, point.z);
    const pivot = thing.body.pointToLocalFrame(hand.position);
    grip = new CANNON.PointToPointConstraint(thing.body, pivot, hand, new CANNON.Vec3(), thing.body.mass * 90);
    space.addConstraint(grip);
    thing.body.wakeUp();
    thing.body.angularDamping = 0.85;
    name(thing);
    world.wake();
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!held) return void (e.pointerType !== 'touch' && name(under(e)?.thing));
    moved ||= Math.hypot(e.clientX - start.x, e.clientY - start.y) > 7;
    aim(e);
    const to = ray.ray.intersectPlane(plane, new THREE.Vector3());
    if (to) hand.position.set(Math.max(-wide, Math.min(wide, to.x)), Math.max(0.15, to.y), Math.max(-0.4, Math.min(0.4, to.z)));
    held.body.wakeUp();
  });
  const drop = (e: PointerEvent) => {
    if (!held || !grip) return;
    space.removeConstraint(grip);
    held.body.angularDamping = 0.2;
    const speed = held.body.velocity.length();
    if (speed > 14) held.body.velocity.scale(14 / speed, held.body.velocity);
    const { href } = held;
    held = grip = undefined;
    name();
    if (e.type === 'pointerup' && !moved && performance.now() - start.at < 350) location.href = href;
  };
  canvas.addEventListener('pointerup', drop);
  canvas.addEventListener('pointercancel', drop);
  canvas.addEventListener('pointerleave', () => held || name());

  const toss = (thing: Thing, by: number) => {
    const { body } = thing;
    body.wakeUp();
    body.velocity.set(-body.position.x * 0.4 + (Math.random() - 0.5) * 3, by + Math.random() * 2, (Math.random() - 0.5) * 2);
    body.angularVelocity.set((Math.random() - 0.5) * 12, (Math.random() - 0.5) * 12, (Math.random() - 0.5) * 12);
    world.wake();
  };
  stage.querySelector('[data-toss]')?.addEventListener('click', () => things.forEach((thing) => toss(thing, 6)));

  let settled = 0;
  world.run((dt) => {
    space.step(1 / 90, dt, 5);
    for (const { body, group } of things) {
      // Whatever slips out through a corner comes back from above.
      if (body.position.y < -1 || Math.abs(body.position.x) > wide + 1.5 || Math.abs(body.position.z) > DEEP + 1.5) {
        body.position.set(0, 5, 0);
        body.velocity.setZero();
      }
      group.position.copy(body.interpolatedPosition as unknown as THREE.Vector3);
      group.quaternion.copy(body.interpolatedQuaternion as unknown as THREE.Quaternion);
    }
    const asleep = !held && things.every(({ body }) => body.sleepState === CANNON.Body.SLEEPING);
    settled = asleep ? settled + 1 : 0;
    return settled < 3;
  });
  stage.dataset.live = '';
  return world;
}
