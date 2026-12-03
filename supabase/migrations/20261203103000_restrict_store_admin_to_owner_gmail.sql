-- Restrict all database-backed staff/admin policies to the single store owner.
-- This replaces the earlier two-address hash allowlist without exposing the owner email.
create or replace function public.has_store_role(p_roles public.admin_role[])
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.admin_profiles ap
    where ap.user_id = (select auth.uid())
      and ap.role = any (p_roles)
      and encode(
        extensions.digest(
          convert_to(lower(coalesce((select auth.jwt() ->> 'email'), '')), 'UTF8'),
          'sha256'
        ),
        'hex'
      ) = '0fad0247687a068c393665b53d40ed9a7ce0a9a8162a4a440a6a3911a3580371'
  );
$$;

revoke all on function public.has_store_role(public.admin_role[]) from public;
grant execute on function public.has_store_role(public.admin_role[]) to anon, authenticated, service_role;
