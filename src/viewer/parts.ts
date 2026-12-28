import * as THREE from 'three';
import { toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/** What the parts with a matching name do when the model is set moving. */
export interface Motion {
  test: string;
  /** Where it turns around, in the file's own millimetres. Left out, it turns around its own middle. */
  at?: [number, number, number];
  axis: [number, number, number];
  /** Turns per second, or for a swing the angle in radians. */
  by: number;
  swing?: boolean;
}
export interface Part {
  name: string;
  /** The system it belongs to, on the team models. */
  group?: string;
  color: string;
  geometry: THREE.BufferGeometry;
  /** Its place in the finished model. The geometry is centered on this point. */
  home: THREE.Vector3;
  /** Which way it goes when the model comes apart. */
  away: THREE.Vector3;
  motion?: Motion & { spin: THREE.Vector3 };
}
export interface Prepared {
  parts: Part[];
  /** The radius around the middle, the bottom and the top, when whole and when apart. */
  whole: Reach;
  apart: Reach;
}
export type Reach = [radius: number, low: number, high: number];

const reach = (boxes: THREE.Box3[]): Reach => {
  let radius = 0;
  const all = new THREE.Box3();
  for (const box of boxes) {
    all.union(box);
    for (const x of [box.min.x, box.max.x]) for (const z of [box.min.z, box.max.z]) radius = Math.max(radius, Math.hypot(x, z));
  }
  return [radius, all.min.y, all.max.y];
};

/** The triangles of a mesh where they stand in the file. It stores compressed integers, so they become normal numbers before anything moves. */
export function unpack(mesh: THREE.Mesh) {
  const packed = mesh.geometry.toNonIndexed().attributes.position;
  const position = new THREE.Float32BufferAttribute(packed.count * 3, 3);
  for (let i = 0; i < packed.count; i++) position.setXYZ(i, packed.getX(i), packed.getY(i), packed.getZ(i));
  return new THREE.BufferGeometry().setAttribute('position', position).applyMatrix4(mesh.matrixWorld);
}

/** Splits a loaded file into parts that stand on y = 0, and works out where each one goes when it is taken apart. */
export function prepare(scene: THREE.Object3D, motions: Motion[] = []): Prepared {
  scene.updateMatrixWorld(true);
  // A part with several colors is several meshes in the file, and they share one box so they stay together.
  const boxes = new Map<THREE.Object3D, THREE.Box3>();
  const found: { name: string; group?: string; color: string; geometry: THREE.BufferGeometry; box: THREE.Box3 }[] = [];
  scene.traverse((node) => {
    if (!(node instanceof THREE.Mesh)) return;
    const geometry = toCreasedNormals(unpack(node), 0.6);
    geometry.computeBoundingBox();
    const owner = node.userData.group || !node.parent?.userData.group ? node : node.parent;
    const box = boxes.get(owner) ?? new THREE.Box3();
    boxes.set(owner, box.union(geometry.boundingBox!));
    found.push({ name: owner.userData.name ?? owner.name, group: owner.userData.group, color: `#${(node.material as THREE.MeshStandardMaterial).color.getHexString()}`, geometry, box });
  });

  const all = found.reduce((box, part) => box.union(part.box), new THREE.Box3());
  const size = all.getSize(new THREE.Vector3());
  const middle = all.getCenter(new THREE.Vector3());
  const floor = new THREE.Vector3(-middle.x, -all.min.y, -middle.z);
  const span = Math.max(size.x, size.y, size.z);

  const groups = new Map<string, THREE.Box3>();
  for (const { group, box } of found) if (group) groups.set(group, (groups.get(group) ?? new THREE.Box3()).union(box));

  // Parts inside other parts slide out along the short side of a flat model, or straight up out of a tall one.
  const flat = Math.min(size.x, size.y, size.z) < span * 0.5;
  const thin = !flat ? 'y' : size.y <= size.x && size.y <= size.z ? 'y' : size.x < size.z ? 'x' : 'z';
  const axis = new THREE.Vector3().setComponent({ x: 0, y: 1, z: 2 }[thin], 1);
  const roomy = new THREE.Vector3().setScalar(span * 0.02);
  const outer = found.map(({ box }) => box.clone().expandByVector(roomy));
  const area = (box: THREE.Box3) => {
    const s = box.getSize(new THREE.Vector3());
    return s.x * s.y + s.y * s.z + s.z * s.x;
  };
  const areas = found.map(({ box }) => area(box));
  const order = [...found.keys()].sort((a, b) => areas[b] - areas[a]);
  const depth = new Array<number>(found.length).fill(0);
  for (const i of order)
    for (const j of order) {
      if (areas[j] <= areas[i] * 1.05) break;
      if (outer[j].containsBox(found[i].box)) depth[i] = Math.max(depth[i], depth[j] + 1);
    }
  const deepest = Math.max(...depth);
  const step = Math.min(size.getComponent({ x: 0, y: 1, z: 2 }[thin]) * 1.1, (span * 1.4) / Math.max(1, deepest));

  const parts = found.map((part, i): Part => {
    const center = part.box.getCenter(new THREE.Vector3());
    const away = new THREE.Vector3();
    if (part.group) {
      const system = groups.get(part.group)!.getCenter(new THREE.Vector3());
      away.copy(system).sub(middle).multiplyScalar(0.55).add(center.clone().sub(system).multiplyScalar(0.5));
    } else {
      away.copy(center).sub(middle).multiplyScalar(0.55).addScaledVector(axis, depth[i] * step);
    }
    const motion = motions.find(({ test }) => new RegExp(test).test(part.name));
    const pivot = motion?.at ? new THREE.Vector3(...motion.at) : center;
    part.geometry.translate(-pivot.x, -pivot.y, -pivot.z);
    part.geometry.computeBoundingSphere();
    return { ...part, home: pivot.clone().add(floor), away, motion: motion && { ...motion, spin: new THREE.Vector3(...motion.axis).normalize() } };
  });

  // Nothing sinks through the floor when it comes apart.
  const moved = found.map(({ box }, i) => box.clone().translate(floor).translate(parts[i].away));
  const low = Math.min(...moved.map((box) => box.min.y));
  if (low < 0) parts.forEach((part, i) => (part.away.y -= low, moved[i].translate(new THREE.Vector3(0, -low, 0))));
  return { parts, whole: reach(found.map(({ box }) => box.clone().translate(floor))), apart: reach(moved) };
}

/** How far away a camera looking down by `lean` has to be to see all of it, whichever way it is turned. */
export function distance([radius, low, high]: Reach, lean: number, fov: number, aspect: number, fill: number) {
  const half = (high - low) / 2;
  const tan = Math.tan((fov * Math.PI) / 360) * fill;
  let far = 0;
  for (let i = 0; i <= 24; i++) {
    const [x, z] = [Math.sin((i / 24) * Math.PI) * radius, Math.cos((i / 24) * Math.PI) * radius];
    for (const y of [-half, half]) {
      const near = y * Math.sin(lean) + z * Math.cos(lean);
      const up = y * Math.cos(lean) - z * Math.sin(lean);
      far = Math.max(far, near + Math.abs(up) / tan, near + x / (tan * aspect));
    }
  }
  return far;
}
