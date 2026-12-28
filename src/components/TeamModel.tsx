import { useState } from 'react';
import type { System, TeamProject } from '../lib/team';
import Viewer, { type Poster } from '../viewer/Viewer';

interface Props extends Pick<TeamProject, 'name' | 'side' | 'lean' | 'parts' | 'motion'> {
  src: string;
  poster: Poster;
  systems: System[];
}

/** A team model on a large stage. Choosing one of its systems turns the rest into a ghost. */
export default function TeamModel({ systems, name, ...view }: Props) {
  const [only, setOnly] = useState<string>();
  return (
    <div className="grid items-start gap-x-10 gap-y-8 lg:grid-cols-[minmax(0,1fr)_21rem]">
      <Viewer {...view} name={name} only={only} names eager assemble fill={1} shade={0.24} className="-mx-(--edge) h-[min(26rem,58svh)] lg:mr-0 lg:h-[min(44rem,calc(100svh-17.5rem))]" />
      <div role="group" aria-label={`Systems of the ${name}`} className="divide-y divide-ink/30 border-y border-ink/30">
        {systems.map((system) => {
          const on = only === system.name;
          return (
            <button key={system.name} type="button" aria-pressed={on} onClick={() => setOnly(on ? undefined : system.name)} className="group block w-full py-3 text-left">
              <span className="flex min-h-7 items-center justify-between gap-4 text-xl font-bold underline-offset-4 [font-stretch:112%] group-hover:underline">
                {system.name}
                <span aria-hidden="true" className={`size-3.5 border-2 border-ink ${on ? 'bg-ink' : ''}`} />
              </span>
              <span className="mt-1 block leading-snug">{system.text}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
