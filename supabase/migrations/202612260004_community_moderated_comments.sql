create table public.community_comments (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.community_profiles(id) on delete cascade,
  listing_id uuid references public.community_listings(id) on delete cascade,
  post_id uuid references public.community_posts(id) on delete cascade,
  body text not null check (char_length(body) between 10 and 1200),
  status public.community_content_status not null default 'pending',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint one_comment_target check (
    (listing_id is not null and post_id is null) or
    (listing_id is null and post_id is not null)
  )
);
alter table public.community_reports add column comment_id uuid references public.community_comments(id) on delete cascade;
alter table public.community_reports drop constraint one_report_target;
alter table public.community_reports add constraint one_report_target check (
  (listing_id is not null and post_id is null and comment_id is null) or
  (listing_id is null and post_id is not null and comment_id is null) or
  (listing_id is null and post_id is null and comment_id is not null)
);
create index community_comments_listing_idx on public.community_comments (listing_id, created_at) where status = 'published';
create index community_comments_post_idx on public.community_comments (post_id, created_at) where status = 'published';
alter table public.community_comments enable row level security;
create policy "comments visible with published parent or to author" on public.community_comments
  for select to authenticated using (
    author_id = (select auth.uid()) or
    (status = 'published' and (
      (listing_id is not null and exists (select 1 from public.community_listings l where l.id = listing_id and l.status = 'published' and l.expires_at > now())) or
      (post_id is not null and exists (select 1 from public.community_posts p where p.id = post_id and p.status = 'published'))
    ))
  );
create policy "users create comments on published content" on public.community_comments
  for insert to authenticated with check (
    author_id = (select auth.uid()) and status = 'pending' and (
      (listing_id is not null and exists (select 1 from public.community_listings l where l.id = listing_id and l.status = 'published' and l.expires_at > now())) or
      (post_id is not null and exists (select 1 from public.community_posts p where p.id = post_id and p.status = 'published'))
    )
  );
create policy "authors update own pending comments" on public.community_comments
  for update to authenticated using (author_id = (select auth.uid()) and status = 'pending')
  with check (author_id = (select auth.uid()) and status = 'pending');
create policy "authors delete own comments" on public.community_comments
  for delete to authenticated using (author_id = (select auth.uid()));
grant select, insert, update, delete on public.community_comments to authenticated;
