-- The role helpers are used by authenticated RLS policies and server-side
-- authorization, not by anonymous catalogue visitors.
revoke execute on function public.is_store_admin() from public;
revoke execute on function public.is_store_staff() from public;
grant execute on function public.is_store_admin() to authenticated, service_role;
grant execute on function public.is_store_staff() to authenticated, service_role;
