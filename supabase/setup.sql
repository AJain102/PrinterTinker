-- Already applied to the "portfolio-reviews" project. Kept here as a record.

create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  -- A project slug from src/lib/projects.ts, or the visitor's own words for an item that is not on the site.
  item text not null check (length(trim(item)) between 1 and 80),
  name text not null check (length(trim(name)) between 1 and 40),
  rating smallint not null check (rating between 1 and 5),
  comment text not null check (length(trim(comment)) between 1 and 1000),
  photo text not null unique check (photo ~ '^[0-9a-f-]{36}\.jpg$'),
  -- Nothing shows on the site until this is switched to true in the Supabase table editor.
  approved boolean not null default false
);

alter table public.reviews enable row level security;

-- Visitors can send these columns and nothing else, so nobody can approve their own review.
revoke all on public.reviews from anon, authenticated;
grant insert (item, name, rating, comment, photo) on public.reviews to anon;
grant select on public.reviews to anon;

create policy "Anyone can send a review" on public.reviews for insert to anon with check (approved = false);
create policy "Anyone can read approved reviews" on public.reviews for select to anon using (approved);

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('review-photos', 'review-photos', false, 3145728, array['image/jpeg']);

create policy "Anyone can send a review photo" on storage.objects for insert to anon
  with check (bucket_id = 'review-photos' and name ~ '^[0-9a-f-]{36}\.jpg$');
create policy "Anyone can see photos of approved reviews" on storage.objects for select to anon
  using (bucket_id = 'review-photos' and exists (select 1 from public.reviews r where r.photo = objects.name and r.approved));
