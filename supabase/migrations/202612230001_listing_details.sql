create table public.agent_profiles (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid unique references auth.users (id) on delete set null,
  name text not null check (char_length(btrim(name)) between 1 and 120),
  job_title text not null default '' check (char_length(job_title) <= 100),
  email text not null default '' check (email = '' or (char_length(email) <= 200 and email ~ '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$')),
  phone text not null default '' check (phone = '' or (phone ~ '^[+]?[(0-9][0-9 ().-]{6,29}$' and char_length(regexp_replace(phone, '[^0-9]', '', 'g')) between 7 and 15)),
  bio text not null default '' check (char_length(bio) <= 700),
  photo_url text not null default '' check (char_length(photo_url) <= 2048 and photo_url ~ '^(https://[^[:space:]]+|nexa-media/agents/[a-f0-9-]+[.](jpg|png|webp))?$'),
  published boolean not null default false,
  updated_at timestamptz not null default now(),
  check (phone <> '' or email <> '')
);

create trigger agent_profile_update_timestamp before update on public.agent_profiles
  for each row execute function public.nexa_set_listing_updated_at();

create function public.nexa_valid_listing_media(items text[], media_pattern text, max_files integer)
returns boolean language sql immutable set search_path = ''
as $$
  select cardinality(items) <= max_files and not exists (
    select 1 from unnest(items) as media(source)
    where source is null or char_length(source) > 2048 or source !~ media_pattern
  );
$$;

revoke all on function public.nexa_valid_listing_media(text[], text, integer) from public, anon, authenticated;
grant execute on function public.nexa_valid_listing_media(text[], text, integer) to authenticated, service_role;

alter table public.listings
  add column agent_id uuid references public.agent_profiles (id) on delete set null,
  add column headline text not null default '' check (char_length(headline) <= 120),
  add column land_area_sqm integer check (land_area_sqm between 1 and 100000000),
  add column calculator_price integer check (calculator_price between 1 and 100000000),
  add column gallery_urls text[] not null default '{}' check (public.nexa_valid_listing_media(gallery_urls, '^(https://[^[:space:]]+|nexa-media/listings/[a-f0-9-]+[.](jpg|png|webp))$', 10)),
  add column floor_plan_urls text[] not null default '{}' check (public.nexa_valid_listing_media(floor_plan_urls, '^(https://[^[:space:]]+|nexa-media/floor-plans/[a-f0-9-]+[.](jpg|png|webp|pdf))$', 4));

create index listing_agent on public.listings (agent_id) where agent_id is not null;

alter table public.agent_profiles enable row level security;
create policy "Staff can read published agent profiles and their own profile" on public.agent_profiles
  for select to authenticated using (
    (select public.nexa_staff_role()) = 'admin' or (
      (select public.nexa_staff_role()) = 'editor' and (published or owner_id = (select auth.uid()))
    )
  );
create policy "Editors can create their own agent profile" on public.agent_profiles
  for insert to authenticated with check ((select public.nexa_staff_role()) = 'editor' and owner_id = (select auth.uid()));
create policy "Editors can update their own agent profile" on public.agent_profiles
  for update to authenticated using ((select public.nexa_staff_role()) = 'editor' and owner_id = (select auth.uid()))
  with check ((select public.nexa_staff_role()) = 'editor' and owner_id = (select auth.uid()));
create policy "Admins can manage agent profiles" on public.agent_profiles
  for all to authenticated using ((select public.nexa_staff_role()) = 'admin')
  with check ((select public.nexa_staff_role()) = 'admin');

create function public.nexa_listing_agent(listing_id uuid)
returns table (name text, job_title text, email text, phone text, bio text, photo_url text)
language sql stable security definer set search_path = ''
as $$
  select a.name, a.job_title, a.email, a.phone, a.bio, a.photo_url
  from public.listings l join public.agent_profiles a on a.id = l.agent_id
  where l.id = listing_id and l.published and a.published;
$$;

revoke all on function public.nexa_listing_agent(uuid) from public, anon, authenticated;
grant execute on function public.nexa_listing_agent(uuid) to anon, authenticated;

update storage.buckets set allowed_mime_types = array_append(allowed_mime_types, 'application/pdf')
where id = 'nexa-media' and not ('application/pdf' = any(allowed_mime_types));

create policy "Staff can upload agent photos and floor plans" on storage.objects
  for insert to authenticated with check (
    bucket_id = 'nexa-media' and (select public.nexa_staff_role()) in ('admin', 'editor') and (
      name ~ '^agents/[a-f0-9-]+[.](jpg|png|webp)$' or name ~ '^floor-plans/[a-f0-9-]+[.](jpg|png|webp|pdf)$'
    )
  );
