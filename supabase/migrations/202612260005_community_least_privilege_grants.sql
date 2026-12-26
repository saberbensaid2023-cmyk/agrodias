-- Supabase defaults grant broad table privileges to anon/authenticated.
-- Revoke them explicitly, then grant only the operations protected by RLS.
revoke all on table
  public.community_profiles,
  public.community_listings,
  public.community_posts,
  public.community_comments,
  public.community_reports
from anon, authenticated;

grant select, insert, update on public.community_profiles to authenticated;
grant select, insert, update, delete on public.community_listings, public.community_posts, public.community_comments to authenticated;
grant select, insert on public.community_reports to authenticated;
