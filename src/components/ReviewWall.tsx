import { useEffect, useState } from 'react';
import type { Review } from '../lib/reviews';

/** Approved reviews for one item, or for everything when `item` is left out. */
export default function ReviewWall({ item, names }: { item?: string; names: Record<string, string> }) {
  const [reviews, setReviews] = useState<Review[] | 'failed'>();

  useEffect(() => {
    import('../lib/reviews')
      .then(({ getReviews }) => getReviews(item))
      .then(setReviews, () => setReviews('failed'));
  }, [item]);

  if (!reviews) return <p className="label">Loading feedback</p>;
  if (reviews === 'failed') return <p className="max-w-md text-lg">The feedback did not load. Refresh the page to try again.</p>;
  if (!reviews.length)
    return <p className="max-w-md text-lg">Nobody has sent a photo {item ? 'of this one ' : ''}yet. Yours would be the first.</p>;

  return (
    <ul className="columns-1 gap-6 sm:columns-2 lg:columns-3">
      {reviews.map((r) => (
        <li key={r.id} className="mb-6 break-inside-avoid border border-ink">
          {r.photoUrl && <img src={r.photoUrl} alt={`Photo from ${r.name}`} loading="lazy" className="w-full" />}
          <div className="p-5">
            <p className="text-lg leading-snug [overflow-wrap:anywhere]">{r.comment}</p>
            <p className="label mt-5 flex justify-between gap-4">
              <span>
                {r.name}, {names[r.item] ?? r.item}
              </span>
              <span className="shrink-0">{r.rating} / 5</span>
            </p>
          </div>
        </li>
      ))}
    </ul>
  );
}
