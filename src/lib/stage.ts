import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { mergeGeometries, toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const INK = '#101211';
const ACCENT = '#17b052';

export interface StageOptions {
  src: string;
  color: string;
  /** Which way is up in the file. CAD exports are usually z. */
  up?: 'y' | 'z';
  drag?: boolean;
}

/** One geometry in millimetres, standing on y = 0 and centred on the plate. */
async function load(src: string, up: 'y' | 'z') {
  const gltf = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(src);
  gltf.scene.updateMatrixWorld(true);
  const parts: THREE.BufferGeometry[] = [];
  gltf.scene.traverse((node) => {
    if (!(node instanceof THREE.Mesh)) return;
    const packed = node.geometry.toNonIndexed().attributes.position;
    // The file stores compressed integers. Unpack them before moving anything.
    const position = new THREE.Float32BufferAttribute(packed.count * 3, 3);
    for (let i = 0; i < packed.count; i++) position.setXYZ(i, packed.getX(i), packed.getY(i), packed.getZ(i));
    parts.push(new THREE.BufferGeometry().setAttribute('position', position).applyMatrix4(node.matrixWorld));
  });
  const merged = mergeGeometries(parts);
  if (up === 'z') merged.rotateX(-Math.PI / 2);
  merged.computeBoundingBox();
  const { min, max } = merged.boundingBox!;
  merged.translate(-(min.x + max.x) / 2, -min.y, -(min.z + max.z) / 2);
  return { geometry: toCreasedNormals(merged, 0.6), size: max.clone().sub(min) };
}

/**
 * Draws a model half printed: solid below the print height, CAD lines above it.
 * Only renders when something changed.
 */
export async function createStage(canvas: HTMLCanvasElement, options: StageOptions) {
  const { geometry, size } = await load(options.src, options.up ?? 'z');

  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.localClippingEnabled = true;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(24, 1, 1, 20000);

  const printed = new THREE.Plane(new THREE.Vector3(0, -1, 0), 0);
  const unprinted = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

  const model = new THREE.Group();
  model.add(
    new THREE.Mesh(geometry, new THREE.MeshLambertMaterial({ color: options.color, clippingPlanes: [printed] })),
    // Looking down into a cut model shows its inside faces. Painting them flat makes the cut read as solid.
    new THREE.Mesh(
      geometry,
      new THREE.MeshBasicMaterial({
        color: options.color === ACCENT ? INK : ACCENT,
        side: THREE.BackSide,
        clippingPlanes: [printed],
        polygonOffset: true,
        polygonOffsetFactor: 2,
        polygonOffsetUnits: 40,
      }),
    ),
    // Above the cut: a pale body with its CAD edges.
    new THREE.Mesh(
      geometry,
      new THREE.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: 0.4, clippingPlanes: [unprinted], polygonOffset: true, polygonOffsetFactor: 1 }),
    ),
    new THREE.LineSegments(
      new THREE.EdgesGeometry(geometry, 16),
      new THREE.LineBasicMaterial({ color: INK, transparent: true, opacity: 0.5, clippingPlanes: [unprinted] }),
    ),
  );

  const footprint = Math.max(size.x, size.z);
  const plate = footprint * 1.5;
  const grid = new THREE.GridHelper(plate, 12, INK, INK);
  grid.position.y = -size.y * 0.002 - 0.05;
  grid.material.transparent = true;
  grid.material.opacity = 0.16;
  model.add(grid);

  const half = footprint * 0.62;
  const layer = new THREE.LineLoop(
    new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-half, 0, -half),
      new THREE.Vector3(half, 0, -half),
      new THREE.Vector3(half, 0, half),
      new THREE.Vector3(-half, 0, half),
    ]),
    new THREE.LineBasicMaterial({ color: ACCENT }),
  );
  model.add(layer);
  scene.add(model);

  const sun = new THREE.DirectionalLight('#fff', 2.3);
  sun.position.set(-1, 1.6, 1.4);
  scene.add(sun, new THREE.HemisphereLight('#fff', '#8d938f', 1.7));

  const target = new THREE.Vector3(0, size.y / 2, 0);
  const view = new THREE.Vector3(0.55, 0.38, 1).normalize();
  const radius = Math.hypot(size.x, size.z) / 2;

  let queued = 0;
  const render = () => {
    queued ||= requestAnimationFrame(() => {
      queued = 0;
      renderer.render(scene, camera);
    });
  };

  let controls: OrbitControls | undefined;
  if (options.drag) {
    controls = new OrbitControls(camera, canvas);
    controls.enableZoom = controls.enablePan = false;
    controls.target.copy(target);
    controls.addEventListener('change', render);
    canvas.style.touchAction = 'pan-y'; // keep the page scrollable on phones
  }

  const fit = () => {
    const { clientWidth: w, clientHeight: h } = canvas;
    if (!w || !h) return;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const tan = Math.tan((camera.fov * Math.PI) / 360);
    const tall = size.y / 2 + radius * 0.38;
    const distance = Math.max(tall / tan, radius / (tan * camera.aspect)) * 1.04 + radius * 0.6;
    const direction = controls ? camera.position.clone().sub(target) : view.clone();
    if (direction.lengthSq() < 1) direction.copy(view);
    camera.position.copy(target).addScaledVector(direction.normalize(), distance);
    camera.lookAt(target);
    camera.updateProjectionMatrix();
    render();
  };
  camera.position.copy(target).addScaledVector(view, 10);
  const observer = new ResizeObserver(fit);
  observer.observe(canvas);

  return {
    height: size.y,
    /** 0 is an empty plate with only CAD lines, 1 is the finished print. */
    setProgress(progress: number) {
      const y = size.y * progress;
      printed.constant = y + 0.01;
      unprinted.constant = -y;
      layer.position.y = y;
      layer.visible = progress > 0.002 && progress < 0.998;
      render();
    },
    setTurn(radians: number) {
      model.rotation.y = radians;
      render();
    },
    dispose() {
      observer.disconnect();
      controls?.dispose();
      cancelAnimationFrame(queued);
      scene.traverse((o) => {
        if (o instanceof THREE.Mesh || o instanceof THREE.LineSegments || o instanceof THREE.LineLoop) {
          o.geometry.dispose();
          o.material.dispose();
        }
      });
      renderer.dispose();
    },
  };
}
