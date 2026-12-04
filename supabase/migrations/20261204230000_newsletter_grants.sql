-- The newsletter tables were created without table grants. Since 20261108120000 the schema's
-- default privileges give anon and authenticated nothing on new tables, so even the admin got
-- "permission denied for table subscribers". RLS ("Author manage" plus the MFA policies) still
-- decides which rows the signed-in admin sees; anon gets no table access and keeps going through
-- the security definer functions.

revoke all on table
  public.subscribers,
  public.newsletter_issues,
  public.newsletter_deliveries,
  public.newsletter_sends
from public, anon, authenticated;

grant select, insert, update, delete on table
  public.subscribers,
  public.newsletter_issues,
  public.newsletter_deliveries,
  public.newsletter_sends
to authenticated, service_role;

-- The bigint identity columns.
grant usage on sequence
  public.newsletter_deliveries_id_seq,
  public.newsletter_sends_id_seq
to authenticated, service_role;
