import { useState } from 'react';
import { lean, linkage, notches } from '../lib/ratchet';
import Viewer from '../viewer/Viewer';

const steps = Array.from({ length: notches }, (_, i) => i);
const words = ['first', 'second', 'third', 'fourth', 'fifth', 'last'];

/** Phone stand V2 with its strut in the notch that is chosen. */
export default function Ratchet({ src }: { src: string }) {
  const [step, setStep] = useState(1);
  return (
    <div>
      <Viewer name="Phone stand V2" src={src} side={24} lean={13} parts={1} fill={0.94} linkage={linkage(step)} className="h-[min(26rem,56svh)] lg:h-[min(38rem,calc(100svh-15rem))]" />
      <div className="mt-2 flex flex-wrap items-center gap-x-8 gap-y-3">
        <p className="min-w-60 text-lead" aria-live="polite"><strong className="text-title font-bold tabular-nums [font-stretch:116%]">{lean(step)}°</strong> in the {words[step]} notch</p>
        <div role="group" aria-label="Angle" className="grid grid-cols-6 gap-1.5 max-sm:w-full sm:gap-2">
          {steps.map((i) => (
            <button key={i} type="button" aria-pressed={step === i} onClick={() => setStep(i)} className="min-h-11 rounded-lg bg-white px-1 sm:px-3.5 font-semibold tabular-nums transition-colors duration-150 hover:bg-steel aria-pressed:bg-ink aria-pressed:text-white">{lean(i)}°</button>
          ))}
        </div>
      </div>
    </div>
  );
}
