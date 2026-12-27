insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('nexa-photos', 'nexa-photos', true, 786432, array['image/webp']);

create policy "Staff can upload optimised NEXA photos" on storage.objects
  for insert to authenticated with check (
    bucket_id = 'nexa-photos' and (
      (name ~ '^(listings|agents|floor-plans)/[0-9a-f-]+/(full|preview)[.]webp$' and (select public.nexa_staff_role()) in ('admin', 'editor'))
      or (name ~ '^banner/[0-9a-f-]+/(full|preview)[.]webp$' and (select public.nexa_staff_role()) = 'admin')
    )
  );

-- Legacy uploaded photos remain readable. New image uploads use the smaller WebP bucket.
alter policy "Staff can upload NEXA website media" on storage.objects with check (
  bucket_id = 'nexa-media' and name ~ '^banner/[0-9a-f-]+[.]mp4$' and (select public.nexa_staff_role()) = 'admin'
);
alter policy "Staff can upload agent photos and floor plans" on storage.objects with check (
  bucket_id = 'nexa-media' and name ~ '^floor-plans/[0-9a-f-]+[.]pdf$' and (select public.nexa_staff_role()) in ('admin', 'editor')
);

alter table public.listings
  drop constraint listings_image_url_check,
  drop constraint listings_gallery_urls_check,
  drop constraint listings_floor_plan_urls_check,
  add constraint listings_image_url_check check (
    char_length(image_url) <= 2048 and image_url ~ '^(https://[^[:space:]]+|nexa-media/listings/[a-f0-9-]+[.](jpg|png|webp)|nexa-photos/listings/[a-f0-9-]+/full[.]webp)?$'
  ),
  add constraint listings_gallery_urls_check check (
    public.nexa_valid_listing_media(gallery_urls, '^(https://[^[:space:]]+|nexa-media/listings/[a-f0-9-]+[.](jpg|png|webp)|nexa-photos/listings/[a-f0-9-]+/full[.]webp)$', 24)
  ),
  add constraint listings_floor_plan_urls_check check (
    public.nexa_valid_listing_media(floor_plan_urls, '^(https://[^[:space:]]+|nexa-media/floor-plans/[a-f0-9-]+[.](jpg|png|webp|pdf)|nexa-photos/floor-plans/[a-f0-9-]+/full[.]webp)$', 4)
  );

alter table public.agent_profiles
  drop constraint agent_profiles_photo_url_check,
  add constraint agent_profiles_photo_url_check check (
    char_length(photo_url) <= 2048 and photo_url ~ '^(https://[^[:space:]]+|nexa-media/agents/[a-f0-9-]+[.](jpg|png|webp)|nexa-photos/agents/[a-f0-9-]+/full[.]webp)?$'
  );

alter table public.home_banner
  drop constraint home_banner_media_source_check,
  drop constraint home_banner_poster_source_check,
  add constraint home_banner_media_source_check check (
    char_length(media_source) <= 2048 and media_source ~ '^(https://[^[:space:]]+|nexa-media/banner/[a-f0-9-]+[.](jpg|png|webp|mp4)|nexa-photos/banner/[a-f0-9-]+/full[.]webp|/hero/home-interior[.](webp|mp4))$'
  ),
  add constraint home_banner_poster_source_check check (
    char_length(poster_source) <= 2048 and poster_source ~ '^(https://[^[:space:]]+|nexa-media/banner/[a-f0-9-]+[.](jpg|png|webp)|nexa-photos/banner/[a-f0-9-]+/full[.]webp|/hero/home-interior[.]webp)?$'
  );

create index published_listings_type on public.listings (type) where published;

create function public.nexa_related_listings(target_listing_id uuid)
returns setof public.listings
language sql stable security invoker set search_path = ''
as $$
  select candidate.*
  from public.listings as current_listing
  join public.listings as candidate on candidate.type = current_listing.type
  where current_listing.id = target_listing_id and current_listing.published
    and candidate.published and candidate.id <> current_listing.id
  order by (lower(candidate.suburb) = lower(current_listing.suburb)) desc,
    (candidate.category = current_listing.category) desc,
    abs(candidate.bedrooms - current_listing.bedrooms), candidate.listed_on desc, candidate.id
  limit 3;
$$;

revoke all on function public.nexa_related_listings(uuid) from public, anon, authenticated;
grant execute on function public.nexa_related_listings(uuid) to anon, authenticated;
