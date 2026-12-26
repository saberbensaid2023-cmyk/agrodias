-- Expand province codes to cover all Spanish ISO subdivision codes, including one-letter codes.
alter table public.community_profiles drop constraint community_profiles_province_code_check;
alter table public.community_profiles add constraint community_profiles_province_code_check
  check (province_code is null or province_code ~ '^ES-[A-Z]{1,2}$');
alter table public.community_listings drop constraint community_listings_province_code_check;
alter table public.community_listings add constraint community_listings_province_code_check
  check (province_code ~ '^ES-[A-Z]{1,2}$');
grant usage on schema public to authenticated;
revoke all on table public.community_profiles, public.community_listings, public.community_posts, public.community_reports from anon, authenticated;
grant select, insert, update on public.community_profiles to authenticated;
grant select, insert, update, delete on public.community_listings, public.community_posts to authenticated;
grant select, insert on public.community_reports to authenticated;
