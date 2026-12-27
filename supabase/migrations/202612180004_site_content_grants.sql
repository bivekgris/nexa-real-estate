revoke all on public.home_banner, public.site_pages, public.site_menu_items from public, anon, authenticated;
grant select on public.home_banner, public.site_pages, public.site_menu_items to anon, authenticated;
grant update on public.home_banner to authenticated;
grant insert, update, delete on public.site_pages, public.site_menu_items to authenticated;
