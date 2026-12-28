const filaments = [
  { name: 'White', color: '#f3f2ec' },
  { name: 'Gray', color: '#9ba3aa' },
  { name: 'Black', color: '#33393f' },
  { name: 'Red', color: '#c93b35' },
  { name: 'Orange', color: '#e8743b' },
  { name: 'Pink', color: '#e58aa8' },
  { name: 'Purple', color: '#7a5aa8' },
  { name: 'Blue', color: '#2f6fc4' },
  { name: 'Light blue', color: '#9cc9e6' },
  { name: 'Teal', color: '#2f9a94' },
  { name: 'Green', color: '#3d8c5c' },
  { name: 'Brown', color: '#8a5d42' },
];
const places = ['Main color', 'Second color', 'Third color', 'Fourth color', 'Fifth color'];

interface Props {
  own: string[];
  chosen: Record<string, string>;
  which: string;
  onWhich(own: string): void;
  onChoose(chosen: Record<string, string>): void;
}

/** A shelf of spools. The model is printed again in the one that is picked. */
export default function Filaments({ own, chosen, which, onWhich, onChoose }: Props) {
  const now = chosen[which];
  const surprise = () => {
    const left = filaments.filter(({ color }) => !Object.values(chosen).includes(color));
    onChoose(Object.fromEntries(own.map((color) => [color, left.splice(Math.floor(Math.random() * left.length), 1)[0].color])));
  };
  return (
    <div role="group" aria-labelledby="filament" className="mt-4 border-t border-steel pt-3">
      <div className="flex min-h-11 flex-wrap items-center gap-x-5">
        <h2 id="filament" className="mr-auto text-xl">
          Print it in {filaments.find(({ color }) => color === now)?.name.toLowerCase() ?? 'another color'}
        </h2>
        <button type="button" className="link min-h-11" onClick={surprise}>Random</button>
        {Object.keys(chosen).length > 0 && <button type="button" className="link min-h-11" onClick={() => onChoose({})}>Original</button>}
      </div>
      {own.length > 1 && (
        <div role="group" aria-label="Part to change. You can also click it on the model." className="mb-2 flex flex-wrap gap-x-5">
          {own.map((color, i) => (
            <button key={color} type="button" aria-pressed={which === color} onClick={() => onWhich(color)} className="group flex min-h-11 items-center gap-2">
              <span className="size-4 rounded-full border border-ink/40" style={{ background: chosen[color] ?? color }} />
              <span className="border-b-2 border-transparent group-hover:border-steel group-aria-pressed:border-blue group-aria-pressed:font-semibold">{places[i]}</span>
            </button>
          ))}
        </div>
      )}
      <div className="-mx-1 grid grid-cols-6 justify-items-center sm:flex sm:flex-wrap">
        {filaments.map(({ name, color }) => (
          <button key={color} type="button" aria-label={name} title={name} aria-pressed={now === color} onClick={() => onChoose({ ...chosen, [which]: color })} className="group grid size-13 place-items-center rounded-full">
            <span className="spool" style={{ color }} />
          </button>
        ))}
      </div>
    </div>
  );
}
