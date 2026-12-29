import * as THREE from 'three';
import { unpack } from '../viewer/parts';
import { matchPage } from './bed';
import { night, onNight } from './night';
import { createWorld, ease, loadModel } from './world';

/** The letters in the file, in the order they are stored. 100 units are one em. */
const STORED = 'AnshJai';
const REST = -0.05;

const [FRONT, SIDE] = ['#0d1628', '#3f86e8'];
/** The solid letters of a file: dark on the face, blue around the edge. */
async function loadGlyphs(src: string) {
  const model = await loadModel(src);
  model.updateMatrixWorld(true);
  const [front, side, mixed] = [new THREE.Color(FRONT), new THREE.Color(SIDE), new THREE.Color()];
  const found = new Map<string, THREE.BufferGeometry>();
  model.traverse((node) => {
    if (!(node instanceof THREE.Mesh)) return;
    const shape = unpack(node);
    const normal = shape.getAttribute('normal');
    const colors = new THREE.Float32BufferAttribute(normal.count * 3, 3);
    for (let i = 0; i < normal.count; i++) mixed.lerpColors(side, front, THREE.MathUtils.smoothstep(Math.abs(normal.getZ(i)), 0.55, 0.95)).toArray(colors.array, i * 3);
    found.set(STORED[found.size], shape.setAttribute('color', colors));
  });
  return found;
}
/** The dark faces turn white at night. */
const face = { value: new THREE.Color() };
const glyphMaterial = () => {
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
  /** Its middle, measured from its own corner, before it was moved there. */
  middle: THREE.Vector3;
  width: number;
  height: number;
  /** What is left of a full turn. */
  spin: number;
}

/** Puts solid 3D letters exactly where the heading's own letters are. They stand still. A letter turns around once when the pointer or a finger touches it. */
export async function createLetters(heading: HTMLElement) {
  const shapes = await loadGlyphs(heading.dataset.letters!);
  await document.fonts.ready;
  const texts: Text[] = [];
  const walk = document.createTreeWalker(heading, NodeFilter.SHOW_TEXT);
  while (walk.nextNode()) texts.push(walk.currentNode as Text);
  const missing = [...heading.textContent!].find((letter) => letter.trim() && !shapes.has(letter));
  if (missing) return console.warn(`letters.glb has no "${missing}", so the plain name stays`);

  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  heading.append(canvas);
  const material = glyphMaterial();
  const letters: Letter[] = [];

  const world = createWorld(canvas, {
    fov: 15,
    onSize(w, h) {
      matchPage(world.camera, h);
      const origin = canvas.getBoundingClientRect();
      const style = getComputedStyle(heading);
      const size = parseFloat(style.fontSize);
      const pen = document.createElement('canvas').getContext('2d')!;
      pen.font = `${style.fontWeight} ${size}px ${style.fontFamily}`;
      const { fontBoundingBoxAscent: up, fontBoundingBoxDescent: down } = pen.measureText('A');
      const scale = size / 100;
      let n = 0;
      for (const text of texts)
        [...text.data].forEach((letter, i) => {
          if (!letter.trim()) return;
          if (!letters[n]) {
            const shape = shapes.get(letter)!.clone().center();
            shapes.get(letter)!.computeBoundingBox();
            const mesh = new THREE.Mesh(shape, material);
            world.scene.add(mesh);
            letters.push({ mesh, middle: shapes.get(letter)!.boundingBox!.getCenter(new THREE.Vector3()), width: 0, height: 0, spin: 0 });
          }
          const range = document.createRange();
          range.setStart(text, i);
          range.setEnd(text, i + 1);
          const box = range.getBoundingClientRect();
          const one = letters[n++];
          one.width = box.width;
          one.height = box.height * 0.84;
          one.mesh.scale.set(scale, scale, scale * 0.6);
          one.mesh.position.set(box.left - origin.left - w / 2 + one.middle.x * scale, h / 2 - (box.top + box.height / 2 + (up - down) / 2 - origin.top) + one.middle.y * scale, 0);
        });
    },
  });
  heading.classList.add('is-solid');

  world.run((dt) => {
    let moving = false;
    for (const one of letters) {
      one.spin = ease(one.spin, 0, 3.2, dt);
      if (Math.abs(one.spin) < 0.002) one.spin = 0;
      if (one.spin) moving = true;
      one.mesh.rotation.set(REST, one.spin, 0);
    }
    return moving;
  });

  let last: Letter | undefined;
  const poke = (e: PointerEvent) => {
    const box = canvas.getBoundingClientRect();
    const [x, y] = [e.clientX - box.left - box.width / 2, box.top + box.height / 2 - e.clientY];
    const hit = letters.find(({ mesh: { position }, width, height }) => Math.abs(x - position.x) < width / 2 && Math.abs(y - position.y) < height / 2);
    if (hit && (hit !== last || e.type === 'pointerdown') && Math.abs(hit.spin) < 0.4) {
      hit.spin -= Math.PI * 2;
      world.wake();
    }
    last = hit;
  };
  addEventListener('pointermove', poke, { passive: true });
  addEventListener('pointerdown', poke, { passive: true });
}
