import { useEffect, useRef, useState } from 'react';
import { onPause, paused, setPaused, still } from '../lib/idle';
import type { ModelOptions, Stage } from '../lib/stage';

export interface Model extends ModelOptions {
  name: string;
  /** The project's page. */
  href: string;
}

/** Seconds a finished print stays on the plate before the next one starts. */
const HOLD = 3.5;
/** How far it swings while idle, in radians, and how long a full swing takes. */
const SWING = 0.55;
const SWING_TIME = 26;

/**
 * Draws a model in CAD lines, prints it layer by layer, turns it slowly, then moves on to the next.
 * Starts by itself. Click the model to run it again, drag to look around, or pick another by name.
 */
export default function PrintShow({ models }: { models: Model[] }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const readout = useRef<HTMLSpanElement>(null);
  const play = useRef<(index: number) => void>(() => {});
  const [current, setCurrent] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [state, setState] = useState<'loading' | 'ready' | 'failed'>('loading');

  useEffect(() => {
    let gone = false;
    let cleanup = () => {};
    (async () => {
      const [{ createStage }, { gsap }] = await Promise.all([import('../lib/stage'), import('gsap')]);
      if (gone) return;
      const stage: Stage = await createStage(canvas.current!, { ...models[0], drag: true, blue: true });
      if (gone) return stage.dispose();

      let run: gsap.core.Timeline | undefined;
      let request = 0; // the latest model asked for wins
      let shown = 0;
      let first = true;
      let stopped = true;
      let visible = true;

      const pose = { turn: -SWING };
      const swing = gsap.to(pose, {
        turn: SWING,
        duration: SWING_TIME / 2,
        ease: 'sine.inOut',
        yoyo: true,
        repeat: -1,
        onUpdate: () => stage.setTurn(pose.turn),
      });
      // Start facing the camera, not at the end of a swing.
      swing.progress(0.5);

      const state = { draw: 0, print: 0, lift: 0 };
      const redraw = () => {
        stage.setDraw(state.draw);
        stage.setProgress(state.print);
        stage.setLift(state.lift);
      };
      const update = () => {
        redraw();
        readout.current!.textContent = `${Math.round(state.print * 100)}%`;
      };
      const obey = () => {
        const wait = stopped || !visible;
        swing.paused(wait);
        run?.paused(wait);
      };

      const show = async (index: number) => {
        const turn = ++request;
        shown = index;
        setCurrent(index);
        if (!first) {
          run?.kill();
          if (!still() && !stopped) {
            // Unprint what is on the plate, then rub out its lines.
            readout.current!.textContent = 'Clearing the plate';
            run = gsap.timeline({ onUpdate: redraw }).to(state, { print: 0, duration: 0.7, ease: 'power3.inOut' }).to(state, { draw: 0, duration: 0.45, ease: 'power2.in' }, '-=0.15');
            await run;
            if (gone || turn !== request) return;
          }
          await stage.show(models[index]);
          if (gone || turn !== request) return;
        }
        first = false;
        setState('ready');
        Object.assign(state, { draw: 0, print: 0, lift: 0 });
        if (still() || stopped) {
          // Nothing moves by itself, so show the finished print.
          Object.assign(state, { draw: 1, print: 1 });
          run = undefined;
          return update();
        }
        update();
        const next = (index + 1) % models.length;
        if (next !== index) stage.preload(models[next]).catch(() => {});
        run = gsap
          .timeline({ onUpdate: update })
          .to(state, { draw: 1, duration: 1.6, ease: 'power1.inOut' })
          .to(state, { print: 1, duration: 5, ease: 'sine.inOut' }, '-=0.3')
          // Pop it off the plate.
          .to(state, { lift: 0.06, duration: 0.35, ease: 'power3.out' })
          .to(state, { lift: 0, duration: 0.5, ease: 'bounce.out' })
          .call(() => void (models.length > 1 && show(next)), undefined, `+=${HOLD}`);
        obey();
      };
      play.current = (index) => void show(index).catch(() => setState('failed'));

      // Off screen it waits. No point drawing what nobody sees.
      const observer = new IntersectionObserver(([entry]) => ((visible = entry.isIntersecting), obey()));
      observer.observe(canvas.current!);
      const stop = onPause((value) => {
        stopped = value;
        setPlaying(!value);
        obey();
        // Paused from the start: nothing has run yet, so the finished print is shown. Playing again starts it.
        if (!first && !value && !run) play.current(shown);
      });

      cleanup = () => {
        request++;
        stop();
        observer.disconnect();
        run?.kill();
        swing.kill();
        stage.dispose();
      };
      await show(0);
    })().catch((error) => {
      if (gone) return;
      console.error(error);
      setState('failed');
    });
    return () => {
      gone = true;
      cleanup();
    };
  }, []);

  // A drag also ends in a click. Only a press that stayed put counts.
  const press = useRef([0, 0]);
  const model = models[current];

  return (
    <div className="flex h-full flex-col">
      <div className="relative min-h-0 flex-1">
        <canvas
          ref={canvas}
          role="img"
          data-cursor="Drag me"
          aria-label={`3D model of the ${model.name}, printing itself layer by layer. Drag to turn it.`}
          onPointerDown={(e) => (press.current = [e.clientX, e.clientY])}
          onClick={(e) => Math.hypot(e.clientX - press.current[0], e.clientY - press.current[1]) < 6 && play.current(current)}
          className="absolute inset-0 h-full w-full cursor-grab active:cursor-grabbing"
        />
        {state === 'failed' && <p className="absolute inset-0 grid place-items-center p-8">The 3D view needs WebGL, which is off in this browser.</p>}
      </div>
      <div className="flex items-center justify-between gap-4 text-sm">
        <a href={model.href} className="min-w-0 truncate py-2 underline-offset-4 hover:underline">
          <span className="font-semibold">{model.name}</span> <span ref={readout} className="tabular-nums" />
        </a>
        <div className="flex shrink-0 items-center" role="group" aria-label="Choose a model">
          {models.map((m, i) => (
            <button key={m.src} aria-pressed={i === current} aria-label={m.name} title={m.name} onClick={() => play.current(i)} className="group grid size-8 place-items-center">
              <span className="size-3 rounded-full bg-paper/40 transition-transform group-hover:scale-125 group-aria-pressed:bg-orange group-aria-pressed:scale-125" />
            </button>
          ))}
          <button aria-label={playing ? 'Pause' : 'Play'} onClick={() => setPaused(!paused())} className="ml-1 grid size-8 place-items-center">
            <svg viewBox="0 0 10 10" className="size-3 fill-current">
              <path d={playing ? 'M1 0h3v10H1zM6 0h3v10H6z' : 'M1 0v10l9-5z'} />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
}
