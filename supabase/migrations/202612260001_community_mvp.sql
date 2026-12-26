-- AgroDías Community MVP — Supabase PostgreSQL
-- Apply only after connecting the project's Supabase instance.
-- Public profiles contain minimal, optional professional information only.
create extension if not exists pgcrypto;

create type public.community_account_type as enum ('worker','employer');
create type public.community_listing_type as enum ('job_search','job_offer','housing','transport','service');
create type public.community_post_topic as enum ('rights','companies','housing_transport','seasonal_work','benefits','general');
create type public.community_content_status as enum ('pending','published','hidden','removed');

create table public.community_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  account_type public.community_account_type not null,
  display_name text not null check (char_length(display_name) between 2 and 60),
  profession text check (profession is null or char_length(profession) <= 80),
  experience_years smallint check (experience_years is null or experience_years between 0 and 60),
  province_code text check (province_code is null or province_code ~ '^(ES-[A-Z]{1,2}|ES-CE|ES-ML)$'),
  municipality text check (municipality is null or char_length(municipality) <= 80),
  languages text[] not null default '{}',
  available_for_work boolean not null default false,
  bio text check (bio is null or char_length(bio) <= 500),
  is_public boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.community_listings (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.community_profiles(id) on delete cascade,
  listing_type public.community_listing_type not null,
  title text not null check (char_length(title) between 8 and 100),
  body text not null check (char_length(body) between 20 and 2000),
  province_code text not null check (province_code ~ '^(ES-[A-Z]{1,2}|ES-CE|ES-ML)$'),
  municipality text check (municipality is null or char_length(municipality) <= 80),
  profession text check (profession is null or char_length(profession) <= 80),
  status public.community_content_status not null default 'pending',
  expires_at timestamptz not null default (now() + interval '30 days'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.community_posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.community_profiles(id) on delete cascade,
  topic public.community_post_topic not null,
  title text not null check (char_length(title) between 8 and 120),
  body text not null check (char_length(body) between 20 and 3000),
  status public.community_content_status not null default 'pending',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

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
    (listing_id is not null and post_id is null and comment_id is null) or
    (listing_id is null and post_id is not null and comment_id is null) or
    (listing_id is null and post_id is null and comment_id is not null)
  )
);

create table public.community_reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.community_profiles(id) on delete cascade,
  listing_id uuid references public.community_listings(id) on delete cascade,
  post_id uuid references public.community_posts(id) on delete cascade,
  comment_id uuid references public.community_comments(id) on delete cascade,
  reason text not null check (char_length(reason) between 5 and 500),
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  constraint one_report_target check (
    (listing_id is not null and post_id is null) or
    (listing_id is null and post_id is not null)
  )
);

create index community_listings_feed_idx on public.community_listings (province_code, listing_type, created_at desc) where status = 'published';
create index community_posts_feed_idx on public.community_posts (topic, created_at desc) where status = 'published';
create index community_comments_listing_idx on public.community_comments (listing_id, created_at) where status = 'published';
create index community_comments_post_idx on public.community_comments (post_id, created_at) where status = 'published';
create index community_reports_queue_idx on public.community_reports (created_at) where reviewed_at is null;

alter table public.community_profiles enable row level security;
alter table public.community_listings enable row level security;
alter table public.community_posts enable row level security;
alter table public.community_comments enable row level security;
alter table public.community_reports enable row level security;

-- Profiles are private by default; each owner explicitly opts into discoverability.
create policy "owners and opted-in profiles readable" on public.community_profiles
  for select to authenticated using ((select auth.uid()) = id or is_public = true);
create policy "users create own profile" on public.community_profiles
  for insert to authenticated with check ((select auth.uid()) = id);
create policy "users update own profile" on public.community_profiles
  for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

create policy "published listings visible to signed-in users" on public.community_listings
  for select to authenticated using ((status = 'published' and expires_at > now()) or author_id = (select auth.uid()));
create policy "users create own listings" on public.community_listings
  for insert to authenticated with check (author_id = (select auth.uid()) and status = 'pending');
create policy "authors update own listings" on public.community_listings
  for update to authenticated using (author_id = (select auth.uid())) with check (author_id = (select auth.uid()) and status = 'pending');
create policy "authors delete own listings" on public.community_listings
  for delete to authenticated using (author_id = (select auth.uid()));

create policy "published posts visible to signed-in users" on public.community_posts
  for select to authenticated using (status = 'published' or author_id = (select auth.uid()));
create policy "users create own posts" on public.community_posts
  for insert to authenticated with check (author_id = (select auth.uid()) and status = 'pending');
create policy "authors update own posts" on public.community_posts
  for update to authenticated using (author_id = (select auth.uid())) with check (author_id = (select auth.uid()) and status = 'pending');
create policy "authors delete own posts" on public.community_posts
  for delete to authenticated using (author_id = (select auth.uid()));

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

create policy "users submit reports" on public.community_reports
  for insert to authenticated with check (reporter_id = (select auth.uid()));
create policy "users read own reports" on public.community_reports
  for select to authenticated using (reporter_id = (select auth.uid()));

-- User-generated content starts pending; publishing requires a trusted server-side moderator.
-- Deliberately absent from MVP: public phone numbers, private chat,
-- document uploads, identity/TIE fields, and client-side moderation bypasses.
