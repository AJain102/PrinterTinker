import { useEffect, useState } from 'react';
import type { Review } from '../lib/reviews';

/** Every approved review. */
export default function ReviewWall({ names }: { names: Record<string, string> }) {
  const [reviews, setReviews] = useState<Review[] | 'failed'>();

  useEffect(() => {
    import('../lib/reviews')
      .then(({ getReviews }) => getReviews())
      .then(setReviews, () => setReviews('failed'));
  }, []);

  // Nothing to show yet, so no empty heading either.
  if (!reviews?.length) return null;
  if (reviews === 'failed') return <p className="max-w-md text-lg">The feedback did not load. Refresh the page to try again.</p>;

  return (
    <section>
    <h2 className="mb-6 text-head">What people say</h2>
    <ul className="columns-1 gap-6 sm:columns-2">
      {reviews.map((r) => (
        <li key={r.id} className="mb-6 break-inside-avoid overflow-hidden rounded-lg bg-fog">
          {r.photoUrl && <img src={r.photoUrl} alt={`Photo from ${r.name}`} loading="lazy" className="w-full" />}
          <div className="p-5">
            <p className="text-lg leading-snug [overflow-wrap:anywhere]">{r.comment}</p>
            <p className="mt-4 flex justify-between gap-4">
              <span>
                {r.name}, {names[r.item] ?? r.item}
              </span>
              <span className="shrink-0">{r.rating} / 5</span>
            </p>
          </div>
        </li>
      ))}
    </ul>
    </section>
  );
}
