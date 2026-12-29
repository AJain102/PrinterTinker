import * as THREE from 'three';
import { prepare, type Motion } from '../viewer/parts';
import { createBed, drop, matchPage, shadePage } from './bed';
import { createHotEnd } from './filament';
import { createWorld, ease, loadModel } from './world';

/** Something on a bed. The bed is 1 wide, and `play` gets the seconds somebody has pointed at it. */
interface Scene {
  group: THREE.Group;
  play(time: number): void;
}
const BASE = import.meta.env.BASE_URL;

/** A team project whose wheels or flaps move, 1 across. */
async function vehicle(src: string, motions: Motion[]) {
  const model = prepare(await loadModel(src), motions);
  const inner = new THREE.Group();
  const meshes = model.parts.map((part) => {
    const mesh = new THREE.Mesh(part.geometry, new THREE.MeshStandardMaterial({ color: part.color, roughness: 0.5 }));
    mesh.position.copy(part.home);
    mesh.castShadow = mesh.receiveShadow = true;
    inner.add(mesh);
    return mesh;
  });
  inner.scale.setScalar(0.5 / model.whole[0]);
  return {
    group: new THREE.Group().add(inner),
    move: (by: number) => model.parts.forEach(({ motion }, i) => motion && meshes[i].quaternion.setFromAxisAngle(motion.spin, motion.swing ? Math.sin(by * 0.6) * 0.4 : -by)),
  };
}

/** The rover drives in a circle, and the aircraft flies around above it. */
async function team({ rover, plane }: { rover: Motion[]; plane: Motion[] }): Promise<Scene> {
  const [car, wing] = await Promise.all([vehicle(`${BASE}3d/herc-rover.glb`, rover), vehicle(`${BASE}3d/suas-aircraft.glb`, plane)]);
  car.group.scale.setScalar(0.5);
  wing.group.scale.setScalar(0.42);
  const group = new THREE.Group().add(car.group, wing.group);
  return {
    group,
    play(time) {
      const a = time * 0.42;
      car.group.position.set(Math.cos(a) * 0.13, 0, Math.sin(a) * 0.09);
      car.group.rotation.y = -a - Math.PI / 2;
      car.move(time * 1.5);
      const b = -time * 0.6 + 1;
      wing.group.position.set(Math.cos(b) * 0.27, 0.42 + Math.sin(time * 0.8) * 0.02, Math.sin(b) * 0.16);
      wing.group.rotation.set(0, -b, 0.38, 'YXZ');
      wing.move(time * 2);
    },
  };
}

/** The nozzle prints a twisted vase, one line that goes round and round. */
function print(): Scene {
  const [TURNS, STEPS, TALL] = [17, 90, 0.36];
  const at = (t: number, to = new THREE.Vector3()) => {
    const a = t * TURNS * Math.PI * 2;
    const r = (0.115 + 0.05 * Math.sin(t * 5.2 + 0.5)) * (1 + 0.1 * Math.cos(5 * (a + t * 0.9)));
    return to.set(Math.cos(a) * r, 0.012 + t * TALL, Math.sin(a) * r);
  };
  class Path extends THREE.Curve<THREE.Vector3> {
    getPoint(t: number, to?: THREE.Vector3) {
      return at(t, to);
    }
    getPointAt(t: number, to?: THREE.Vector3) {
      return at(t, to);
    }
  }
  const [rings, round] = [TURNS * STEPS, 6];
  const vase = new THREE.Mesh(new THREE.TubeGeometry(new Path(), rings, 0.0125, round), new THREE.MeshStandardMaterial({ color: '#e8684a', roughness: 0.4 }));
  vase.castShadow = true;
  const head = createHotEnd();
  head.rotation.x = -Math.PI / 2;
  head.scale.setScalar(0.0019);
  const holder = new THREE.Group().add(head);
  return {
    group: new THREE.Group().add(vase, holder),
    play(time) {
      // 14 seconds to print, a moment to look at it, and then the next one.
      const t = ((time + 7) % 18) / 14;
      const done = Math.min(1, t);
      vase.geometry.setDrawRange(0, Math.floor(done * rings) * round * 6);
      at(done, holder.position);
      if (t > 1) holder.position.lerp(new THREE.Vector3(0.24, 0.5, 0), Math.min(1, (t - 1) * 5));
      vase.scale.setScalar(t > 1.22 ? Math.max(0.001, 1 - (t - 1.22) / 0.065) : 1);
    },
  };
}

/** A picture on a thick card. */
async function person(photo: string): Promise<Scene> {
  const map = await new THREE.TextureLoader().loadAsync(photo);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const image = map.image as HTMLImageElement;
  const [w, h] = [0.4, 0.5];
  // The middle of the picture, from the top.
  const part = w / h / (image.width / image.height);
  map.repeat.set(Math.min(1, part) * 0.86, Math.min(1, 1 / part) * 0.86);
  map.offset.set((1 - map.repeat.x) / 2, 1 - map.repeat.y - 0.03);
  const edge = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.6 });
  const card = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.03), [edge, edge, edge, edge, new THREE.MeshBasicMaterial({ map }), edge]);
  card.position.y = h / 2;
  card.castShadow = true;
  return {
    group: new THREE.Group().add(card),
    play(time) {
      card.rotation.y = 0.2 - Math.sin(time * 0.9) * 0.3;
    },
  };
}

/** A small scene on its own print bed above every link, all on one string of filament. Each one plays while somebody points at it. */
export async function createDoors(row: HTMLElement, canvas: HTMLCanvasElement) {
  const slots = [...row.querySelectorAll<HTMLElement>('[data-door]')];
  const plates = slots.map((slot) => ({ slot, root: new THREE.Group(), bed: undefined as THREE.Group | undefined, scene: undefined as Scene | undefined, up: 0, time: 0, wide: 1 }));
  let strand: THREE.Mesh | undefined;
  const world = createWorld(canvas, {
    fov: 26,
    shadow: 1,
    onSize(w, h) {
      matchPage(world.camera, h);
      shadePage(sun, w, h);
      const box = canvas.getBoundingClientRect();
      const ends: THREE.Vector3[] = [];
      let lift = 0;
      for (const plate of plates) {
        const at = plate.slot.getBoundingClientRect();
        plate.wide = Math.min(at.width * 0.86, at.height * 1.35);
        // High enough that the front corner stays above the words.
        lift = Math.max(at.height * 0.2, plate.wide * 0.3);
        plate.root.position.set(at.left + at.width / 2 - box.left - w / 2, h / 2 - (at.bottom - box.top) + lift, 0);
        if (plate.bed) drop(plate.bed);
        plate.bed = createBed(plate.wide, 24, plate.wide * 0.6);
        plate.root.add(plate.bed);
        ends.push(plate.root.position.clone());
      }
      if (strand) {
        drop(strand);
        strand = undefined;
      }
      // Side by side, a line of filament hangs from one bed to the next.
      if (ends.length > 1 && Math.abs(ends[0].y - ends[1].y) < 20) {
        const half = plates[0].wide / 2 - 16;
        const points = [new THREE.Vector3(-w / 2 - 40, ends[0].y + 50, -30)];
        ends.forEach(({ x, y }, i) => {
          points.push(new THREE.Vector3(x - half, y - 26, 0), new THREE.Vector3(x + half, y - 26, 0));
          points.push(new THREE.Vector3(ends[i + 1] ? (x + ends[i + 1].x) / 2 : w / 2 + 40, ends[i + 1] ? y - Math.min(78, lift - 10) : y + 50, ends[i + 1] ? 10 : -30));
        });
        strand = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points, false, 'centripetal'), 300, 6, 10), new THREE.MeshStandardMaterial({ color: '#1f5fc4', roughness: 0.38 }));
        strand.castShadow = true;
        world.scene.add(strand);
      }
    },
  });
  const sun = world.scene.children.find((o): o is THREE.DirectionalLight => o instanceof THREE.DirectionalLight)!;
  for (const { root } of plates) world.scene.add(root);

  const motions = JSON.parse(row.dataset.motions!);
  const build: Record<string, () => Scene | Promise<Scene>> = { team: () => team(motions), experience: print, about: () => person(row.dataset.picture!) };
  for (const plate of plates)
    Promise.resolve(build[plate.slot.dataset.door!]()).then((scene) => {
      plate.scene = scene;
      plate.root.add(scene.group);
      world.wake();
    }, console.error);

  let over: HTMLElement | undefined;
  row.addEventListener('pointerover', (e) => {
    over = (e.target as HTMLElement).closest<HTMLElement>('[data-door-of]') ?? undefined;
    world.wake();
  });
  row.addEventListener('pointerleave', () => ((over = undefined), world.wake()));

  world.run((dt) => {
    let moving = false;
    plates.forEach((plate, i) => {
      const up = over?.contains(plate.slot) ? 1 : 0;
      plate.up = ease(plate.up, up, 8, dt);
      if (Math.abs(plate.up - up) > 0.004) moving = true;
      plate.root.rotation.set(0.34 + plate.up * 0.1, (1 - i) * 0.1, 0);
      if (!plate.scene) return;
      if (up) (plate.time += dt), (moving = true);
      plate.scene.group.scale.setScalar(plate.wide * (1 + plate.up * 0.07));
      plate.scene.play(plate.time);
    });
    return moving;
  });
}
