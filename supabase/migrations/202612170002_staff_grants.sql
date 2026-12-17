revoke all on public.listings, public.appraisals from public, anon, authenticated;
grant select on public.listings to anon, authenticated;
grant insert, update, delete on public.listings to authenticated;
grant insert (kind, property_location, requester_name, email, notes) on public.appraisals to anon, authenticated;
grant select on public.appraisals to authenticated;
grant update (status), delete on public.appraisals to authenticated;
