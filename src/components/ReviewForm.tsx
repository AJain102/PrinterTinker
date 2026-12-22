import { useEffect, useState, type FormEvent, type ReactNode } from 'react';

const OTHER = 'other';

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="font-semibold">{label}</span>
      {children}
    </label>
  );
}

export default function ReviewForm({ names, email }: { names: Record<string, string>; email: string }) {
  const [item, setItem] = useState('');
  const [preview, setPreview] = useState<string>();
  const [state, setState] = useState<'idle' | 'sending' | 'sent'>('idle');
  const [error, setError] = useState<string>();

  // Project pages link here as feedback/?item=cable-winder
  useEffect(() => {
    const asked = new URLSearchParams(location.search).get('item');
    if (asked && asked in names) setItem(asked);
  }, []);

  useEffect(() => () => void (preview && URL.revokeObjectURL(preview)), [preview]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const text = (key: string) => String(data.get(key) ?? '').trim();
    if (text('website')) return setState('sent'); // only bots fill in the hidden field
    if (!text('comment')) return setError('Write a few words about it first.');
    setState('sending');
    setError(undefined);
    try {
      const { cleanPhoto, sendReview } = await import('../lib/reviews');
      const photo = await cleanPhoto(data.get('photo') as File).catch(() => {
        throw new Error('That photo could not be opened. Try a JPG or PNG.');
      });
      await sendReview(
        { item: item === OTHER ? text('otherItem') : item, name: text('name'), rating: Number(text('rating')), comment: text('comment') },
        photo,
      ).catch(() => {
        throw new Error(`It did not send. Try again in a minute, or email it to ${email}.`);
      });
      setState('sent');
    } catch (e) {
      setError((e as Error).message);
      setState('idle');
    }
  }

  if (state === 'sent')
    return (
      <div role="status" className="rounded-2xl bg-sky p-8 md:p-12">
        <p className="font-display text-3xl font-semibold">Got it. Thank you.</p>
        <p className="mt-6 max-w-md text-lg">Your photo gets checked first, then it shows up on this page.</p>
      </div>
    );

  return (
    <form onSubmit={submit} className="grid gap-7 rounded-2xl bg-sky p-5 md:p-8">
      <Field label="What did I make you?">
        <select required value={item} onChange={(e) => setItem(e.target.value)} className="field">
          <option value="" disabled>
            Pick one
          </option>
          <option value={OTHER}>Something that isn’t on the site</option>
          {Object.entries(names).map(([slug, name]) => (
            <option key={slug} value={slug}>
              {name}
            </option>
          ))}
        </select>
      </Field>
      {item === OTHER && (
        <Field label="What is it?">
          <input name="otherItem" required maxLength={80} pattern=".*\S.*" className="field" />
        </Field>
      )}

      <div>
        <Field label="A photo of it">
          <input
            name="photo"
            type="file"
            required
            accept="image/jpeg,image/png,image/webp"
            onChange={(e) => setPreview(e.target.files?.[0] && URL.createObjectURL(e.target.files[0]))}
            className="field file:mr-4 file:rounded-full file:bg-ink file:px-4 file:py-2 file:text-paper file:font-semibold"
          />
        </Field>
        {preview && <img src={preview} alt="The photo you picked" className="mt-4 max-h-64 rounded-xl" />}
        <p className="mt-3 text-sm">Just the item, please, no faces. The photo’s location is removed before it is sent.</p>
      </div>

      <fieldset>
        <legend className="font-semibold">How is it holding up, out of 5?</legend>
        <div className="mt-3 flex">
          {[1, 2, 3, 4, 5].map((n) => (
            <label
              key={n}
              className="-ml-px grid size-12 cursor-pointer place-items-center border border-ink bg-paper first:rounded-l-xl last:rounded-r-xl font-semibold first:ml-0 has-checked:bg-ink has-checked:text-paper has-focus-visible:outline-2 has-focus-visible:outline-offset-2"
            >
              <input type="radio" name="rating" value={n} required className="sr-only" />
              {n}
            </label>
          ))}
        </div>
      </fieldset>

      <Field label="How do you use it? What would you change?">
        <textarea name="comment" required maxLength={1000} rows={4} className="field resize-y" />
      </Field>
      <Field label="Your first name">
        <input name="name" required maxLength={40} pattern=".*\S.*" autoComplete="given-name" className="field" />
      </Field>
      <input name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />

      <label className="flex items-start gap-3">
        <input type="checkbox" required className="mt-1 size-5 shrink-0 " />
        <span>My photo, first name and comment can be shown on this website.</span>
      </label>

      {error && (
        <p role="alert" className="rounded-xl bg-ink px-4 py-3 text-paper">
          {error}
        </p>
      )}
      <button disabled={state === 'sending'} className="fill button justify-self-start disabled:opacity-60">
        {state === 'sending' ? 'Sending' : 'Send feedback'}
      </button>
    </form>
  );
}
