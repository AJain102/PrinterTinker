import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { night, onNight } from './night';

export const loadModel = async (src: string) => (await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(src)).scene;
/** Moves a value toward another at the same speed on every screen. */
export const ease = (from: number, to: number, rate: number, dt: number) => to + (from - to) * Math.exp(-rate * dt);

/**
 * A small 3D scene in a canvas: daylight from the upper left, a size that follows the page, and a loop that only runs on screen.
 * `step` returns false when nothing is left to move. `wake` starts it again.
 */
export function createWorld(canvas: HTMLCanvasElement, { fov = 24, shadow = 0, onSize }: { fov?: number; shadow?: number; onSize?(w: number, h: number): void } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.debug.checkShaderErrors = import.meta.env.DEV; // asking for errors makes the page wait for the graphics card
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(fov);
  const sun = new THREE.DirectionalLight('#fff', 2.1);
  sun.position.set(-4, 9, 6);
  const sky = new THREE.HemisphereLight('#ffffff', '#8fa3b8');
  scene.add(sun, sky);
  // Something to reflect, so plastic looks like plastic.
  const studio = new THREE.PMREMGenerator(renderer);
  const room = studio.fromScene(new RoomEnvironment(), 0.04);
  studio.dispose();
  scene.environment = room.texture;
  // At night only the lamp above the page is on.
  const light = () => {
    const dark = night();
    sun.color.set(dark ? '#d5e5ff' : '#ffffff');
    sun.intensity = dark ? 1.5 : 2.1;
    sky.intensity = dark ? 0.16 : 0.55;
    scene.environmentIntensity = dark ? 0.24 : 0.42;
  };
  light();
  if (shadow) {
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.radius = 5;
    sun.shadow.normalBias = 0.02;
    Object.assign(sun.shadow.camera, { left: -shadow, right: shadow, top: shadow, bottom: -shadow, near: 0.1, far: 40 });
  }

  let step: (dt: number) => boolean | void = () => false;
  let raf = 0;
  let last = 0;
  let seen = false;
  /** Pixels per screen pixel. A computer that cannot keep up gets fewer. */
  let sharp = Math.min(devicePixelRatio, 2);
  let slow = 0;
  const frame = (now: number) => {
    const dt = Math.min((now - last) / 1000, 1 / 20);
    last = now;
    raf = step(dt) === false ? 0 : requestAnimationFrame(frame);
    slow = Math.max(0, slow + (dt > 1 / 32 ? 1 : -1));
    if (slow > 45 && sharp > 0.75) {
      sharp = Math.max(0.75, sharp * 0.7);
      slow = 0;
      renderer.setPixelRatio(sharp);
    }
    // Last, because a new resolution clears the canvas.
    renderer.render(scene, camera);
  };
  const wake = () => {
    if (raf || !seen) return;
    last = performance.now();
    raf = requestAnimationFrame(frame);
  };
  const resized = new ResizeObserver(() => {
    const { clientWidth: w, clientHeight: h } = canvas;
    if (!w || !h) return;
    renderer.setPixelRatio(sharp);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    onSize?.(w, h);
    renderer.render(scene, camera);
    wake();
  });
  resized.observe(canvas);
  const stopNight = onNight(() => {
    light();
    renderer.render(scene, camera);
    wake();
  });
  const visible = new IntersectionObserver(([entry]) => {
    seen = entry.isIntersecting;
    if (seen) return wake();
    cancelAnimationFrame(raf);
    raf = 0;
  });
  visible.observe(canvas);

  return {
    renderer, scene, camera, wake,
    run: (next: typeof step) => ((step = next), wake()),
    dispose() {
      cancelAnimationFrame(raf);
      resized.disconnect();
      stopNight();
      visible.disconnect();
      scene.traverse((o) => {
        if (!(o instanceof THREE.Mesh)) return;
        o.geometry.dispose();
        for (const material of [o.material].flat()) material.dispose();
      });
      room.dispose();
      renderer.dispose();
    },
  };
}
export type World = ReturnType<typeof createWorld>;
