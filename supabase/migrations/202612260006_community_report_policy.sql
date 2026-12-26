-- Reports are limited to published content authored by somebody else.
drop policy if exists "users submit reports" on public.community_reports;
create policy "users report published content by others" on public.community_reports
  for insert to authenticated with check (
    reporter_id = (select auth.uid()) and (
      (listing_id is not null and exists (
        select 1 from public.community_listings l
        where l.id = listing_id and l.status = 'published'
          and l.expires_at > now() and l.author_id <> (select auth.uid())
      )) or
      (post_id is not null and exists (
        select 1 from public.community_posts p
        where p.id = post_id and p.status = 'published'
          and p.author_id <> (select auth.uid())
      )) or
      (comment_id is not null and exists (
        select 1 from public.community_comments c
        where c.id = comment_id and c.status = 'published'
          and c.author_id <> (select auth.uid())
          and (
            (c.listing_id is not null and exists (
              select 1 from public.community_listings l
              where l.id = c.listing_id and l.status = 'published' and l.expires_at > now()
            )) or
            (c.post_id is not null and exists (
              select 1 from public.community_posts p
              where p.id = c.post_id and p.status = 'published'
            ))
          )
      ))
    )
  );

-- Prevent repeated reports by the same account for the same item.
create unique index community_reports_listing_once_idx
  on public.community_reports (reporter_id, listing_id) where listing_id is not null;
create unique index community_reports_post_once_idx
  on public.community_reports (reporter_id, post_id) where post_id is not null;
create unique index community_reports_comment_once_idx
  on public.community_reports (reporter_id, comment_id) where comment_id is not null;
