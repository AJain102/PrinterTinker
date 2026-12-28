import * as THREE from 'three';
import { unpack } from '../viewer/parts';
import { createWorld, ease, loadModel } from './world';

/** The letters in letters.glb, in the order they are stored. 100 units are one em. */
const STORED = 'AnshJai';
const REST = -0.05;

interface Letter {
  mesh: THREE.Mesh;
  box: DOMRect;
  /** The turn it is in, and what is left of a full spin. */
  spin: number;
  speed: number;
  wait: number;
  rise: number;
}

/** Puts solid 3D letters exactly where the heading's own letters are. They lean toward the pointer, and spin when touched. */
export async function createLetters(heading: HTMLElement) {
  const model = await loadModel(heading.dataset.letters!);
  model.updateMatrixWorld(true);
  const shapes: THREE.BufferGeometry[] = [];
  const [front, side, mixed] = [new THREE.Color('#0d1628'), new THREE.Color('#3f86e8'), new THREE.Color()];
  model.traverse((node) => {
    if (!(node instanceof THREE.Mesh)) return;
    const shape = unpack(node);
    const normal = shape.getAttribute('normal');
    const colors = new THREE.Float32BufferAttribute(normal.count * 3, 3);
    // Dark on the face, blue around the edge.
    for (let i = 0; i < normal.count; i++) mixed.lerpColors(side, front, THREE.MathUtils.smoothstep(Math.abs(normal.getZ(i)), 0.55, 0.95)).toArray(colors.array, i * 3);
    shapes.push(shape.setAttribute('color', colors));
  });

  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  canvas.className = 'hero-letters';
  heading.append(canvas);
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, envMapIntensity: 0.2 });
  const letters: Letter[] = [];
  const mouse = { x: 0, y: 0, on: 0 };
  const lean = { x: 0, y: 0 };
  let origin = canvas.getBoundingClientRect();
  let first = true;

  const place = (w: number, h: number) => {
    const { camera, scene } = world;
    // One unit is one pixel on the plane of the letters.
    const far = h / 2 / Math.tan((camera.fov * Math.PI) / 360);
    camera.position.set(0, 0, far);
    camera.near = far * 0.2;
    camera.far = far * 3;
    camera.updateProjectionMatrix();
    origin = canvas.getBoundingClientRect();

    const style = getComputedStyle(heading);
    const size = parseFloat(style.fontSize);
    const pen = document.createElement('canvas').getContext('2d')!;
    pen.font = `${style.fontWeight} ${size}px ${style.fontFamily}`;
    const { fontBoundingBoxAscent: up, fontBoundingBoxDescent: down } = pen.measureText('A');
    let n = 0;
    const texts = document.createTreeWalker(heading, NodeFilter.SHOW_TEXT);
    while (texts.nextNode()) {
      const text = texts.currentNode as Text;
      [...text.data].forEach((letter, i) => {
        const shape = shapes[STORED.indexOf(letter)];
        if (!letter.trim() || !shape) return;
        const range = document.createRange();
        range.setStart(text, i);
        range.setEnd(text, i + 1);
        const box = range.getBoundingClientRect();
        if (!letters[n]) {
          letters.push({ mesh: new THREE.Mesh(shape.clone(), material), box, spin: 0, speed: 0, wait: n * 0.07, rise: 0 });
          scene.add(letters[n].mesh);
          const g = letters[n].mesh.geometry;
          g.computeBoundingBox();
          const middle = g.boundingBox!.getCenter(new THREE.Vector3());
          g.translate(-middle.x, -middle.y, -middle.z);
          letters[n].mesh.userData.middle = middle;
        }
        const one = letters[n++];
        const middle: THREE.Vector3 = one.mesh.userData.middle;
        const scale = size / 100;
        one.box = box;
        one.mesh.scale.set(scale, scale, scale * 0.6);
        const base = box.top + box.height / 2 + ((up - down) / 2);
        one.mesh.userData.home = [box.left - origin.left - w / 2 + middle.x * scale, h / 2 - (base - origin.top) + middle.y * scale];
        [one.mesh.position.x, one.mesh.position.y] = one.mesh.userData.home;
      });
    }
  };
  const world = createWorld(canvas, { fov: 15, onSize: place });
  await document.fonts.ready;

  world.run((dt) => {
    lean.x = ease(lean.x, mouse.x * mouse.on, 7, dt);
    lean.y = ease(lean.y, mouse.y * mouse.on, 7, dt);
    let moving = Math.abs(lean.x - mouse.x * mouse.on) + Math.abs(lean.y - mouse.y * mouse.on) > 0.002;
    for (const l of letters) {
      l.wait -= dt;
      if (l.wait > 0) {
        moving = true;
        continue;
      }
      if (first && !l.speed && !l.spin) l.spin = -Math.PI * 2;
      const before = l.spin;
      l.spin = ease(l.spin, 0, 3.2, dt);
      if (Math.abs(l.spin) < 0.002) l.spin = 0;
      l.speed = 1;
      if (l.spin || before) moving = true;
      const [x, y] = l.mesh.userData.home as [number, number];
      // Letters near the pointer turn the most.
      const near = 0.55 + 0.75 * Math.exp(-(((x / innerWidth) * 2 - lean.x) ** 2) * 2.2);
      l.mesh.rotation.set(REST + lean.y * 0.24 * near, l.spin + (lean.x - x / innerWidth) * 0.36 * near, 0);
      l.mesh.position.set(x, y, Math.abs(Math.sin(l.spin / 2)) * 60);
    }
    first = first && letters.some((l) => l.wait > 0);
    return moving;
  });
  heading.classList.add('is-solid');

  const poke = (x: number, y: number) => {
    for (const l of letters) {
      const [cx, cy] = [origin.left + origin.width / 2 + l.mesh.position.x, canvas.getBoundingClientRect().top + origin.height / 2 - l.mesh.position.y];
      if (Math.abs(x - cx) < l.box.width / 2 && Math.abs(y - cy) < l.box.height * 0.42 && Math.abs(l.spin) < 0.4) l.spin -= Math.PI * 2;
    }
    world.wake();
  };
  addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch') return;
    Object.assign(mouse, { x: (e.clientX / innerWidth) * 2 - 1, y: (e.clientY / innerHeight) * 2 - 1, on: 1 });
    world.wake();

  }, { passive: true });

  addEventListener('click', (e) => poke(e.clientX, e.clientY));
  return world;
}
