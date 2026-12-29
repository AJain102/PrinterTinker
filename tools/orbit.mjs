// Builds public/3d/orbit.glb and orbit-s.glb: every model around the Earth in one file, made from the full 3D files.
// Run it after adding a model:  cd tools && npm install && npm run orbit
// Only triangles too small to see at that size are merged. Shading and colors stay as they are.
import { readFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { Document, NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { meshopt } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';

await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready, MeshoptSimplifier.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
const site = fileURLToPath(new URL('../', import.meta.url));
const slugs = Object.keys(JSON.parse(readFileSync(`${site}src/data/renders.json`, 'utf8')));

/** All of a model's meshes, moved to where they stand, centered and 1 across. */
async function read(slug) {
  const prims = [];
  const [low, high] = [[1e9, 1e9, 1e9], [-1e9, -1e9, -1e9]];
  for (const node of (await io.read(`${site}public/3d/${slug}.glb`)).getRoot().listNodes()) {
    const m = node.getWorldMatrix();
    for (const prim of node.getMesh()?.listPrimitives() ?? []) {
      const [from, face] = [prim.getAttribute('POSITION'), prim.getAttribute('NORMAL')];
      const [points, normals, v] = [new Float32Array(from.getCount() * 3), new Float32Array(from.getCount() * 3), []];
      for (let i = 0; i < from.getCount(); i++) {
        from.getElement(i, v);
        for (let k = 0; k < 3; k++) {
          const at = m[k] * v[0] + m[4 + k] * v[1] + m[8 + k] * v[2] + m[12 + k];
          points[i * 3 + k] = at;
          low[k] = Math.min(low[k], at);
          high[k] = Math.max(high[k], at);
        }
        face.getElement(i, v);
        const turned = [0, 1, 2].map((k) => m[k] * v[0] + m[4 + k] * v[1] + m[8 + k] * v[2]);
        const long = Math.hypot(...turned) || 1;
        turned.forEach((n, k) => (normals[i * 3 + k] = n / long));
      }
      prims.push({ points, normals, index: new Uint32Array(prim.getIndices().getArray()), color: prim.getMaterial()?.getBaseColorFactor() ?? [1, 1, 1, 1] });
    }
  }
  const scale = 1 / Math.max(...high.map((n, k) => n - low[k]));
  for (const { points } of prims) for (let i = 0; i < points.length; i++) points[i] = (points[i] - (low[i % 3] + high[i % 3]) / 2) * scale;
  return prims;
}

for (const [file, error] of [['orbit.glb', 0.007], ['orbit-s.glb', 0.01]]) {
  const doc = new Document();
  const buffer = doc.createBuffer();
  const scene = doc.createScene();
  const material = doc.createMaterial('m');
  const list = (type, array) => doc.createAccessor().setType(type).setArray(array).setBuffer(buffer);
  for (const slug of slugs) {
    const [points, normals, colors, index] = [[], [], [], []];
    for (const prim of await read(slug)) {
      const [kept] = MeshoptSimplifier.simplifyWithAttributes(prim.index, prim.points, 3, prim.normals, 3, [0.1, 0.1, 0.1], null, 0, error, ['LockBorder', 'ErrorAbsolute']);
      const known = new Map();
      for (const i of kept) {
        if (!known.has(i)) {
          known.set(i, points.length / 3);
          for (let k = 0; k < 3; k++) {
            points.push(prim.points[i * 3 + k]);
            normals.push(prim.normals[i * 3 + k]);
            colors.push(Math.round(Math.min(1, prim.color[k]) * 65535));
          }
        }
        index.push(known.get(i));
      }
    }
    const prim = doc.createPrimitive().setMaterial(material)
      .setIndices(list('SCALAR', points.length / 3 > 65535 ? new Uint32Array(index) : new Uint16Array(index)))
      .setAttribute('POSITION', list('VEC3', new Float32Array(points)))
      .setAttribute('NORMAL', list('VEC3', new Float32Array(normals)))
      .setAttribute('COLOR_0', list('VEC3', new Uint16Array(colors)).setNormalized(true));
    scene.addChild(doc.createNode(slug).setMesh(doc.createMesh(slug).addPrimitive(prim)));
  }
  await doc.transform(meshopt({ encoder: MeshoptEncoder, level: 'high', quantizePosition: 12, quantizeNormal: 8, quantizeColor: 12 }));
  await io.write(`${site}public/3d/${file}`, doc);
  console.log(file, slugs.length, 'models', (statSync(`${site}public/3d/${file}`).size / 1e6).toFixed(2), 'MB');
}
