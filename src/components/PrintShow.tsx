import { useEffect, useRef, useState } from 'react';
import { onPause, opened, paused, setPaused, still } from '../lib/idle';
import type { ModelOptions, Stage } from '../lib/stage';

export interface Model extends ModelOptions {
  name: string;
  /** The project's page. */
  href: string;
}

/** Seconds a finished print stays on the plate before the next one starts. */
const HOLD = 3;
/** How far it swings while idle, in radians, and how long a full swing takes. */
const SWING = 0.55;
const SWING_TIME = 26;

/**
 * Draws a model in CAD lines, prints it layer by layer, turns it slowly, then rolls it off like a conveyor belt as the next one arrives.
 * Starts by itself. Click the model to run it again, drag to look around, or pick another by name.
 */
export default function PrintShow({ models }: { models: Model[] }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const frame = useRef<HTMLDivElement>(null);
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
      const stage: Stage = await createStage(canvas.current!, { ...models[0], drag: true, frame: frame.current! });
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

      const state = { draw: 0, print: 0, lift: 0, slide: 1 };
      const update = () => {
        stage.setDraw(state.draw);
        stage.setProgress(state.print);
        stage.setLift(state.lift);
        stage.setSlide(state.slide);
        readout.current!.textContent = `${Math.round(state.print * 100)}%`;
      };
      const obey = () => {
        const wait = stopped || !visible;
        swing.paused(wait);
        run?.paused(wait);
      };

      const show = async (index: number, side: 1 | -1 = 1) => {
        const turn = ++request;
        const again = index === shown;
        shown = index;
        setCurrent(index);
        const calm = still() || stopped;
        if (!first && !again) {
          await stage.show(models[index], calm ? 0 : side);
          if (gone || turn !== request) return;
        }
        run?.kill();
        const slide = first || again || calm ? 1 : 0;
        first = false;
        setState('ready');
        Object.assign(state, { draw: 0, print: 0, lift: 0, slide });
        if (calm) {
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
          .to(state, { slide: 1, duration: slide ? 0 : 1.5, ease: 'power3.inOut' })
          // The drawing starts while the plate is still rolling in.
          .to(state, { draw: 1, duration: 1.5, ease: 'power1.inOut' }, slide ? 0 : 0.75)
          .to(state, { print: 1, duration: 4, ease: 'sine.inOut' }, '-=0.3')
          // Pop it off the plate.
          .to(state, { lift: 0.06, duration: 0.35, ease: 'power3.out' })
          .to(state, { lift: 0, duration: 0.5, ease: 'bounce.out' })
          .call(() => void (models.length > 1 && show(next)), undefined, `+=${HOLD}`);
        obey();
      };
      play.current = (index) => void show(index, index < shown ? -1 : 1).catch(() => setState('failed'));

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
      frame.current!.dataset.ready = '';
      await opened();
      if (!gone) await show(0);
    })().catch((error) => {
      if (gone) return;
      console.error(error);
      if (frame.current) frame.current.dataset.ready = '';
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
        {/* As wide as the window, so models roll in from one edge and out at the other. Only the middle can be dragged. */}
        <canvas ref={canvas} aria-hidden="true" className="pointer-events-none absolute top-0 left-1/2 h-full w-screen max-w-none -translate-x-1/2" />
        <div
          ref={frame}
          role="img"
          data-cursor="Drag me"
          aria-label={`3D model of the ${model.name}, printing itself layer by layer. Drag to turn it.`}
          onPointerDown={(e) => (press.current = [e.clientX, e.clientY])}
          onClick={(e) => Math.hypot(e.clientX - press.current[0], e.clientY - press.current[1]) < 6 && play.current(current)}
          className="absolute inset-0 cursor-grab active:cursor-grabbing"
        />
        {state === 'failed' && <p className="absolute inset-0 grid place-items-center p-8">The 3D view needs WebGL, which is off in this browser.</p>}
      </div>
      <div className="flex items-center justify-between gap-2 sm:gap-4">
        <a href={model.href} className="min-w-0 py-2 leading-tight underline-offset-4 hover:underline max-sm:flex max-sm:min-h-11 max-sm:flex-col max-sm:justify-center max-sm:py-0 pointer-coarse:py-3 max-sm:pointer-coarse:py-0">
          <span className="font-semibold">{model.name}</span> <span ref={readout} className="tabular-nums" />
        </a>
        <div className="flex shrink-0 items-center" role="group" aria-label="Choose a model">
          {models.map((m, i) => (
            <button key={m.src} aria-pressed={i === current} aria-label={m.name} title={m.name} onClick={() => play.current(i)} className="group grid size-8 place-items-center pointer-coarse:h-11 min-[360px]:pointer-coarse:w-9 sm:pointer-coarse:w-11">
              <span className="size-3 bg-ink/30 transition-transform group-hover:scale-125 group-aria-pressed:bg-blue group-aria-pressed:scale-125" />
            </button>
          ))}
          <button aria-label={playing ? 'Pause' : 'Play'} onClick={() => setPaused(!paused())} className="grid size-8 place-items-center sm:ml-1 pointer-coarse:size-11">
            <svg viewBox="0 0 10 10" className="size-3 fill-current">
              <path d={playing ? 'M1 0h3v10H1zM6 0h3v10H6z' : 'M1 0v10l9-5z'} />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
}
