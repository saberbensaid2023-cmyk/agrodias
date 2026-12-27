-- Private support inbox. Messages are only accessible to the service role.
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
grant usage on schema private to service_role;

create table if not exists private.support_messages (
  id uuid primary key default gen_random_uuid(),
  name text,
  email text not null,
  category text not null check (category in ('technical','tool','content','privacy','suggestion','other')),
  subject text,
  message text not null,
  status text not null default 'new' check (status in ('new','in_progress','answered','closed')),
  created_at timestamptz not null default now()
);
create table if not exists private.support_rate_limits (
  ip_hash text not null,
  created_at timestamptz not null default now()
);
create table if not exists private.support_config (
  id boolean primary key default true check (id),
  rate_limit_salt bytea not null
);
insert into private.support_config(id, rate_limit_salt)
values (true, gen_random_bytes(32))
on conflict (id) do nothing;

alter table private.support_messages enable row level security;
alter table private.support_rate_limits enable row level security;
alter table private.support_config enable row level security;
revoke all on all tables in schema private from public, anon, authenticated;
grant select, insert, update, delete on all tables in schema private to service_role;

create or replace function public.submit_support_message(
  p_ip text, p_name text, p_email text, p_category text, p_subject text, p_message text
) returns uuid
language plpgsql
security definer
set search_path = private, public, extensions, pg_temp
as $$
declare v_hash text; v_count integer; v_id uuid;
begin
  if p_ip is null or length(p_ip) < 3 or length(p_ip) > 100 then raise exception 'invalid_request'; end if;
  v_hash := encode(extensions.hmac(convert_to(p_ip, 'UTF8'), (select rate_limit_salt from private.support_config where id = true), 'sha256'), 'hex');
  perform pg_advisory_xact_lock(hashtext(v_hash));
  delete from private.support_rate_limits where created_at < now() - interval '24 hours';
  select count(*) into v_count from private.support_rate_limits where ip_hash = v_hash and created_at > now() - interval '24 hours';
  if v_count >= 5 then raise exception 'rate_limit'; end if;
  insert into private.support_rate_limits(ip_hash) values (v_hash);
  insert into private.support_messages(name,email,category,subject,message)
  values (nullif(trim(p_name),''), lower(trim(p_email)), p_category, nullif(trim(p_subject),''), trim(p_message))
  returning id into v_id;
  delete from private.support_messages where created_at < now() - interval '90 days';
  return v_id;
end;
$$;
revoke all on function public.submit_support_message(text,text,text,text,text,text) from public, anon, authenticated;
grant execute on function public.submit_support_message(text,text,text,text,text,text) to service_role;
