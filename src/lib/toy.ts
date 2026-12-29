import * as THREE from 'three';
import { prepare, sample } from '../viewer/parts';
import { ease, loadModel } from './world';

const [turn, shift, to, none] = [new THREE.Quaternion(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Quaternion()];

/** A detailed model whose parts still work, `size` across its longest side and centered on its own middle. */
export async function loadToy(src: string, size: number) {
  const model = prepare(await loadModel(src));
  const { parts, track, floor } = model;
  const materials = new Map<string, THREE.MeshStandardMaterial>();
  const inner = new THREE.Group();
  const box = new THREE.Box3();
  const meshes = parts.map(({ geometry, color, home }) => {
    if (!materials.has(color)) materials.set(color, new THREE.MeshStandardMaterial({ color, roughness: 0.42 }));
    const mesh = new THREE.Mesh(geometry, materials.get(color));
    mesh.position.copy(home);
    mesh.castShadow = mesh.receiveShadow = true;
    geometry.computeBoundingBox();
    box.union(geometry.boundingBox!.clone().translate(home));
    inner.add(mesh);
    return mesh;
  });
  const span = box.getSize(new THREE.Vector3());
  const scale = size / Math.max(span.x, span.y, span.z);
  inner.scale.setScalar(scale);
  inner.position.copy(box.getCenter(new THREE.Vector3())).multiplyScalar(-scale);
  const group = new THREE.Group().add(inner);

  let [round, run] = [0, 0];
  return {
    group,
    span: span.multiplyScalar(scale),
    moves: !!track,
    /** Moves the parts on. When it is told to stop, it finishes the round first, so nothing slips through anything. Returns whether something still moves. */
    play(on: boolean, dt: number) {
      if (!track || (!on && !round && !run)) return false;
      if (on || round) round += dt / track.seconds;
      if (round >= 1) round = on ? round % 1 : 0;
      run = ease(run, on || round ? 1 : 0, 5, dt);
      if (!on && !round && run < 0.01) run = 0;
      const at = round * (track.frames - 1);
      const middle = track.middles[Math.floor(at)].clone().lerp(track.middles[Math.ceil(at)], at % 1);
      parts.forEach(({ home }, i) => {
        sample(track, i, round, turn, shift);
        to.copy(home).sub(floor).applyQuaternion(turn).add(shift).add(floor).sub(middle);
        meshes[i].position.lerpVectors(home, to, run);
        meshes[i].quaternion.slerpQuaternions(none, turn, run);
      });
      return true;
    },
    dispose() {
      for (const { geometry } of meshes) geometry.dispose();
      for (const material of materials.values()) material.dispose();
    },
  };
}
export type Toy = Awaited<ReturnType<typeof loadToy>>;
