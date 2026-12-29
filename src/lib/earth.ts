import * as THREE from 'three';
import { unpack } from '../viewer/parts';
import { onPause, paused, still } from './idle';
import { createWorld, ease, loadModel } from './world';

export interface Entry {
  slug: string;
  name: string;
  href: string;
  /** A model without a 3D file goes around as its photo. */
  photo?: string;
}
interface Satellite extends Entry {
  mesh: THREE.Mesh;
  ring: Ring;
  at: number;
  grown: number;
}
/** One ring of models: its radius, how far above the middle it is, how many models are on it, and how fast it turns. */
interface Ring {
  r: number;
  y: number;
  n: number;
  speed: number;
}
/** Wide screens get three flat rings. Narrow ones get belts close around the Earth, like lines of latitude. */
const RINGS = {
  wide: [{ r: 1.45, y: 0, n: 31, speed: 0.075 }, { r: 1.83, y: 0, n: 39, speed: 0.06 }, { r: 2.22, y: 0, n: 47, speed: 0.048 }],
  narrow: [-62, -37, -12, 12, 37, 62].map((lat, i) => ({ r: 1.42 * Math.cos((lat * Math.PI) / 180), y: 1.42 * Math.sin((lat * Math.PI) / 180), n: [12, 21, 26, 26, 21, 11][i], speed: i % 2 ? -0.07 : 0.07 })),
};
const smooth = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
const clamp = (t: number) => Math.max(0, Math.min(1, t));
/** How far the highest mountains stick out of a ball with a radius of 1. The real ones would be thinner than a hair. */
const RELIEF = 0.11;
/** The longest side of a model next to the Earth. */
const SIZE = 0.28;
/** Over the Rocky Mountains, where the camera arrives. */
const LON = -108;
const REST = 0.42;
/** Seconds at the printer, on the way up to the clouds, and from there to the whole Earth. */
const [STAY, CLIMB, LAND] = [2.6, 4.6, 3.4];
/** The camera's way out of the workshop: where it is, and what it looks at. */
const WAY: [number, number, number, number, number, number][] = [
  [-0.05, 1.2, -1.3, 0.22, 1.13, -2.2],
  [0.42, 1.34, -0.85, 0.2, 1.12, -2.3],
  [1.3, 1.95, 3.2, 0.2, 1.0, -2],
  [5.5, 6.5, 14, 2.4, 1.8, -1.5],
  [17, 30, 40, 4, 0, 0],
  [32, 105, 78, 5, 0, -8],
  [44, 230, 110, 6, 0, -14],
];

/** AVIF is a third smaller, and this way it is unpacked away from the page, which keeps moving. Browsers that cannot do it get the other file. */
const unpacked = async (src: string, imageOrientation: ImageOrientation) => {
  const file = await fetch(src.replace(/(\/3d\/.*)\.(webp|jpg)$/, '$1.avif'));
  if (!file.ok) throw new Error(`${file.status} ${src}`);
  const map = new THREE.Texture(await createImageBitmap(await file.blob(), { imageOrientation }));
  map.flipY = false;
  map.needsUpdate = true;
  return map;
};
/** The workshop's pictures are stored the way its 3D file wants them, all others the normal way up. */
const texture = async (src: string, color = true, flip = true) => {
  const map = await unpacked(src, flip ? 'flipY' : 'none').catch(async () => {
    const plain = await new THREE.TextureLoader().loadAsync(src);
    plain.flipY = flip;
    return plain;
  });
  if (color) map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  return map;
};

/** A real Earth. Its mountains are raised, and rise higher where the pointer is. */
async function buildEarth(base: string, small: boolean) {
  const [map, relief] = await Promise.all([texture(`${base}${small ? 'earth-s' : 'earth'}.webp`), texture(`${base}relief.jpg`, false)]);
  map.wrapS = relief.wrapS = THREE.RepeatWrapping;
  const uniforms = { uRelief: { value: relief }, uHeight: { value: 0 }, uSpot: { value: new THREE.Vector3(0, 0, 1) }, uLift: { value: 0 } };
  const material = new THREE.MeshStandardMaterial({ map, roughness: 0.9 });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
        uniform sampler2D uRelief; uniform float uHeight; uniform vec3 uSpot; uniform float uLift;
        varying vec3 vEast; varying vec3 vNorth; varying float vLift;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vec3 out1 = normalize(position);
        float away = acos(clamp(dot(out1, uSpot), -1.0, 1.0));
        vLift = uLift * exp(-away * away * 14.0);
        transformed += out1 * texture2D(uRelief, uv).b * uHeight * (1.0 + 1.5 * vLift);
        vec3 east = normalize(vec3(out1.z, 0.0, -out1.x) + vec3(1e-5));
        vEast = normalMatrix * east; vNorth = normalMatrix * cross(out1, east);`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform sampler2D uRelief; uniform float uHeight;
        varying vec3 vEast; varying vec3 vNorth; varying float vLift;`)
      .replace('#include <map_fragment>', `#include <map_fragment>
        vec3 land = texture2D(uRelief, vMapUv).rgb;
        // The lines of a hiking map appear around the pointer.
        float steps = texture2D(uRelief, vMapUv, 3.2).b * 7.0;
        float edge = abs(fract(steps) - 0.5) / fwidth(steps);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.0), (1.0 - smoothstep(0.6, 1.6, edge)) * smoothstep(0.25, 0.9, vLift) * step(0.075, land.b) * 0.75);`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor = mix(0.42, 0.95, smoothstep(0.01, 0.05, land.b));`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        vec2 slope = (land.rg * 2.0 - 1.0) * uHeight * 17.0 * (1.0 + 1.5 * vLift);
        normal = normalize(normal + vEast * slope.x + vNorth * slope.y);`);
  };
  const ball = new THREE.Mesh(new THREE.SphereGeometry(1, small ? 360 : 640, small ? 180 : 320), material);
  // A thin edge of air, brightest where you look through the most of it.
  const air = new THREE.Mesh(
    new THREE.SphereGeometry(1.16, 64, 48),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.BackSide,
      vertexShader: 'varying vec3 vN; varying vec3 vP; void main(){ vec4 p = modelViewMatrix * vec4(position,1.0); vN = normalMatrix * normal; vP = p.xyz; gl_Position = projectionMatrix * p; }',
      fragmentShader: 'varying vec3 vN; varying vec3 vP; void main(){ float rim = max(0.0, dot(normalize(vN), normalize(vP))); float a = smoothstep(0.0, 0.62, rim); gl_FragColor = vec4(mix(vec3(0.55,0.78,0.98), vec3(1.0), a * a), a * a * 0.95); }',
    }),
  );
  return { ball, air, uniforms };
}

/** The printer in the workshop: the height of its bed, how tall the print is, and how far the nozzle rises for the last layer. */
const [BED, TALL, TOP] = [0.889, 0.378, 0.112];

/** A made-up workshop on a made-up street, with the light already painted on. */
async function buildWorkshop(base: string) {
  const names = ['desk', 'printer', 'room', 'near', 'far'];
  const [model, ...maps] = await Promise.all([loadModel(`${base}workshop.glb`), ...names.map((name) => texture(`${base}workshop-${name}.webp`, true, false))]);
  const paint = maps.map((map) => new THREE.MeshBasicMaterial({ map }));
  const small = new THREE.MeshBasicMaterial({ vertexColors: true });
  const part: Record<string, THREE.Mesh> = {};
  model.traverse((node) => {
    if (!(node instanceof THREE.Mesh)) return;
    // The small models carry their colors themselves.
    node.material = node.geometry.hasAttribute('color') ? small : paint[Math.max(0, names.indexOf(node.name === 'beam' || node.name === 'nozzle' ? 'printer' : node.name))];
    part[node.name] = node;
  });
  const group = new THREE.Group().add(model);

  const [beam, nozzle] = [part.beam.position.clone(), part.nozzle.position.clone()];
  const cut = new THREE.Plane(new THREE.Vector3(0, -1, 0), 0);
  part.print.material = new THREE.MeshBasicMaterial({ vertexColors: true, clippingPlanes: [cut], side: THREE.DoubleSide });

  // Clouds to fly through.
  const pen = Object.assign(document.createElement('canvas'), { width: 256, height: 256 }).getContext('2d')!;
  for (let i = 0; i < 26; i++) {
    const [x, y, r] = [128 + Math.sin(i * 2.4) * 58 * ((i % 5) / 4), 138 + Math.cos(i * 1.7) * 30, 34 + (i % 4) * 10];
    const puff = pen.createRadialGradient(x, y, 0, x, y, r);
    puff.addColorStop(0, 'rgba(255,255,255,.34)');
    puff.addColorStop(1, 'rgba(255,255,255,0)');
    pen.fillStyle = puff;
    pen.fillRect(0, 0, 256, 256);
  }
  const fluff = new THREE.CanvasTexture(pen.canvas);
  fluff.colorSpace = THREE.SRGBColorSpace;
  const clouds = new THREE.Group();
  for (let i = 0; i < 34; i++) {
    const cloud = new THREE.Sprite(new THREE.SpriteMaterial({ map: fluff, transparent: true, depthWrite: false, opacity: 0.95 }));
    const t = i / 34;
    cloud.position.set(6 + Math.sin(i * 2.4) * (24 + 60 * ((i * 0.37) % 1)), 62 + t * 120, 20 + t * 52 + Math.cos(i * 1.9) * 42);
    cloud.scale.set(56 + (i % 3) * 22, 36 + (i % 4) * 8, 1);
    clouds.add(cloud);
  }
  group.add(clouds);

  return {
    group,
    /** The printer prints. */
    play(time: number) {
      const done = (0.3 + time * 0.055) % 1;
      cut.constant = BED + done * TALL;
      const down = done * TALL - TALL;
      part.beam.position.y = beam.y + TOP + down;
      part.nozzle.position.set(nozzle.x + Math.sin(time * 5) * 0.055, nozzle.y + TOP + down, nozzle.z);
    },
    dispose() {
      for (const map of [...maps, fluff]) map.dispose();
    },
  };
}

/**
 * The Earth on the 3D models page, with every model around it. The opening starts at a 3D printer, goes out through the open door, up through the clouds and back until the whole Earth is in view.
 * Drag to spin it, point at mountains to lift them, click a model to open it.
 */
export async function createEarth(stage: HTMLElement, entries: Entry[], opening: boolean) {
  const canvas = stage.querySelector('canvas')!;
  const tag = stage.querySelector<HTMLElement>('[data-name]')!;
  const base = stage.dataset.base!;
  const small = innerWidth < 1024 || matchMedia('(pointer: coarse)').matches;
  const narrow = canvas.clientWidth < 760;
  const rings = narrow ? RINGS.narrow : RINGS.wide;
  // If the workshop cannot load, the page opens with the Earth.
  let shop = opening ? await buildWorkshop(base).catch(console.error) : undefined;
  // After the workshop, so that the first thing on screen gets the whole connection.
  const earthReady = Promise.all([buildEarth(base, small), loadModel(`${base}${small ? 'orbit-s' : 'orbit'}.glb`)]);

  /** Where the middle of the scene is on the page: beside the words, or above them. */
  let [wide, tall, side, up, fit] = [1, 1, 0, 0, 1];
  const world = createWorld(canvas, {
    fov: 22,
    onSize(w, h) {
      [wide, tall] = [w, h];
      const spot = stage.querySelector('[data-spot]')!.getBoundingClientRect();
      const box = canvas.getBoundingClientRect();
      side = (spot.left + spot.width / 2 - box.left - w / 2) / w;
      up = (spot.top + spot.height / 2 - box.top - h / 2) / h;
      // The rings are wider than the Earth, and have to fit too.
      fit = Math.min(spot.height, spot.width / (narrow ? 1.5 : 2.4)) / h;
      frame();
    },
  });
  const { scene, camera, renderer } = world;
  renderer.localClippingEnabled = true;
  const veil = stage.querySelector<HTMLElement>('[data-veil]')!;

  let earth: Awaited<ReturnType<typeof buildEarth>> | undefined;
  const planet = new THREE.Group();
  planet.visible = false;
  scene.add(planet);
  const tilt = new THREE.Quaternion().setFromEuler(new THREE.Euler(narrow ? 0.2 : 0.34, 0, narrow ? -0.2 : -0.13));
  const models: Satellite[] = [];
  earthReady.then(([built, orbit]) => {
    earth = built;
    planet.add(earth.ball);
    scene.add(earth.air);
    earth.air.visible = false;
    const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42 });
    orbit.updateMatrixWorld(true);
    const found = new Map<string, THREE.BufferGeometry>();
    orbit.traverse((node) => {
      if (!(node instanceof THREE.Mesh)) return;
      const packed = node.geometry.getAttribute('color');
      const colors = new THREE.Float32BufferAttribute(packed.count * 3, 3);
      for (let i = 0; i < packed.count; i++) colors.setXYZ(i, packed.getX(i), packed.getY(i), packed.getZ(i));
      found.set(node.name, unpack(node).setAttribute('color', colors));
    });
    const known = entries.filter(({ slug, photo }) => found.has(slug) || photo);
    known.forEach((entry, i) => {
      const flat = !found.has(entry.slug);
      const mesh = new THREE.Mesh(flat ? new THREE.BoxGeometry(1, 1, 0.06) : found.get(entry.slug), flat ? new THREE.MeshStandardMaterial({ roughness: 0.6 }) : material);
      if (flat) texture(entry.photo!).then((map) => ((mesh.material as THREE.MeshStandardMaterial).map = map, (mesh.material as THREE.Material).needsUpdate = true), console.error);
      mesh.visible = false;
      scene.add(mesh);
      // The first models are the printed ones. They spread out over all rings.
      let place = (i * 47) % known.length;
      const ring = rings.find(({ n }) => (place -= n) < 0) ?? rings[rings.length - 1];
      models.push({ ...entry, mesh, ring, at: ((place + ring.n) / ring.n) * Math.PI * 2, grown: 1 });
    });
    renderer.compile(scene, camera);
    world.wake();
  }, console.error);

  if (shop) scene.add(shop.group);
  const [eye, aim] = [0, 3].map((n) => new THREE.CatmullRomCurve3(WAY.map((p) => new THREE.Vector3(p[n], p[n + 1], p[n + 2])), false, 'centripetal'));
  const target = new THREE.Vector3();

  /** Seconds since the opening began. Past the end, the Earth just turns. */
  let t = shop ? 0 : STAY + CLIMB + (opening ? 0.3 : LAND + 2);
  let time = 0;
  let going = false;
  let lonely = 0;
  const top = STAY + CLIMB;
  /** The whole view in one place: called for every frame and after every change of size. */
  function frame() {
    const inside = !!shop && t < top;
    const k = inside ? 0 : 1 - (1 - clamp((t - top) / LAND)) ** 3.2;
    const shift = inside ? 0.62 + 0.38 * clamp(t / top) : 1;
    // In the workshop the middle is a bit to the right, away from the words.
    const aside = inside && !narrow ? 0.11 : 0;
    camera.setViewOffset(wide, tall, -(side * shift + aside * (1 - clamp(t / top))) * wide, -up * tall * shift, wide, tall);
    if (inside) {
      const go = clamp(t / STAY) * 0.6;
      const u = t < STAY ? go / 6 : (0.6 + 5.4 * (((t - STAY) / CLIMB) ** 1.18)) / 6;
      eye.getPoint(clamp(u), camera.position);
      aim.getPoint(clamp(u), target);
      const wider = Math.max(1, 0.95 / (wide / tall));
      camera.fov = (Math.atan(Math.tan((40 * Math.PI) / 360) * wider) * 360) / Math.PI;
      camera.near = Math.max(0.05, camera.position.distanceTo(target) * 0.04);
      camera.far = 900;
      camera.lookAt(target);
    } else {
      camera.fov = 22;
      const far = 1.02 / Math.tan((22 * Math.PI) / 360) / fit;
      const near = 1.5;
      const d = near * (far / near) ** k;
      // It comes in over the mountains at an angle, then straightens up.
      const lean = (1 - k) * 0.5;
      camera.position.set(0, -Math.sin(lean) * d * 0.55, Math.cos(lean) * d);
      camera.lookAt(0, (1 - k) * 0.42, 0);
      [camera.near, camera.far] = [Math.max(0.02, d - 3), d + 3];
    }
    camera.updateProjectionMatrix();
  }

  const start = -Math.atan2(Math.cos((LON * Math.PI) / 180), -Math.sin((LON * Math.PI) / 180));
  let [yaw, pitch, vy, vp, swing] = [start, REST, 0, 0, 0];
  let down: { x: number; y: number; id: number } | undefined;
  let moved = false;
  let over: Satellite | undefined;
  let height = 0;
  let wanted = 1;
  let lift = 0;
  let near = 0;
  const [spin, angles, place] = [new THREE.Quaternion(), new THREE.Euler(), new THREE.Vector3()];
  const finish = () => {
    if (!shop) return;
    scene.remove(shop.group);
    shop.dispose();
    shop = undefined;
  };
  const tell = (now: string) => stage.dataset.now !== now && ((stage.dataset.now = now), stage.dispatchEvent(new Event('earth')));

  world.run((dt) => {
    const calm = paused();
    // The Earth waits behind the clouds until it has loaded.
    if ((going || t > 0) && !(t < top && t + dt >= top && !earth) && (t < top || earth)) t += dt;
    if (!calm || t < top + LAND) time += dt;
    const inside = !!shop && t < top;
    if (inside) shop!.play(time);
    else finish();
    veil.style.opacity = String(shop || t < top ? smooth(clamp((t - top + 1.25) / 1.1)) : opening ? 1 - smooth(clamp((t - top) / 1.1)) : earth ? 0 : 1);
    tell(inside ? 'shop' : t < top + LAND * 0.7 ? 'landing' : 'earth');
    if (!earth) return frame();

    planet.visible = earth.air.visible = !inside;
    const arrived = clamp((t - top - 0.2) / LAND);
    height = ease(height, inside ? 0 : wanted, arrived < 1 ? 1.5 : 5, dt);
    earth.uniforms.uHeight.value = height * RELIEF;
    near = ease(near, lift, 5, dt);
    earth.uniforms.uLift.value = near;
    if (!down) {
      const idle = calm || over ? 0 : lift ? 0.02 : 0.075;
      vy = ease(vy, idle * arrived, over || lift ? 5 : 1.5, dt);
      vp = ease(vp, 0, 1.8, dt);
      yaw += vy * dt;
      pitch = Math.max(-1.3, Math.min(1.3, pitch + vp * dt));
      lonely += dt;
      if (lonely > 4 && !lift && !calm) pitch = ease(pitch, REST, 0.35, dt);
    }
    spin.setFromEuler(angles.set(pitch, yaw, 0, 'XYZ'));
    planet.quaternion.copy(spin);
    if (!calm && !over) swing += dt;

    // The models go around it like satellites, and slide out of the way of the mountains.
    const out = smooth(clamp((t - top - LAND * 0.45) / 1.6));
    for (const one of models) {
      const { mesh, ring, at } = one;
      const a = at + swing * ring.speed + (yaw - start) * 0.1;
      const r = ring.r * (0.72 + 0.28 * out);
      mesh.position.copy(place.set(Math.cos(a) * r, ring.y, Math.sin(a) * r).applyQuaternion(tilt));
      mesh.rotation.set(0.35, time * 0.35 + at * 3, 0);
      one.grown = ease(one.grown, one === over ? 1.6 : 1, 12, dt);
      mesh.scale.setScalar(Math.max(0.001, SIZE * out * one.grown));
      mesh.visible = out > 0;
    }
    frame();
    tag.classList.toggle('is-on', !!over);
    if (over) {
      if (tag.textContent !== over.name) tag.textContent = over.name;
      const p = place.copy(over.mesh.position).setY(over.mesh.position.y - SIZE * 0.8).project(camera);
      tag.style.translate = `${Math.max(4, Math.min(wide - tag.offsetWidth - 4, ((p.x + 1) / 2) * wide - tag.offsetWidth / 2))}px ${Math.min(tall - tag.offsetHeight - 4, ((1 - p.y) / 2) * tall + 4)}px`;
    }
    return !calm || !!down || t < top + LAND + 2 || Math.abs(height - wanted) + Math.abs(near - lift) + Math.abs(vy) + Math.abs(vp) > 0.004 || models.some((s) => Math.abs(s.grown - (s === over ? 1.6 : 1)) > 0.01);
  });
  onPause(world.wake);

  const ray = new THREE.Raycaster();
  const globe = new THREE.Sphere(new THREE.Vector3(), 1.02);
  const touch = (e: PointerEvent | MouseEvent) => {
    if (t < top + LAND * 0.7) return {};
    const box = canvas.getBoundingClientRect();
    ray.setFromCamera(new THREE.Vector2(((e.clientX - box.left) / box.width) * 2 - 1, 1 - ((e.clientY - box.top) / box.height) * 2), camera);
    const ground = ray.ray.intersectSphere(globe, new THREE.Vector3());
    const [hit] = ray.intersectObjects(models.map((m) => m.mesh));
    if (hit && (!ground || hit.distance < ground.distanceTo(camera.position))) return { model: models.find((m) => m.mesh === hit.object) };
    return { ground: ground?.applyQuaternion(spin.clone().invert()).normalize() };
  };
  const point = (e?: PointerEvent) => {
    const { model, ground } = e ? touch(e) : ({} as ReturnType<typeof touch>);
    over = model;
    lift = ground ? 1 : 0;
    if (ground) earth?.uniforms.uSpot.value.copy(ground);
    canvas.style.cursor = model ? 'pointer' : ground ? 'grab' : '';
    world.wake();
  };
  let before = { x: 0, y: 0, at: 0 };
  canvas.addEventListener('pointerdown', (e) => {
    const { model, ground } = touch(e);
    if (e.button || !(model || ground)) return;
    down = { x: e.clientX, y: e.clientY, id: e.pointerId };
    before = { x: e.clientX, y: e.clientY, at: e.timeStamp };
    moved = false;
    vy = vp = lonely = 0;
    point(e);
  });
  // Moving over the words counts too, because they lie on top of the scene.
  canvas.addEventListener('pointermove', (e) => !down && e.pointerType !== 'touch' && point(e));
  canvas.addEventListener('pointerleave', () => !down && point());
  addEventListener('pointermove', (e) => {
    if (down?.id !== e.pointerId) return;
    const [dx, dy, dt] = [e.clientX - before.x, e.clientY - before.y, Math.max(1, e.timeStamp - before.at) / 1000];
    if (!moved && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6) (moved = true), (over = undefined);
    before = { x: e.clientX, y: e.clientY, at: e.timeStamp };
    const radius = (fit * tall) / 2;
    yaw += dx / radius;
    pitch = Math.max(-1.3, Math.min(1.3, pitch + dy / radius));
    vy = Math.max(-7, Math.min(7, vy * 0.6 + (dx / radius / dt) * 0.4));
    vp = Math.max(-4, Math.min(4, vp * 0.6 + (dy / radius / dt) * 0.4));
  }, { passive: true });
  const release = (e: PointerEvent) => {
    if (down?.id !== e.pointerId) return;
    down = undefined;
    if (still() || e.timeStamp - before.at > 80) vy = vp = 0;
    if (e.pointerType === 'touch') point();
    world.wake();
  };
  addEventListener('pointerup', release);
  addEventListener('pointercancel', release);
  canvas.addEventListener('click', (e) => {
    const { model } = moved ? {} : touch(e);
    if (model) location.href = model.href;
  });

  return {
    /** The printer prints until somebody looks. Then the camera leaves. */
    go() {
      going = true;
      world.wake();
    },
    /** Jumps to the Earth. */
    skip() {
      if (t < top) t = top;
      world.wake();
    },
    async replay() {
      const again = await buildWorkshop(base);
      finish();
      shop = again;
      opening = true;
      scene.add(shop.group);
      planet.visible = false;
      if (earth) earth.air.visible = false;
      for (const { mesh } of models) mesh.visible = false;
      [t, time, height, yaw, pitch] = [0, 0, 0, start, REST];
      world.wake();
    },
    /** 1 is how it starts, 0 is a smooth ball. */
    raise(value: number) {
      wanted = value;
      world.wake();
    },
  };
}
