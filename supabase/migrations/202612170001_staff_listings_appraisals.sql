create table public.listings (
  id uuid primary key default gen_random_uuid(),
  address text not null check (char_length(btrim(address)) between 1 and 200),
  suburb text not null check (char_length(btrim(suburb)) between 1 and 80),
  type text not null check (type in ('buy', 'rent')),
  category text not null check (category in ('House', 'Apartment')),
  price text not null check (char_length(btrim(price)) between 1 and 60),
  description text not null check (char_length(btrim(description)) between 1 and 5000),
  bedrooms smallint not null check (bedrooms between 0 and 30),
  bathrooms smallint not null check (bathrooms between 0 and 30),
  car_spaces smallint not null check (car_spaces between 0 and 30),
  image_url text not null default '' check (
    image_url = '' or (char_length(image_url) <= 2048 and image_url ~ '^https://[^[:space:]]+$')
  ),
  published boolean not null default false,
  listed_on date not null default current_date,
  updated_at timestamptz not null default now()
);

create index listings_latest on public.listings (listed_on desc, id);

create table public.appraisals (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('sale', 'rental')),
  property_location text not null check (char_length(btrim(property_location)) between 1 and 200),
  requester_name text not null check (char_length(btrim(requester_name)) between 1 and 120),
  email text not null check (
    char_length(email) <= 200 and email ~ '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$'
  ),
  notes text not null default '' check (char_length(notes) <= 1000),
  status text not null default 'new' check (status in ('new', 'contacted', 'closed')),
  created_at timestamptz not null default now()
);

create index appraisals_latest on public.appraisals (created_at desc, id);

-- Auth app metadata is set by the trusted administrator API. User metadata is ignored.
create function public.nexa_staff_role()
returns text
language sql
stable security definer
set search_path = ''
as $$
  select raw_app_meta_data ->> 'nexa_role'
  from auth.users
  where id = (select auth.uid())
    and raw_app_meta_data ->> 'nexa_role' in ('admin', 'editor');
$$;

revoke all on function public.nexa_staff_role() from public, anon, authenticated;
grant execute on function public.nexa_staff_role() to authenticated;

create function public.nexa_set_listing_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = clock_timestamp();
  return new;
end;
$$;

revoke all on function public.nexa_set_listing_updated_at() from public, anon, authenticated;

create trigger listing_update_timestamp before update on public.listings
  for each row execute function public.nexa_set_listing_updated_at();

alter table public.listings enable row level security;
alter table public.appraisals enable row level security;
create policy "Everyone can read published listings" on public.listings
  for select to anon, authenticated using (published);

create policy "Staff can manage listings" on public.listings
  for all to authenticated
  using ((select public.nexa_staff_role()) in ('admin', 'editor'))
  with check ((select public.nexa_staff_role()) in ('admin', 'editor'));

create policy "Visitors can request an appraisal" on public.appraisals
  for insert to anon, authenticated with check (status = 'new');

create policy "Staff can read appraisals" on public.appraisals
  for select to authenticated using ((select public.nexa_staff_role()) in ('admin', 'editor'));

create policy "Admins can update appraisals" on public.appraisals
  for update to authenticated
  using ((select public.nexa_staff_role()) = 'admin')
  with check ((select public.nexa_staff_role()) = 'admin');

create policy "Admins can delete appraisals" on public.appraisals
  for delete to authenticated using ((select public.nexa_staff_role()) = 'admin');
