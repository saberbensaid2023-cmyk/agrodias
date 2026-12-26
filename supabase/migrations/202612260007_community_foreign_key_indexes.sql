-- Cover foreign keys used by author/profile deletion and report-target cleanup.
create index community_listings_author_idx on public.community_listings (author_id);
create index community_posts_author_idx on public.community_posts (author_id);
create index community_comments_author_idx on public.community_comments (author_id);
create index community_reports_listing_fk_idx on public.community_reports (listing_id) where listing_id is not null;
create index community_reports_post_fk_idx on public.community_reports (post_id) where post_id is not null;
create index community_reports_comment_fk_idx on public.community_reports (comment_id) where comment_id is not null;
