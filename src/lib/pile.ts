import * as CANNON from 'cannon-es';
import * as THREE from 'three';
import { onPause, paused } from './idle';
import { loadToy, type Toy } from './toy';
import { createWorld, ease } from './world';

export interface Pick {
  slug: string;
  name: string;
  src: string;
  href: string;
}
interface Thing extends Pick {
  body: CANNON.Body;
  toy: Toy;
  /** Its place in the air, from the left (0) to the right (1), and the moment it was last touched. */
  slot: number;
  touched: number;
  spin: CANNON.Vec3;
}
/** Seconds they lie still, and seconds they float. */
const [REST, FLOAT] = [4.5, 8];
/** Half the depth of the box they lie in. The longest side of every model is about 1. */
const DEEP = 1.15;
const TILT = 0.34;
/** Seconds in one step of the simulation. */
const STEP = 1 / 90;

/** The model, and a simple solid of about the same shape for it to bump into things with. */
async function load(pick: Pick, size: number, i: number): Promise<Thing> {
  const toy = await loadToy(pick.src, size);
  const [x, y, z] = toy.span.toArray();
  const body = new CANNON.Body({ mass: Math.max(0.25, x * y * z) * 2, linearDamping: 0.08, angularDamping: 0.2, allowSleep: true, sleepSpeedLimit: 0.18, sleepTimeLimit: 0.6 });
  const alike = (a: number, b: number) => Math.abs(a - b) < 0.12 * Math.max(a, b);
  const turn = new CANNON.Quaternion();
  if (alike(x, y) && alike(y, z)) body.addShape(new CANNON.Sphere(((x + y + z) / 6) * 0.98));
  else if (alike(x, z)) body.addShape(new CANNON.Cylinder(x / 2, x / 2, y, 14));
  else if (alike(x, y)) body.addShape(new CANNON.Cylinder(x / 2, x / 2, z, 14), undefined, turn.setFromEuler(Math.PI / 2, 0, 0));
  else if (alike(y, z)) body.addShape(new CANNON.Cylinder(y / 2, y / 2, x, 14), undefined, turn.setFromEuler(0, 0, Math.PI / 2));
  else body.addShape(new CANNON.Box(new CANNON.Vec3(x / 2, y / 2, z / 2)));
  return { ...pick, body, toy, slot: 0, touched: -9, spin: new CANNON.Vec3(((i % 3) - 1) * 0.5, i % 2 ? 0.7 : -0.7, ((i % 4) - 1.5) * 0.25) };
}

/** Real models fall into the page and lie in a pile. After a while they float up, show how they move, and drop again. Grab one and throw it. A tap opens it. */
export async function createPile(stage: HTMLElement, picks: Pick[]) {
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
  let tall = 3.5;
  const world = createWorld(canvas, {
    fov: 20,
    shadow: 8,
    onSize(w, h) {
      const { camera } = world;
      // The view is 4.1 units high, or 4.2 wide on a phone.
      const high = Math.max(4.1, 4.2 / (w / h));
      tall = high * 0.86; // the top is behind the heading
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

  const loaded = await Promise.all(picks.slice(0, small ? 10 : picks.length).map((pick, i) => load(pick, small ? 1.05 : 1.3, i)));
  loaded.forEach((thing, i) => {
    const { body, toy } = thing;
    const across = ((i * 0.618) % 1) * 2 - 1;
    body.position.set(across * (wide - 0.9), 4.5 + i * 0.75, ((i % 3) - 1) * 0.3);
    body.quaternion.setFromEuler(i, i * 1.7, i * 0.6);
    body.angularVelocity.set((i % 3) - 1, (i % 4) - 2, (i % 5) - 2);
    space.addBody(body);
    world.scene.add(toy.group);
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
    const [hit] = ray.intersectObjects(things.map((t) => t.toy.group));
    const thing = hit && things.find((t) => t.toy.group === hit.object.parent!.parent);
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
    held.touched = time;
    quiet = 0;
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
  stage.querySelector('[data-toss]')?.addEventListener('click', () => {
    floating = quiet = 0;
    things.forEach((thing) => toss(thing, 6));
  });

  // The loop has no seam: it is one long simulation in which gravity lets go and comes back, in a wave from left to right.
  let time = 0;
  let quiet = 0;
  let floating = 0;
  let settled = 0;
  const lift = () => {
    floating = FLOAT;
    // Everybody goes to the nearest free place, so few of them cross.
    [...things].sort((a, b) => a.body.position.x - b.body.position.x).forEach((thing, i) => {
      thing.slot = (i + 0.5) / things.length;
      thing.body.wakeUp();
    });
  };
  const force = new CANNON.Vec3();
  const airborne = (thing: Thing) => floating && thing !== held && FLOAT - floating > thing.slot * 1.1 && floating > (1 - thing.slot) * 1.1 && time - thing.touched > 1.4;
  // Before every step of the simulation, a soft spring pulls each floating model to its place, and it keeps turning slowly.
  space.addEventListener('preStep', () =>
    things.forEach((thing, i) => {
      if (!airborne(thing)) return;
      const { body: { position: p, velocity: v, angularVelocity: w, mass }, slot, spin } = thing;
      const x = (slot * 2 - 1) * (wide - 0.55);
      const y = tall * (0.4 + 0.26 * (((i * 0.618) % 1) - 0.5) + (i % 2 ? 0.13 : -0.1)) + Math.sin(time * 0.9 + i * 1.9) * 0.09;
      force.set((x - p.x) * 5 - v.x * 3.4, 11 + (y - p.y) * 5 - v.y * 3.4, ((i % 2 ? -0.45 : 0.45) - p.z) * 5 - v.z * 3.4).scale(mass, force);
      thing.body.applyForce(force);
      thing.body.wakeUp();
      w.set(ease(w.x, spin.x, 1.6, STEP), ease(w.y, spin.y, 1.6, STEP), ease(w.z, spin.z, 1.6, STEP));
    }),
  );
  // They fall when somebody can see it.
  await new Promise<void>((go) => {
    const seen = new IntersectionObserver(([entry]) => entry.isIntersecting && (seen.disconnect(), go()), { threshold: 0.3 });
    seen.observe(canvas);
  });
  world.run((dt) => {
    const calm = paused();
    time += dt;
    if (held) quiet = 0;
    else if (!floating) quiet += dt;
    if (!calm && !floating && quiet > REST) lift();
    if (floating && (calm || (floating -= dt) <= 0)) (floating = 0), (quiet = -1.5);

    for (const thing of things) thing.toy.play(thing === held || (!!airborne(thing) && FLOAT - floating > thing.slot * 1.1 + 0.9 && floating > 2.6), dt);
    space.step(STEP, dt, 5);
    for (const { body, toy } of things) {
      // Whatever slips out through a corner comes back from above.
      if (body.position.y < -1 || Math.abs(body.position.x) > wide + 1.5 || Math.abs(body.position.z) > DEEP + 1.5) {
        body.position.set(0, 5, 0);
        body.velocity.setZero();
      }
      toy.group.position.copy(body.interpolatedPosition as unknown as THREE.Vector3);
      toy.group.quaternion.copy(body.interpolatedQuaternion as unknown as THREE.Quaternion);
    }
    const asleep = calm && !held && things.every(({ body }) => body.sleepState === CANNON.Body.SLEEPING);
    settled = asleep ? settled + 1 : 0;
    return settled < 3;
  });
  onPause(world.wake);
  stage.dataset.live = '';
  return world;
}
