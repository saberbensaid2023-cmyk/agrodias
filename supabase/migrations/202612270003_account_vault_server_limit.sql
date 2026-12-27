-- Enforce the account vault's 20-file limit in Storage itself, not only in the browser.
-- The advisory lock prevents concurrent uploads from racing past the per-user limit.

create or replace function private.enforce_worker_document_limit()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, storage, private
as $$
declare
  v_user_id uuid;
  v_count integer;
begin
  if new.bucket_id is distinct from 'worker-documents' then
    return new;
  end if;

  v_user_id := auth.uid();
  if v_user_id is null or pg_catalog.split_part(coalesce(new.name, ''), '/', 1) <> v_user_id::text then
    raise exception 'worker_document_owner_mismatch' using errcode = '42501';
  end if;

  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext(v_user_id::text));

  select count(*)::integer
    into v_count
    from storage.objects
   where bucket_id = 'worker-documents'
     and pg_catalog.split_part(name, '/', 1) = v_user_id::text
     and is_delete_marker = false
     and archived_at is null;

  if v_count >= 20 then
    raise exception 'worker_document_limit_reached' using errcode = 'P0001';
  end if;

  return new;
end;
$$;

revoke all on function private.enforce_worker_document_limit() from public, anon, authenticated;

drop trigger if exists enforce_worker_document_limit on storage.objects;
create trigger enforce_worker_document_limit
before insert on storage.objects
for each row
execute function private.enforce_worker_document_limit();
