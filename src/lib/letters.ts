import * as THREE from 'three';
import { unpack } from '../viewer/parts';
import { onPause, opened, paused } from './idle';
import { night, onNight } from './night';
import { createWorld, ease, loadModel } from './world';

/** The letters in each file, in the order they are stored. 100 units are one em. */
const STORED = { letters: 'AnshJai', digits: '0123456789+.Topdtnh' };
const REST = -0.05;

const [FRONT, SIDE] = ['#0d1628', '#3f86e8'];
/** The solid letters of a file: dark on the face, blue around the edge. */
export async function loadGlyphs(src: string) {
  const model = await loadModel(src);
  model.updateMatrixWorld(true);
  const stored = src.includes('digits') ? STORED.digits : STORED.letters;
  const [front, side, mixed] = [new THREE.Color(FRONT), new THREE.Color(SIDE), new THREE.Color()];
  const found = new Map<string, THREE.BufferGeometry>();
  model.traverse((node) => {
    if (!(node instanceof THREE.Mesh)) return;
    const shape = unpack(node);
    const normal = shape.getAttribute('normal');
    const colors = new THREE.Float32BufferAttribute(normal.count * 3, 3);
    for (let i = 0; i < normal.count; i++) mixed.lerpColors(side, front, THREE.MathUtils.smoothstep(Math.abs(normal.getZ(i)), 0.55, 0.95)).toArray(colors.array, i * 3);
    found.set(stored[found.size], shape.setAttribute('color', colors));
  });
  return found;
}
/** The dark faces turn white at night. */
const face = { value: new THREE.Color() };
export const glyphMaterial = () => {
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, envMapIntensity: 0.2 });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.face = face;
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 face;')
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = mix(face, diffuseColor.rgb, smoothstep(0.02, 0.5, vColor.b));');
  };
  const paint = () => void face.value.set(night() ? '#e9f0f8' : FRONT);
  paint();
  onNight(paint);
  return material;
};

interface Letter {
  mesh: THREE.Mesh;
  box: DOMRect;
  /** The turn it is in, and what is left of a full spin. */
  spin: number;
  speed: number;
  wait: number;
  rise: number;
}

/** Fills the group with the text of an element, one solid letter where each letter is. One unit is one pixel, measured from a point on the page. */
export function standOn(el: HTMLElement, group: THREE.Group, glyphs: Map<string, THREE.BufferGeometry>, material: THREE.Material, left: number, top: number) {
  const style = getComputedStyle(el);
  const size = parseFloat(style.fontSize);
  const pen = document.createElement('canvas').getContext('2d')!;
  pen.font = `${style.fontWeight} ${size}px ${style.fontFamily}`;
  const { fontBoundingBoxAscent: up, fontBoundingBoxDescent: down } = pen.measureText('0');
  const text = el.firstChild as Text;
  [...text.data].forEach((letter, i) => {
    const range = document.createRange();
    range.setStart(text, i);
    range.setEnd(text, i + 1);
    const box = range.getBoundingClientRect();
    let mesh = group.children[i] as THREE.Mesh | undefined;
    if (!mesh) {
      const shape = glyphs.get(letter)!.clone();
      shape.computeBoundingBox();
      const middle = shape.boundingBox!.getCenter(new THREE.Vector3());
      shape.translate(-middle.x, -middle.y, -middle.z);
      mesh = new THREE.Mesh(shape, material);
      mesh.userData.middle = middle;
      mesh.castShadow = true;
      group.add(mesh);
    }
    const scale = size / 100;
    const { middle } = mesh.userData as { middle: THREE.Vector3 };
    mesh.scale.setScalar(scale);
    mesh.position.set(box.left - left + middle.x * scale, top - (box.top + box.height / 2 + (up - down) / 2) + middle.y * scale, 14 * scale);
  });
}

/**
 * Puts solid 3D letters exactly where the element's own letters are, or those of every [data-solid] in it. They lean toward the pointer, and spin when touched.
 * With data-sway they also turn a little by themselves.
 */
export async function createLetters(heading: HTMLElement) {
  const shapes = await loadGlyphs(heading.dataset.letters!);
  const parts = [...heading.querySelectorAll<HTMLElement>('[data-solid]')];
  if (!parts.length) parts.push(heading);
  const sway = +(heading.dataset.sway ?? 0);

  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  canvas.className = 'hero-letters';
  heading.append(canvas);
  const material = glyphMaterial();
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

    let n = 0;
    parts.forEach((part) => {
      const style = getComputedStyle(part);
      const size = parseFloat(style.fontSize);
      const pen = document.createElement('canvas').getContext('2d')!;
      pen.font = `${style.fontWeight} ${size}px ${style.fontFamily}`;
      const { fontBoundingBoxAscent: up, fontBoundingBoxDescent: down } = pen.measureText('A');
      const texts = document.createTreeWalker(part, NodeFilter.SHOW_TEXT);
      while (texts.nextNode()) {
        const text = texts.currentNode as Text;
        [...text.data].forEach((letter, i) => {
          const shape = shapes.get(letter);
          if (!shape) return;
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
          one.mesh.scale.set(scale, scale, scale * (sway ? 1 : 0.6));
          const base = box.top + box.height / 2 + (up - down) / 2;
          one.mesh.userData.home = [box.left - origin.left - w / 2 + middle.x * scale, h / 2 - (base - origin.top) + middle.y * scale];
          [one.mesh.position.x, one.mesh.position.y] = one.mesh.userData.home;
        });
      }
    });
  };
  const world = createWorld(canvas, { fov: 15, onSize: place });
  await document.fonts.ready;
  heading.classList.add('is-solid');
  await opened();

  let time = 0;
  world.run((dt) => {
    const swaying = !!sway && !paused();
    if (swaying) time += dt;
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
      l.mesh.rotation.set(REST + lean.y * 0.24 * near, l.spin + (lean.x - x / innerWidth) * 0.36 * near + (sway ? sway * (0.55 + 0.45 * Math.sin(time * 0.9 + x * 0.004)) : 0), 0);
      l.mesh.position.set(x, y, Math.abs(Math.sin(l.spin / 2)) * 60);
    }
    first = first && letters.some((l) => l.wait > 0);
    return moving || swaying;
  });
  onPause(world.wake);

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
