import { useEffect, useRef, useState } from 'react';
import type { createCompare, Thing } from '../lib/compare';

export interface Choice extends Thing {
  kind: string;
  /** The picture, for browsers without 3D: its address, its size in millimetres and where the thing stands in it. */
  image?: { src: string; w: number; h: number; left: number; bottom: number };
  href?: string;
}
const times = (n: number) => (n < 1.95 ? `${n.toFixed(1)} times` : n < 9.5 ? `${(Math.round(n * 2) / 2).toString()} times` : `${Math.round(n)} times`);

/** Two models of the visitor's choice, side by side at the same scale. */
export default function Compare({ choices, first }: { choices: Choice[]; first: [string, string] }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const scene = useRef<ReturnType<typeof createCompare>>(undefined);
  const [ids, setIds] = useState(first);
  const [ready, setReady] = useState(false);
  const [flat, setFlat] = useState(false);
  const pair = ids.map((id) => choices.find((c) => c.id === id)!) as [Choice, Choice];

  useEffect(() => {
    const at = new URLSearchParams(location.search);
    setIds((now) => ['a', 'b'].map((key, i) => (choices.some((c) => c.id === at.get(key)) ? at.get(key)! : now[i])) as [string, string]);
    let gone = false;
    import('../lib/compare').then(({ createCompare }) => {
      if (gone) return;
      scene.current = createCompare(canvas.current!);
      setReady(true);
    }).catch(() => setFlat(true));
    return () => ((gone = true), scene.current?.dispose());
  }, []);
  for (const i of [0, 1] as const)
    useEffect(() => {
      if (ready) scene.current!.show(i, pair[i]).catch(() => setFlat(true));
    }, [ready, ids[i]]);

  const choose = (next: [string, string]) => {
    setIds(next);
    history.replaceState(history.state, '', `?a=${next[0]}&b=${next[1]}`);
  };
  const [big, small] = pair[0].mm[1] >= pair[1].mm[1] ? pair : [pair[1], pair[0]];
  const ratio = big.mm[1] / small.mm[1];
  const widest = Math.max(pair[0].mm[0] + pair[1].mm[0], Math.max(pair[0].mm[1], pair[1].mm[1]) * 1.6) * 1.25;
  const kinds = [...new Set(choices.map((c) => c.kind))];
  return (
    <div>
      {flat ? (
        <div className="@container mx-auto flex h-[24rem] items-end justify-center gap-[4%]" style={{ width: `min(100%, ${(22 * widest) / Math.max(pair[0].mm[1], pair[1].mm[1])}rem)` }}>
          {pair.map((c, i) => (c.image ? (
            <div key={i} className="relative" style={{ width: `${(c.mm[0] / widest) * 100}cqw`, height: `${(c.mm[1] / widest) * 100}cqw` }}>
              <img src={c.image.src} alt={c.name} className="absolute max-w-none" style={{ width: `${(c.image.w / widest) * 100}cqw`, left: `${(-c.image.left / widest) * 100}cqw`, bottom: `${(-c.image.bottom / widest) * 100}cqw` }} />
            </div>
          ) : <div key={i} className={`border-2 border-ink ${c.round ? 'rounded-full' : 'rounded-sm'}`} style={{ width: `${(c.mm[0] / widest) * 100}cqw`, height: `${(c.mm[1] / widest) * 100}cqw` }} />))}
        </div>
      ) : (
        <canvas
          ref={canvas}
          role="img"
          tabIndex={0}
          aria-label={`${pair[0].name} next to ${pair[1].name}, at the same scale. Turn them with the arrow keys.`}
          data-cursor="Drag to turn"
          onKeyDown={(e) => {
            const by = { ArrowLeft: -0.3, ArrowRight: 0.3 }[e.key];
            if (by) (e.preventDefault(), scene.current?.turn(by));
          }}
          className="block h-[min(24rem,48svh)] w-full cursor-grab touch-pan-y active:cursor-grabbing lg:h-[min(40rem,calc(100svh-25rem))]"
        />
      )}
      <div className="wrap grid items-end gap-x-6 gap-y-4 pb-10 sm:grid-cols-[1fr_auto_1fr]">
        {([0, 1] as const).map((i) => (
          <label key={i} className={`font-semibold ${i ? 'sm:order-3' : ''}`}>
            {i ? 'And' : 'Compare'}
            <select value={ids[i]} onChange={(e) => choose(i ? [ids[0], e.target.value] : [e.target.value, ids[1]])} className="field font-normal">
              {kinds.map((kind) => <optgroup key={kind} label={kind}>{choices.filter((c) => c.kind === kind).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</optgroup>)}
            </select>
            <span className="mt-2 block font-normal tabular-nums">{pair[i].mm.map(Math.round).join(' × ')} mm</span>
          </label>
        ))}
        <button type="button" className="button button-quiet fill button-small sm:order-2 sm:mb-8" data-magnetic onClick={() => choose([ids[1], ids[0]])}><span data-magnetic-label>Swap</span></button>
        <p className="text-head font-bold sm:order-4 sm:col-span-3" aria-live="polite">
          {ratio < 1.05 ? 'They are about the same height.' : `${big.name} is ${times(ratio)} as tall as ${small.name.replace(/^A(?= )/, 'a')}.`}
        </p>
        <p className="flex flex-wrap gap-x-6 text-lg sm:order-5 sm:col-span-3">
          {pair.map((c) => c.href && <a key={c.id} href={c.href} className="link py-2">Open {c.name}</a>)}
        </p>
      </div>
    </div>
  );
}
