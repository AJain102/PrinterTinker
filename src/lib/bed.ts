import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

/** A print bed to stand things on, with a dark edge underneath. Its top is at y = 0, and its back edge at z = -deep / 2. */
export function createBed(wide: number, thick: number, deep: number) {
  const slab = (y: number, h: number, color: string, grow = 0) => {
    const mesh = new THREE.Mesh(new RoundedBoxGeometry(wide + grow, h, deep + grow, 4, Math.min(h * 0.45, 12)), new THREE.MeshStandardMaterial({ color, roughness: 0.55 }));
    mesh.position.y = y;
    mesh.castShadow = mesh.receiveShadow = true;
    return mesh;
  };
  return new THREE.Group().add(slab(-thick * 0.35, thick * 0.7, '#83b4e2'), slab(-thick * 0.85, thick * 0.5, '#1f5fc4', -thick * 0.3));
}

/** One unit is one pixel of the page, on the plane z = 0. Call it from onSize. */
export function matchPage(camera: THREE.PerspectiveCamera, h: number) {
  const far = h / 2 / Math.tan((camera.fov * Math.PI) / 360);
  camera.position.set(0, 0, far);
  camera.near = far * 0.3;
  camera.far = far * 1.8;
  camera.updateProjectionMatrix();
}

/** Soft shadows over a page-sized scene. */
export function shadePage(sun: THREE.DirectionalLight, w: number, h: number) {
  const half = Math.max(w, h) * 0.56;
  sun.position.set(-w * 0.18, h * 1.1, h * 1.3);
  Object.assign(sun.shadow.camera, { left: -half, right: half, top: half, bottom: -half, near: 1, far: h * 5 });
  sun.shadow.normalBias = 2.5;
  sun.shadow.camera.updateProjectionMatrix();
}

/** Where the pointer is, from -1 to 1. Fingers do not count. */
export function trackPointer(wake: () => void) {
  const mouse = { x: 0, y: 0 };
  addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch') return;
    [mouse.x, mouse.y] = [(e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1];
    wake();
  }, { passive: true });
  return mouse;
}
