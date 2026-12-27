create schema if not exists private;
create table if not exists public.external_job_reports (
 id uuid primary key default gen_random_uuid(),
 reporter_id uuid not null references auth.users(id) on delete cascade,
 job_url text not null check (char_length(job_url) between 10 and 2048 and job_url ~ '^https://'),
 job_title text not null check (char_length(btrim(job_title)) between 1 and 240),
 job_source text check (job_source is null or char_length(job_source) <= 160),
 reason text not null check (char_length(btrim(reason)) between 5 and 500),
 review_status text not null default 'pending' check (review_status in ('pending','reviewed','dismissed')),
 created_at timestamptz not null default now(), reviewed_at timestamptz
);
create unique index if not exists external_job_reports_user_url_once_idx on public.external_job_reports(reporter_id,job_url);
create index if not exists external_job_reports_pending_created_idx on public.external_job_reports(created_at) where review_status='pending';
alter table public.external_job_reports enable row level security;
revoke all on table public.external_job_reports from anon,authenticated;
grant insert (reporter_id,job_url,job_title,job_source,reason) on table public.external_job_reports to authenticated;
drop policy if exists "authenticated users submit own external job reports" on public.external_job_reports;
create policy "authenticated users submit own external job reports" on public.external_job_reports for insert to authenticated
with check (reporter_id=(select auth.uid()) and review_status='pending' and reviewed_at is null);
create or replace function private.limit_external_job_reports()
returns trigger language plpgsql security definer set search_path=pg_catalog,public,private as $$
begin
 if auth.uid() is null or auth.uid()<>new.reporter_id then
  raise exception using errcode='42501',message='external_job_report_auth_required';
 end if;
 perform pg_advisory_xact_lock(hashtextextended(new.reporter_id::text,0));
 if (select count(*) from public.external_job_reports r where r.reporter_id=new.reporter_id and r.created_at>=now()-interval '24 hours')>=5 then
  raise exception using errcode='P0001',message='external_job_report_rate_limit';
 end if;
 return new;
end;
$$;
revoke all on function private.limit_external_job_reports() from public,anon,authenticated;
drop trigger if exists external_job_reports_rate_limit on public.external_job_reports;
create trigger external_job_reports_rate_limit before insert on public.external_job_reports for each row execute function private.limit_external_job_reports();
