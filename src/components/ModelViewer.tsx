import { useEffect, useRef, useState } from 'react';
import { onPause, paused, still } from '../lib/idle';
import type { Stage } from '../lib/stage';

/** One model on a project page. It prints itself once, then the slider and the mouse take over. */
export default function ModelViewer({ src, color, up, name }: { src: string; color: string; up?: 'y'; name: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const stage = useRef<Stage>(null);
  const print = useRef<() => void>(() => {});
  const stop = useRef<() => void>(() => {});
  const turn = useRef(0);
  const [progress, setProgress] = useState(0);
  const [state, setState] = useState<'loading' | 'ready' | 'failed'>('loading');

  useEffect(() => {
    let gone = false;
    let cleanup = () => {};
    (async () => {
      const [{ createStage }, { gsap }] = await Promise.all([import('../lib/stage'), import('gsap')]);
      if (gone) return;
      const created = await createStage(canvas.current!, { src, color, up, drag: true });
      if (gone) return created.dispose();
      stage.current = created;
      setState('ready');

      const at = { draw: 0, print: 0 };
      const update = () => {
        created.setDraw(at.draw);
        created.setProgress(at.print);
        setProgress(at.print);
      };
      let run: gsap.core.Timeline | undefined;
      stop.current = () => {
        run?.kill();
        created.setDraw(1);
      };
      print.current = () => {
        run?.kill();
        Object.assign(at, { draw: 0, print: 0 });
        update();
        run = gsap
          .timeline({ onUpdate: update })
          .to(at, { draw: 1, duration: still() ? 0 : 1.2, ease: 'power1.inOut' })
          .to(at, { print: 1, duration: still() ? 0 : 4, ease: 'sine.inOut' }, '-=0.2');
      };
      if (paused()) (Object.assign(at, { draw: 1, print: 1 }), update());
      else print.current();
      const unpause = onPause((value) => run?.paused(value));
      cleanup = () => {
        unpause();
        run?.kill();
        created.dispose();
        stage.current = null;
      };
    })().catch((error) => {
      if (gone) return;
      console.error(error);
      setState('failed');
    });
    return () => {
      gone = true;
      cleanup();
    };
  }, [src]);

  return (
    <div className="flex h-full flex-col">
      <div className="relative min-h-0 flex-1">
        <canvas
          ref={canvas}
          role="img"
          tabIndex={0}
          aria-label={`3D model of the ${name}. Drag it or use the left and right arrow keys to turn it.`}
          onKeyDown={(e) => {
            const step = { ArrowLeft: -0.2, ArrowRight: 0.2 }[e.key];
            if (!step) return;
            e.preventDefault();
            stage.current?.setTurn((turn.current += step));
          }}
          className="absolute inset-0 h-full w-full cursor-grab -outline-offset-4 active:cursor-grabbing"
        />
        {state === 'ready' && <p className="pointer-events-none absolute inset-x-0 top-4 text-center text-sm">Drag to turn it</p>}
        {state !== 'ready' && (
          <p className="absolute inset-0 grid place-items-center">
            {state === 'loading' ? 'Loading the model' : 'The 3D view needs WebGL, which is off in this browser'}
          </p>
        )}
      </div>
      <div className="flex items-center gap-4 px-4 pb-4 text-sm pointer-coarse:pb-2 sm:px-5">
        <button type="button" disabled={state !== 'ready'} onClick={() => print.current()} className="rounded-full bg-ink shrink-0 px-4 py-2.5 font-semibold pointer-coarse:py-3 text-paper">
          Print again
        </button>
        <span className="max-sm:hidden">Drawing</span>
        <input
          type="range"
          min="0"
          max="1"
          step="0.002"
          value={progress}
          disabled={state !== 'ready'}
          aria-label="How much of the model is printed"
          aria-valuetext={`${Math.round(progress * 100)} percent printed`}
          onChange={(e) => {
            const value = Number(e.target.value);
            stop.current();
            setProgress(value);
            stage.current?.setProgress(value);
          }}
          className="slider min-w-0 flex-1"
        />
        <span className="max-sm:hidden">Print</span>
      </div>
    </div>
  );
}
