import { useEffect, useState } from 'react';
import { plays } from '../lib/plays';
import Viewer from '../viewer/Viewer';
import type { Card } from './Library';

type Pick = Card & { why: string };

/** One model, chosen by the month on the visitor's calendar. */
export default function Month({ picks }: { picks: Pick[] }) {
  const [month, setMonth] = useState<number>();
  useEffect(() => setMonth(new Date().getMonth()), []);
  const pick = month === undefined ? undefined : picks[month];
  return (
    <div className="wrap grid min-h-[46rem] items-center gap-x-14 gap-y-6 py-12 lg:min-h-[42rem] lg:grid-cols-12 lg:py-16">
      {pick && (
        <>
          <div className="lg:col-span-7">
            <Viewer name={pick.name} src={pick.glb!} poster={pick.image} lean={pick.lean} parts={pick.parts} motion={pick.moves ? plays : undefined} assemble className="h-[min(26rem,56svh)] lg:h-[34rem]" />
          </div>
          <div className="max-lg:order-first lg:col-span-5">
            <h2 className="text-title">{new Date(2027, month!).toLocaleString('en-US', { month: 'long' })}’s model</h2>
            <p className="mt-6 text-head font-bold [font-stretch:112%]">{pick.name}</p>
            <p className="mt-2 max-w-md text-lead">{pick.why} {pick.line}</p>
            <p className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2">
              <a href={pick.href} className="button fill" data-magnetic><span data-magnetic-label>Open it</span></a>
              <span>A new one comes on the first of every month.</span>
            </p>
          </div>
        </>
      )}
    </div>
  );
}
