-- Explicit default-deny RLS policies for private support tables.
-- service_role and the security-definer RPC owner retain their intended server-side access.
create policy support_messages_deny_client_access
  on private.support_messages
  for all to public
  using (false)
  with check (false);

create policy support_rate_limits_deny_client_access
  on private.support_rate_limits
  for all to public
  using (false)
  with check (false);

create policy support_config_deny_client_access
  on private.support_config
  for all to public
  using (false)
  with check (false);
