-- Add a stable key and indexes to the private support rate-limit ledger.
-- This table is only writable by service_role; RLS intentionally has no client policies.
alter table private.support_rate_limits
  add column id bigint generated always as identity;

alter table private.support_rate_limits
  add constraint support_rate_limits_pkey primary key (id);

create index support_rate_limits_created_at_idx
  on private.support_rate_limits (created_at);

create index support_rate_limits_ip_hash_created_at_idx
  on private.support_rate_limits (ip_hash, created_at);
