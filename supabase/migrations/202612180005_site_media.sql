insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('nexa-media', 'nexa-media', true, 20971520, array['image/jpeg', 'image/png', 'image/webp', 'video/mp4']);

create policy "Staff can upload NEXA website media" on storage.objects
  for insert to authenticated with check (
    bucket_id = 'nexa-media' and (
      (name ~ '^listings/[a-f0-9-]+[.](jpg|png|webp)$' and (select public.nexa_staff_role()) in ('admin', 'editor'))
      or (name ~ '^banner/[a-f0-9-]+[.](jpg|png|webp|mp4)$' and (select public.nexa_staff_role()) = 'admin')
    )
  );
