-- Already applied to the "portfolio-reviews" project. Kept here as a record.

create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  -- A project slug from src/lib/models.ts, or the visitor's own words for an item that is not on the site.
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

-- At most 30 reviews and 60 photos in any 24 hours, so nobody can fill the free storage. It lives outside "public", so visitors cannot call it.
create schema private;
grant usage on schema private to anon;
create function private.room_for_feedback() returns boolean language sql stable security definer set search_path = '' as $$
  select (select count(*) from public.reviews where created_at > now() - interval '24 hours') < 30
     and (select count(*) from storage.objects where bucket_id = 'review-photos' and created_at > now() - interval '24 hours') < 60;
$$;
revoke all on function private.room_for_feedback() from public;
grant execute on function private.room_for_feedback() to anon;

create policy "Anyone can send a review" on public.reviews for insert to anon with check (approved = false and (select private.room_for_feedback()));
create policy "Anyone can read approved reviews" on public.reviews for select to anon using (approved);

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('review-photos', 'review-photos', false, 3145728, array['image/jpeg']);

create policy "Anyone can send a review photo" on storage.objects for insert to anon
  with check (bucket_id = 'review-photos' and name ~ '^[0-9a-f-]{36}\.jpg$' and (select private.room_for_feedback()));
create policy "Anyone can see photos of approved reviews" on storage.objects for select to anon
  using (bucket_id = 'review-photos' and exists (select 1 from public.reviews r where r.photo = objects.name and r.approved));
