import { useEffect, useRef, useState } from 'react';
import type { TeamProject } from '../lib/team';
import Viewer, { type Poster } from '../viewer/Viewer';

export interface Step {
  /** The system that stays solid while this step is read. */
  system?: string;
  title: string;
  /** What the design had to do. */
  need?: string;
  text: string;
}
interface Props extends Pick<TeamProject, 'name' | 'side' | 'lean' | 'parts' | 'motion'> {
  src: string;
  poster: Poster;
  steps: Step[];
}

/** The model stays in view while the steps scroll past, and the part a step is about stands out. */
export default function CaseStudy({ steps, ...view }: Props) {
  const list = useRef<HTMLOListElement>(null);
  const [at, setAt] = useState(-1);
  useEffect(() => {
    // A step counts as being read while it crosses a line a bit below the middle of the window.
    const line = new IntersectionObserver((entries) => {
      for (const { target, isIntersecting } of entries) {
        const i = [...list.current!.children].indexOf(target);
        setAt((now) => (isIntersecting ? i : now === i ? -1 : now));
      }
    }, { rootMargin: '-62% 0px -37% 0px' });
    for (const item of list.current!.children) line.observe(item);
    return () => line.disconnect();
  }, []);
  return (
    <div className="grid gap-x-14 lg:grid-cols-12">
      <div className="z-10 max-lg:-mx-(--edge) max-lg:bg-white max-lg:px-(--edge) sticky top-(--header) self-start max-lg:[&_.viewer-buttons]:hidden lg:col-span-7 lg:pt-6 lg:pb-10">
        <Viewer {...view} only={steps[at]?.system} names eager fill={0.98} shade={0.24} className="h-[34svh] rounded-lg bg-fog max-lg:-mx-(--edge) max-lg:rounded-none lg:h-[calc(100svh-var(--header)-9rem)] lg:max-h-184" />
      </div>
      <ol ref={list} className="lg:col-span-5 lg:pt-[18svh] lg:pb-[30svh]">
        {steps.map((step, i) => (
          <li key={step.title} className={`border-t-2 py-8 transition-colors duration-200 lg:py-12 ${at === i ? 'border-blue' : 'border-steel'}`}>
            <h2 className="text-head">{step.title}</h2>
            {step.need && <p className="mt-3 max-w-prose rounded-lg bg-mint px-4 py-3 text-lg leading-snug">{step.need}</p>}
            <p className="mt-3 max-w-prose text-lg">{step.text}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}
