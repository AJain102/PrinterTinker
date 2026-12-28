import { lazy, Suspense, useEffect, useRef, useState, type ReactNode } from 'react';
import { onPause, still as calm } from '../lib/idle';
import type { SceneProps } from './Scene';
import type { Motion } from './parts';

const load = () => import('./Scene');
const Scene = lazy(load);

export interface Poster {
  src: string;
  set?: string;
  w: number;
  h: number;
}
interface Props {
  name: string;
  src: string;
  poster?: Poster;
  side?: number;
  lean?: number;
  fill?: number;
  shade?: number;
  /** How many parts it is made of. One part cannot be taken apart. */
  parts?: number;
  /** Names the motion button, for example "Drive it" and "Stop driving". Without `parts`, the file says how they move. `auto` starts by itself. */
  motion?: { start: string; stop: string; parts?: Motion[]; auto?: boolean };
  /** Colors to try it in. */
  swatches?: { name: string; color: string }[];
  only?: string;
  /** Shows the name of the part under the cursor or finger. */
  names?: boolean;
  eager?: boolean;
  /** Arrives in pieces and puts itself together. */
  assemble?: boolean;
  /** Sets the size and the color of the stage. */
  className?: string;
  /** Extra controls, in the same row as the buttons. */
  children?: ReactNode;
}

/** A model that can be turned, taken apart, recolored and set in motion. Shows its picture until the 3D has loaded. */
export default function Viewer({ name, src, poster, side = 28, lean = 24, fill, shade, parts = 2, motion, swatches, only, names, eager, assemble, className = '', children }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const nudge = useRef<(sideways: number, up: number) => void>(undefined);
  const [near, setNear] = useState(false);
  const [seen, setSeen] = useState(false);
  const [ready, setReady] = useState(false);
  const [broken, setBroken] = useState(false);
  const [paused, setPaused] = useState(true);
  const [still, setStill] = useState(true);
  const [apart, setApart] = useState(false);
  const [moving, setMoving] = useState(!!motion?.auto);
  /** The visitor used the motion button, so it no longer follows the page. */
  const [asked, setAsked] = useState(false);
  const [turning, setTurning] = useState(true);
  const [color, setColor] = useState<string>();
  const [part, setPart] = useState<string>();

  useEffect(() => () => (setReady(false), setApart(false), setMoving(!!motion?.auto), setAsked(false), setColor(undefined)), [src]);
  useEffect(() => onPause((value) => (setPaused(value), setStill(calm()))), []);
  useEffect(() => void (eager && load()), []);
  useEffect(() => {
    try {
      if (!document.createElement('canvas').getContext('webgl2')) throw 0;
    } catch {
      return setBroken(true);
    }
    const close = new IntersectionObserver(([entry]) => entry.isIntersecting && setNear(true), { rootMargin: '300px' });
    const visible = new IntersectionObserver(([entry]) => setSeen(entry.isIntersecting));
    close.observe(box.current!);
    visible.observe(box.current!);
    return () => (close.disconnect(), visible.disconnect());
  }, []);

  const runs = moving && (asked || !paused);
  const props: SceneProps = {
    src, side, lean, fill, shade, only, color, still, nudge, apart,
    assemble: assemble && parts > 1,
    motions: motion?.parts,
    moving: runs && seen && !apart,
    turning: turning && !paused && seen && !part,
    onReady: () => setReady(true),
    onPart: names ? setPart : undefined,
  };
  return (
    <div className="flex min-h-0 flex-col">
      <div
        ref={box}
        role="group"
        aria-roledescription="3D view"
        aria-label={ready ? `${name} in 3D. Turn it with the arrow keys.` : name}
        tabIndex={ready ? 0 : undefined}
        data-cursor={ready ? 'Drag to turn' : undefined}
        onPointerDown={() => setTurning(false)}
        onKeyDown={(e) => {
          const by = { ArrowLeft: [-0.2, 0], ArrowRight: [0.2, 0], ArrowUp: [0, 0.12], ArrowDown: [0, -0.12] }[e.key];
          if (!by || e.target !== e.currentTarget) return;
          e.preventDefault();
          setTurning(false);
          nudge.current?.(by[0], by[1]);
        }}
        className={`relative touch-pan-y ${ready ? 'cursor-grab active:cursor-grabbing' : ''} ${className}`}
      >
        {poster && (
          <img
            src={poster.src}
            srcSet={poster.set}
            sizes="(min-width: 1024px) 45vw, 90vw"
            width={poster.w}
            height={poster.h}
            alt={ready ? '' : name}
            fetchPriority={eager ? 'high' : undefined}
            className={`pointer-events-none absolute inset-0 size-full object-contain p-[7%] transition-opacity duration-300 ${ready ? 'opacity-0' : ''}`}
          />
        )}
        {near && !broken && (
          <Suspense>
            <div className={`absolute inset-0 transition-opacity duration-300 ${ready ? '' : 'opacity-0'}`}><Scene {...props} /></div>
          </Suspense>
        )}
        {names && <p className="pointer-events-none absolute bottom-3 left-4 font-semibold" aria-live="polite">{part}</p>}
      </div>
      {!broken && (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 pt-3">
          {parts > 1 && (
            <button type="button" className="button fill button-small" data-magnetic onClick={() => setApart(!apart)}>
              <span data-magnetic-label>{apart ? 'Put it together' : 'Take it apart'}</span>
            </button>
          )}
          {motion && (
            <button type="button" className="button button-quiet fill button-small" data-magnetic onClick={() => (setAsked(true), setMoving(!runs || apart), setApart(false))}>
              <span data-magnetic-label>{runs && !apart ? motion.stop : motion.start}</span>
            </button>
          )}
          {!paused && (
            <button type="button" className="link min-h-11 px-1" onClick={() => setTurning(!turning)}>{turning ? 'Stop turning' : 'Turn slowly'}</button>
          )}
          {swatches && (
            <div role="group" aria-label="Try another color" className="ml-auto flex">
              {swatches.map((swatch) => (
                <button key={swatch.color} type="button" aria-pressed={color === swatch.color} aria-label={swatch.name} title={swatch.name} onClick={() => setColor(color === swatch.color ? undefined : swatch.color)} className="group grid size-9 place-items-center pointer-coarse:size-11">
                  <span className="size-6 border border-ink/30 outline-offset-2 transition-transform duration-150 group-hover:scale-115 group-aria-pressed:outline-2" style={{ background: swatch.color }} />
                </button>
              ))}
            </div>
          )}
          {children}
        </div>
      )}
    </div>
  );
}
