import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { unpack } from '../viewer/parts';
import { night, onNight } from './night';

/** All drawn lines share it, so they turn light when the room goes dark. */
const ink = new THREE.Color();
const inked = <T extends { color: THREE.Color }>(material: T) => Object.assign(material, { color: ink });
const ACCENT = '#e8684a';
const INK = '#16223a';
const GHOST = 0.5;

export interface ModelOptions {
  src: string;
  color: string;
  /** Which way is up in the file. CAD exports are usually z. */
  up?: 'y' | 'z';
}
export interface StageOptions extends ModelOptions {
  drag?: boolean;
  /** The element people drag on, which is also the space the model has to fit in. Normally the canvas itself. */
  frame?: HTMLElement;
}
export type Stage = Awaited<ReturnType<typeof createStage>>;

/** One geometry in millimetres, standing on y = 0 and centred on the plate. */
async function load(src: string, up: 'y' | 'z') {
  const gltf = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(src);
  gltf.scene.updateMatrixWorld(true);
  const parts: THREE.BufferGeometry[] = [];
  gltf.scene.traverse((node) => {
    if (!(node instanceof THREE.Mesh)) return;
    parts.push(unpack(node));
  });
  // The print slices the model triangle by triangle, so every triangle keeps its own three corners.
  const merged = mergeGeometries(parts.map((part) => (part.index ? part.toNonIndexed() : part)));
  if (up === 'z') merged.rotateX(-Math.PI / 2);
  merged.computeBoundingBox();
  const { min, max } = merged.boundingBox!;
  merged.translate(-(min.x + max.x) / 2, -min.y, -(min.z + max.z) / 2);
  return { geometry: merged, size: max.clone().sub(min) };
}

type Loaded = Awaited<ReturnType<typeof load>>;

/** The CAD edges, ordered so that drawing them in sequence spirals up from the plate. */
function orderedEdges(geometry: THREE.BufferGeometry, height: number) {
  const edges = new THREE.EdgesGeometry(geometry, 16);
  const from = edges.attributes.position.array;
  const count = from.length / 6;
  const key = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    const [x, y, z] = [0, 1, 2].map((k) => (from[i * 6 + k] + from[i * 6 + k + 3]) / 2);
    key[i] = Math.floor((y / height) * 12) + Math.atan2(z, x) / (Math.PI * 2) + 0.5;
  }
  const order = Array.from(key.keys()).sort((a, b) => key[a] - key[b]);
  const to = new Float32Array(from.length);
  order.forEach((segment, i) => to.set(from.subarray(segment * 6, segment * 6 + 6), i * 6));
  edges.setAttribute('position', new THREE.BufferAttribute(to, 3));
  return edges;
}

/** Writes the outline of the model at height y into `out` as line segments. Returns how many points. */
function slice(triangles: ArrayLike<number>, y: number, out: Float32Array) {
  let n = 0;
  for (let t = 0; t < triangles.length; t += 9) {
    const [y0, y1, y2] = [triangles[t + 1], triangles[t + 4], triangles[t + 7]];
    if ((y0 > y && y1 > y && y2 > y) || (y0 <= y && y1 <= y && y2 <= y)) continue;
    // A plane that cuts a triangle always crosses exactly two of its sides.
    for (let side = 0; side < 3; side++) {
      const a = t + side * 3;
      const b = t + ((side + 1) % 3) * 3;
      if (triangles[a + 1] > y === triangles[b + 1] > y) continue;
      const k = (y - triangles[a + 1]) / (triangles[b + 1] - triangles[a + 1]);
      out[n * 3] = triangles[a] + (triangles[b] - triangles[a]) * k;
      out[n * 3 + 1] = y;
      out[n * 3 + 2] = triangles[a + 2] + (triangles[b + 2] - triangles[a + 2]) * k;
      n++;
    }
  }
  return n;
}

const free = (root: THREE.Object3D) =>
  root.traverse((o) => {
    if (o instanceof THREE.Mesh || o instanceof THREE.LineSegments || o instanceof THREE.LineLoop) {
      o.geometry.dispose();
      o.material.dispose();
    }
  });

/** Everything that belongs to one model: the solid, its CAD lines, the plate and the nozzle. */
function build({ geometry, size }: Loaded, color: string) {
  const printed = new THREE.Plane(new THREE.Vector3(0, -1, 0), 0);
  const unprinted = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

  const ghost = new THREE.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: GHOST, clippingPlanes: [unprinted], polygonOffset: true, polygonOffsetFactor: 1 });
  const edges = orderedEdges(geometry, size.y);
  const edgePoints = edges.attributes.position.count;

  const solid = new THREE.Group();
  solid.add(
    new THREE.Mesh(geometry, new THREE.MeshLambertMaterial({ color, clippingPlanes: [printed] })),
    // Looking down into a cut model shows its inside faces. Painting them flat makes the cut read as solid.
    new THREE.Mesh(
      geometry,
      new THREE.MeshBasicMaterial({
        color: ACCENT,
        side: THREE.BackSide,
        clippingPlanes: [printed],
        polygonOffset: true,
        polygonOffsetFactor: 2,
        polygonOffsetUnits: 40,
      }),
    ),
  );
  const body = new THREE.Group();
  body.add(
    solid,
    // Above the cut: a pale body with its CAD edges.
    new THREE.Mesh(geometry, ghost),
    new THREE.LineSegments(edges, inked(new THREE.LineBasicMaterial({ transparent: true, opacity: 0.5, clippingPlanes: [unprinted] }))),
  );

  const footprint = Math.max(size.x, size.z);
  const grid = new THREE.GridHelper(footprint * 1.5, 12, '#fff', '#fff');
  inked(grid.material);
  grid.position.y = -size.y * 0.002 - 0.05;
  grid.material.transparent = true;
  grid.material.opacity = 0.18;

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

  // The real outline of the layer being printed, and a nozzle that follows it.
  const triangles = geometry.attributes.position.array;
  const outline = new THREE.BufferAttribute(new Float32Array((triangles.length / 9) * 6), 3).setUsage(THREE.DynamicDrawUsage);
  const path = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', outline), inked(new THREE.LineBasicMaterial()));
  path.frustumCulled = false;

  const tip = footprint * 0.038;
  const nozzle = new THREE.Group();
  const metal = { depthTest: false, transparent: true }; // always in front, so the model never hides it
  const cone = new THREE.Mesh(new THREE.CylinderGeometry(tip * 0.6, tip * 0.12, tip, 20).translate(0, tip / 2, 0), new THREE.MeshBasicMaterial({ color: ACCENT, ...metal }));
  const block = new THREE.Mesh(new THREE.CylinderGeometry(tip * 0.75, tip * 0.75, tip * 1.1, 20).translate(0, tip * 1.55, 0), inked(new THREE.MeshBasicMaterial(metal)));
  cone.renderOrder = 2;
  block.renderOrder = 3;
  nozzle.add(cone, block);

  const root = new THREE.Group();
  root.add(body, grid, layer, path, nozzle);

  const aim = new THREE.Vector2();
  let printing = 1;
  /** The cut is made in the scene, so it has to follow the model's own place and scale. */
  const cut = () => {
    // A finished print is not cut at all, or lifting it would shave off its top.
    const y = printing < 1 ? root.position.y + size.y * printing * root.scale.y : 1e9;
    printed.constant = y + 0.01;
    unprinted.constant = -y;
  };
  return {
    root,
    size,
    /** Scales the model and puts its middle in the middle of the scene, or its plate at `floor` if that is lower. */
    place(scale: number, floor: number) {
      root.scale.setScalar(scale);
      root.position.y = Math.min((-size.y / 2) * scale, floor);
      cut();
    },
    draw(amount: number) {
      edges.setDrawRange(0, Math.round((edgePoints / 2) * amount) * 2);
      ghost.opacity = GHOST * amount;
    },
    print(progress: number) {
      const y = size.y * progress;
      solid.visible = progress > 0; // otherwise the underside shows before the first layer
      const busy = progress > 0.002 && progress < 0.998;
      printing = progress;
      cut();
      layer.position.y = y;
      layer.visible = path.visible = nozzle.visible = busy;
      if (!busy) return;

      const points = slice(triangles, y, outline.array as Float32Array);
      path.geometry.setDrawRange(0, points);
      outline.clearUpdateRanges();
      outline.addUpdateRange(0, points * 3);
      outline.needsUpdate = true;

      // Trace the outer wall: the outline point furthest out in a direction that keeps turning.
      const angle = progress * Math.PI * 2 * 9;
      const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
      let best = -Infinity;
      for (let i = 0; i < points; i++) {
        const [x, z] = [outline.array[i * 3], outline.array[i * 3 + 2]];
        const reach = x * cos + z * sin;
        if (reach > best) (best = reach), aim.set(x, z);
      }
      if (points) {
        nozzle.position.x += (aim.x - nozzle.position.x) * 0.3;
        nozzle.position.z += (aim.y - nozzle.position.z) * 0.3;
      }
      nozzle.position.y = y;
    },
    /** Tips the finished print over, still resting on the plate. The angle is in radians. */
    tip(angle: number) {
      body.rotation.x = angle;
      const middle = new THREE.Vector3(0, size.y / 2, 0).applyEuler(body.rotation);
      const box = new THREE.Box3(new THREE.Vector3(-size.x / 2, 0, -size.z / 2), new THREE.Vector3(size.x / 2, size.y, size.z / 2));
      const low = box.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(body.rotation)).min.y;
      body.position.set(-middle.x, -low, -middle.z);
    },
    /** How far the finished print is held above the plate, as a share of its height. */
    lift(amount: number) {
      body.position.y = size.y * amount;
    },
  };
}

/**
 * Draws a model half printed: solid below the print height, CAD lines above it.
 * Only renders when something changed.
 */
export async function createStage(canvas: HTMLCanvasElement, options: StageOptions) {
  // Files are fetched once, so coming back to a model is instant.
  const files = new Map<string, Promise<Loaded>>();
  const fetchModel = ({ src, up = 'z' }: ModelOptions) => {
    if (!files.has(src)) files.set(src, load(src, up));
    return files.get(src)!;
  };
  const first = await fetchModel(options);

  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.debug.checkShaderErrors = import.meta.env.DEV; // asking for errors makes the page wait for the graphics card
  renderer.localClippingEnabled = true;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(24, 1, 1, 20000);
  const sun = new THREE.DirectionalLight('#fff', 2.3);
  sun.position.set(-1, 1.6, 1.4);
  const sky = new THREE.HemisphereLight('#fff', '#8d938f');
  scene.add(sun, sky);
  const light = () => {
    const dark = night();
    ink.set(dark ? '#cfe0f5' : INK);
    sun.intensity = dark ? 1.9 : 2.3;
    sky.intensity = dark ? 0.7 : 1.7;
  };
  light();

  let model = build(first, options.color);
  scene.add(model.root);
  /** The model on its way out while the next one arrives. */
  let leaving: { model: typeof model; from: number } | undefined;
  /** Where the current model is between the edge and the middle, in half screens. */
  let offset = 0;
  let side = 1;

  const frame = options.frame ?? canvas;
  const target = new THREE.Vector3();
  const right = new THREE.Vector3();
  const view = new THREE.Vector3(0.55, 0.38, 1).normalize();

  let gone = false;
  let queued = 0;
  const render = () => {
    if (gone) return;
    queued ||= requestAnimationFrame(() => {
      queued = 0;
      renderer.render(scene, camera);
    });
  };

  let controls: OrbitControls | undefined;
  if (options.drag) {
    controls = new OrbitControls(camera, frame);
    controls.enableZoom = controls.enablePan = false;
    controls.addEventListener('change', render);
    frame.style.touchAction = 'pan-y pinch-zoom'; // up and down scrolls the page, sideways turns the model
  }

  /** Every model is scaled to be seen from the same distance, so two of them can share the scene. */
  const DISTANCE = 1000;
  const tan = Math.tan((camera.fov * Math.PI) / 360);
  const place = (which: typeof model) => {
    const { size } = which;
    const radius = Math.hypot(size.x, size.z) / 2;
    const tall = size.y / 2 + radius * 0.38;
    const wide = (radius * (options.frame ? 1.15 : 1.35) * frame.clientHeight) / frame.clientWidth;
    // Models that follow each other all ride at the same height, like parcels on a belt.
    const floor = options.frame ? -0.5 * tan * DISTANCE : 0;
    which.place(DISTANCE / ((Math.max(tall, wide) / tan) * 1.04 + radius * 0.6), floor);
  };
  /** Puts a model a number of half screens to the side, whichever way the camera has been turned. */
  const shift = (which: typeof model, amount: number) => {
    right.setFromMatrixColumn(camera.matrix, 0).multiplyScalar(amount * tan * DISTANCE * camera.aspect * 1.7);
    which.root.position.x = right.x;
    which.root.position.z = right.z;
  };
  const fit = () => {
    const { clientWidth: w, clientHeight: h } = canvas;
    if (!w || !h || !frame.clientWidth) return;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    place(model);
    if (leaving) place(leaving.model);
    render();
  };
  camera.position.copy(view).multiplyScalar(DISTANCE);
  camera.lookAt(target);
  camera.updateMatrix();
  const observer = new ResizeObserver(fit);
  observer.observe(canvas);
  const stopNight = onNight(() => (light(), render()));
  const drop = () => {
    if (!leaving) return;
    scene.remove(leaving.model.root);
    free(leaving.model.root);
    leaving = undefined;
  };

  return {
    /** 0 is an empty plate with only CAD lines, 1 is the finished print. */
    setProgress(progress: number) {
      model.print(progress);
      render();
    },
    /** 0 is an empty plate, 1 has every CAD line drawn. */
    setDraw(amount: number) {
      model.draw(amount);
      render();
    },
    setTurn(radians: number) {
      model.root.rotation.y = radians;
      render();
    },
    setTip(angle: number) {
      model.tip(angle);
      render();
    },
    setLift(amount: number) {
      model.lift(amount);
      render();
    },
    /** Fetch a model early, so that showing it later does not wait. */
    preload: (next: ModelOptions) => fetchModel(next).then(() => {}),
    /**
     * Bring in another model, undrawn and unprinted, from the right (1) or the left (-1).
     * Move the two with setSlide. Without a side the new one simply takes the place of the old.
     */
    async show(next: ModelOptions, from: 1 | -1 | 0 = 0) {
      const loaded = await fetchModel(next);
      if (gone) return;
      drop(); // somebody chose again before the last one was out of sight
      leaving = { model, from: offset };
      side = from;
      offset = from;
      const { y } = model.root.rotation;
      model = build(loaded, next.color);
      model.root.rotation.y = y;
      model.draw(0);
      model.print(0);
      scene.add(model.root);
      fit();
      shift(model, offset);
      if (!from) drop();
    },
    /** 0 is the old model in the middle, 1 is the new one. */
    setSlide(amount: number) {
      offset = side * (1 - amount);
      shift(model, offset);
      if (leaving) shift(leaving.model, leaving.from + (-side - leaving.from) * amount);
      if (amount >= 1) drop();
      render();
    },
    dispose() {
      gone = true;
      observer.disconnect();
      stopNight();
      controls?.dispose();
      cancelAnimationFrame(queued);
      free(scene);
      renderer.dispose();
    },
  };
}
