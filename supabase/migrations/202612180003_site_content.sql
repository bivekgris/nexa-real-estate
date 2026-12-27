create table public.home_banner (
  id smallint primary key default 1 check (id = 1),
  eyebrow text not null check (char_length(btrim(eyebrow)) between 1 and 60),
  headline text not null check (char_length(btrim(headline)) between 1 and 100),
  accent text not null check (char_length(accent) <= 80),
  description text not null check (char_length(btrim(description)) between 1 and 260),
  media_type text not null check (media_type in ('image', 'video')),
  media_source text not null check (
    char_length(media_source) <= 2048 and media_source ~ '^(https://[^[:space:]]+|nexa-media/banner/[a-f0-9-]+[.](jpg|png|webp|mp4)|/hero/home-interior[.](webp|mp4))$'
  ),
  poster_source text not null default '' check (
    char_length(poster_source) <= 2048 and poster_source ~ '^(https://[^[:space:]]+|nexa-media/banner/[a-f0-9-]+[.](jpg|png|webp)|/hero/home-interior[.]webp)?$'
  ),
  updated_at timestamptz not null default now()
);

insert into public.home_banner (eyebrow, headline, accent, description, media_type, media_source, poster_source)
values ('Adelaide real estate', 'Find your place', 'in Adelaide.',
  'Browse homes for sale and rent across Adelaide, from the city to the coast.',
  'video', '/hero/home-interior.mp4', '/hero/home-interior.webp');

create table public.site_pages (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (char_length(slug) <= 80 and slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title text not null check (char_length(btrim(title)) between 1 and 120),
  summary text not null default '' check (char_length(summary) <= 350),
  body text not null check (char_length(btrim(body)) between 1 and 30000),
  published boolean not null default false,
  updated_at timestamptz not null default now()
);

create table public.site_menu_items (
  id uuid primary key default gen_random_uuid(),
  label text not null check (char_length(btrim(label)) between 1 and 45),
  placement text not null check (placement in ('header', 'footer')),
  position smallint not null check (position between 0 and 9999),
  highlighted boolean not null default false check (not highlighted or placement = 'header'),
  visible boolean not null default true,
  page_id uuid references public.site_pages (id) on delete restrict,
  href text check (href is null or (
    char_length(href) <= 2048 and strpos(href, chr(92)) = 0 and href !~ '[[:cntrl:][:space:]]'
    and href ~ '^(/($|[^/])|https://[^/])'
  )),
  updated_at timestamptz not null default now(),
  check ((page_id is null) <> (href is null))
);

insert into public.site_menu_items (placement, position, label, href, highlighted) values
  ('header', 10, 'Buy', '/?type=buy#listings', false),
  ('header', 20, 'Rent', '/?type=rent#listings', false),
  ('header', 30, 'Services', '/#services', false),
  ('header', 40, 'About', '/#about', false),
  ('header', 50, 'Contact', '/contact', false),
  ('header', 60, 'Find a home', '/#search', true),
  ('footer', 10, 'Property guides', '/#guides', false),
  ('footer', 20, 'Appraisals', '/appraisal', false),
  ('footer', 30, 'Contact us', '/contact', false);

create index site_menu_order on public.site_menu_items (placement, position, id);
create index site_menu_page on public.site_menu_items (page_id) where page_id is not null;

create trigger home_banner_update_timestamp before update on public.home_banner
  for each row execute function public.nexa_set_listing_updated_at();
create trigger site_page_update_timestamp before update on public.site_pages
  for each row execute function public.nexa_set_listing_updated_at();
create trigger site_menu_update_timestamp before update on public.site_menu_items
  for each row execute function public.nexa_set_listing_updated_at();

alter table public.listings drop constraint listings_image_url_check;
alter table public.listings add constraint listings_image_url_check check (
  char_length(image_url) <= 2048 and image_url ~ '^(https://[^[:space:]]+|nexa-media/listings/[a-f0-9-]+[.](jpg|png|webp))?$'
);

alter table public.home_banner enable row level security;
alter table public.site_pages enable row level security;
alter table public.site_menu_items enable row level security;

create policy "Visitors can read the homepage banner" on public.home_banner
  for select to anon, authenticated using (true);
create policy "Admins can update the homepage banner" on public.home_banner
  for update to authenticated using ((select public.nexa_staff_role()) = 'admin')
  with check ((select public.nexa_staff_role()) = 'admin');

create policy "Visitors can read published pages" on public.site_pages
  for select to anon, authenticated using (published);
create policy "Admins can manage pages" on public.site_pages
  for all to authenticated using ((select public.nexa_staff_role()) = 'admin')
  with check ((select public.nexa_staff_role()) = 'admin');

create policy "Visitors can read visible navigation" on public.site_menu_items
  for select to anon, authenticated using (visible and (
    page_id is null or exists (select 1 from public.site_pages where id = site_menu_items.page_id and published)
  ));
create policy "Admins can manage navigation" on public.site_menu_items
  for all to authenticated using ((select public.nexa_staff_role()) = 'admin')
  with check ((select public.nexa_staff_role()) = 'admin');
