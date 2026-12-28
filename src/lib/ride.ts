import * as THREE from 'three';
import { prepare, type Motion } from '../viewer/parts';
import { paused } from './idle';
import { night, onNight } from './night';
import { createWorld, ease, loadModel } from './world';

/** The ground repeats after this many units. The rover is about 2 units long. */
const TILE = 36;
const GRID = 256;

/** Always the same numbers, so everybody sees the same place. */
const random = (seed: number) => () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};

/** One tile of hills with craters, or of clouds seen from above. Its edges fit together. */
function shapeGround(drives: boolean) {
  const heights = new Float32Array(GRID * GRID);
  const next = random(drives ? 7 : 23);
  const turn = (Math.PI * 2) / GRID;
  for (let j = 0; j < GRID; j++)
    for (let i = 0; i < GRID; i++) {
      const [x, y] = [i * turn, j * turn];
      heights[j * GRID + i] = drives
        ? 0.3 * Math.sin(x * 2 + Math.sin(y) * 1.4) * Math.cos(y * 3 + 1) + 0.09 * Math.sin(x * 7 + y * 2) + 0.05 * Math.cos(y * 9 - x * 4) + 0.012 * Math.sin(x * 31) * Math.sin(y * 29)
        : -0.6;
    }
  const spots = drives ? 46 : 210;
  for (let n = 0; n < spots; n++) {
    const big = next() ** 2;
    const r = drives ? 5 + big * 17 : 9 + big * 26;
    const [cx, cy] = [next() * GRID, next() * GRID];
    for (let dy = -Math.ceil(r * 1.6); dy <= r * 1.6; dy++)
      for (let dx = -Math.ceil(r * 1.6); dx <= r * 1.6; dx++) {
        const d = Math.hypot(dx + (Math.round(cx) - cx), dy + (Math.round(cy) - cy)) / r;
        const at = ((Math.round(cy) + dy + GRID) % GRID) * GRID + ((Math.round(cx) + dx + GRID) % GRID);
        // A crater is a bowl with a raised rim. A cloud is a pile of domes.
        if (drives && d < 1.6) heights[at] += r * 0.02 * (d < 1 ? d * d * 1.5 - 1 : 0.5 * (1 - (d - 1) / 0.6) ** 2);
        if (!drives && d < 1) heights[at] = Math.max(heights[at], Math.sqrt(1 - d * d) * r * 0.075 - 0.6 + big * 0.35);
      }
  }
  return heights;
}

/** The rover drives over rough ground and the aircraft flies above the clouds. They steer to where the pointer is, or wander about by themselves. */
export async function createRide(band: HTMLElement, canvas: HTMLCanvasElement, { src, kind, parts }: { src: string; kind: 'drive' | 'fly'; parts: Motion[] }) {
  const model = prepare(await loadModel(src), parts);
  const drives = kind === 'drive';
  const k = 2 / Math.max(model.whole[0] * 2, 1);
  const vehicle = new THREE.Group();
  const meshes = model.parts.map((part) => {
    const mesh = new THREE.Mesh(part.geometry, new THREE.MeshStandardMaterial({ color: part.color, roughness: 0.5 }));
    mesh.position.copy(part.home);
    mesh.castShadow = mesh.receiveShadow = true;
    vehicle.add(mesh);
    return mesh;
  });
  vehicle.scale.setScalar(k);
  if (!drives) vehicle.position.y = (-(model.whole[2] - model.whole[1]) * k) / 2;
  const rig = new THREE.Group().add(vehicle);

  let far = 6;
  const world = createWorld(canvas, {
    fov: 30,
    shadow: 5,
    onSize(w, h) {
      const spot = band.querySelector('[data-spot]')!.getBoundingClientRect();
      const box = canvas.getBoundingClientRect();
      world.camera.setViewOffset(w, h, -(spot.left + spot.width / 2 - box.left - w / 2), -(spot.top + spot.height / 2 - box.top - h / 2), w, h);
      // The vehicle fills the space it is given.
      far = 2.5 / (2 * Math.tan((world.camera.fov * Math.PI) / 360) * Math.min(spot.width / h, (spot.height / h) * 1.5));
    },
  });
  const { scene, camera } = world;
  scene.add(rig);
  const fog = (scene.fog = new THREE.Fog('#fff', 9, 34));

  const heights = shapeGround(drives);
  const map = new THREE.DataTexture(Uint16Array.from(heights, (h) => THREE.DataUtils.toHalfFloat(h)), GRID, GRID, THREE.RedFormat, THREE.HalfFloatType);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.minFilter = map.magFilter = THREE.LinearFilter;
  map.needsUpdate = true;
  const wrap = (n: number) => ((n % GRID) + GRID) % GRID;
  /** The same height the graphics card sees, for the wheels. */
  const heightAt = (x: number, z: number) => {
    const [u, v] = [(x / TILE) * GRID - 0.5, (z / TILE) * GRID - 0.5];
    const [i, j] = [Math.floor(u), Math.floor(v)];
    const [a, b] = [u - i, v - j];
    const h = (p: number, q: number) => heights[wrap(q) * GRID + wrap(p)];
    return (h(i, j) * (1 - a) + h(i + 1, j) * a) * (1 - b) + (h(i, j + 1) * (1 - a) + h(i + 1, j + 1) * a) * b;
  };

  const uniforms = { uMap: { value: map }, uAt: { value: new THREE.Vector2() } };
  const ground = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1, envMapIntensity: 0.6 });
  const [low, high] = [{ value: new THREE.Color() }, { value: new THREE.Color() }];
  ground.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms, { uLow: low, uHigh: high });
    const reads = `uniform sampler2D uMap; uniform vec2 uAt; varying float vHigh; float rise(vec2 p){ return texture2D(uMap, (p + uAt) / ${TILE.toFixed(1)}).r; }`;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${reads}`)
      .replace('#include <beginnormal_vertex>', `float e1 = 0.14; vec2 p1 = position.xz;
        vec3 objectNormal = normalize(vec3(rise(p1 - vec2(e1, 0.0)) - rise(p1 + vec2(e1, 0.0)), 2.0 * e1, rise(p1 - vec2(0.0, e1)) - rise(p1 + vec2(0.0, e1))));`)
      .replace('#include <begin_vertex>', 'vHigh = rise(position.xz); vec3 transformed = position + vec3(0.0, vHigh, 0.0);');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 uLow; uniform vec3 uHigh; varying float vHigh;')
      .replace('#include <color_fragment>', `diffuseColor.rgb = mix(uLow, uHigh, smoothstep(${drives ? '-0.75, 0.42' : '-0.6, 1.2'}, vHigh));`);
  };
  // Small squares near the middle, large ones far away.
  const plane = new THREE.PlaneGeometry(2, 2, 230, 230).rotateX(-Math.PI / 2);
  const points = plane.getAttribute('position');
  for (let i = 0; i < points.count; i++) {
    const [x, z] = [points.getX(i), points.getZ(i)];
    points.setXYZ(i, Math.sign(x) * (Math.abs(x) * 9 + Math.abs(x) ** 3 * 27), 0, Math.sign(z) * (Math.abs(z) * 9 + Math.abs(z) ** 3 * 27));
  }
  const floor = new THREE.Mesh(plane, ground);
  floor.receiveShadow = true;
  floor.frustumCulled = false;
  if (!drives) floor.position.y = -2.7;
  scene.add(floor);

  // Rocks on the ground, or loose clouds in the air. They come around again on the next tile.
  const next = random(91);
  const many = drives ? 150 : 90;
  const chunk = drives ? new THREE.IcosahedronGeometry(1, 0) : new THREE.IcosahedronGeometry(1, 3);
  const stuff = new THREE.InstancedMesh(chunk, new THREE.MeshStandardMaterial({ color: drives ? '#6fae92' : '#ccd9e4', roughness: 1, flatShading: drives, emissive: drives ? '#000000' : '#8fbfe6', emissiveIntensity: drives ? 0 : 0.3 }), many);
  stuff.castShadow = drives;
  stuff.receiveShadow = drives;
  stuff.frustumCulled = false;
  scene.add(stuff);
  const paint = () => {
    const dark = night();
    fog.color.set(getComputedStyle(band).getPropertyValue('--haze').trim());
    const [a, b] = drives ? (dark ? ['#1d4a3b', '#4f8a72'] : ['#4a8a70', '#b3d3c2']) : dark ? ['#15304f', '#46648a'] : ['#6ba4d6', '#cbd8e4'];
    low.value.set(a);
    high.value.set(b);
    if (!drives) stuff.material.emissiveIntensity = dark ? 0.06 : 0.3;
  };
  paint();
  onNight(paint);
  const things = Array.from({ length: many }, (_, i) => {
    if (drives) {
      const size = 0.035 + next() ** 4 * 0.42;
      return { x: next() * TILE, y: 0, z: next() * TILE, size, flat: 0.7, turn: next() * 6 };
    }
    // Five balls make one cloud.
    const n = Math.floor(i / 5);
    const own = random(n * 97 + 13);
    const [x, y, z] = [own() * TILE, -1.6 + own() * 4.4, own() * TILE];
    const s = 0.35 + own() * 0.75;
    return { x: x + (i % 5 - 2) * s * 0.75, y: y + (i % 2) * s * 0.28, z: z + (next() - 0.5) * s, size: s * (1 - Math.abs((i % 5) - 2) * 0.22), flat: 0.62, turn: 0 };
  });

  // Dust behind the wheels.
  const puffs: { sprite: THREE.Sprite; age: number }[] = [];
  if (drives) {
    const pen = Object.assign(document.createElement('canvas'), { width: 64, height: 64 }).getContext('2d')!;
    const soft = pen.createRadialGradient(32, 32, 0, 32, 32, 32);
    soft.addColorStop(0, 'rgba(255,255,255,.8)');
    soft.addColorStop(1, 'rgba(255,255,255,0)');
    pen.fillStyle = soft;
    pen.fillRect(0, 0, 64, 64);
    const dust = new THREE.CanvasTexture(pen.canvas);
    for (let i = 0; i < 26; i++) {
      const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: dust, color: '#eaf6ef', transparent: true, depthWrite: false }));
      scene.add(sprite);
      puffs.push({ sprite, age: i / 26 });
    }
  }

  const want = { x: 0, y: 0, until: 0 };
  const now = { steer: 0, climb: 0, yaw: 0, x: 4, z: 9, speed: 0, rolled: 0, time: 0, y: 0, tip: 0, lean: 0, in: 0 };
  const point = (e: PointerEvent) => {
    const box = canvas.getBoundingClientRect();
    want.x = ((e.clientX - box.left) / box.width) * 2 - 1;
    want.y = 1 - ((e.clientY - box.top) / box.height) * 2;
    want.until = performance.now() + 2600;
  };
  band.addEventListener('pointermove', point, { passive: true });
  band.addEventListener('pointerdown', point, { passive: true });
  const [spot, spin, size, up, one] = [new THREE.Vector3(), new THREE.Quaternion(), new THREE.Vector3(), new THREE.Vector3(0, 1, 0), new THREE.Matrix4()];

  world.run((dt) => {
    if (paused() && now.time > 2) return performance.now() < want.until; // the pause button stops it where it is
    now.time += dt;
    if (performance.now() > want.until) {
      want.x = Math.sin(now.time * 0.42) * 0.7;
      want.y = Math.sin(now.time * 0.67) * 0.5;
    }
    now.in = ease(now.in, 1, 1.1, dt);
    now.steer = ease(now.steer, want.x, 1.8, dt);
    now.climb = ease(now.climb, want.y, 1.8, dt);
    now.speed = ease(now.speed, drives ? 1.7 : 4.6, 1.2, dt);
    now.yaw = ease(now.yaw, now.steer * 0.45, 2, dt);
    now.rolled += now.speed * dt;
    // The world moves and the vehicle stays in view. The rover's nose points to +x, the aircraft's to -z.
    const ahead = drives ? [Math.cos(now.yaw), Math.sin(now.yaw)] : [Math.sin(now.yaw), -Math.cos(now.yaw)];
    now.x += ahead[0] * now.speed * dt;
    now.z += ahead[1] * now.speed * dt;
    uniforms.uAt.value.set(now.x, now.z);

    if (drives) {
      const under = (along: number, across: number) => heightAt(now.x + rig.position.x + ahead[0] * along - ahead[1] * across, now.z + ahead[1] * along + ahead[0] * across);
      const [a, b, c, d] = [under(0.7, -0.5), under(0.7, 0.5), under(-0.7, -0.5), under(-0.7, 0.5)];
      now.y = ease(now.y, (a + b + c + d) / 4 + 0.02, 14, dt);
      now.tip = ease(now.tip, Math.atan2((a + b - c - d) / 2, 1.4), 9, dt);
      now.lean = ease(now.lean, Math.atan2((b + d - a - c) / 2, 1.0), 9, dt);
      rig.position.set((1 - now.in) * -1.6, now.y, 0);
      rig.rotation.set(-now.lean, -now.yaw, now.tip, 'YZX');
    } else {
      rig.position.set((1 - now.in) * -3, now.climb * 0.34 + (1 - now.in) * 1.5, (1 - now.in) * 3);
      // It leans into the turn, like the real one.
      rig.rotation.set(now.climb * 0.24, -now.yaw * 0.9, -now.steer * 0.55, 'YXZ');
    }
    model.parts.forEach(({ motion }, i) => {
      if (!motion) return;
      const left = /^Left/.test(model.parts[i].name) ? 1 : -1;
      const flap = Math.max(-0.5, Math.min(0.5, left * now.steer * 0.4 + now.climb * 0.3));
      // One unit is about a rover's half length, and its wheels are a fifth of that.
      meshes[i].quaternion.setFromAxisAngle(motion.spin, motion.swing ? flap : -now.rolled * 4.2);
    });

    // A camera on a slow crane.
    const turn = drives ? 0.98 + Math.sin(now.time * 0.16) * 0.32 : 0.62 + Math.sin(now.time * 0.19) * 0.34;
    const tilt = drives ? (canvas.clientWidth < 1024 ? 0.09 : 0.115) + Math.sin(now.time * 0.11) * 0.025 : 0.22 + Math.sin(now.time * 0.13) * 0.1;
    const rise = drives ? 0.52 : 0;
    camera.position.set(Math.cos(turn) * Math.cos(tilt) * far, rise + Math.sin(tilt) * far, Math.sin(turn) * Math.cos(tilt) * far);
    if (drives) camera.position.y = Math.max(camera.position.y, heightAt(now.x + camera.position.x, now.z + camera.position.z) + 0.35);
    camera.lookAt(0, rise + (drives ? now.y * 0.6 : 0), 0);

    things.forEach((thing, i) => {
      const around = (v: number, at: number) => ((((v - at + TILE / 2) % TILE) + TILE) % TILE) - TILE / 2;
      const [x, z] = [around(thing.x, now.x), around(thing.z, now.z)];
      // Nothing in the way of the vehicle, or right in front of the camera.
      const clear = Math.min(1, Math.max(0, (Math.hypot(x, drives ? z : z * 0.8) - (drives ? 1.1 : 2.4)) * 2), Math.max(0, spot.set(x, thing.y, z).distanceTo(camera.position) - (drives ? 0.8 : 2.2)));
      const s = thing.size * (drives && thing.size < 0.08 ? 1 : clear);
      spot.set(x, drives ? heightAt(thing.x, thing.z) + s * 0.2 : thing.y, z);
      stuff.setMatrixAt(i, one.compose(spot, spin.setFromAxisAngle(up, thing.turn), size.set(s, s * thing.flat, s)));
    });
    stuff.instanceMatrix.needsUpdate = true;

    for (const [i, puff] of puffs.entries()) {
      puff.age += dt / 1.5;
      if (puff.age > 1) {
        puff.age %= 1;
        const across = i % 2 ? 0.45 : -0.45;
        puff.sprite.position.set(rig.position.x - ahead[0] * 0.85 - ahead[1] * across, now.y + 0.07, -ahead[1] * 0.85 + ahead[0] * across);
      }
      puff.sprite.position.x -= ahead[0] * now.speed * dt * 0.75;
      puff.sprite.position.z -= ahead[1] * now.speed * dt * 0.75;
      puff.sprite.position.y += dt * 0.16;
      puff.sprite.scale.setScalar(0.12 + puff.age * 0.75);
      puff.sprite.material.opacity = 0.42 * (1 - puff.age) * Math.min(1, puff.age * 8);
    }
  });
  return world;
}
