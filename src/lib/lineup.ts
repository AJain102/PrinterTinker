import * as THREE from 'three';
import { createBed, drop, matchPage, shadePage } from './bed';
import { loadToy, type Toy } from './toy';
import { createWorld, ease } from './world';

interface Thing {
  toy: Toy;
  item: HTMLElement;
  x: number;
  size: number;
  up: number;
  turn: number;
}

/** The to-scale row in real 3D. Every model stands exactly where its picture was, on one long bed with a ruler along the front. They stand still, and the one under the pointer lifts and turns. */
export async function createLineup(row: HTMLElement) {
  const list = row.querySelector('ul')!;
  const canvas = row.querySelector('canvas')!;
  const items = [...list.querySelectorAll<HTMLElement>('li')];
  const toys = await Promise.all(items.map((item) => loadToy(item.dataset.src!, 1)));
  let baseline = 0;
  let mm = 1;
  let bed: THREE.Group | undefined;
  const root = new THREE.Group();
  const things: Thing[] = toys.map((toy, i) => ({ toy, item: items[i], x: 0, size: 1, up: 0, turn: 0 }));

  const world = createWorld(canvas, {
    fov: 22,
    shadow: 1,
    onSize(w, h) {
      matchPage(world.camera, h);
      const box = canvas.getBoundingClientRect();
      const line = list.getBoundingClientRect();
      baseline = h / 2 - (line.bottom - box.top);
      mm = items[0].offsetWidth / +items[0].dataset.wide!;
      for (const thing of things) {
        const at = thing.item.getBoundingClientRect();
        thing.x = at.left + at.width / 2 - box.left - w / 2;
        thing.size = +thing.item.dataset.long! * mm;
      }
      shadePage(sun, w, h);
      if (bed) drop(bed);
      const long = line.width + 2 * Math.min(34, (w - line.width) / 2 - 4);
      const deep = 400 * mm;
      bed = createBed(long, 18, deep);
      bed.add(ruler(long, line.width, mm, deep));
      root.add(bed);
      root.position.y = baseline;
    },
  });
  const sun = world.scene.children.find((o): o is THREE.DirectionalLight => o instanceof THREE.DirectionalLight)!;
  world.scene.add(root);
  toys.forEach(({ group }) => root.add(group));
  dispatchEvent(new Event('resize'));

  let over: Thing | undefined;
  list.addEventListener('pointerover', (e) => {
    over = things.find(({ item }) => item.contains(e.target as Node));
    world.wake();
  });
  list.addEventListener('pointerleave', () => ((over = undefined), world.wake()));
  list.addEventListener('focusin', (e) => ((over = things.find(({ item }) => item.contains(e.target as Node))), world.wake()));
  list.addEventListener('focusout', () => ((over = undefined), world.wake()));

  root.rotation.x = 0.24;
  world.run((dt) => {
    let moving = false;
    for (const thing of things) {
      const { toy, x, size } = thing;
      const lifted = thing === over ? 1 : 0;
      thing.up = ease(thing.up, lifted, 9, dt);
      const rest = Math.round(thing.turn / (Math.PI * 2)) * Math.PI * 2;
      thing.turn = lifted ? thing.turn + dt * 1.5 : ease(thing.turn, rest, 4, dt);
      if (lifted || thing.up > 0.004 || Math.abs(thing.turn - rest) > 0.004) moving = true;
      toy.group.scale.setScalar(size * (1 + thing.up * 0.05));
      toy.group.position.set(x, (toy.span.y * size) / 2 + thing.up * 26, 0);
      toy.group.rotation.y = thing.turn;
      if (toy.play(!!lifted, dt)) moving = true;
    }
    return moving;
  });
  row.classList.add('is-solid');
}

/** The front of the bed as a ruler: a line for every centimetre and a number for every ten. */
function ruler(long: number, wide: number, mm: number, deep: number) {
  const tall = 34;
  const k = Math.min(2, 4096 / long);
  const pen = Object.assign(document.createElement('canvas'), { width: Math.round(long * k), height: tall * k }).getContext('2d')!;
  pen.scale(k, k);
  pen.fillStyle = '#1f5fc4';
  pen.fillRect(0, 0, long, tall);
  pen.fillStyle = '#ffffff';
  pen.font = '600 14px "Archivo Variable", sans-serif';
  // Phones have no room for a number at every ten.
  const label = mm * 100 < 62 ? 20 : 10;
  for (let cm = 0; cm * 10 * mm <= wide; cm++) {
    const x = (long - wide) / 2 + cm * 10 * mm;
    pen.fillRect(x, 0, cm % 10 ? 1 : 2, cm % 10 ? (cm % 5 ? 5 : 9) : 14);
    if (cm % label === 0 && (cm + 5) * 10 * mm < wide) pen.fillText(cm ? `${cm} cm` : '0', x + 5, 28);
  }
  const map = new THREE.CanvasTexture(pen.canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const front = new THREE.Mesh(new THREE.PlaneGeometry(long, tall), new THREE.MeshBasicMaterial({ map }));
  front.position.set(0, -tall / 2 - 2, deep / 2 + 1);
  return front;
}
