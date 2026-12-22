import { useEffect, useRef, useState } from 'react';
import type { createStage } from '../lib/stage';

type Stage = Awaited<ReturnType<typeof createStage>>;

export default function ModelViewer({ src, color, up, name }: { src: string; color: string; up?: 'y'; name: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const stage = useRef<Stage>(null);
  const [progress, setProgress] = useState(0.55);
  const [state, setState] = useState<'loading' | 'ready' | 'failed'>('loading');

  useEffect(() => {
    let gone = false;
    import('../lib/stage')
      .then(({ createStage }) => createStage(canvas.current!, { src, color, up, drag: true }))
      .then((created) => {
        if (gone) return created.dispose();
        stage.current = created;
        created.setProgress(0.55);
        setState('ready');
      })
      .catch(() => !gone && setState('failed'));
    return () => {
      gone = true;
      stage.current?.dispose();
      stage.current = null;
    };
  }, [src]);

  return (
    <div className="flex h-full flex-col">
      <div className="relative min-h-0 flex-1">
        <canvas
          ref={canvas}
          role="img"
          aria-label={`3D model of the ${name}. Drag to turn it.`}
          className="absolute inset-0 h-full w-full cursor-grab active:cursor-grabbing"
        />
        {state !== 'ready' && (
          <p className="label absolute inset-0 grid place-items-center">
            {state === 'loading' ? 'Loading the model' : 'The 3D view needs WebGL, which is off in this browser'}
          </p>
        )}
      </div>
      <label className="label flex items-center gap-4 border-t border-ink px-4 py-4">
        <span>CAD</span>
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
            setProgress(value);
            stage.current?.setProgress(value);
          }}
          className="slider min-w-0 flex-1"
        />
        <span>Print</span>
      </label>
    </div>
  );
}
