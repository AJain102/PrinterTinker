import { Suspense, useEffect, useMemo, useRef, type RefObject } from 'react';
import { Canvas, useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import { Environment, Lightformer, OrbitControls, useGLTF } from '@react-three/drei';
import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import * as THREE from 'three';
import type { OrbitControls as Controls } from 'three-stdlib';
import { distance, prepare, type Motion, type Prepared } from './parts';

const FOV = 22.6;
const flat = (degrees: number) => (degrees * Math.PI) / 180;

export interface SceneProps {
  src: string;
  /** The direction it is first seen from, in degrees. */
  side: number;
  lean: number;
  /** How much of the view it fills when whole. */
  fill?: number;
  motions?: Motion[];
  apart: boolean;
  /** Starts in pieces and comes together the first time it is shown. */
  assemble?: boolean;
  moving: boolean;
  /** Turns slowly by itself. */
  turning: boolean;
  /** Nothing moves by itself, and changes are instant. */
  still: boolean;
  /** Only this system stays solid. */
  only?: string;
  /** Replaces the color that covers most of the model. */
  color?: string;
  shade?: number;
  /** Filled in with a way to turn the view from the keyboard, in radians. */
  nudge?: RefObject<((sideways: number, up: number) => void) | undefined>;
  onReady(): void;
  onPart?(name?: string): void;
}

function Model({ src, side, lean, fill = 0.86, motions, apart, assemble, moving, turning, still, only, color, nudge, onReady, onPart }: SceneProps) {
  const { scene } = useGLTF(src, false, true);
  const model = useMemo<Prepared>(() => prepare(scene, motions), [scene]);
  const materials = useMemo(() => {
    const made = new Map<string, THREE.MeshStandardMaterial>();
    for (const { color, group } of model.parts) {
      const key = `${group}|${color}`;
      if (!made.has(key)) made.set(key, new THREE.MeshStandardMaterial({ color, roughness: 0.5 }));
    }
    return made;
  }, [model]);
  const main = useMemo(() => {
    const size = new Map<string, number>();
    for (const { color, geometry } of model.parts) size.set(color, (size.get(color) ?? 0) + geometry.boundingSphere!.radius ** 2);
    return [...size].sort((a, b) => b[1] - a[1])[0][0];
  }, [model]);

  const turntable = useRef<THREE.Group>(null);
  const meshes = useRef<(THREE.Mesh | null)[]>([]);
  const controls = useRef<Controls>(null);
  /** `open` is 0 when whole and 1 when apart. `speed` eases the turning in and out. */
  const pose = useRef({ open: assemble && !still ? 1 : 0, speed: 0, run: 0, ran: 0 });
  const arriving = useRef(assemble && !still);
  const { size, invalidate } = useThree();
  const camera = useThree((state) => state.camera as THREE.PerspectiveCamera);
  const aspect = size.width / size.height;

  const place = () => {
    const { open } = pose.current;
    model.parts.forEach(({ home, away }, i) => meshes.current[i]?.position.copy(home).addScaledVector(away, open));
    const target = controls.current?.target;
    if (!target) return;
    const from = camera.position.clone().sub(target).normalize();
    const angle = Math.asin(Math.min(1, Math.max(0, from.y)));
    const [a, b] = [model.whole, model.apart].map((reach) => distance(reach, angle, FOV, aspect, fill));
    target.set(0, THREE.MathUtils.lerp((model.whole[1] + model.whole[2]) / 2, (model.apart[1] + model.apart[2]) / 2, open), 0);
    const far = THREE.MathUtils.lerp(a, b, open);
    camera.position.copy(target).addScaledVector(from, far);
    // Close limits keep the depth exact, or thin parts on the rover flicker.
    camera.near = far * 0.1;
    camera.far = far * 6;
    camera.updateProjectionMatrix();
  };

  useEffect(() => {
    camera.position.set(Math.sin(flat(side)) * Math.cos(flat(lean)), Math.sin(flat(lean)), Math.cos(flat(side)) * Math.cos(flat(lean)));
    if (controls.current) camera.position.add(controls.current.target);
    place();
    invalidate();
    onReady();
    if (nudge)
      nudge.current = (sideways, up) => {
        const { current: view } = controls;
        view?.setAzimuthalAngle(view.getAzimuthalAngle() + sideways);
        view?.setPolarAngle(view.getPolarAngle() - up);
      };
    return () => {
      model.parts.forEach(({ geometry }) => geometry.dispose());
      useGLTF.clear(src); // or every model somebody points at stays in memory
    };
  }, [model]);
  useEffect(() => (place(), invalidate()), [aspect]);

  useEffect(() => {
    for (const [key, material] of materials) {
      const [group, own] = key.split('|');
      material.color.set(color && own === main ? color : own);
      const ghost = !!only && group !== only;
      material.transparent = ghost;
      material.opacity = ghost ? 0.1 : 1;
      material.depthWrite = !ghost;
      material.needsUpdate = true;
    }
    model.parts.forEach(({ group }, i) => meshes.current[i] && (meshes.current[i]!.castShadow = !only || group === only));
    invalidate();
  }, [materials, main, only, color]);

  useGSAP(() => {
    const delay = arriving.current ? 0.25 : 0;
    arriving.current = false;
    gsap.to(pose.current, { open: apart ? 1 : 0, duration: still ? 0 : 1.3, delay, ease: 'expo.inOut', overwrite: 'auto', onUpdate: () => (place(), invalidate()) });
  }, { dependencies: [apart, model] });
  useGSAP(() => {
    const { current } = pose;
    gsap.to(current, { speed: turning && !still ? 1 : 0, duration: 0.8, overwrite: 'auto' });
    gsap.to(current, { run: moving ? 1 : 0, duration: still ? 0 : 1, overwrite: 'auto' });
    invalidate();
  }, { dependencies: [turning, moving, still] });

  useFrame((_, seconds) => {
    const { current } = pose;
    const step = Math.min(seconds, 0.05);
    turntable.current!.rotation.y += current.speed * step * 0.22;
    current.ran += current.run * step;
    if (motions && (current.run > 0.001 || moving))
      model.parts.forEach(({ motion }, i) => {
        if (!motion) return;
        const turn = motion.swing ? Math.sin(current.ran * 2.4) * motion.by * current.run : current.ran * motion.by * Math.PI * 2;
        meshes.current[i]!.quaternion.setFromAxisAngle(motion.spin, turn);
      });
    if (current.speed > 0.001 || current.run > 0.001 || turning || moving) invalidate();
  });

  const over = onPart && ((e: ThreeEvent<PointerEvent>) => {
    const hit = e.intersections.find(({ object }) => !only || object.userData.group === only);
    if (e.object === hit?.object) (e.stopPropagation(), onPart(hit.object.name));
  });
  const span = Math.max(model.apart[0], model.apart[2]) * 1.2;
  return (
    <>
      <directionalLight
        key={src}
        castShadow
        intensity={2.1}
        position={[-span * 0.55, span * 1.6, span * 0.75]}
        shadow-mapSize={[2048, 2048]}
        shadow-radius={6}
        shadow-normalBias={span * 0.008}
        shadow-camera-left={-span}
        shadow-camera-right={span}
        shadow-camera-top={span}
        shadow-camera-bottom={-span}
        shadow-camera-near={span * 0.1}
        shadow-camera-far={span * 5}
      />
      <group ref={turntable}>
        {model.parts.map((part, i) => (
          <mesh
            key={i}
            ref={(mesh) => void (meshes.current[i] = mesh)}
            name={part.name}
            userData={{ group: part.group }}
            geometry={part.geometry}
            material={materials.get(`${part.group}|${part.color}`)}
            position={part.home}
            castShadow
            receiveShadow
            onPointerMove={over}
            onClick={over}
            onPointerOut={onPart && (() => onPart())}
          />
        ))}
      </group>
      <OrbitControls ref={controls} makeDefault enableZoom={false} enablePan={false} maxPolarAngle={Math.PI * 0.495} enableDamping={!still} onChange={place} />
    </>
  );
}

/** Soft daylight from the upper left, like the pictures. Units are millimetres and models stand on y = 0. */
export default function Scene({ shade = 0.2, ...props }: SceneProps) {
  return (
    <Canvas
      shadows="percentage"
      dpr={[1, 2]}
      frameloop="demand"
      camera={{ fov: FOV }}
      gl={{ alpha: true, antialias: true }}
      style={{ touchAction: 'pan-y pinch-zoom' }}
      onCreated={({ gl }) => (gl.domElement.style.touchAction = 'pan-y pinch-zoom')}
    >
      <Environment resolution={128} frames={1}>
        <color attach="background" args={['#8f989f']} />
        <Lightformer intensity={3.2} position={[-4, 5, 4]} scale={[7, 7, 1]} />
        <Lightformer intensity={1.6} position={[6, 2, 2]} scale={[4, 8, 1]} />
        <Lightformer intensity={1} position={[0, 7, -3]} scale={[12, 5, 1]} />
      </Environment>
      <Suspense><Model key={props.src} {...props} /></Suspense>
      <mesh rotation-x={-Math.PI / 2} receiveShadow scale={100000}>
        <planeGeometry />
        <shadowMaterial opacity={shade} />
      </mesh>
    </Canvas>
  );
}
