-- Cache auth.uid() per statement in community RLS policies.
drop policy "owners and opted-in profiles readable" on public.community_profiles;
drop policy "users create own profile" on public.community_profiles;
drop policy "users update own profile" on public.community_profiles;
create policy "owners and opted-in profiles readable" on public.community_profiles
  for select to authenticated using ((select auth.uid()) = id or is_public = true);
create policy "users create own profile" on public.community_profiles
  for insert to authenticated with check ((select auth.uid()) = id);
create policy "users update own profile" on public.community_profiles
  for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

drop policy "published listings visible to signed-in users" on public.community_listings;
drop policy "users create own listings" on public.community_listings;
drop policy "authors update own listings" on public.community_listings;
drop policy "authors delete own listings" on public.community_listings;
create policy "published listings visible to signed-in users" on public.community_listings
  for select to authenticated using ((status = 'published' and expires_at > now()) or author_id = (select auth.uid()));
create policy "users create own listings" on public.community_listings
  for insert to authenticated with check (author_id = (select auth.uid()) and status = 'pending');
create policy "authors update own listings" on public.community_listings
  for update to authenticated using (author_id = (select auth.uid())) with check (author_id = (select auth.uid()) and status = 'pending');
create policy "authors delete own listings" on public.community_listings
  for delete to authenticated using (author_id = (select auth.uid()));

drop policy "published posts visible to signed-in users" on public.community_posts;
drop policy "users create own posts" on public.community_posts;
drop policy "authors update own posts" on public.community_posts;
drop policy "authors delete own posts" on public.community_posts;
create policy "published posts visible to signed-in users" on public.community_posts
  for select to authenticated using (status = 'published' or author_id = (select auth.uid()));
create policy "users create own posts" on public.community_posts
  for insert to authenticated with check (author_id = (select auth.uid()) and status = 'pending');
create policy "authors update own posts" on public.community_posts
  for update to authenticated using (author_id = (select auth.uid())) with check (author_id = (select auth.uid()) and status = 'pending');
create policy "authors delete own posts" on public.community_posts
  for delete to authenticated using (author_id = (select auth.uid()));

drop policy "users submit reports" on public.community_reports;
drop policy "users read own reports" on public.community_reports;
create policy "users submit reports" on public.community_reports
  for insert to authenticated with check (reporter_id = (select auth.uid()));
create policy "users read own reports" on public.community_reports
  for select to authenticated using (reporter_id = (select auth.uid()));
