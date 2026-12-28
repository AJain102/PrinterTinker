import * as THREE from 'three';
import { prepare, type Motion } from '../viewer/parts';
import { paused } from './idle';
import { createWorld, ease, loadModel } from './world';

/** The rover drives along its band and the aircraft flies in its own. Both go where the pointer is, or wander about by themselves. */
export async function createRide(band: HTMLElement, canvas: HTMLCanvasElement, { src, kind, parts }: { src: string; kind: 'drive' | 'fly'; parts: Motion[] }) {
  const model = prepare(await loadModel(src), parts);
  const drives = kind === 'drive';
  const k = 2 / Math.max(model.whole[0] * 2, 1);
  const vehicle = new THREE.Group();
  const meshes = model.parts.map((part) => {
    const mesh = new THREE.Mesh(part.geometry, new THREE.MeshStandardMaterial({ color: part.color, roughness: 0.5 }));
    mesh.position.copy(part.home);
    mesh.castShadow = mesh.receiveShadow = true;
    vehicle.add(mesh);
    return mesh;
  });
  vehicle.scale.setScalar(k);
  const rig = new THREE.Group();
  rig.add(vehicle);
  const high = (model.whole[2] - model.whole[1]) * k;
  if (!drives) vehicle.position.y = -high / 2;

  /** How far it can go to each side, in the scene's own units. */
  let room = 1;
  const world = createWorld(canvas, {
    fov: 20,
    shadow: 5,
    onSize(w, h) {
      const { camera } = world;
      const tall = Math.max(drives ? 2.15 : 2.3, 2.7 / (w / h));
      const far = tall / 2 / Math.tan((camera.fov * Math.PI) / 360);
      const tilt = drives ? 0.3 : 0.5;
      const look = drives ? tall * 0.33 : 0;
      camera.position.set(0, look + Math.sin(tilt) * far, Math.cos(tilt) * far);
      camera.lookAt(0, look, 0);
      room = Math.max(0, (tall * w) / h / 2 - 1.15);
    },
  });
  const { scene } = world;
  scene.add(rig);

  // Marks on the road, or streaks of air. They show how fast it goes.
  const marks: THREE.Mesh[] = [];
  const paint = new THREE.MeshBasicMaterial({ color: drives ? '#8cc9ae' : '#ffffff', transparent: true, opacity: drives ? 1 : 0.75 });
  if (drives) {
    const road = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.ShadowMaterial({ opacity: 0.24, color: '#16223a' }));
    road.rotation.x = -Math.PI / 2;
    road.position.y = 0.002;
    road.receiveShadow = true;
    scene.add(road);
    for (let i = 0; i < 12; i++) marks.push(new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.001, 0.07), paint));
  } else for (let i = 0; i < 16; i++) marks.push(new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.008, 0.5 + (i % 4) * 0.22), paint));
  marks.forEach((mark, i) => {
    if (drives) mark.position.set(i * 1.25 - 7.5, 0, 0.72);
    else mark.position.set((((i * 0.618) % 1) * 2 - 1) * 5, (((i * 0.382) % 1) * 2 - 1) * 1.6, (i / 16) * 9 - 5);
    scene.add(mark);
  });

  const want = { x: 0, y: 0, until: 0 };
  const now = { x: drives ? -4 : 5, y: drives ? 0 : 1.6, vx: 0, vy: 0, speed: 1, rolled: 0, time: 0 };
  const point = (e: PointerEvent) => {
    const box = canvas.getBoundingClientRect();
    want.x = (((e.clientX - box.left) / box.width) * 2 - 1) * (room + 1.15);
    want.y = (1 - ((e.clientY - box.top) / box.height) * 2) * 0.7;
    want.until = performance.now() + 2600;
  };
  band.addEventListener('pointermove', point, { passive: true });
  band.addEventListener('pointerdown', point, { passive: true });

  world.run((dt) => {
    if (paused() && now.time > 3) return performance.now() < want.until; // the pause button stops it where it is
    now.time += dt;
    if (performance.now() > want.until) {
      want.x = Math.sin(now.time * 0.42) * room * 0.8;
      want.y = Math.sin(now.time * 0.67) * 0.28;
    }
    const x = Math.max(-room, Math.min(room, want.x));
    const pull = drives ? 1.7 : 2.4;
    const [vx, vy] = [(x - now.x) * pull, (want.y - now.y) * pull];
    now.vx = ease(now.vx, Math.max(-3.4, Math.min(3.4, vx)), 5, dt);
    now.vy = ease(now.vy, vy, 5, dt);
    now.x += now.vx * dt;
    now.y += now.vy * dt;
    now.speed = ease(now.speed, drives ? 1.5 + now.vx : 3.2, 6, dt);

    if (drives) {
      now.rolled += now.speed * dt;
      rig.position.set(now.x, Math.abs(Math.sin(now.rolled * 5)) * 0.006, 0);
      rig.rotation.set(0, -0.42 + now.vx * 0.05, (now.vx - vx) * 0.012);
    } else {
      rig.position.set(now.x, now.y, 0);
      // It leans into the turn, like the real one.
      rig.rotation.set(0.12 + now.vy * 0.28, -now.vx * 0.22 + 0.25, -now.vx * 0.3, 'YXZ');
    }
    model.parts.forEach(({ motion }, i) => {
      if (!motion) return;
      const left = /^Left/.test(model.parts[i].name) ? 1 : -1;
      const flap = Math.max(-0.5, Math.min(0.5, left * now.vx * 0.22 + now.vy * 0.2));
      // One unit is about a rover's half length, and its wheels are a fifth of that.
      meshes[i].quaternion.setFromAxisAngle(motion.spin, motion.swing ? flap : -now.rolled * 4.2);
    });
    for (const mark of marks) {
      if (drives) {
        mark.position.x -= now.speed * dt * 0.9;
        if (mark.position.x < -7.5) mark.position.x += 15;
        else if (mark.position.x > 7.5) mark.position.x -= 15;
      } else {
        mark.position.z += now.speed * dt * 1.6;
        if (mark.position.z > 4) mark.position.z -= 9;
      }
    }
  });
  return world;
}
