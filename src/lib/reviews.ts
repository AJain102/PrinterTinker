import { supabaseKey, supabaseUrl } from './site';

/** Asks the database or the photo store, as a visitor who is not signed in. */
async function ask(path: string, { json, ...init }: RequestInit & { json?: unknown } = {}) {
  const answer = await fetch(`${supabaseUrl}/${path}`, {
    ...init,
    ...(json !== undefined && { method: 'POST', body: JSON.stringify(json) }),
    headers: { apikey: supabaseKey, ...(json !== undefined && { 'content-type': 'application/json' }), ...init.headers },
  });
  if (!answer.ok) throw new Error(`${answer.status} ${path}`);
  return answer;
}

export interface Review {
  id: string;
  item: string;
  name: string;
  rating: number;
  comment: string;
  photoUrl?: string;
}

/** Approved reviews, newest first. */
export async function getReviews(): Promise<Review[]> {
  // shortcut: shows the latest 60, add paging when there are more
  const rows: (Review & { photo: string })[] = await (await ask('rest/v1/reviews?select=id,item,name,rating,comment,photo&order=created_at.desc&limit=60')).json();
  if (!rows.length) return [];
  const signed: { signedURL: string | null }[] = await (await ask('storage/v1/object/sign/review-photos', { json: { expiresIn: 3600, paths: rows.map((r) => r.photo) } })).json();
  return rows.map((r, i) => ({ ...r, photoUrl: signed[i].signedURL ? `${supabaseUrl}/storage/v1${signed[i].signedURL}` : undefined }));
}

/** Shrinks the photo and redraws it, which also drops the GPS location phones store in it. */
export async function cleanPhoto(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const context = canvas.getContext('2d')!;
  context.fillStyle = '#fff';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('Could not read the photo'))), 'image/jpeg', 0.82),
  );
}

/** Stores a photo and returns its name. */
export async function sendPhoto(photo: Blob) {
  const name = `${crypto.randomUUID()}.jpg`;
  await ask(`storage/v1/object/review-photos/${name}`, { method: 'POST', body: photo, headers: { 'content-type': 'image/jpeg' } });
  return name;
}

export async function sendReview(review: { item: string; name: string; rating: number; comment: string; photo: string }) {
  await ask('rest/v1/reviews', { json: review, headers: { prefer: 'return=minimal' } });
}
