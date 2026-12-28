import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, MotionConfig } from 'motion/react';
import { plays } from '../lib/plays';
import Viewer from '../viewer/Viewer';

export interface Card {
  slug: string;
  name: string;
  kind: string;
  line: string;
  href: string;
  printed: boolean;
  size?: string;
  /** The longest side in millimetres, for sorting. */
  span: number;
  image: { src: string; small: string; set?: string; w: number; h: number };
  glb?: string;
  lean?: number;
  parts?: number;
  moves?: boolean;
}
const sorts = {
  printed: ['Printed first', () => 0],
  name: ['Name', (a: Card, b: Card) => a.name.localeCompare(b.name)],
  small: ['Smallest first', (a: Card, b: Card) => a.span - b.span],
  large: ['Largest first', (a: Card, b: Card) => b.span - a.span],
} as const;
type Sort = keyof typeof sorts;
const PRINTED = 'Printed, with photos';
/** How many of each kind the full list starts with: two rows on a wide screen. */
const SHOWN = 8;

/** Every model, with a stage beside the list that shows the one you point at in 3D. */
export default function Library({ cards, kinds }: { cards: Card[]; kinds: readonly string[] }) {
  const [kind, setKind] = useState('');
  const [text, setText] = useState('');
  const [sort, setSort] = useState<Sort>('printed');
  const [shown, setShown] = useState(cards[0]);
  const [wide, setWide] = useState(false);
  const dwell = useRef(0);

  // The address keeps the choice, so coming back from a model or sharing the link lands on the same list.
  useEffect(() => {
    const at = new URLSearchParams(location.search);
    setKind(at.get('kind') ?? '');
    setText(at.get('find') ?? '');
    const query = matchMedia('(min-width: 1024px) and (hover: hover)');
    const tell = () => setWide(query.matches);
    tell();
    query.addEventListener('change', tell);
    return () => query.removeEventListener('change', tell);
  }, []);
  const remember = (next: { kind?: string; find?: string }) => {
    const at = new URLSearchParams(Object.entries({ kind, find: text, ...next }).filter(([, value]) => value));
    history.replaceState(history.state, '', at.size ? `?${at}` : location.pathname);
  };

  const words = useDeferredValue(text).toLowerCase().split(/\s+/).filter(Boolean);
  const search = words.join(' ');
  const found = useMemo(() => {
    const list = cards.filter((card) => {
      const about = `${card.name} ${card.kind} ${card.line}`.toLowerCase();
      return (!kind || (kind === PRINTED ? card.printed : card.kind === kind)) && search.split(' ').every((word) => about.includes(word));
    });
    return list.sort(sorts[sort][1]);
  }, [cards, kind, search, sort]);

  // Without a search or a choice the page is a table of contents: a few of every kind, and a button for the rest.
  const groups = kind || search || sort !== 'printed' ? [] : [PRINTED, ...kinds].map((name) => ({ name, all: cards.filter((c) => (name === PRINTED ? c.printed : c.kind === name && !c.printed)) })).filter(({ all }) => all.length);
  const choose = (value: string) => (setKind(value), remember({ kind: value }));

  const point = (card: Card) => {
    clearTimeout(dwell.current);
    if (card.glb) dwell.current = window.setTimeout(() => setShown(card), 140);
  };
  const options: [value: string, label: string, count: number][] = [['', 'All', cards.length], [PRINTED, PRINTED, cards.filter((c) => c.printed).length], ...kinds.map((k) => [k, k, cards.filter((c) => c.kind === k).length] as [string, string, number])];

  const list = 'mt-3 grid grid-cols-2 gap-x-3 gap-y-7 sm:grid-cols-3 sm:gap-x-5 xl:grid-cols-4';
  const tile = (card: Card, eager: boolean) => (
    <a href={card.href} onPointerEnter={() => point(card)} onPointerLeave={() => clearTimeout(dwell.current)} onFocus={() => point(card)} className="group block">
      <span data-tilt className={`block aspect-square rounded-lg p-[9%] transition-colors duration-150 ${wide && shown === card ? 'bg-steel' : 'bg-fog'}`}>
        <img
          data-lift
          data-model={card.slug}
          src={card.image.small}
          srcSet={card.image.set}
          sizes="(min-width: 1280px) 14vw, (min-width: 1024px) 18vw, (min-width: 640px) 28vw, 42vw"
          width={card.image.w}
          height={card.image.h}
          alt=""
          loading={eager ? 'eager' : 'lazy'}
          className="size-full object-contain"
        />
      </span>
      <span className="mt-2.5 block leading-tight font-semibold underline-offset-4 group-hover:underline">{card.name}</span>
      {card.size && <span className="mt-0.5 block text-[0.9375rem] text-slate">{card.size}</span>}
    </a>
  );

  return (
    <MotionConfig reducedMotion="user" transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}>
      <div className="grid grid-cols-1 gap-x-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <div className="hidden lg:block">
          <div className="sticky top-[calc(var(--header)+0.5rem)] h-[min(46rem,calc(100svh-var(--header)-2rem))]">
            {wide && (
              <Viewer
                key="stage"
                name={shown.name}
                src={shown.glb!}
                poster={shown.image}
                lean={shown.lean}
                parts={shown.parts}
                motion={shown.moves ? plays : undefined}
                className="h-[min(30rem,calc(100svh-22rem))] rounded-lg bg-fog"
              >
                <a href={shown.href} className="link ml-auto py-2.5">Open {shown.name}</a>
              </Viewer>
            )}
            <p className="mt-4 text-head font-bold [font-stretch:116%]">{shown.name}</p>
            <p className="mt-1 max-w-md text-lg">{shown.line}</p>
          </div>
        </div>
        <div>
          <div className="flex flex-wrap items-end gap-x-6 gap-y-4">
            <label className="min-w-48 flex-1 font-semibold">
              Search
              <input type="search" value={text} onChange={(e) => (setText(e.target.value), remember({ find: e.target.value }))} className="field font-normal" />
            </label>
            <label className="font-semibold">
              Sort
              <select value={sort} onChange={(e) => setSort(e.target.value as Sort)} className="field w-44 font-normal">
                {Object.entries(sorts).map(([key, [label]]) => <option key={key} value={key}>{label}</option>)}
              </select>
            </label>
          </div>
          <div role="group" aria-label="Kind of model" className="mt-5 flex gap-2 max-lg:-mx-(--edge) max-lg:overflow-x-auto max-lg:px-(--edge) max-lg:pb-2 lg:flex-wrap">
            {options.map(([value, label, count]) => (
              <button key={value} type="button" aria-pressed={kind === value} onClick={() => choose(value)} className="min-h-11 shrink-0 rounded-lg bg-fog px-3.5 font-medium transition-colors duration-150 hover:bg-steel aria-pressed:bg-ink aria-pressed:text-white">
                {label} <span className="tabular-nums opacity-75">{count}</span>
              </button>
            ))}
          </div>
          <p className="mt-5" role="status">{found.length} {found.length === 1 ? 'model' : 'models'}</p>
          {!found.length && (
            <p className="mt-6 text-lg">
              Nothing matches “{text}”. <button type="button" className="link" onClick={() => (setText(''), setKind(''), history.replaceState(history.state, '', location.pathname))}>Show all {cards.length} models</button>
            </p>
          )}
          {groups.map(({ name, all }, g) => (
            <section key={name} aria-label={name} className="mt-8 border-t border-steel pt-6 first-of-type:mt-4 first-of-type:border-0 first-of-type:pt-0">
              <div className="flex flex-wrap items-baseline justify-between gap-x-6">
                <h2 className="text-head">{name}</h2>
                {all.length > SHOWN && name !== PRINTED && <button type="button" className="link min-h-11" onClick={() => choose(name)}>Show all {cards.filter((c) => c.kind === name).length}</button>}
              </div>
              <motion.ul className={list} initial="out" whileInView="in" viewport={{ once: true, amount: 0.15 }} transition={{ staggerChildren: 0.045 }}>
                {all.slice(0, name === PRINTED ? undefined : SHOWN).map((card, i) => (
                  <motion.li key={card.slug} variants={{ out: { y: 28 }, in: { y: 0 } }}>{tile(card, !g && i < 8)}</motion.li>
                ))}
              </motion.ul>
            </section>
          ))}
          {!groups.length && (
            <ul className={list}>
              <AnimatePresence mode="popLayout" initial={false}>
                {found.map((card, i) => (
                  <motion.li key={card.slug} layout="position" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }}>{tile(card, i < 8)}</motion.li>
                ))}
              </AnimatePresence>
            </ul>
          )}
        </div>
      </div>
    </MotionConfig>
  );
}
