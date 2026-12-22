import { createClient } from '@supabase/supabase-js';
import { supabaseKey, supabaseUrl } from './site';

const supabase = createClient(supabaseUrl, supabaseKey, { auth: { persistSession: false } });
const photos = supabase.storage.from('review-photos');

export interface Review {
  id: string;
  item: string;
  name: string;
  rating: number;
  comment: string;
  photoUrl?: string;
}

/** Approved reviews, newest first. */
export async function getReviews(item?: string): Promise<Review[]> {
  // shortcut: shows the latest 60, add paging when there are more
  let query = supabase.from('reviews').select('id,item,name,rating,comment,photo').order('created_at', { ascending: false }).limit(60);
  if (item) query = query.eq('item', item);
  const { data, error } = await query;
  if (error) throw error;
  if (!data.length) return [];
  const { data: signed, error: signError } = await photos.createSignedUrls(data.map((r) => r.photo), 3600);
  if (signError) throw signError;
  return data.map((r, i) => ({ ...r, photoUrl: signed[i].signedUrl || undefined }));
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

export async function sendReview(review: { item: string; name: string; rating: number; comment: string }, photo: Blob) {
  const path = `${crypto.randomUUID()}.jpg`;
  const upload = await photos.upload(path, photo, { contentType: 'image/jpeg' });
  if (upload.error) throw upload.error;
  const { error } = await supabase.from('reviews').insert({ ...review, photo: path });
  if (error) throw error;
}
